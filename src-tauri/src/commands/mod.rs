//! Comandos que llama el frontend (src/lib/api.ts) con `invoke("nombre", {...})`.
//! Todos devuelven Result<_, String>: el texto del error llega tal cual al frontend.

use std::sync::MutexGuard;

use rusqlite::Connection;
use tauri::{AppHandle, State};
use tauri_plugin_dialog::DialogExt;

use crate::db::AppState;
use crate::models::*;
use crate::repositories::{
    favorite_repo, follow_up_repo, project_repo, resource_repo, search_repo, settings_repo, task_repo, topic_repo,
};
use crate::{backup, excel, sample_data};

type CmdResult<T> = Result<T, String>;

fn db<'a>(state: &'a State<'_, AppState>) -> CmdResult<MutexGuard<'a, Connection>> {
    state.db.lock().map_err(|e| e.to_string())
}

fn err(e: impl std::fmt::Display) -> String {
    e.to_string()
}

// ---------- Espacio de trabajo ----------

#[tauri::command]
pub fn is_workspace_initialized(state: State<AppState>) -> CmdResult<bool> {
    settings_repo::is_workspace_initialized(&*db(&state)?).map_err(err)
}

#[tauri::command]
pub fn initialize_workspace(state: State<AppState>, with_sample_data: bool) -> CmdResult<()> {
    let conn = db(&state)?;
    if with_sample_data {
        sample_data::load(&conn).map_err(err)?;
    }
    settings_repo::mark_workspace_initialized(&conn).map_err(err)
}

// ---------- Proyectos ----------

#[tauri::command]
pub fn list_projects(state: State<AppState>) -> CmdResult<Vec<Project>> {
    project_repo::list_active(&*db(&state)?).map_err(err)
}

#[tauri::command]
pub fn create_project(state: State<AppState>, input: NewProject) -> CmdResult<Project> {
    project_repo::create(&*db(&state)?, &input).map_err(err)
}

#[tauri::command]
pub fn get_project(state: State<AppState>, id: String) -> CmdResult<Project> {
    project_repo::get(&*db(&state)?, &id).map_err(err)
}

#[tauri::command]
pub fn archive_project(state: State<AppState>, id: String) -> CmdResult<Project> {
    project_repo::archive(&*db(&state)?, &id).map_err(err)
}

#[tauri::command]
pub fn restore_project(state: State<AppState>, id: String) -> CmdResult<Project> {
    project_repo::restore(&*db(&state)?, &id).map_err(err)
}

#[tauri::command]
pub fn list_archived_projects(state: State<AppState>) -> CmdResult<Vec<Project>> {
    project_repo::list_archived(&*db(&state)?).map_err(err)
}

// ---------- Temas ----------

#[tauri::command]
pub fn list_topics(state: State<AppState>) -> CmdResult<Vec<Topic>> {
    topic_repo::list_active(&*db(&state)?).map_err(err)
}

#[tauri::command]
pub fn create_topic(state: State<AppState>, input: NewTopic) -> CmdResult<Topic> {
    topic_repo::create(&*db(&state)?, &input).map_err(err)
}

#[tauri::command]
pub fn get_topic(state: State<AppState>, id: String) -> CmdResult<Topic> {
    topic_repo::get(&*db(&state)?, &id).map_err(err)
}

#[tauri::command]
pub fn archive_topic(state: State<AppState>, id: String) -> CmdResult<Topic> {
    topic_repo::archive(&*db(&state)?, &id).map_err(err)
}

#[tauri::command]
pub fn restore_topic(state: State<AppState>, id: String) -> CmdResult<Topic> {
    topic_repo::restore(&*db(&state)?, &id).map_err(err)
}

#[tauri::command]
pub fn list_archived_topics(state: State<AppState>) -> CmdResult<Vec<Topic>> {
    topic_repo::list_archived(&*db(&state)?).map_err(err)
}

// ---------- Tareas ----------

#[tauri::command]
pub fn list_tasks(state: State<AppState>) -> CmdResult<Vec<Task>> {
    task_repo::list_top_level(&*db(&state)?).map_err(err)
}

#[tauri::command]
pub fn create_task(state: State<AppState>, input: NewTask) -> CmdResult<Task> {
    task_repo::create(&*db(&state)?, &input).map_err(err)
}

#[tauri::command]
pub fn get_task(state: State<AppState>, id: String) -> CmdResult<Task> {
    task_repo::get(&*db(&state)?, &id).map_err(err)
}

