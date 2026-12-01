//! Importación de un backup .xlsx exportado por la app.
//!
//! Modos:
//!  - "merge": inserta lo nuevo y actualiza lo que ya existe (por Id).
//!  - "replace": borra todo y carga el archivo.

use std::collections::HashMap;
use std::path::Path;

use calamine::{open_workbook, Data, Reader, Xlsx};
use rusqlite::{params, Connection};

use crate::models::ImportSummary;

/// Tablas que se vacían en modo "replace" (los favoritos y ajustes se conservan).
const TABLES_TO_CLEAR: [&str; 7] =
    ["projects", "topics", "tasks", "task_topics", "follow_ups", "resource_groups", "resources"];

/// Filas de una hoja, accesibles por nombre de columna.
struct Sheet {
    name: &'static str,
    columns: HashMap<String, usize>,
    rows: Vec<Vec<Data>>,
}

impl Sheet {
    fn load(workbook: &mut Xlsx<std::io::BufReader<std::fs::File>>, name: &'static str) -> Result<Self, String> {
        let Ok(range) = workbook.worksheet_range(name) else {
            // Hoja inexistente: se toma como vacía.
            return Ok(Self { name, columns: HashMap::new(), rows: Vec::new() });
        };
        let mut rows = range.rows().map(|r| r.to_vec());
        let columns = rows
            .next()
            .unwrap_or_default()
            .iter()
            .enumerate()
            .map(|(i, cell)| (cell.to_string().trim().to_string(), i))
            .collect();
        Ok(Self { name, columns, rows: rows.collect() })
    }

    fn text(&self, row: &[Data], column: &str) -> Option<String> {
        let cell = row.get(*self.columns.get(column)?)?;
        match cell {
            Data::Empty => None,
            Data::String(s) if s.is_empty() => None,
            Data::Float(f) if f.fract() == 0.0 => Some((*f as i64).to_string()),
            other => Some(other.to_string()),
        }
    }

    fn required_id(&self, row: &[Data], column: &str) -> Result<String, String> {
        self.text(row, column).ok_or_else(|| format!("{}: fila sin {}", self.name, column))
    }

    fn bool(&self, row: &[Data], column: &str) -> bool {
        let cell = self.columns.get(column).and_then(|i| row.get(*i));
        match cell {
            Some(Data::Bool(b)) => *b,
            Some(Data::Int(n)) => *n != 0,
            Some(Data::Float(f)) => *f != 0.0,
            Some(Data::String(s)) => matches!(s.trim().to_lowercase().as_str(), "true" | "1" | "verdadero"),
            _ => false,
        }
    }

    fn int(&self, row: &[Data], column: &str) -> i64 {
        self.text(row, column).and_then(|v| v.parse().ok()).unwrap_or(0)
    }
}

pub fn import_from(conn: &mut Connection, path: &Path, replace: bool) -> Result<ImportSummary, String> {
    let mut workbook: Xlsx<_> = open_workbook(path).map_err(|e: calamine::XlsxError| e.to_string())?;
    let sheets = [
        "Projects", "Topics", "Tasks", "TaskTopics", "FollowUps", "ResourceGroups", "Resources",
    ]
    .map(|name| Sheet::load(&mut workbook, name));
    let [projects, topics, tasks, task_topics, follow_ups, groups, resources] = sheets;
    let (projects, topics, tasks, task_topics, follow_ups, groups, resources) =
        (projects?, topics?, tasks?, task_topics?, follow_ups?, groups?, resources?);

    // Sin claves foráneas mientras se carga: las filas pueden venir en cualquier orden
    // (ej: una subtarea antes que su tarea padre). PRAGMA no funciona dentro de una transacción.
    conn.execute_batch("PRAGMA foreign_keys = OFF").map_err(|e| e.to_string())?;
    let result = (|| {
        let tx = conn.transaction().map_err(|e| e.to_string())?;
        if replace {
            for table in TABLES_TO_CLEAR {
                tx.execute(&format!("DELETE FROM {table}"), []).map_err(|e| e.to_string())?;
            }
        }
        let summary = ImportSummary {
            projects: import_projects(&tx, &projects)?,
            topics: import_topics(&tx, &topics)?,
            tasks: import_tasks(&tx, &tasks)?,
            follow_ups: 0,
        };
        import_task_topics(&tx, &task_topics)?;
        let summary = ImportSummary { follow_ups: import_follow_ups(&tx, &follow_ups)?, ..summary };
        import_resource_groups(&tx, &groups)?;
        import_resources(&tx, &resources)?;
        tx.commit().map_err(|e| e.to_string())?;
        Ok(summary)
    })();
    conn.execute_batch("PRAGMA foreign_keys = ON").map_err(|e| e.to_string())?;
    result
}

