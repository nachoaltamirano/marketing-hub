//! Estructuras que viajan entre Rust y el frontend (ver src/lib/types.ts).

use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize)]
pub struct Project {
    pub id: String,
    pub name: String,
    pub description: Option<String>,
    pub start_date: Option<String>,
    pub deadline: Option<String>,
    pub notes: Option<String>,
    pub created_at: String,
    pub updated_at: String,
    pub archived_at: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
pub struct Topic {
    pub id: String,
    pub name: String,
    pub archived_at: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize)]
pub struct Task {
    pub id: String,
    pub title: String,
    pub description_html: String,
    pub project_id: Option<String>,
    pub parent_task_id: Option<String>,
    pub status: String,
    pub urgent: bool,
    pub start_date: Option<String>,
    pub deadline: Option<String>,
    pub assignee: Option<String>,
    pub order_in_parent: i64,
    pub created_at: String,
    pub updated_at: String,
    pub completed_at: Option<String>,
    pub archived_at: Option<String>,
    pub topic_ids: Vec<String>,
}

#[derive(Debug, Clone, Serialize)]
pub struct FollowUp {
    pub id: String,
    pub task_id: String,
    pub task_title: String,
    pub title: String,
    pub date: String,
    pub completed: bool,
    pub completed_at: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize)]
pub struct SearchResult {
    pub entity_type: String,
    pub entity_id: String,
    pub title: String,
    /// Para follow-ups: id de la tarea a la que pertenecen.
    pub context_id: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
pub struct ResourceGroup {
    pub id: String,
    pub name: String,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize)]
pub struct Resource {
    pub id: String,
    pub group_id: String,
    pub title: String,
    pub url: String,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize)]
pub struct BackupInfo {
    pub filename: String,
    pub label: String,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Default)]
pub struct ImportSummary {
    pub projects: usize,
    pub tasks: usize,
    pub topics: usize,
    pub follow_ups: usize,
}

// ---------- Entradas (lo que manda el frontend) ----------

#[derive(Debug, Deserialize)]
pub struct NewProject {
    pub name: String,
    pub description: Option<String>,
    pub deadline: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct NewTopic {
    pub name: String,
}

#[derive(Debug, Deserialize, Default)]
pub struct NewTask {
    pub title: String,
    pub description_html: Option<String>,
    pub project_id: Option<String>,
    pub parent_task_id: Option<String>,
    pub topic_ids: Option<Vec<String>>,
}

/// Todos los campos son opcionales: solo se actualizan los que vienen.
#[derive(Debug, Deserialize)]
pub struct UpdateTask {
    pub title: Option<String>,
    pub description_html: Option<String>,
    pub status: Option<String>,
    pub urgent: Option<bool>,
    /// "" borra el deadline.
    pub deadline: Option<String>,
    /// "" borra el responsable.
    pub assignee: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct NewFollowUp {
    pub task_id: String,
    pub title: String,
    pub date: String,
}

#[derive(Debug, Deserialize)]
pub struct NewResourceGroup {
    pub name: String,
}

#[derive(Debug, Deserialize)]
pub struct NewResource {
    pub group_id: String,
    pub title: String,
    pub url: String,
}
