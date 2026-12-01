import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import type { Task, TaskStatus, UpdateTask } from '../lib/types';
import CompletedToggle from '../components/CompletedToggle';
import FavoriteButton from '../components/FavoriteButton';
import RichTextEditor from '../components/RichTextEditor';
import { StatusSelect } from '../components/StatusDot';

const dashedInputClass =
  'rounded-lg border border-dashed border-ink-muted/30 bg-transparent px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none';
const chipClass =
  'flex items-center gap-1 rounded-full border border-ink-muted/25 pl-3 pr-1.5 py-1 text-sm text-ink-muted';
const addChipSelectClass =
  'rounded-full border border-dashed border-ink-muted/30 bg-transparent px-3 py-1 text-sm text-ink-muted';

function FollowUpsSection({ taskId }: { taskId: string }) {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');

  const { data: followUps } = useQuery({
    queryKey: ['follow-ups', 'task', taskId],
    queryFn: () => api.listFollowUpsByTask(taskId),
  });
  const create = useMutation({
    mutationFn: () => api.createFollowUp({ task_id: taskId, title: title.trim(), date }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['follow-ups'] });
      setTitle('');
      setDate('');
    },
  });
  const toggle = useMutation({
    mutationFn: ({ id, completed }: { id: string; completed: boolean }) => api.setFollowUpCompleted(id, completed),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['follow-ups'] }),
  });

  return (
    <div className="mt-8">
      <h2 className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Follow-ups</h2>

      {followUps && followUps.length > 0 && (
        <ul className="mt-2 space-y-1.5">
          {followUps.map((fu) => (
            <li
              key={fu.id}
              className="flex items-center gap-2.5 rounded-lg border border-ink-muted/15 bg-white/60 px-3 py-2"
            >
              <input
                type="checkbox"
                checked={fu.completed}
                onChange={() => toggle.mutate({ id: fu.id, completed: !fu.completed })}
                className="h-4 w-4 accent-accent"
              />
              <span
                className={`flex-1 text-sm font-medium ${fu.completed ? 'text-ink-muted line-through' : 'text-ink'}`}
              >
                {fu.title}
              </span>
              <span className="text-xs text-ink-muted">{fu.date}</span>
            </li>
          ))}
        </ul>
      )}

      {/* Se envía con Enter: requiere título y fecha. */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (title.trim() && date) create.mutate();
        }}
        className="mt-2 flex gap-2"
      >
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="+ Agregar follow-up"
          className={`flex-1 ${dashedInputClass}`}
        />
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="rounded-lg border border-ink-muted/25 bg-white px-2 py-2 text-sm text-ink"
        />
      </form>
    </div>
  );
}

function SubtaskRow({ subtask }: { subtask: Task }) {
  const queryClient = useQueryClient();
  const toggle = useMutation({
    mutationFn: () => api.setTaskCompleted(subtask.id, !subtask.completed_at),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
  });

  return (
    <li className="flex items-center gap-2.5 rounded-lg border border-ink-muted/15 bg-white/60 px-3 py-2">
      <input
        type="checkbox"
        checked={!!subtask.completed_at}
        onChange={() => toggle.mutate()}
        className="h-4 w-4 accent-accent"
      />
      <Link
        to={`/tareas/${subtask.id}`}
        className={`text-sm font-medium ${subtask.completed_at ? 'text-ink-muted line-through' : 'text-ink'}`}
      >
        {subtask.title}
      </Link>
    </li>
  );
}

function AddSubtaskForm({ parentTaskId }: { parentTaskId: string }) {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const create = useMutation({
    mutationFn: (subtaskTitle: string) => api.createTask({ title: subtaskTitle, parent_task_id: parentTaskId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      setTitle('');
    },
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (title.trim()) create.mutate(title.trim());
      }}
      className="flex gap-2"
    >
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="+ Agregar subtarea"
        className={`w-full ${dashedInputClass}`}
      />
    </form>
  );
}

