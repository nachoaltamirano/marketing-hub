//! Ajustes clave/valor (tabla settings).
//! Claves en uso: workspace_initialized, notifications_enabled, backup_retention.

use rusqlite::{params, Connection, OptionalExtension};

use super::DbResult;

pub fn get(conn: &Connection, key: &str) -> DbResult<Option<String>> {
    conn.query_row("SELECT value FROM settings WHERE key = ?1", [key], |r| r.get::<_, Option<String>>(0))
        .optional()
        .map(Option::flatten)
}

pub fn set(conn: &Connection, key: &str, value: &str) -> DbResult<()> {
    conn.execute(
        "INSERT INTO settings (key, value) VALUES (?1, ?2)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value",
        params![key, value],
    )?;
    Ok(())
}

pub fn is_workspace_initialized(conn: &Connection) -> DbResult<bool> {
    let value = conn
        .query_row("SELECT value FROM settings WHERE key = 'workspace_initialized'", [], |r| {
            r.get::<_, Option<String>>(0)
        })
        .optional()?
        .flatten();
    Ok(value.as_deref().unwrap_or("false") == "true")
}

pub fn mark_workspace_initialized(conn: &Connection) -> DbResult<()> {
    conn.execute(
        "INSERT INTO settings (key, value) VALUES ('workspace_initialized', 'true')
         ON CONFLICT(key) DO UPDATE SET value = 'true'",
        [],
    )?;
    Ok(())
}

/// Por defecto las notificaciones están activadas.
pub fn notifications_enabled(conn: &Connection) -> DbResult<bool> {
    Ok(get(conn, "notifications_enabled")?.as_deref().unwrap_or("true") == "true")
}

pub const DEFAULT_BACKUP_RETENTION: u32 = 14;

pub fn backup_retention(conn: &Connection) -> DbResult<u32> {
    Ok(get(conn, "backup_retention")?
        .and_then(|v| v.parse().ok())
        .unwrap_or(DEFAULT_BACKUP_RETENTION))
}
