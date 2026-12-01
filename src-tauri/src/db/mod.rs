//! Ubicación de los datos y apertura de la base SQLite.
//!
//! Todo vive en la carpeta de datos de la app (%APPDATA%\com.saucony.marketinghub):
//!   db\app.sqlite3   base principal
//!   backups\         backups diarios y previos a importar (.sqlite3)
//!   attachments\     reservado para adjuntos
//!   logs\            reservado para logs

pub mod migrations;

use std::path::{Path, PathBuf};
use std::sync::Mutex;

use rusqlite::Connection;

pub struct AppPaths {
    pub db_file: PathBuf,
    pub backups_dir: PathBuf,
}

impl AppPaths {
    pub fn new(data_dir: &Path) -> std::io::Result<Self> {
        let db_dir = data_dir.join("db");
        let backups_dir = data_dir.join("backups");
        for dir in [&db_dir, &backups_dir, &data_dir.join("attachments"), &data_dir.join("logs")] {
            std::fs::create_dir_all(dir)?;
        }
        Ok(Self {
            db_file: db_dir.join("app.sqlite3"),
            backups_dir,
        })
    }
}

/// Estado compartido por todos los comandos.
pub struct AppState {
    pub db: Mutex<Connection>,
    pub paths: AppPaths,
}

/// Abre (o crea) la base, activa WAL y claves foráneas, y aplica las migraciones pendientes.
pub fn open(db_file: &Path) -> Result<Connection, String> {
    let mut conn = Connection::open(db_file).map_err(|e| e.to_string())?;
    conn.pragma_update(None, "journal_mode", "WAL").map_err(|e| e.to_string())?;
    conn.pragma_update(None, "foreign_keys", "ON").map_err(|e| e.to_string())?;
    migrations::run(&mut conn)?;
    Ok(conn)
}

/// Fecha y hora actual en UTC, formato RFC 3339. Es el formato de todos los *_at de la base.
pub fn now() -> String {
    chrono::Utc::now().to_rfc3339()
}

/// Id nuevo: UUID v7 (ordenable por fecha de creación).
pub fn new_id() -> String {
    uuid::Uuid::now_v7().to_string()
}