#[tauri::command]
pub fn update_task(state: State<AppState>, id: String, input: UpdateTask) -> CmdResult<Task> {
    task_repo::update(&*db(&state)?, &id, &input).map_err(err)
}

#[tauri::command]
pub fn set_task_completed(state: State<AppState>, id: String, completed: bool) -> CmdResult<Task> {
    task_repo::set_completed(&*db(&state)?, &id, completed).map_err(err)
}

#[tauri::command]
pub fn set_task_project(state: State<AppState>, id: String, project_id: Option<String>) -> CmdResult<Task> {
    task_repo::set_project(&*db(&state)?, &id, project_id.as_deref()).map_err(err)
}

#[tauri::command]
pub fn add_task_topic(state: State<AppState>, task_id: String, topic_id: String) -> CmdResult<Task> {
    let conn = db(&state)?;
    task_repo::add_topic(&conn, &task_id, &topic_id).map_err(err)?;
    task_repo::get(&conn, &task_id).map_err(err)
}

#[tauri::command]
pub fn remove_task_topic(state: State<AppState>, task_id: String, topic_id: String) -> CmdResult<Task> {
    let conn = db(&state)?;
    task_repo::remove_topic(&conn, &task_id, &topic_id).map_err(err)?;
    task_repo::get(&conn, &task_id).map_err(err)
}

#[tauri::command]
pub fn list_tasks_by_project(state: State<AppState>, project_id: String) -> CmdResult<Vec<Task>> {
    task_repo::list_by_project(&*db(&state)?, &project_id).map_err(err)
}

#[tauri::command]
pub fn list_subtasks(state: State<AppState>, parent_task_id: String) -> CmdResult<Vec<Task>> {
    task_repo::list_subtasks(&*db(&state)?, &parent_task_id).map_err(err)
}

#[tauri::command]
pub fn list_tasks_by_topic(state: State<AppState>, topic_id: String) -> CmdResult<Vec<Task>> {
    task_repo::list_by_topic(&*db(&state)?, &topic_id).map_err(err)
}

#[tauri::command]
pub fn delete_task(state: State<AppState>, id: String) -> CmdResult<Task> {
    task_repo::soft_delete(&*db(&state)?, &id).map_err(err)
}

#[tauri::command]
pub fn restore_task(state: State<AppState>, id: String) -> CmdResult<Task> {
    task_repo::restore(&*db(&state)?, &id).map_err(err)
}

#[tauri::command]
pub fn list_deleted_tasks(state: State<AppState>) -> CmdResult<Vec<Task>> {
    task_repo::list_deleted(&*db(&state)?).map_err(err)
}

// ---------- Follow-ups ----------

#[tauri::command]
pub fn list_follow_ups(state: State<AppState>) -> CmdResult<Vec<FollowUp>> {
    follow_up_repo::list_all(&*db(&state)?).map_err(err)
}

#[tauri::command]
pub fn list_follow_ups_by_task(state: State<AppState>, task_id: String) -> CmdResult<Vec<FollowUp>> {
    follow_up_repo::list_by_task(&*db(&state)?, &task_id).map_err(err)
}

#[tauri::command]
pub fn create_follow_up(state: State<AppState>, input: NewFollowUp) -> CmdResult<FollowUp> {
    follow_up_repo::create(&*db(&state)?, &input).map_err(err)
}

#[tauri::command]
pub fn set_follow_up_completed(state: State<AppState>, id: String, completed: bool) -> CmdResult<FollowUp> {
    follow_up_repo::set_completed(&*db(&state)?, &id, completed).map_err(err)
}

// ---------- Búsqueda y favoritos ----------

#[tauri::command]
pub fn search(state: State<AppState>, query: String) -> CmdResult<Vec<SearchResult>> {
    search_repo::search(&*db(&state)?, &query).map_err(err)
}

#[tauri::command]
pub fn is_favorite(state: State<AppState>, entity_type: String, entity_id: String) -> CmdResult<bool> {
    favorite_repo::is_favorite(&*db(&state)?, &entity_type, &entity_id).map_err(err)
}

#[tauri::command]
pub fn toggle_favorite(state: State<AppState>, entity_type: String, entity_id: String) -> CmdResult<bool> {
    favorite_repo::toggle(&*db(&state)?, &entity_type, &entity_id).map_err(err)
}

