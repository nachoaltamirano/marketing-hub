//! Backups locales de la base (copias .sqlite3 en la carpeta backups).
//!
//! - "daily": uno por día, se crea al abrir la app. Se conservan los últimos N (setting backup_retention).
//! - "pre-import": se crea antes de cada importación de Excel. No se borra automáticamente.
//!
//! Nombre de archivo: <label>_<AAAAMMDD-HHMMSS>.sqlite3

use std::path::Path;

use chrono::{DateTime, Local, Utc};
use rusqlite::Connection;

use crate::models::BackupInfo;

const EXTENSION: &str = "sqlite3";

/// Copia consistente de la base a backups/<label>_<fecha>.sqlite3 (usa VACUUM INTO).
pub fn create(conn: &Connection, db_file: &Path, backups_dir: &Path, label: &str) -> Result<(), String> {
    if !db_file.exists() {
        return Err("no hay base de datos existente para respaldar".into());
    }
    let stamp = Local::now().format("%Y%m%d-%H%M%S");
    let target = backups_dir.join(format!("{label}_{stamp}.{EXTENSION}"));
    conn.execute("VACUUM INTO ?1", [target.to_string_lossy()])
        .map_err(|e| e.to_string())?;
    Ok(())
}

/// Crea el backup diario si todavía no hay uno de hoy, y borra los que exceden la retención.
pub fn run_daily(conn: &Connection, db_file: &Path, backups_dir: &Path, retention: u32) -> Result<(), String> {
    let today_prefix = format!("daily_{}", Local::now().format("%Y%m%d"));
    let already_done = list_files(backups_dir)?
        .iter()
        .any(|name| name.starts_with(&today_prefix));
    if !already_done {
        create(conn, db_file, backups_dir, "daily")?;
    }
    prune_daily(backups_dir, retention)
}

/// Deja solo los `retention` backups diarios más recientes.
pub fn prune_daily(backups_dir: &Path, retention: u32) -> Result<(), String> {
    let mut daily: Vec<String> = list_files(backups_dir)?
        .into_iter()
        .filter(|name| name.starts_with("daily_"))
        .collect();
    // El nombre lleva la fecha, así que el orden alfabético es el cronológico.
    daily.sort_by(|a, b| b.cmp(a));
    for name in daily.iter().skip(retention.max(1) as usize) {
        let _ = std::fs::remove_file(backups_dir.join(name));
    }
    Ok(())
}

/// Lista los backups, los más nuevos primero.
pub fn list(backups_dir: &Path) -> Result<Vec<BackupInfo>, String> {
    let mut backups = Vec::new();
    for filename in list_files(backups_dir)? {
        let modified = std::fs::metadata(backups_dir.join(&filename))
            .and_then(|m| m.modified())
            .map_err(|e| e.to_string())?;
        let label = filename.split('_').next().unwrap_or_default().to_string();
        backups.push(BackupInfo {
            filename,
            label,
            created_at: DateTime::<Utc>::from(modified).to_rfc3339(),
        });
    }
    backups.sort_by(|a, b| b.created_at.cmp(&a.created_at));
    Ok(backups)
}

fn list_files(backups_dir: &Path) -> Result<Vec<String>, String> {
    let entries = std::fs::read_dir(backups_dir).map_err(|e| e.to_string())?;
    Ok(entries
        .filter_map(Result::ok)
        .map(|e| e.file_name().to_string_lossy().to_string())
        .filter(|name| name.ends_with(&format!(".{EXTENSION}")))
        .collect())
}
