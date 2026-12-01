//! Notificaciones de Windows para follow-ups vencidos/de hoy y deadlines próximos.
//!
//! Un hilo revisa la base cada CHECK_INTERVAL. Cada follow-up o tarea se notifica como mucho
//! una vez por día (follow_ups.notified_at / tasks.deadline_notified_at guardan la fecha del aviso).
//! El botón "Abrir tarea" de la notificación muestra la ventana y emite "open-task" al frontend.

use std::time::Duration;

use chrono::{Days, Local};
use rusqlite::{params, Connection};
use tauri::{AppHandle, Emitter, Manager};

use crate::db::AppState;
use crate::repositories::settings_repo;

const CHECK_INTERVAL: Duration = Duration::from_secs(60);

struct Pending {
    task_id: String,
    title: String,
    body: String,
}

pub fn start(app: AppHandle) {
    std::thread::spawn(move || loop {
        if let Err(err) = check_and_notify(&app) {
            eprintln!("notificaciones: {err}");
        }
        std::thread::sleep(CHECK_INTERVAL);
    });
}

fn check_and_notify(app: &AppHandle) -> Result<(), String> {
    let state = app.state::<AppState>();
    let pending = {
        let conn = state.db.lock().map_err(|e| e.to_string())?;
        if !settings_repo::notifications_enabled(&conn).map_err(|e| e.to_string())? {
            return Ok(());
        }
        collect_pending(&conn).map_err(|e| e.to_string())?
    };
    for item in pending {
        show_toast(app, item);
    }
    Ok(())
}

/// Busca lo que hay que avisar y lo marca como notificado hoy.
fn collect_pending(conn: &Connection) -> rusqlite::Result<Vec<Pending>> {
    let today = Local::now().date_naive();
    let today_str = today.format("%Y-%m-%d").to_string();
    let tomorrow_str = (today + Days::new(1)).format("%Y-%m-%d").to_string();
    let mut pending = Vec::new();

    // Follow-ups de hoy o vencidos, no completados.
    let mut stmt = conn.prepare(
        "SELECT follow_ups.id, follow_ups.title, follow_ups.date, follow_ups.task_id, tasks.title
         FROM follow_ups
         INNER JOIN tasks ON tasks.id = follow_ups.task_id
         WHERE follow_ups.completed = 0
           AND follow_ups.date <= ?1
           AND (follow_ups.notified_at IS NULL OR follow_ups.notified_at < ?1)",
    )?;
    let follow_ups: Vec<(String, String, String, String, String)> = stmt
        .query_map([&today_str], |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?, r.get(3)?, r.get(4)?)))?
        .collect::<Result<_, _>>()?;
    for (id, title, date, task_id, task_title) in follow_ups {
        conn.execute("UPDATE follow_ups SET notified_at = ?1 WHERE id = ?2", params![today_str, id])?;
        let heading = if date < today_str { "Follow-up vencido" } else { "Follow-up" };
        pending.push(Pending { task_id, title: heading.into(), body: format!("{title} — {task_title}") });
    }

    // Tareas con deadline hasta mañana inclusive, no completadas ni borradas.
    let mut stmt = conn.prepare(
        "SELECT id, title FROM tasks
         WHERE deleted_at IS NULL AND completed_at IS NULL
           AND deadline IS NOT NULL AND deadline <= ?1
           AND (deadline_notified_at IS NULL OR deadline_notified_at < ?2)",
    )?;
    let tasks: Vec<(String, String)> = stmt
        .query_map(params![tomorrow_str, today_str], |r| Ok((r.get(0)?, r.get(1)?)))?
        .collect::<Result<_, _>>()?;
    for (id, title) in tasks {
        conn.execute("UPDATE tasks SET deadline_notified_at = ?1 WHERE id = ?2", params![today_str, id])?;
        pending.push(Pending { task_id: id, title: "Vence pronto".into(), body: title });
    }

    Ok(pending)
}

/// Muestra la ventana principal y navega a la tarea.
pub fn open_task(app: &AppHandle, task_id: &str) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.show();
        let _ = window.unminimize();
        let _ = window.set_focus();
        let _ = window.emit("open-task", task_id);
    }
}

#[cfg(windows)]
fn show_toast(app: &AppHandle, item: Pending) {
    use tauri_winrt_notification::Toast;

    // Instalada, Windows reconoce la app por su identificador (lo registra el instalador).
    // En desarrollo no está registrada, así que se usa el id de PowerShell para que el aviso aparezca.
    let app_id = if cfg!(debug_assertions) {
        Toast::POWERSHELL_APP_ID.to_string()
    } else {
        app.config().identifier.clone()
    };

    let handle = app.clone();
    let task_id = item.task_id.clone();
    let result = Toast::new(&app_id)
        .title(&item.title)
        .text1(&item.body)
        .add_button("Abrir tarea", "open-task")
        .on_activated(move |_action| {
            open_task(&handle, &task_id);
            Ok(())
        })
        .show();
    if let Err(err) = result {
        eprintln!("no se pudo mostrar la notificación: {err}");
    }
}

#[cfg(not(windows))]
fn show_toast(_app: &AppHandle, _item: Pending) {}
