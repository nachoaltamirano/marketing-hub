import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import type { Project } from '../lib/types';
import NewTaskModal from '../components/NewTaskModal';
import TaskRow from '../components/TaskRow';

/** Tarjeta de proyecto con sus primeras 4 tareas activas. */
function ProjectCard({ project }: { project: Project }) {
  const { data: tasks } = useQuery({
    queryKey: ['tasks', 'project', project.id],
    queryFn: () => api.listTasksByProject(project.id),
  });
  const activeTasks = (tasks ?? []).filter((t) => !t.completed_at && !t.parent_task_id);

  return (
    <Link
      to={`/proyectos/${project.id}`}
      className="block rounded-xl border border-ink-muted/15 bg-white/60 p-5 transition hover:border-accent hover:bg-white"
    >
      <h3 className="font-ultrawide text-lg text-ink">{project.name}</h3>
      {activeTasks.length > 0 && (
        <ul className="mt-3 space-y-1.5">
          {activeTasks.slice(0, 4).map((task) => (
            <li key={task.id} className="text-sm text-ink-muted">
              {task.title}
            </li>
          ))}
        </ul>
      )}
    </Link>
  );
}

export default function HomePage() {
  const [showNewTask, setShowNewTask] = useState(false);
  const { data: projects } = useQuery({ queryKey: ['projects'], queryFn: api.listProjects });
  const { data: tasks } = useQuery({ queryKey: ['tasks'], queryFn: api.listTasks });

  // "Tareas sueltas": sin proyecto y sin completar.
  const looseTasks = (tasks ?? []).filter((t) => !t.project_id && !t.completed_at);

  return (
    <div className="mx-auto max-w-5xl px-8 py-10">
      <h1 className="font-ultrawide text-3xl text-ink">Mi trabajo</h1>

      <section className="mt-8">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-muted">Proyectos en curso</h2>
        <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {(projects ?? []).map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
          {projects && projects.length === 0 && (
            <p className="text-sm text-ink-muted">Todavía no hay proyectos activos.</p>
          )}
        </div>
      </section>

      <section className="mt-10">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-muted">Tareas</h2>
          <button onClick={() => setShowNewTask(true)} className="text-sm font-medium text-ink-muted hover:text-ink">
            + Nueva tarea
          </button>
        </div>
        <ul className="mt-3 space-y-2">
          {looseTasks.map((task) => (
            <TaskRow key={task.id} task={task} />
          ))}
          {looseTasks.length === 0 && <p className="text-sm text-ink-muted">No hay tareas sueltas activas.</p>}
        </ul>
      </section>

      {showNewTask && <NewTaskModal onClose={() => setShowNewTask(false)} />}
    </div>
  );
}
