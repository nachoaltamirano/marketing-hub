use rusqlite::{params, Connection, OptionalExtension, Row};

use super::DbResult;
use crate::db::{new_id, now};
use crate::models::{NewTopic, Topic};

fn from_row(row: &Row) -> rusqlite::Result<Topic> {
    Ok(Topic {
        id: row.get("id")?,
        name: row.get("name")?,
        archived_at: row.get("archived_at")?,
        created_at: row.get("created_at")?,
        updated_at: row.get("updated_at")?,
    })
}

/// Temas activos, por nombre.
pub fn list_active(conn: &Connection) -> DbResult<Vec<Topic>> {
    let mut stmt = conn.prepare("SELECT * FROM topics WHERE archived_at IS NULL ORDER BY name ASC")?;
    let rows = stmt.query_map([], from_row)?;
    rows.collect()
}

pub fn list_archived(conn: &Connection) -> DbResult<Vec<Topic>> {
    let mut stmt = conn.prepare("SELECT * FROM topics WHERE archived_at IS NOT NULL ORDER BY archived_at DESC")?;
    let rows = stmt.query_map([], from_row)?;
    rows.collect()
}

pub fn find_by_name(conn: &Connection, name: &str) -> DbResult<Option<Topic>> {
    conn.query_row("SELECT * FROM topics WHERE name = ?1", [name], from_row)
        .optional()
}

pub fn get(conn: &Connection, id: &str) -> DbResult<Topic> {
    conn.query_row("SELECT * FROM topics WHERE id = ?1", [id], from_row)
}

/// El nombre es UNIQUE: si ya existe, SQLite devuelve el error de la restricción.
pub fn create(conn: &Connection, input: &NewTopic) -> DbResult<Topic> {
    let id = new_id();
    conn.execute(
        "INSERT INTO topics (id, name, created_at, updated_at) VALUES (?1, ?2, ?3, ?3)",
        params![id, input.name, now()],
    )?;
    get(conn, &id)
}

pub fn archive(conn: &Connection, id: &str) -> DbResult<Topic> {
    conn.execute(
        "UPDATE topics SET archived_at = ?1, updated_at = ?1 WHERE id = ?2",
        params![now(), id],
    )?;
    get(conn, id)
}

pub fn restore(conn: &Connection, id: &str) -> DbResult<Topic> {
    conn.execute(
        "UPDATE topics SET archived_at = NULL, updated_at = ?1 WHERE id = ?2",
        params![now(), id],
    )?;
    get(conn, id)
}
