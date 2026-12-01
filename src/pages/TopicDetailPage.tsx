import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import CompletedToggle from '../components/CompletedToggle';
import NewTaskModal from '../components/NewTaskModal';
import TaskRow from '../components/TaskRow';

export default function TopicDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showNewTask, setShowNewTask] = useState(false);

  const archive = useMutation({
    mutationFn: () => api.archiveTopic(id!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['topics'] });
      navigate('/temas');
    },
  });

  const { data: topic } = useQuery({ queryKey: ['topic', id], queryFn: () => api.getTopic(id!), enabled: !!id });
  const { data: tasks } = useQuery({
    queryKey: ['tasks', 'topic', id],
    queryFn: () => api.listTasksByTopic(id!),
    enabled: !!id,
  });

  if (!topic) return null;

  const active = (tasks ?? []).filter((t) => !t.completed_at);
  const completed = (tasks ?? []).filter((t) => t.completed_at);

  return (
    <div className="mx-auto max-w-4xl px-8 py-10">
      <div className="flex items-center justify-between">
        <h1 className="font-ultrawide text-3xl text-ink">{topic.name}</h1>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowNewTask(true)}
            className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-ink hover:brightness-95"
          >
            + Nueva tarea
          </button>
          <button
            onClick={() => {
              if (window.confirm(`¿Archivar "${topic.name}"? Podés restaurarlo desde la Papelera.`)) archive.mutate();
            }}
            className="rounded-lg border border-ink-muted/25 px-3 py-2 text-sm text-ink-muted hover:bg-ink/5"
          >
            Archivar
          </button>
        </div>
      </div>

      <ul className="mt-6 space-y-2">
        {active.map((task) => (
          <TaskRow key={task.id} task={task} />
        ))}
        {active.length === 0 && <p className="text-sm text-ink-muted">Sin tareas activas.</p>}
      </ul>

      <CompletedToggle label="Tareas completadas" count={completed.length}>
        {completed.map((task) => (
          <TaskRow key={task.id} task={task} />
        ))}
      </CompletedToggle>

      {showNewTask && <NewTaskModal onClose={() => setShowNewTask(false)} defaultTopicId={topic.id} />}
    </div>
  );
}