fn import_projects(conn: &Connection, sheet: &Sheet) -> Result<usize, String> {
    for row in &sheet.rows {
        conn.execute(
            "INSERT INTO projects (id, name, description, start_date, deadline, notes, created_at, updated_at, archived_at, deleted_at)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)
                 ON CONFLICT(id) DO UPDATE SET name=excluded.name, description=excluded.description,
                    start_date=excluded.start_date, deadline=excluded.deadline, notes=excluded.notes,
                    updated_at=excluded.updated_at, archived_at=excluded.archived_at, deleted_at=excluded.deleted_at",
            params![
                sheet.required_id(row, "Id")?,
                sheet.text(row, "Name").unwrap_or_default(),
                sheet.text(row, "Description"),
                sheet.text(row, "StartDate"),
                sheet.text(row, "Deadline"),
                sheet.text(row, "Notes"),
                sheet.text(row, "CreatedAt").unwrap_or_else(crate::db::now),
                sheet.text(row, "UpdatedAt").unwrap_or_else(crate::db::now),
                sheet.text(row, "ArchivedAt"),
                sheet.text(row, "DeletedAt"),
            ],
        )
        .map_err(|e| e.to_string())?;
    }
    Ok(sheet.rows.len())
}

fn import_topics(conn: &Connection, sheet: &Sheet) -> Result<usize, String> {
    for row in &sheet.rows {
        conn.execute(
            "INSERT INTO topics (id, name, archived_at, created_at, updated_at)
                 VALUES (?1, ?2, ?3, ?4, ?5)
                 ON CONFLICT(id) DO UPDATE SET name=excluded.name, archived_at=excluded.archived_at, updated_at=excluded.updated_at",
            params![
                sheet.required_id(row, "Id")?,
                sheet.text(row, "Name").unwrap_or_default(),
                sheet.text(row, "ArchivedAt"),
                sheet.text(row, "CreatedAt").unwrap_or_else(crate::db::now),
                sheet.text(row, "UpdatedAt").unwrap_or_else(crate::db::now),
            ],
        )
        .map_err(|e| e.to_string())?;
    }
    Ok(sheet.rows.len())
}

fn import_tasks(conn: &Connection, sheet: &Sheet) -> Result<usize, String> {
    for row in &sheet.rows {
        conn.execute(
            "INSERT INTO tasks (id, title, description_html, project_id, parent_task_id, status, urgent,
                    start_date, deadline, assignee, order_in_parent, created_at, updated_at, completed_at, archived_at, deleted_at)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16)
                 ON CONFLICT(id) DO UPDATE SET title=excluded.title, description_html=excluded.description_html,
                    project_id=excluded.project_id, parent_task_id=excluded.parent_task_id, status=excluded.status,
                    urgent=excluded.urgent, start_date=excluded.start_date, deadline=excluded.deadline,
                    assignee=excluded.assignee, order_in_parent=excluded.order_in_parent, updated_at=excluded.updated_at,
                    completed_at=excluded.completed_at, archived_at=excluded.archived_at, deleted_at=excluded.deleted_at",
            params![
                sheet.required_id(row, "Id")?,
                sheet.text(row, "Title").unwrap_or_default(),
                sheet.text(row, "DescriptionHtml").unwrap_or_default(),
                sheet.text(row, "ProjectId"),
                sheet.text(row, "ParentTaskId"),
                sheet.text(row, "Status").unwrap_or_else(|| "pendiente".into()),
                sheet.bool(row, "Urgent"),
                sheet.text(row, "StartDate"),
                sheet.text(row, "Deadline"),
                sheet.text(row, "Assignee"),
                sheet.int(row, "OrderInParent"),
                sheet.text(row, "CreatedAt").unwrap_or_else(crate::db::now),
                sheet.text(row, "UpdatedAt").unwrap_or_else(crate::db::now),
                sheet.text(row, "CompletedAt"),
                sheet.text(row, "ArchivedAt"),
                sheet.text(row, "DeletedAt"),
            ],
        )
        .map_err(|e| e.to_string())?;
    }
    Ok(sheet.rows.len())
}