#[tauri::command]
pub fn list_favorite_projects(state: State<AppState>) -> CmdResult<Vec<Project>> {
    favorite_repo::list_projects(&*db(&state)?).map_err(err)
}

#[tauri::command]
pub fn list_favorite_tasks(state: State<AppState>) -> CmdResult<Vec<Task>> {
    favorite_repo::list_tasks(&*db(&state)?).map_err(err)
}

// ---------- Recursos ----------

#[tauri::command]
pub fn list_resource_groups(state: State<AppState>) -> CmdResult<Vec<ResourceGroup>> {
    resource_repo::list_groups(&*db(&state)?).map_err(err)
}

#[tauri::command]
pub fn create_resource_group(state: State<AppState>, input: NewResourceGroup) -> CmdResult<ResourceGroup> {
    resource_repo::create_group(&*db(&state)?, &input.name).map_err(err)
}

#[tauri::command]
pub fn rename_resource_group(state: State<AppState>, id: String, name: String) -> CmdResult<ResourceGroup> {
    resource_repo::rename_group(&*db(&state)?, &id, &name).map_err(err)
}

#[tauri::command]
pub fn delete_resource_group(state: State<AppState>, id: String) -> CmdResult<()> {
    resource_repo::delete_group(&*db(&state)?, &id).map_err(err)
}

#[tauri::command]
pub fn list_resources(state: State<AppState>) -> CmdResult<Vec<Resource>> {
    resource_repo::list_resources(&*db(&state)?).map_err(err)
}

#[tauri::command]
pub fn create_resource(state: State<AppState>, input: NewResource) -> CmdResult<Resource> {
    resource_repo::create_resource(&*db(&state)?, &input).map_err(err)
}

#[tauri::command]
pub fn delete_resource(state: State<AppState>, id: String) -> CmdResult<()> {
    resource_repo::delete_resource(&*db(&state)?, &id).map_err(err)
}

// ---------- Configuración ----------

#[tauri::command]
pub fn get_notifications_enabled(state: State<AppState>) -> CmdResult<bool> {
    settings_repo::notifications_enabled(&*db(&state)?).map_err(err)
}

#[tauri::command]
pub fn set_notifications_enabled(state: State<AppState>, enabled: bool) -> CmdResult<()> {
    settings_repo::set(&*db(&state)?, "notifications_enabled", if enabled { "true" } else { "false" }).map_err(err)
}

#[tauri::command]
pub fn list_backups(state: State<AppState>) -> CmdResult<Vec<BackupInfo>> {
    backup::list(&state.paths.backups_dir)
}

#[tauri::command]
pub fn get_backup_retention(state: State<AppState>) -> CmdResult<u32> {
    settings_repo::backup_retention(&*db(&state)?).map_err(err)
}

#[tauri::command]
pub fn set_backup_retention(state: State<AppState>, days: u32) -> CmdResult<()> {
    settings_repo::set(&*db(&state)?, "backup_retention", &days.to_string()).map_err(err)
}

/// Pide dónde guardar y exporta. Devuelve la ruta, o None si el usuario canceló.
/// Es async para que el diálogo no bloquee el hilo principal de la ventana.
#[tauri::command]
pub async fn export_backup(app: AppHandle, state: State<'_, AppState>) -> CmdResult<Option<String>> {
    let Some(file) = app
        .dialog()
        .file()
        .add_filter("Excel", &["xlsx"])
        .set_file_name(excel::DEFAULT_FILE_NAME)
        .blocking_save_file()
    else {
        return Ok(None);
    };
    let path = file.into_path().map_err(err)?;
    excel::export::export_to(&*db(&state)?, &path)?;
    Ok(Some(path.to_string_lossy().to_string()))
}

/// Pide el archivo, hace un backup "pre-import" y luego importa. None si el usuario canceló.
#[tauri::command]
pub async fn import_backup(app: AppHandle, state: State<'_, AppState>, mode: String) -> CmdResult<Option<ImportSummary>> {
    let Some(file) = app.dialog().file().add_filter("Excel", &["xlsx"]).blocking_pick_file() else {
        return Ok(None);
    };
    let path = file.into_path().map_err(err)?;
    let mut conn = db(&state)?;
    backup::create(&conn, &state.paths.db_file, &state.paths.backups_dir, "pre-import")?;
    let summary = excel::import::import_from(&mut conn, &path, mode == "replace")?;
    Ok(Some(summary))
}
