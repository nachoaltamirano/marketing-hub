//! Tareas. Las subtareas son tareas con parent_task_id: misma tabla, mismas capacidades.
//! Borrar una tarea es "soft delete" (deleted_at) para poder restaurarla desde la Papelera.

use rusqlite::{params, Connection, Row};

use super::DbResult;
use crate::db::{new_id, now};
use crate::models::{NewTask, Task, UpdateTask};

/// Arma la Task sin topic_ids (se completan después con `with_topics`).
fn from_row(row: &Row) -> rusqlite::Result<Task> {
    Ok(Task {
        id: row.get("id")?,
        title: row.get("title")?,
        description_html: row.get("description_html")?,
        project_id: row.get("project_id")?,
        parent_task_id: row.get("parent_task_id")?,
        status: row.get("status")?,
        urgent: row.get::<_, i64>("urgent")? != 0,
        start_date: row.get("start_date")?,
        deadline: row.get("deadline")?,
        assignee: row.get("assignee")?,
        order_in_parent: row.get("order_in_parent")?,
        created_at: row.get("created_at")?,
        updated_at: row.get("updated_at")?,
        completed_at: row.get("completed_at")?,
        archived_at: row.get("archived_at")?,
        topic_ids: Vec::new(),
    })
}

pub fn topic_ids(conn: &Connection, task_id: &str) -> DbResult<Vec<String>> {
    let mut stmt = conn.prepare("SELECT topic_id FROM task_topics WHERE task_id = ?1")?;
    let rows = stmt.query_map([task_id], |r| r.get(0))?;
    rows.collect()
}

fn with_topics(conn: &Connection, mut task: Task) -> DbResult<Task> {
    task.topic_ids = topic_ids(conn, &task.id)?;
    Ok(task)
}

fn query_tasks(conn: &Connection, sql: &str, args: impl rusqlite::Params) -> DbResult<Vec<Task>> {
    let mut stmt = conn.prepare(sql)?;
    let tasks: Vec<Task> = stmt.query_map(args, from_row)?.collect::<Result<_, _>>()?;
    tasks.into_iter().map(|t| with_topics(conn, t)).collect()
}

/// Tareas de primer nivel activas (sin subtareas), las más nuevas primero.
pub fn list_top_level(conn: &Connection) -> DbResult<Vec<Task>> {
    query_tasks(
        conn,
        "SELECT * FROM tasks
         WHERE deleted_at IS NULL AND archived_at IS NULL
           AND parent_task_id IS NULL
         ORDER BY created_at DESC",
        [],
    )
}

/// Todas las tareas del proyecto, incluidas las subtareas (el frontend filtra).
pub fn list_by_project(conn: &Connection, project_id: &str) -> DbResult<Vec<Task>> {
    query_tasks(
        conn,
        "SELECT * FROM tasks
         WHERE project_id = ?1 AND deleted_at IS NULL AND archived_at IS NULL
         ORDER BY created_at ASC",
        [project_id],
    )
}

pub fn list_subtasks(conn: &Connection, parent_task_id: &str) -> DbResult<Vec<Task>> {
    query_tasks(
        conn,
        "SELECT * FROM tasks
         WHERE parent_task_id = ?1 AND deleted_at IS NULL
         ORDER BY order_in_parent ASC, created_at ASC",
        [parent_task_id],
    )
}

pub fn list_by_topic(conn: &Connection, topic_id: &str) -> DbResult<Vec<Task>> {
    query_tasks(
        conn,
        "SELECT tasks.* FROM tasks
         INNER JOIN task_topics ON task_topics.task_id = tasks.id
         WHERE task_topics.topic_id = ?1
           AND tasks.deleted_at IS NULL AND tasks.archived_at IS NULL
         ORDER BY tasks.created_at DESC",
        [topic_id],
    )
}

pub fn list_deleted(conn: &Connection) -> DbResult<Vec<Task>> {
    query_tasks(conn, "SELECT * FROM tasks WHERE deleted_at IS NOT NULL ORDER BY deleted_at DESC", [])
}

pub fn get(conn: &Connection, id: &str) -> DbResult<Task> {
    let task = conn.query_row("SELECT * FROM tasks WHERE id = ?1", [id], from_row)?;
    with_topics(conn, task)
}

