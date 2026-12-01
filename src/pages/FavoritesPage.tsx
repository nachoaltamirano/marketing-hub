import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import TaskRow from '../components/TaskRow';

export default function FavoritesPage() {
  const { data: projects } = useQuery({ queryKey: ['favorites', 'projects'], queryFn: api.listFavoriteProjects });
  const { data: tasks } = useQuery({ queryKey: ['favorites', 'tasks'], queryFn: api.listFavoriteTasks });
  const isEmpty = (projects ?? []).length === 0 && (tasks ?? []).length === 0;

  return (
    <div className="mx-auto max-w-4xl px-8 py-10">
      <h1 className="font-ultrawide text-3xl text-ink">Favoritos</h1>

      {isEmpty && (
        <p className="mt-6 text-sm text-ink-muted">
          Todavía no marcaste nada como favorito. Usá la ⭐ en una tarea o proyecto.
        </p>
      )}

      {projects && projects.length > 0 && (
        <section className="mt-8">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Proyectos</h2>
          <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {projects.map((project) => (
              <Link
                key={project.id}
                to={`/proyectos/${project.id}`}
                className="rounded-xl border border-ink-muted/15 bg-white/60 p-4 font-medium text-ink hover:border-accent hover:bg-white"
              >
                {project.name}
              </Link>
            ))}
          </div>
        </section>
      )}

      {tasks && tasks.length > 0 && (
        <section className="mt-8">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Tareas</h2>
          <ul className="mt-2 space-y-2">
            {tasks.map((task) => (
              <TaskRow key={task.id} task={task} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
