use rusqlite::{params, Connection, Row};

use super::DbResult;
use crate::db::{new_id, now};
use crate::models::{NewProject, Project};

pub fn from_row(row: &Row) -> rusqlite::Result<Project> {
    Ok(Project {
        id: row.get("id")?,
        name: row.get("name")?,
        description: row.get("description")?,
        start_date: row.get("start_date")?,
        deadline: row.get("deadline")?,
        notes: row.get("notes")?,
        created_at: row.get("created_at")?,
        updated_at: row.get("updated_at")?,
        archived_at: row.get("archived_at")?,
    })
}

/// Proyectos activos (ni archivados ni borrados), los más nuevos primero.
pub fn list_active(conn: &Connection) -> DbResult<Vec<Project>> {
    let mut stmt = conn.prepare(
        "SELECT * FROM projects
         WHERE deleted_at IS NULL AND archived_at IS NULL
         ORDER BY created_at DESC",
    )?;
    let rows = stmt.query_map([], from_row)?;
    rows.collect()
}

pub fn list_archived(conn: &Connection) -> DbResult<Vec<Project>> {
    let mut stmt = conn.prepare(
        "SELECT * FROM projects
         WHERE deleted_at IS NULL AND archived_at IS NOT NULL
         ORDER BY archived_at DESC",
    )?;
    let rows = stmt.query_map([], from_row)?;
    rows.collect()
}

pub fn get(conn: &Connection, id: &str) -> DbResult<Project> {
    conn.query_row("SELECT * FROM projects WHERE id = ?1", [id], from_row)
}

pub fn create(conn: &Connection, input: &NewProject) -> DbResult<Project> {
    let id = new_id();
    let ts = now();
    conn.execute(
        "INSERT INTO projects (id, name, description, deadline, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?5)",
        params![id, input.name, input.description, input.deadline, ts],
    )?;
    get(conn, &id)
}

pub fn archive(conn: &Connection, id: &str) -> DbResult<Project> {
    conn.execute(
        "UPDATE projects SET archived_at = ?1, updated_at = ?1 WHERE id = ?2",
        params![now(), id],
    )?;
    get(conn, id)
}

pub fn restore(conn: &Connection, id: &str) -> DbResult<Project> {
    conn.execute(
        "UPDATE projects SET archived_at = NULL, updated_at = ?1 WHERE id = ?2",
        params![now(), id],
    )?;
    get(conn, id)
}
