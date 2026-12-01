//! Recursos: links agrupados (ej: "Brand guidelines" → varios links).

use rusqlite::{params, Connection, Row};

use super::DbResult;
use crate::db::{new_id, now};
use crate::models::{NewResource, Resource, ResourceGroup};

fn group_from_row(row: &Row) -> rusqlite::Result<ResourceGroup> {
    Ok(ResourceGroup {
        id: row.get("id")?,
        name: row.get("name")?,
        created_at: row.get("created_at")?,
        updated_at: row.get("updated_at")?,
    })
}

fn resource_from_row(row: &Row) -> rusqlite::Result<Resource> {
    Ok(Resource {
        id: row.get("id")?,
        group_id: row.get("group_id")?,
        title: row.get("title")?,
        url: row.get("url")?,
        created_at: row.get("created_at")?,
        updated_at: row.get("updated_at")?,
    })
}

pub fn list_groups(conn: &Connection) -> DbResult<Vec<ResourceGroup>> {
    let mut stmt = conn.prepare("SELECT * FROM resource_groups ORDER BY name ASC")?;
    let rows = stmt.query_map([], group_from_row)?;
    rows.collect()
}

pub fn get_group(conn: &Connection, id: &str) -> DbResult<ResourceGroup> {
    conn.query_row("SELECT * FROM resource_groups WHERE id = ?1", [id], group_from_row)
}

pub fn create_group(conn: &Connection, name: &str) -> DbResult<ResourceGroup> {
    let id = new_id();
    conn.execute(
        "INSERT INTO resource_groups (id, name, created_at, updated_at) VALUES (?1, ?2, ?3, ?3)",
        params![id, name, now()],
    )?;
    get_group(conn, &id)
}

pub fn rename_group(conn: &Connection, id: &str, name: &str) -> DbResult<ResourceGroup> {
    conn.execute(
        "UPDATE resource_groups SET name = ?1, updated_at = ?2 WHERE id = ?3",
        params![name, now(), id],
    )?;
    get_group(conn, id)
}

/// Borra el grupo; sus links se borran en cascada (ON DELETE CASCADE).
pub fn delete_group(conn: &Connection, id: &str) -> DbResult<()> {
    conn.execute("DELETE FROM resource_groups WHERE id = ?1", [id])?;
    Ok(())
}

pub fn list_resources(conn: &Connection) -> DbResult<Vec<Resource>> {
    let mut stmt = conn.prepare("SELECT * FROM resources ORDER BY created_at ASC")?;
    let rows = stmt.query_map([], resource_from_row)?;
    rows.collect()
}

pub fn get_resource(conn: &Connection, id: &str) -> DbResult<Resource> {
    conn.query_row("SELECT * FROM resources WHERE id = ?1", [id], resource_from_row)
}

pub fn create_resource(conn: &Connection, input: &NewResource) -> DbResult<Resource> {
    let id = new_id();
    conn.execute(
        "INSERT INTO resources (id, group_id, title, url, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?5)",
        params![id, input.group_id, input.title, input.url, now()],
    )?;
    get_resource(conn, &id)
}

pub fn delete_resource(conn: &Connection, id: &str) -> DbResult<()> {
    conn.execute("DELETE FROM resources WHERE id = ?1", [id])?;
    Ok(())
}
