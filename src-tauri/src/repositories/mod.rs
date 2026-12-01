//! Acceso a datos: una función por consulta. Los comandos (src/commands) llaman a estas funciones.

pub mod favorite_repo;
pub mod follow_up_repo;
pub mod project_repo;
pub mod resource_repo;
pub mod search_repo;
pub mod settings_repo;
pub mod task_repo;
pub mod topic_repo;

pub type DbResult<T> = Result<T, rusqlite::Error>;
