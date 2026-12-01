import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { STATUS_LABELS, STATUSES } from '../lib/status';
import type { Task } from '../lib/types';
import CompletedToggle from '../components/CompletedToggle';
import NewTaskModal from '../components/NewTaskModal';
import TaskRow from '../components/TaskRow';

const filterSelectClass = 'rounded-lg border border-ink-muted/25 bg-white px-2.5 py-1.5 text-sm text-ink';

export default function TasksPage() {
  const [showNewTask, setShowNewTask] = useState(false);
  const [projectFilter, setProjectFilter] = useState('');
  const [topicFilter, setTopicFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [urgentOnly, setUrgentOnly] = useState(false);

  const { data: tasks } = useQuery({ queryKey: ['tasks'], queryFn: api.listTasks });
  const { data: projects } = useQuery({ queryKey: ['projects'], queryFn: api.listProjects });
  const { data: topics } = useQuery({ queryKey: ['topics'], queryFn: api.listTopics });

  const projectNames = new Map((projects ?? []).map((p) => [p.id, p.name]));

  const filtered = useMemo(
    () =>
      (tasks ?? []).filter(
        (t) =>
          !(
            (projectFilter && t.project_id !== projectFilter) ||
            (topicFilter && !t.topic_ids.includes(topicFilter)) ||
            (statusFilter && t.status !== statusFilter) ||
            (urgentOnly && !t.urgent)
          ),
      ),
    [tasks, projectFilter, topicFilter, statusFilter, urgentOnly],
  );

  const hasFilters = !!(projectFilter || topicFilter || statusFilter || urgentOnly);
  const active = filtered.filter((t) => !t.completed_at);
  const completed = filtered.filter((t) => t.completed_at);
  const subtitleFor = (t: Task) => (t.project_id ? projectNames.get(t.project_id) : undefined);

  return (
    <div className="mx-auto max-w-4xl px-8 py-10">
      <div className="flex items-center justify-between">
        <h1 className="font-ultrawide text-3xl text-ink">Tareas</h1>
        <button
          onClick={() => setShowNewTask(true)}
          className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-ink hover:brightness-95"
        >
          + Nueva tarea
        </button>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <select value={projectFilter} onChange={(e) => setProjectFilter(e.target.value)} className={filterSelectClass}>
          <option value="">Todos los proyectos</option>
          {(projects ?? []).map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <select value={topicFilter} onChange={(e) => setTopicFilter(e.target.value)} className={filterSelectClass}>
          <option value="">Todos los temas</option>
          {(topics ?? []).map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={filterSelectClass}>
          <option value="">Todos los estados</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>
        <button
          onClick={() => setUrgentOnly((v) => !v)}
          className={`rounded-full border px-3 py-1.5 text-sm font-medium ${
            urgentOnly ? 'border-urgent bg-urgent text-white' : 'border-ink-muted/25 text-ink-muted'
          }`}
        >
          Urgente
        </button>
        {hasFilters && (
          <button
            onClick={() => {
              setProjectFilter('');
              setTopicFilter('');
              setStatusFilter('');
              setUrgentOnly(false);
            }}
            className="text-sm text-ink-muted underline hover:text-ink"
          >
            Limpiar filtros
          </button>
        )}
      </div>

      <ul className="mt-6 space-y-2">
        {active.map((task) => (
          <TaskRow key={task.id} task={task} subtitle={subtitleFor(task)} />
        ))}
        {active.length === 0 && <p className="text-sm text-ink-muted">No hay tareas activas.</p>}
      </ul>

      <CompletedToggle label="Tareas completadas" count={completed.length}>
        {completed.map((task) => (
          <TaskRow key={task.id} task={task} subtitle={subtitleFor(task)} />
        ))}
      </CompletedToggle>

      {showNewTask && <NewTaskModal onClose={() => setShowNewTask(false)} />}
    </div>
  );
}
