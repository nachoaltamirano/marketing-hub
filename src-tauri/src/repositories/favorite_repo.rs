//! Favoritos: pares (entity_type, entity_id) con entity_type = "project" o "task".

use rusqlite::{params, Connection};

use super::{project_repo, task_repo, DbResult};
use crate::db::now;
use crate::models::{Project, Task};

pub fn is_favorite(conn: &Connection, entity_type: &str, entity_id: &str) -> DbResult<bool> {
    let count: i64 = conn.query_row(
        "SELECT COUNT(*) FROM favorites WHERE entity_type = ?1 AND entity_id = ?2",
        params![entity_type, entity_id],
        |r| r.get(0),
    )?;
    Ok(count > 0)
}

/// Agrega o quita de favoritos. Devuelve el estado nuevo (true = quedó como favorito).
pub fn toggle(conn: &Connection, entity_type: &str, entity_id: &str) -> DbResult<bool> {
    if is_favorite(conn, entity_type, entity_id)? {
        conn.execute(
            "DELETE FROM favorites WHERE entity_type = ?1 AND entity_id = ?2",
            params![entity_type, entity_id],
        )?;
        Ok(false)
    } else {
        conn.execute(
            "INSERT INTO favorites (entity_type, entity_id, created_at) VALUES (?1, ?2, ?3)",
            params![entity_type, entity_id, now()],
        )?;
        Ok(true)
    }
}

pub fn list_projects(conn: &Connection) -> DbResult<Vec<Project>> {
    let mut stmt = conn.prepare(
        "SELECT projects.* FROM projects
         INNER JOIN favorites ON favorites.entity_type = 'project' AND favorites.entity_id = projects.id
         WHERE projects.deleted_at IS NULL
         ORDER BY favorites.created_at DESC",
    )?;
    let rows = stmt.query_map([], project_repo::from_row)?;
    rows.collect()
}

pub fn list_tasks(conn: &Connection) -> DbResult<Vec<Task>> {
    let mut stmt = conn.prepare(
        "SELECT tasks.id FROM tasks
         INNER JOIN favorites ON favorites.entity_type = 'task' AND favorites.entity_id = tasks.id
         WHERE tasks.deleted_at IS NULL
         ORDER BY favorites.created_at DESC",
    )?;
    let ids: Vec<String> = stmt.query_map([], |r| r.get(0))?.collect::<Result<_, _>>()?;
    ids.iter().map(|id| task_repo::get(conn, id)).collect()
}
