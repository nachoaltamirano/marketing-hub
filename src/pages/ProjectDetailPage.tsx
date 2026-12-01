import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import type { Task, Topic } from '../lib/types';
import CompletedToggle from '../components/CompletedToggle';
import FavoriteButton from '../components/FavoriteButton';
import NewTaskModal from '../components/NewTaskModal';
import TaskRow from '../components/TaskRow';

/** Agrupa las tareas por tema. Una tarea con varios temas aparece en cada grupo. */
function groupByTopic(tasks: Task[], topics: Topic[]): Map<string, Task[]> {
  const topicNames = new Map(topics.map((t) => [t.id, t.name]));
  const groups = new Map<string, Task[]>();
  for (const task of tasks) {
    if (task.topic_ids.length === 0) {
      groups.set('Sin tema', [...(groups.get('Sin tema') ?? []), task]);
      continue;
    }
    for (const topicId of task.topic_ids) {
      const name = topicNames.get(topicId) ?? 'Sin tema';
      groups.set(name, [...(groups.get(name) ?? []), task]);
    }
  }
  return groups;
}

export default function ProjectDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showNewTask, setShowNewTask] = useState(false);

  const archive = useMutation({
    mutationFn: () => api.archiveProject(id!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      navigate('/proyectos');
    },
  });

  const { data: project } = useQuery({ queryKey: ['project', id], queryFn: () => api.getProject(id!), enabled: !!id });
  const { data: tasks } = useQuery({
    queryKey: ['tasks', 'project', id],
    queryFn: () => api.listTasksByProject(id!),
    enabled: !!id,
  });
  const { data: topics } = useQuery({ queryKey: ['topics'], queryFn: api.listTopics });

  if (!project) return null;

  const topLevel = (tasks ?? []).filter((t) => !t.parent_task_id);
  const active = topLevel.filter((t) => !t.completed_at);
  const completed = topLevel.filter((t) => t.completed_at);
  const groups = groupByTopic(active, topics ?? []);

  return (
    <div className="mx-auto max-w-4xl px-8 py-10">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h1 className="font-ultrawide text-3xl text-ink">{project.name}</h1>
            <FavoriteButton entityType="project" entityId={project.id} />
          </div>
          {project.description && <p className="mt-2 text-ink-muted">{project.description}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            onClick={() => setShowNewTask(true)}
            className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-ink hover:brightness-95"
          >
            + Nueva tarea
          </button>
          <button
            onClick={() => {
              if (window.confirm(`¿Archivar "${project.name}"? Podés restaurarlo desde la Papelera.`)) archive.mutate();
            }}
            className="rounded-lg border border-ink-muted/25 px-3 py-2 text-sm text-ink-muted hover:bg-ink/5"
          >
            Archivar
          </button>
        </div>
      </div>

      <div className="mt-8 space-y-8">
        {Array.from(groups.entries()).map(([topicName, groupTasks]) => (
          <section key={topicName}>
            <h2 className="text-xs font-semibold uppercase tracking-wide text-ink-muted">{topicName}</h2>
            <ul className="mt-2 space-y-1.5">
              {groupTasks.map((task) => (
                <TaskRow key={task.id} task={task} />
              ))}
            </ul>
          </section>
        ))}
        {active.length === 0 && <p className="text-sm text-ink-muted">Sin tareas activas.</p>}
      </div>

      <CompletedToggle label="Tareas completadas" count={completed.length} className="mt-10 border-t border-ink-muted/15 pt-4">
        {completed.map((task) => (
          <TaskRow key={task.id} task={task} />
        ))}
      </CompletedToggle>

      {showNewTask && <NewTaskModal onClose={() => setShowNewTask(false)} defaultProjectId={project.id} />}
    </div>
  );
}