fn import_task_topics(conn: &Connection, sheet: &Sheet) -> Result<(), String> {
    for row in &sheet.rows {
        conn.execute(
            "INSERT OR IGNORE INTO task_topics (task_id, topic_id) VALUES (?1, ?2)",
            params![sheet.required_id(row, "TaskId")?, sheet.required_id(row, "TopicId")?],
        )
        .map_err(|e| e.to_string())?;
    }
    Ok(())
}

fn import_follow_ups(conn: &Connection, sheet: &Sheet) -> Result<usize, String> {
    for row in &sheet.rows {
        conn.execute(
            "INSERT INTO follow_ups (id, task_id, title, date, completed, completed_at, created_at, updated_at)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)
                 ON CONFLICT(id) DO UPDATE SET title=excluded.title, date=excluded.date, completed=excluded.completed,
                    completed_at=excluded.completed_at, updated_at=excluded.updated_at",
            params![
                sheet.required_id(row, "Id")?,
                sheet.text(row, "TaskId").unwrap_or_default(),
                sheet.text(row, "Title").unwrap_or_default(),
                sheet.text(row, "Date").unwrap_or_default(),
                sheet.bool(row, "Completed"),
                sheet.text(row, "CompletedAt"),
                sheet.text(row, "CreatedAt").unwrap_or_else(crate::db::now),
                sheet.text(row, "UpdatedAt").unwrap_or_else(crate::db::now),
            ],
        )
        .map_err(|e| e.to_string())?;
    }
    Ok(sheet.rows.len())
}

fn import_resource_groups(conn: &Connection, sheet: &Sheet) -> Result<(), String> {
    for row in &sheet.rows {
        conn.execute(
            "INSERT INTO resource_groups (id, name, created_at, updated_at)
                 VALUES (?1, ?2, ?3, ?4)
                 ON CONFLICT(id) DO UPDATE SET name=excluded.name, updated_at=excluded.updated_at",
            params![
                sheet.required_id(row, "Id")?,
                sheet.text(row, "Name").unwrap_or_default(),
                sheet.text(row, "CreatedAt").unwrap_or_else(crate::db::now),
                sheet.text(row, "UpdatedAt").unwrap_or_else(crate::db::now),
            ],
        )
        .map_err(|e| e.to_string())?;
    }
    Ok(())
}

fn import_resources(conn: &Connection, sheet: &Sheet) -> Result<(), String> {
    for row in &sheet.rows {
        conn.execute(
            "INSERT INTO resources (id, group_id, title, url, created_at, updated_at)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6)
                 ON CONFLICT(id) DO UPDATE SET title=excluded.title, url=excluded.url, updated_at=excluded.updated_at",
            params![
                sheet.required_id(row, "Id")?,
                sheet.text(row, "GroupId").unwrap_or_default(),
                sheet.text(row, "Title").unwrap_or_default(),
                sheet.text(row, "Url").unwrap_or_default(),
                sheet.text(row, "CreatedAt").unwrap_or_else(crate::db::now),
                sheet.text(row, "UpdatedAt").unwrap_or_else(crate::db::now),
            ],
        )
        .map_err(|e| e.to_string())?;
    }
    Ok(())
}
