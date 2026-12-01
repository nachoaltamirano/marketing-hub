use std::path::Path;

use rusqlite::types::Value;
use rusqlite::Connection;
use rust_xlsxwriter::{Format, Workbook, Worksheet};

use super::{BOOL_COLUMNS, SCHEMA_VERSION, SHEETS};
use crate::db::now;

/// Escribe toda la base en un .xlsx (una hoja por tabla).
pub fn export_to(conn: &Connection, path: &Path) -> Result<(), String> {
    let mut workbook = Workbook::new();
    let bold = Format::new().set_bold();

    let meta = workbook.add_worksheet();
    meta.set_name("Meta").map_err(|e| e.to_string())?;
    meta.write_string_with_format(0, 0, "SchemaVersion", &bold).map_err(|e| e.to_string())?;
    meta.write_string_with_format(0, 1, "ExportedAt", &bold).map_err(|e| e.to_string())?;
    meta.write_number(1, 0, SCHEMA_VERSION as f64).map_err(|e| e.to_string())?;
    meta.write_string(1, 1, now()).map_err(|e| e.to_string())?;

    for sheet in SHEETS {
        let ws = workbook.add_worksheet();
        ws.set_name(sheet.name).map_err(|e| e.to_string())?;
        for (col, header) in sheet.headers.iter().enumerate() {
            ws.write_string_with_format(0, col as u16, *header, &bold).map_err(|e| e.to_string())?;
        }

        let mut stmt = conn.prepare(sheet.select).map_err(|e| e.to_string())?;
        let col_count = sheet.headers.len();
        let rows = stmt
            .query_map([], |row| (0..col_count).map(|i| row.get::<_, Value>(i)).collect::<Result<Vec<_>, _>>())
            .map_err(|e| e.to_string())?;

        for (r, row) in rows.enumerate() {
            let row = row.map_err(|e| e.to_string())?;
            for (c, value) in row.into_iter().enumerate() {
                write_cell(ws, r as u32 + 1, c as u16, sheet.headers[c], value)?;
            }
        }
    }

    workbook.save(path).map_err(|e| e.to_string())
}

fn write_cell(ws: &mut Worksheet, row: u32, col: u16, header: &str, value: Value) -> Result<(), String> {
    let result = match value {
        Value::Null => return Ok(()),
        Value::Integer(n) if BOOL_COLUMNS.contains(&header) => ws.write_boolean(row, col, n != 0),
        Value::Integer(n) => ws.write_number(row, col, n as f64),
        Value::Real(f) => ws.write_number(row, col, f),
        Value::Text(s) => ws.write_string(row, col, s),
        Value::Blob(_) => return Ok(()),
    };
    result.map(|_| ()).map_err(|e| e.to_string())
}
