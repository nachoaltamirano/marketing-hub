//! Backup en Excel (.xlsx): exportar toda la base y volver a importarla.
//!
//! Una hoja por tabla, con encabezados en PascalCase en la primera fila:
//! Meta, Projects, Topics, Tasks, TaskTopics, FollowUps, ResourceGroups, Resources.

pub mod export;
pub mod import;

/// Versión del esquema que se anota en la hoja Meta (= última migración).
pub const SCHEMA_VERSION: i64 = 5;
pub const DEFAULT_FILE_NAME: &str = "Agenda_Marketing_Backup.xlsx";

/// Definición de cada hoja: nombre, consulta de exportación y encabezados (en el mismo orden).
pub struct SheetDef {
    pub name: &'static str,
    pub select: &'static str,
    pub headers: &'static [&'static str],
}

pub const SHEETS: &[SheetDef] = &[
    SheetDef {
        name: "Projects",
        select: "SELECT id, name, description, start_date, deadline, notes, created_at, updated_at, archived_at, deleted_at FROM projects",
        headers: &["Id", "Name", "Description", "StartDate", "Deadline", "Notes", "CreatedAt", "UpdatedAt", "ArchivedAt", "DeletedAt"],
    },
    SheetDef {
        name: "Topics",
        select: "SELECT id, name, archived_at, created_at, updated_at FROM topics",
        headers: &["Id", "Name", "ArchivedAt", "CreatedAt", "UpdatedAt"],
    },
    SheetDef {
        name: "Tasks",
        select: "SELECT id, title, description_html, project_id, parent_task_id, status, urgent,
                    start_date, deadline, assignee, order_in_parent, created_at, updated_at,
                    completed_at, archived_at, deleted_at
             FROM tasks",
        headers: &[
            "Id", "Title", "DescriptionHtml", "ProjectId", "ParentTaskId", "Status", "Urgent", "StartDate", "Deadline",
            "Assignee", "OrderInParent", "CreatedAt", "UpdatedAt", "CompletedAt", "ArchivedAt", "DeletedAt",
        ],
    },
    SheetDef {
        name: "TaskTopics",
        select: "SELECT task_id, topic_id FROM task_topics",
        headers: &["TaskId", "TopicId"],
    },
    SheetDef {
        name: "FollowUps",
        select: "SELECT id, task_id, title, date, completed, completed_at, created_at, updated_at FROM follow_ups",
        headers: &["Id", "TaskId", "Title", "Date", "Completed", "CompletedAt", "CreatedAt", "UpdatedAt"],
    },
    SheetDef {
        name: "ResourceGroups",
        select: "SELECT id, name, created_at, updated_at FROM resource_groups",
        headers: &["Id", "Name", "CreatedAt", "UpdatedAt"],
    },
    SheetDef {
        name: "Resources",
        select: "SELECT id, group_id, title, url, created_at, updated_at FROM resources",
        headers: &["Id", "GroupId", "Title", "Url", "CreatedAt", "UpdatedAt"],
    },
];

/// Columnas que en la base son 0/1 y en Excel se escriben como VERDADERO/FALSO.
pub const BOOL_COLUMNS: &[&str] = &["Urgent", "Completed"];
