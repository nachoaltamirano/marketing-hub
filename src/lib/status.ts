import type { TaskStatus } from './types';

export const STATUS_LABELS: Record<TaskStatus, string> = {
  pendiente: 'Pendiente',
  en_proceso: 'En proceso',
  stand_by: 'Stand by',
  completada: 'Completada',
};

export const STATUSES: TaskStatus[] = ['pendiente', 'en_proceso', 'stand_by', 'completada'];

export const STATUS_DOT_CLASSES: Record<TaskStatus, string> = {
  pendiente: 'bg-status-pendiente',
  en_proceso: 'bg-status-en-proceso',
  stand_by: 'bg-status-stand-by',
  completada: 'bg-status-completada',
};
