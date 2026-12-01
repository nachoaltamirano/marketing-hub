use rusqlite::{params, Connection, Row};

use super::DbResult;
use crate::db::{new_id, now};
use crate::models::{FollowUp, NewFollowUp};

/// Todas las consultas de follow-ups traen además el título de su tarea.
const BASE_SELECT: &str = "SELECT follow_ups.*, tasks.title AS task_title
     FROM follow_ups INNER JOIN tasks ON tasks.id = follow_ups.task_id";

fn from_row(row: &Row) -> rusqlite::Result<FollowUp> {
    Ok(FollowUp {
        id: row.get("id")?,
        task_id: row.get("task_id")?,
        task_title: row.get("task_title")?,
        title: row.get("title")?,
        date: row.get("date")?,
        completed: row.get::<_, i64>("completed")? != 0,
        completed_at: row.get("completed_at")?,
        created_at: row.get("created_at")?,
        updated_at: row.get("updated_at")?,
    })
}

pub fn list_all(conn: &Connection) -> DbResult<Vec<FollowUp>> {
    let mut stmt = conn.prepare(&format!("{BASE_SELECT} ORDER BY follow_ups.date ASC"))?;
    let rows = stmt.query_map([], from_row)?;
    rows.collect()
}

pub fn list_by_task(conn: &Connection, task_id: &str) -> DbResult<Vec<FollowUp>> {
    let mut stmt =
        conn.prepare(&format!("{BASE_SELECT} WHERE follow_ups.task_id = ?1 ORDER BY follow_ups.date ASC"))?;
    let rows = stmt.query_map([task_id], from_row)?;
    rows.collect()
}

pub fn get(conn: &Connection, id: &str) -> DbResult<FollowUp> {
    conn.query_row(&format!("{BASE_SELECT} WHERE follow_ups.id = ?1"), [id], from_row)
}

pub fn create(conn: &Connection, input: &NewFollowUp) -> DbResult<FollowUp> {
    let id = new_id();
    conn.execute(
        "INSERT INTO follow_ups (id, task_id, title, date, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?5)",
        params![id, input.task_id, input.title, input.date, now()],
    )?;
    get(conn, &id)
}

pub fn set_completed(conn: &Connection, id: &str, completed: bool) -> DbResult<FollowUp> {
    if completed {
        conn.execute(
            "UPDATE follow_ups SET completed = 1, completed_at = ?1, updated_at = ?1 WHERE id = ?2",
            params![now(), id],
        )?;
    } else {
        conn.execute(
            "UPDATE follow_ups SET completed = 0, completed_at = NULL, updated_at = ?1 WHERE id = ?2",
            params![now(), id],
        )?;
    }
    get(conn, id)
}

/// Id de la tarea a la que pertenece un follow-up (lo usa la búsqueda).
pub fn task_id_of(conn: &Connection, id: &str) -> DbResult<String> {
    conn.query_row("SELECT task_id FROM follow_ups WHERE id = ?1", [id], |r| r.get(0))
}
