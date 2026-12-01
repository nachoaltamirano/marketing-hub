import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import type { Task } from '../lib/types';
import { useUiStore } from '../store/ui';
import { StatusDot, UrgentDot } from './StatusDot';

/** Fila de tarea en las listas: checkbox para completar y click para abrir la vista rápida. */
export default function TaskRow({ task, subtitle }: { task: Task; subtitle?: string }) {
  const queryClient = useQueryClient();
  const openQuickView = useUiStore((s) => s.openQuickView);

  const toggleCompleted = useMutation({
    mutationFn: () => api.setTaskCompleted(task.id, !task.completed_at),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['task', task.id] });
    },
  });

  return (
    <li className="flex items-center gap-3 rounded-lg border border-ink-muted/15 bg-white/60 px-4 py-3">
      <input
        type="checkbox"
        checked={!!task.completed_at}
        onChange={() => toggleCompleted.mutate()}
        className="h-4 w-4 shrink-0 accent-accent"
      />
      <button onClick={() => openQuickView(task.id)} className="flex min-w-0 flex-1 items-center gap-2 text-left">
        {!task.completed_at && <StatusDot status={task.status} />}
        {task.urgent && !task.completed_at && <UrgentDot />}
        <div className="min-w-0 flex-1">
          <div className={`text-sm font-medium ${task.completed_at ? 'text-ink-muted line-through' : 'text-ink'}`}>
            {task.title}
          </div>
          {subtitle && <div className="mt-0.5 text-xs text-ink-muted">{subtitle}</div>}
        </div>
      </button>
    </li>
  );
}
