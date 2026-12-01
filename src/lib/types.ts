// Tipos que devuelve el backend (src-tauri/src/models.rs). Mantener ambos lados sincronizados.

export type TaskStatus = 'pendiente' | 'en_proceso' | 'stand_by' | 'completada';

export interface Project {
  id: string;
  name: string;
  description: string | null;
  start_date: string | null;
  deadline: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  archived_at: string | null;
}

export interface Topic {
  id: string;
  name: string;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Task {
  id: string;
  title: string;
  description_html: string;
  project_id: string | null;
  parent_task_id: string | null;
  status: TaskStatus;
  urgent: boolean;
  start_date: string | null;
  deadline: string | null;
  assignee: string | null;
  order_in_parent: number;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
  archived_at: string | null;
  topic_ids: string[];
}

export interface FollowUp {
  id: string;
  task_id: string;
  task_title: string;
  title: string;
  date: string;
  completed: boolean;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export type SearchEntityType = 'project' | 'task' | 'topic' | 'follow_up' | 'resource';

export interface SearchResult {
  entity_type: SearchEntityType;
  entity_id: string;
  title: string;
  /** Para follow-ups: id de la tarea a la que pertenecen. */
  context_id: string | null;
}

export interface ResourceGroup {
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
}

export interface Resource {
  id: string;
  group_id: string;
  title: string;
  url: string;
  created_at: string;
  updated_at: string;
}

export interface BackupInfo {
  filename: string;
  label: string;
  created_at: string;
}

export interface ImportSummary {
  projects: number;
  tasks: number;
  topics: number;
  follow_ups: number;
}

export type ImportMode = 'merge' | 'replace';
export type FavoriteEntityType = 'project' | 'task';

export interface NewProject {
  name: string;
  description?: string | null;
  deadline?: string | null;
}

export interface NewTopic {
  name: string;
}

export interface NewTask {
  title: string;
  description_html?: string | null;
  project_id?: string | null;
  parent_task_id?: string | null;
  topic_ids?: string[] | null;
}

export interface UpdateTask {
  title?: string;
  description_html?: string;
  status?: TaskStatus;
  urgent?: boolean;
  deadline?: string;
  assignee?: string;
}

export interface NewFollowUp {
  task_id: string;
  title: string;
  date: string;
}
