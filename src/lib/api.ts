import { invoke } from '@tauri-apps/api/core';
import type {
  BackupInfo,
  FavoriteEntityType,
  FollowUp,
  ImportMode,
  ImportSummary,
  NewFollowUp,
  NewProject,
  NewTask,
  NewTopic,
  Project,
  Resource,
  ResourceGroup,
  SearchResult,
  Task,
  Topic,
  UpdateTask,
} from './types';

// Un wrapper por cada comando de Rust (src-tauri/src/commands/mod.rs).
// Los nombres de los argumentos van en camelCase: Tauri los convierte a snake_case.
export const api = {
  isWorkspaceInitialized: () => invoke<boolean>('is_workspace_initialized'),
  initializeWorkspace: (withSampleData: boolean) => invoke<void>('initialize_workspace', { withSampleData }),

  listProjects: () => invoke<Project[]>('list_projects'),
  createProject: (input: NewProject) => invoke<Project>('create_project', { input }),
  getProject: (id: string) => invoke<Project>('get_project', { id }),

  listTopics: () => invoke<Topic[]>('list_topics'),
  createTopic: (input: NewTopic) => invoke<Topic>('create_topic', { input }),
  getTopic: (id: string) => invoke<Topic>('get_topic', { id }),

  listTasks: () => invoke<Task[]>('list_tasks'),
  createTask: (input: NewTask) => invoke<Task>('create_task', { input }),
  setTaskProject: (id: string, projectId: string | null) => invoke<Task>('set_task_project', { id, projectId }),
  addTaskTopic: (taskId: string, topicId: string) => invoke<Task>('add_task_topic', { taskId, topicId }),
  removeTaskTopic: (taskId: string, topicId: string) => invoke<Task>('remove_task_topic', { taskId, topicId }),
  listTasksByProject: (projectId: string) => invoke<Task[]>('list_tasks_by_project', { projectId }),
  listSubtasks: (parentTaskId: string) => invoke<Task[]>('list_subtasks', { parentTaskId }),
  listTasksByTopic: (topicId: string) => invoke<Task[]>('list_tasks_by_topic', { topicId }),
  getTask: (id: string) => invoke<Task>('get_task', { id }),
  updateTask: (id: string, input: UpdateTask) => invoke<Task>('update_task', { id, input }),
  setTaskCompleted: (id: string, completed: boolean) => invoke<Task>('set_task_completed', { id, completed }),

  listFollowUps: () => invoke<FollowUp[]>('list_follow_ups'),
  listFollowUpsByTask: (taskId: string) => invoke<FollowUp[]>('list_follow_ups_by_task', { taskId }),
  createFollowUp: (input: NewFollowUp) => invoke<FollowUp>('create_follow_up', { input }),
  setFollowUpCompleted: (id: string, completed: boolean) =>
    invoke<FollowUp>('set_follow_up_completed', { id, completed }),

  search: (query: string) => invoke<SearchResult[]>('search', { query }),

  isFavorite: (entityType: FavoriteEntityType, entityId: string) =>
    invoke<boolean>('is_favorite', { entityType, entityId }),
  toggleFavorite: (entityType: FavoriteEntityType, entityId: string) =>
    invoke<boolean>('toggle_favorite', { entityType, entityId }),
  listFavoriteProjects: () => invoke<Project[]>('list_favorite_projects'),
  listFavoriteTasks: () => invoke<Task[]>('list_favorite_tasks'),

  getNotificationsEnabled: () => invoke<boolean>('get_notifications_enabled'),
  setNotificationsEnabled: (enabled: boolean) => invoke<void>('set_notifications_enabled', { enabled }),

  listBackups: () => invoke<BackupInfo[]>('list_backups'),
  getBackupRetention: () => invoke<number>('get_backup_retention'),
  setBackupRetention: (days: number) => invoke<void>('set_backup_retention', { days }),
  /** Devuelve la ruta del archivo exportado, o null si el usuario canceló el diálogo. */
  exportBackup: () => invoke<string | null>('export_backup'),
  /** Devuelve el resumen de lo importado, o null si el usuario canceló el diálogo. */
  importBackup: (mode: ImportMode) => invoke<ImportSummary | null>('import_backup', { mode }),

  archiveProject: (id: string) => invoke<Project>('archive_project', { id }),
  restoreProject: (id: string) => invoke<Project>('restore_project', { id }),
  listArchivedProjects: () => invoke<Project[]>('list_archived_projects'),
  archiveTopic: (id: string) => invoke<Topic>('archive_topic', { id }),
  restoreTopic: (id: string) => invoke<Topic>('restore_topic', { id }),
  listArchivedTopics: () => invoke<Topic[]>('list_archived_topics'),
  deleteTask: (id: string) => invoke<Task>('delete_task', { id }),
  restoreTask: (id: string) => invoke<Task>('restore_task', { id }),
  listDeletedTasks: () => invoke<Task[]>('list_deleted_tasks'),

  listResourceGroups: () => invoke<ResourceGroup[]>('list_resource_groups'),
  createResourceGroup: (name: string) => invoke<ResourceGroup>('create_resource_group', { input: { name } }),
  renameResourceGroup: (id: string, name: string) => invoke<ResourceGroup>('rename_resource_group', { id, name }),
  deleteResourceGroup: (id: string) => invoke<void>('delete_resource_group', { id }),
  listResources: () => invoke<Resource[]>('list_resources'),
  createResource: (groupId: string, title: string, url: string) =>
    invoke<Resource>('create_resource', { input: { group_id: groupId, title, url } }),
  deleteResource: (id: string) => invoke<void>('delete_resource', { id }),
};
