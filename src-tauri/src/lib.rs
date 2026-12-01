//! Punto de entrada de la app: abre la base, hace el backup diario, arma la bandeja,
//! arranca las notificaciones y registra los comandos.

mod backup;
mod commands;
mod db;
mod excel;
mod models;
mod notifications;
mod repositories;
mod sample_data;
mod tray;

use std::sync::Mutex;

use tauri::{Manager, WindowEvent};

use db::{AppPaths, AppState};
use repositories::settings_repo;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .setup(|app| {
            let data_dir = app.path().app_data_dir()?;
            let paths = AppPaths::new(&data_dir)?;
            let conn = db::open(&paths.db_file).map_err(|e| format!("no se pudo abrir la base de datos: {e}"))?;

            let retention = settings_repo::backup_retention(&conn).unwrap_or(settings_repo::DEFAULT_BACKUP_RETENTION);
            if let Err(e) = backup::run_daily(&conn, &paths.db_file, &paths.backups_dir, retention) {
                eprintln!("backup diario: {e}");
            }

            app.manage(AppState { db: Mutex::new(conn), paths });
            tray::setup(app.handle())?;
            notifications::start(app.handle().clone());
            Ok(())
        })
        // Cerrar la ventana solo la oculta: la app queda en la bandeja para seguir avisando.
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                api.prevent_close();
                let _ = window.hide();
            }
        })
        .invoke_handler(tauri::generate_handler![
            commands::is_workspace_initialized,
            commands::initialize_workspace,
            commands::list_projects,
            commands::create_project,
            commands::get_project,
            commands::archive_project,
            commands::restore_project,
            commands::list_archived_projects,
            commands::list_topics,
            commands::create_topic,
            commands::get_topic,
            commands::archive_topic,
            commands::restore_topic,
            commands::list_archived_topics,
            commands::list_tasks,
            commands::create_task,
            commands::get_task,
            commands::update_task,
            commands::set_task_completed,
            commands::set_task_project,
            commands::add_task_topic,
            commands::remove_task_topic,
            commands::list_tasks_by_project,
            commands::list_subtasks,
            commands::list_tasks_by_topic,
            commands::delete_task,
            commands::restore_task,
            commands::list_deleted_tasks,
            commands::list_follow_ups,
            commands::list_follow_ups_by_task,
            commands::create_follow_up,
            commands::set_follow_up_completed,
            commands::search,
            commands::is_favorite,
            commands::toggle_favorite,
            commands::list_favorite_projects,
            commands::list_favorite_tasks,
            commands::list_resource_groups,
            commands::create_resource_group,
            commands::rename_resource_group,
            commands::delete_resource_group,
            commands::list_resources,
            commands::create_resource,
            commands::delete_resource,
            commands::get_notifications_enabled,
            commands::set_notifications_enabled,
            commands::list_backups,
            commands::get_backup_retention,
            commands::set_backup_retention,
            commands::export_backup,
            commands::import_backup,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
