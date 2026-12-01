import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';

function TrashSection({
  title,
  items,
  onRestore,
}: {
  title: string;
  items: { id: string; label: string }[];
  onRestore: (id: string) => void;
}) {
  if (items.length === 0) return null;
  return (
    <section className="mt-8">
      <h2 className="text-xs font-semibold uppercase tracking-wide text-ink-muted">{title}</h2>
      <ul className="mt-2 space-y-2">
        {items.map((item) => (
          <li
            key={item.id}
            className="flex items-center justify-between rounded-lg border border-ink-muted/15 bg-white/60 px-4 py-3"
          >
            <span className="text-sm font-medium text-ink">{item.label}</span>
            <button onClick={() => onRestore(item.id)} className="text-sm font-medium text-accent hover:underline">
              Restaurar
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Proyectos y temas archivados, y tareas eliminadas. Todo se puede restaurar. */
export default function TrashPage() {
  const queryClient = useQueryClient();
  const { data: projects } = useQuery({ queryKey: ['trash', 'projects'], queryFn: api.listArchivedProjects });
  const { data: topics } = useQuery({ queryKey: ['trash', 'topics'], queryFn: api.listArchivedTopics });
  const { data: tasks } = useQuery({ queryKey: ['trash', 'tasks'], queryFn: api.listDeletedTasks });

  const restoreProject = useMutation({
    mutationFn: (id: string) => api.restoreProject(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trash'] });
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });
  const restoreTopic = useMutation({
    mutationFn: (id: string) => api.restoreTopic(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trash'] });
      queryClient.invalidateQueries({ queryKey: ['topics'] });
    },
  });
  const restoreTask = useMutation({
    mutationFn: (id: string) => api.restoreTask(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trash'] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
  });

  const isEmpty = (projects ?? []).length === 0 && (topics ?? []).length === 0 && (tasks ?? []).length === 0;

  return (
    <div className="mx-auto max-w-3xl px-8 py-10">
      <h1 className="font-ultrawide text-3xl text-ink">Papelera</h1>
      {isEmpty && <p className="mt-6 text-sm text-ink-muted">La papelera está vacía.</p>}

      <TrashSection
        title="Proyectos archivados"
        items={(projects ?? []).map((p) => ({ id: p.id, label: p.name }))}
        onRestore={(id) => restoreProject.mutate(id)}
      />
      <TrashSection
        title="Temas archivados"
        items={(topics ?? []).map((t) => ({ id: t.id, label: t.name }))}
        onRestore={(id) => restoreTopic.mutate(id)}
      />
      <TrashSection
        title="Tareas eliminadas"
        items={(tasks ?? []).map((t) => ({ id: t.id, label: t.title }))}
        onRestore={(id) => restoreTask.mutate(id)}
      />
    </div>
  );
}
