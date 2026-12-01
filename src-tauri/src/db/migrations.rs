//! Migraciones de la base con refinery.
//!
//! Los archivos están en src-tauri/migrations (V1__..., V2__..., etc.) y se embeben en el binario.
//! REGLAS:
//!  - Nunca modificar una migración ya publicada: refinery guarda un checksum de cada una
//!    y, si no coincide, la app no abre la base existente.
//!  - Para cambiar el esquema, agregar un archivo nuevo (V6__descripcion.sql) que solo
//!    agregue columnas/tablas/índices.

use rusqlite::Connection;

mod embedded {
    use refinery::embed_migrations;
    embed_migrations!("migrations");
}

pub fn run(conn: &mut Connection) -> Result<(), String> {
    embedded::migrations::runner()
        .run(conn)
        .map(|_| ())
        .map_err(|e| e.to_string())
}
