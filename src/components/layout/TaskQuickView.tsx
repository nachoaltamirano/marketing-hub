import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api';
import { STATUS_LABELS } from '../../lib/status';
import { useUiStore } from '../../store/ui';
import { StatusDot, UrgentDot } from '../StatusDot';

/** Panel lateral que muestra una tarea sin salir de la pantalla actual (se abre desde las listas). */
export default function TaskQuickView() {
  const taskId = useUiStore((s) => s.quickViewTaskId);
  const close = useUiStore((s) => s.closeQuickView);

  const { data: task } = useQuery({
    queryKey: ['task', taskId],
    queryFn: () => api.getTask(taskId!),
    enabled: !!taskId,
  });
  const { data: project } = useQuery({
    queryKey: ['project', task?.project_id],
    queryFn: () => api.getProject(task!.project_id!),
    enabled: !!task?.project_id,
  });
  const { data: topics } = useQuery({ queryKey: ['topics'], queryFn: api.listTopics, enabled: !!taskId });

  if (!taskId) return null;

  const taskTopics = (topics ?? []).filter((t) => task?.topic_ids.includes(t.id));

  return (
    <div className="fixed inset-0 z-40" onClick={close}>
      <aside
        className="absolute right-0 top-0 h-full w-full max-w-sm overflow-y-auto border-l border-ink-muted/15 bg-paper p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={close}
          aria-label="Cerrar"
          className="mb-4 rounded p-1 text-ink-muted hover:bg-ink/10 hover:text-ink"
        >
          ✕
        </button>

        {task ? (
          <>
            <div className="flex items-center gap-2">
              <StatusDot status={task.status} />
              {task.urgent && <UrgentDot />}
              <span className="text-xs font-medium text-ink-muted">{STATUS_LABELS[task.status]}</span>
            </div>

            <h2
              className={`mt-2 font-ultrawide text-2xl ${task.completed_at ? 'text-ink-muted line-through' : 'text-ink'}`}
            >
              {task.title}
            </h2>

            {task.description_html && task.description_html !== '<p></p>' && (
              <div
                className="prose prose-sm mt-4 max-w-none text-ink"
                dangerouslySetInnerHTML={{ __html: task.description_html }}
              />
            )}

            <div className="mt-6 flex flex-wrap items-center gap-2 text-sm text-ink-muted">
              {task.deadline && (
                <span className="rounded-full border border-ink-muted/25 px-3 py-1">{task.deadline}</span>
              )}
              {project && <span className="rounded-full border border-ink-muted/25 px-3 py-1">{project.name}</span>}
              {taskTopics.map((topic) => (
                <span key={topic.id} className="rounded-full border border-ink-muted/25 px-3 py-1">
                  {topic.name}
                </span>
              ))}
            </div>

            <Link
              to={`/tareas/${task.id}`}
              onClick={close}
              className="mt-8 block rounded-lg bg-accent px-4 py-2.5 text-center font-medium text-ink hover:brightness-95"
            >
              Abrir tarea completa →
            </Link>
          </>
        ) : null}
      </aside>
    </div>
  );
}
