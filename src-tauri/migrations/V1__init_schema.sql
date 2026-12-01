-- Core schema: projects, topics, tasks (unified with subtasks via parent_task_id),
-- follow-ups, favorites, resources, settings, and FTS5 global search.
-- Additive-only from here on: future migrations may ADD COLUMN / CREATE TABLE / CREATE INDEX,
-- never DROP or destructively rewrite a shipped table.

CREATE TABLE projects (
    id          TEXT PRIMARY KEY,
    name        TEXT NOT NULL,
    description TEXT,
    start_date  TEXT,
    deadline    TEXT,
    notes       TEXT,
    created_at  TEXT NOT NULL,
    updated_at  TEXT NOT NULL,
    archived_at TEXT,
    deleted_at  TEXT
);

CREATE TABLE topics (
    id          TEXT PRIMARY KEY,
    name        TEXT NOT NULL UNIQUE,
    archived_at TEXT,
    created_at  TEXT NOT NULL,
    updated_at  TEXT NOT NULL
);

-- Subtasks are just tasks with a non-null parent_task_id: same table, same capabilities.
CREATE TABLE tasks (
    id               TEXT PRIMARY KEY,
    title            TEXT NOT NULL,
    description_html TEXT NOT NULL DEFAULT '',
    project_id       TEXT REFERENCES projects(id) ON DELETE SET NULL,
    parent_task_id   TEXT REFERENCES tasks(id) ON DELETE CASCADE,
    status           TEXT NOT NULL DEFAULT 'pendiente'
                        CHECK (status IN ('pendiente', 'en_proceso', 'stand_by', 'completada')),
    urgent           INTEGER NOT NULL DEFAULT 0,
    start_date       TEXT,
    deadline         TEXT,
    assignee         TEXT,
    order_in_parent  INTEGER NOT NULL DEFAULT 0,
    created_at       TEXT NOT NULL,
    updated_at       TEXT NOT NULL,
    completed_at     TEXT,
    archived_at      TEXT,
    deleted_at       TEXT
);

CREATE INDEX idx_tasks_project_id ON tasks(project_id);
CREATE INDEX idx_tasks_parent_task_id ON tasks(parent_task_id);
CREATE INDEX idx_tasks_status ON tasks(status);
CREATE INDEX idx_tasks_deadline ON tasks(deadline);

CREATE TABLE task_topics (
    task_id  TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    topic_id TEXT NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
    PRIMARY KEY (task_id, topic_id)
);

CREATE INDEX idx_task_topics_topic_id ON task_topics(topic_id);

CREATE TABLE follow_ups (
    id           TEXT PRIMARY KEY,
    task_id      TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    title        TEXT NOT NULL,
    date         TEXT NOT NULL,
    completed    INTEGER NOT NULL DEFAULT 0,
    completed_at TEXT,
    notified_at  TEXT,
    created_at   TEXT NOT NULL,
    updated_at   TEXT NOT NULL
);

CREATE INDEX idx_follow_ups_task_id ON follow_ups(task_id);
CREATE INDEX idx_follow_ups_date ON follow_ups(date);

CREATE TABLE favorites (
    entity_type TEXT NOT NULL,
    entity_id   TEXT NOT NULL,
    created_at  TEXT NOT NULL,
    PRIMARY KEY (entity_type, entity_id)
);

CREATE TABLE resource_groups (
    id         TEXT PRIMARY KEY,
    name       TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE resources (
    id         TEXT PRIMARY KEY,
    group_id   TEXT NOT NULL REFERENCES resource_groups(id) ON DELETE CASCADE,
    title      TEXT NOT NULL,
    url        TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE INDEX idx_resources_group_id ON resources(group_id);

CREATE TABLE settings (
    key   TEXT PRIMARY KEY,
    value TEXT
);

-- Single combined full-text index across all searchable entities.
CREATE VIRTUAL TABLE search_index USING fts5(
    entity_type UNINDEXED,
    entity_id UNINDEXED,
    title,
    body
);

-- Keep search_index in sync with projects and tasks. Topics/follow_ups/resources
-- get their own sync triggers in the migration that introduces their UI/search wiring.
CREATE TRIGGER trg_projects_ai AFTER INSERT ON projects BEGIN
    INSERT INTO search_index(entity_type, entity_id, title, body)
    VALUES ('project', NEW.id, NEW.name, COALESCE(NEW.description, '') || ' ' || COALESCE(NEW.notes, ''));
END;

CREATE TRIGGER trg_projects_au AFTER UPDATE ON projects BEGIN
    DELETE FROM search_index WHERE entity_type = 'project' AND entity_id = OLD.id;
    INSERT INTO search_index(entity_type, entity_id, title, body)
    VALUES ('project', NEW.id, NEW.name, COALESCE(NEW.description, '') || ' ' || COALESCE(NEW.notes, ''));
END;

CREATE TRIGGER trg_projects_ad AFTER DELETE ON projects BEGIN
    DELETE FROM search_index WHERE entity_type = 'project' AND entity_id = OLD.id;
END;

CREATE TRIGGER trg_tasks_ai AFTER INSERT ON tasks BEGIN
    INSERT INTO search_index(entity_type, entity_id, title, body)
    VALUES ('task', NEW.id, NEW.title, NEW.description_html);
END;

CREATE TRIGGER trg_tasks_au AFTER UPDATE ON tasks BEGIN
    DELETE FROM search_index WHERE entity_type = 'task' AND entity_id = OLD.id;
    INSERT INTO search_index(entity_type, entity_id, title, body)
    VALUES ('task', NEW.id, NEW.title, NEW.description_html);
END;

CREATE TRIGGER trg_tasks_ad AFTER DELETE ON tasks BEGIN
    DELETE FROM search_index WHERE entity_type = 'task' AND entity_id = OLD.id;
END;