export default function TaskDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Copias locales de los campos editables: se guardan al salir del campo (onBlur).
  const [title, setTitle] = useState('');
  const [descriptionHtml, setDescriptionHtml] = useState('');
  const [deadline, setDeadline] = useState('');

  const { data: task } = useQuery({ queryKey: ['task', id], queryFn: () => api.getTask(id!), enabled: !!id });
  const { data: subtasks } = useQuery({
    queryKey: ['tasks', 'subtasks', id],
    queryFn: () => api.listSubtasks(id!),
    enabled: !!id,
  });
  const { data: project } = useQuery({
    queryKey: ['project', task?.project_id],
    queryFn: () => api.getProject(task!.project_id!),
    enabled: !!task?.project_id,
  });
  const { data: topics } = useQuery({ queryKey: ['topics'], queryFn: api.listTopics });
  const { data: projects } = useQuery({ queryKey: ['projects'], queryFn: api.listProjects });

  useEffect(() => {
    if (task) {
      setTitle(task.title);
      setDescriptionHtml(task.description_html);
      setDeadline(task.deadline ?? '');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [task?.id]);

  const invalidateTask = () => {
    queryClient.invalidateQueries({ queryKey: ['task', id] });
    queryClient.invalidateQueries({ queryKey: ['tasks'] });
  };

  const update = useMutation({ mutationFn: (input: UpdateTask) => api.updateTask(id!, input), onSuccess: invalidateTask });
  const toggleCompleted = useMutation({
    mutationFn: () => api.setTaskCompleted(id!, !task?.completed_at),
    onSuccess: invalidateTask,
  });
  const remove = useMutation({
    mutationFn: () => api.deleteTask(id!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      navigate(task?.project_id ? `/proyectos/${task.project_id}` : '/tareas');
    },
  });
  const setProject = useMutation({
    mutationFn: (projectId: string | null) => api.setTaskProject(id!, projectId),
    onSuccess: invalidateTask,
  });
  const addTopic = useMutation({ mutationFn: (topicId: string) => api.addTaskTopic(id!, topicId), onSuccess: invalidateTask });
  const removeTopic = useMutation({
    mutationFn: (topicId: string) => api.removeTaskTopic(id!, topicId),
    onSuccess: invalidateTask,
  });

  if (!task) return null;

  const taskTopics = (topics ?? []).filter((t) => task.topic_ids.includes(t.id));
  const availableTopics = (topics ?? []).filter((t) => !task.topic_ids.includes(t.id));
  const activeSubtasks = (subtasks ?? []).filter((t) => !t.completed_at);
  const completedSubtasks = (subtasks ?? []).filter((t) => t.completed_at);

  return (
    <div className="mx-auto max-w-3xl px-8 py-10">
      <div className="flex items-start gap-3">
        <input
          type="checkbox"
          checked={!!task.completed_at}
          onChange={() => toggleCompleted.mutate()}
          className="mt-2 h-5 w-5 shrink-0 accent-accent"
        />
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={() => {
            if (title.trim() && title !== task.title) update.mutate({ title: title.trim() });
          }}
          className={`min-w-0 flex-1 bg-transparent font-ultrawide text-3xl text-ink focus:outline-none ${
            task.completed_at ? 'text-ink-muted line-through' : ''
          }`}
        />
        <div className="mt-2 shrink-0">
          <FavoriteButton entityType="task" entityId={task.id} />
        </div>
      </div>

      <div className="mt-6">
        <RichTextEditor
          content={descriptionHtml}
          onChange={(html) => {
            setDescriptionHtml(html);
            update.mutate({ description_html: html });
          }}
          placeholder="Descripción, contexto, notas..."
        />
      </div>

      <div className="mt-8">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Subtareas</h2>
        <ul className="mt-2 space-y-1.5">
          {activeSubtasks.map((subtask) => (
            <SubtaskRow key={subtask.id} subtask={subtask} />
          ))}
        </ul>
        <div className="mt-2">
          <AddSubtaskForm parentTaskId={task.id} />
        </div>
        <CompletedToggle
          label="Subtareas completadas"
          count={completedSubtasks.length}
          className="mt-4"
          listClassName="mt-2 space-y-1.5"
        >
          {completedSubtasks.map((subtask) => (
            <SubtaskRow key={subtask.id} subtask={subtask} />
          ))}
        </CompletedToggle>
      </div>

      <div className="mt-10 flex flex-wrap items-center gap-3 border-t border-ink-muted/15 pt-4">
        <StatusSelect value={task.status} onChange={(status: TaskStatus) => update.mutate({ status })} />
        <button
          onClick={() => update.mutate({ urgent: !task.urgent })}
          className={`rounded-full border px-3 py-1.5 text-sm font-medium ${
            task.urgent ? 'border-urgent bg-urgent text-white' : 'border-ink-muted/25 text-ink-muted hover:text-ink'
          }`}
        >
          Urgente
        </button>
        <input
          type="date"
          value={deadline}
          onChange={(e) => setDeadline(e.target.value)}
          onBlur={() => {
            if (deadline !== (task.deadline ?? '')) update.mutate({ deadline });
          }}
          className="rounded-lg border border-ink-muted/25 bg-white px-2.5 py-1.5 text-sm text-ink"
        />

        {project ? (
          <span className={chipClass}>
            <Link to={`/proyectos/${project.id}`} className="hover:text-ink">
              {project.name}
            </Link>
            <button
              onClick={() => setProject.mutate(null)}
              className="ml-0.5 text-ink-muted/60 hover:text-urgent"
              title="Quitar proyecto"
            >
              ✕
            </button>
          </span>
        ) : (
          <select
            value=""
            onChange={(e) => e.target.value && setProject.mutate(e.target.value)}
            className={addChipSelectClass}
          >
            <option value="">+ Agregar proyecto</option>
            {(projects ?? []).map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        )}

        {taskTopics.map((topic) => (
          <span key={topic.id} className={chipClass}>
            <Link to={`/temas/${topic.id}`} className="hover:text-ink">
              {topic.name}
            </Link>
            <button
              onClick={() => removeTopic.mutate(topic.id)}
              className="ml-0.5 text-ink-muted/60 hover:text-urgent"
              title="Quitar tema"
            >
              ✕
            </button>
          </span>
        ))}

        {availableTopics.length > 0 && (
          <select
            value=""
            onChange={(e) => e.target.value && addTopic.mutate(e.target.value)}
            className={addChipSelectClass}
          >
            <option value="">+ Agregar tema</option>
            {availableTopics.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        )}
      </div>

      <FollowUpsSection taskId={task.id} />

      <div className="mt-10 border-t border-ink-muted/15 pt-4">
        <button
          onClick={() => {
            if (window.confirm(`¿Eliminar "${task.title}"? Podés restaurarla desde la Papelera.`)) remove.mutate();
          }}
          className="text-sm text-ink-muted hover:text-urgent"
        >
          Eliminar tarea
        </button>
      </div>
    </div>
  );
}