pub fn create(conn: &Connection, input: &NewTask) -> DbResult<Task> {
    let id = new_id();
    conn.execute(
        "INSERT INTO tasks (id, title, description_html, project_id, parent_task_id, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?6)",
        params![
            id,
            input.title,
            input.description_html.clone().unwrap_or_default(),
            input.project_id,
            input.parent_task_id,
            now()
        ],
    )?;
    for topic_id in input.topic_ids.iter().flatten() {
        add_topic(conn, &id, topic_id)?;
    }
    get(conn, &id)
}

/// Aplica solo los campos presentes. Para deadline y assignee, "" significa borrar (NULL).
pub fn update(conn: &Connection, id: &str, input: &UpdateTask) -> DbResult<Task> {
    let empty_to_null = |v: &String| if v.is_empty() { None } else { Some(v.clone()) };

    if let Some(title) = &input.title {
        conn.execute("UPDATE tasks SET title = ?1, updated_at = ?2 WHERE id = ?3", params![title, now(), id])?;
    }
    if let Some(html) = &input.description_html {
        conn.execute(
            "UPDATE tasks SET description_html = ?1, updated_at = ?2 WHERE id = ?3",
            params![html, now(), id],
        )?;
    }
    if let Some(status) = &input.status {
        conn.execute("UPDATE tasks SET status = ?1, updated_at = ?2 WHERE id = ?3", params![status, now(), id])?;
    }
    if let Some(urgent) = input.urgent {
        conn.execute("UPDATE tasks SET urgent = ?1, updated_at = ?2 WHERE id = ?3", params![urgent, now(), id])?;
    }
    if let Some(deadline) = &input.deadline {
        conn.execute(
            "UPDATE tasks SET deadline = ?1, updated_at = ?2 WHERE id = ?3",
            params![empty_to_null(deadline), now(), id],
        )?;
    }
    if let Some(assignee) = &input.assignee {
        conn.execute(
            "UPDATE tasks SET assignee = ?1, updated_at = ?2 WHERE id = ?3",
            params![empty_to_null(assignee), now(), id],
        )?;
    }
    get(conn, id)
}

pub fn set_project(conn: &Connection, id: &str, project_id: Option<&str>) -> DbResult<Task> {
    conn.execute(
        "UPDATE tasks SET project_id = ?1, updated_at = ?2 WHERE id = ?3",
        params![project_id, now(), id],
    )?;
    get(conn, id)
}

/// Completar también cambia el estado a "completada"; descompletar lo vuelve a "pendiente".
pub fn set_completed(conn: &Connection, id: &str, completed: bool) -> DbResult<Task> {
    if completed {
        conn.execute(
            "UPDATE tasks SET completed_at = ?1, status = 'completada', updated_at = ?1 WHERE id = ?2",
            params![now(), id],
        )?;
    } else {
        conn.execute(
            "UPDATE tasks SET completed_at = NULL, status = 'pendiente', updated_at = ?1 WHERE id = ?2",
            params![now(), id],
        )?;
    }
    get(conn, id)
}

pub fn add_topic(conn: &Connection, task_id: &str, topic_id: &str) -> DbResult<()> {
    conn.execute(
        "INSERT OR IGNORE INTO task_topics (task_id, topic_id) VALUES (?1, ?2)",
        params![task_id, topic_id],
    )?;
    Ok(())
}

pub fn remove_topic(conn: &Connection, task_id: &str, topic_id: &str) -> DbResult<()> {
    conn.execute(
        "DELETE FROM task_topics WHERE task_id = ?1 AND topic_id = ?2",
        params![task_id, topic_id],
    )?;
    Ok(())
}

pub fn soft_delete(conn: &Connection, id: &str) -> DbResult<Task> {
    conn.execute("UPDATE tasks SET deleted_at = ?1, updated_at = ?1 WHERE id = ?2", params![now(), id])?;
    get(conn, id)
}

pub fn restore(conn: &Connection, id: &str) -> DbResult<Task> {
    conn.execute("UPDATE tasks SET deleted_at = NULL, updated_at = ?1 WHERE id = ?2", params![now(), id])?;
    get(conn, id)
}
