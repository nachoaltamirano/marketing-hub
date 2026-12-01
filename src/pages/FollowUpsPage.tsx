import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import type { FollowUp } from '../lib/types';
import CompletedToggle from '../components/CompletedToggle';

/** Fecha de hoy en formato YYYY-MM-DD (UTC, igual que la versión original). */
function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function FollowUpRow({ followUp }: { followUp: FollowUp }) {
  const queryClient = useQueryClient();
  const toggle = useMutation({
    mutationFn: () => api.setFollowUpCompleted(followUp.id, !followUp.completed),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['follow-ups'] }),
  });

  return (
    <li className="flex items-center gap-3 rounded-lg border border-ink-muted/15 bg-white/60 px-4 py-3">
      <input
        type="checkbox"
        checked={followUp.completed}
        onChange={() => toggle.mutate()}
        className="h-4 w-4 shrink-0 accent-accent"
      />
      <Link to={`/tareas/${followUp.task_id}`} className="min-w-0 flex-1">
        <div className={`text-sm font-medium ${followUp.completed ? 'text-ink-muted line-through' : 'text-ink'}`}>
          {followUp.title}
        </div>
        <div className="mt-0.5 text-xs text-ink-muted">{followUp.task_title}</div>
      </Link>
      <span className="shrink-0 text-xs text-ink-muted">{followUp.date}</span>
    </li>
  );
}

export default function FollowUpsPage() {
  const { data: followUps } = useQuery({ queryKey: ['follow-ups'], queryFn: api.listFollowUps });
  const todayStr = today();

  const pending = (followUps ?? []).filter((f) => !f.completed);
  const overdue = pending.filter((f) => f.date < todayStr);
  const upcoming = pending.filter((f) => f.date >= todayStr);
  const completed = (followUps ?? []).filter((f) => f.completed);

  return (
    <div className="mx-auto max-w-3xl px-8 py-10">
      <h1 className="font-ultrawide text-3xl text-ink">Follow-ups</h1>

      {overdue.length > 0 && (
        <section className="mt-8">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-urgent">Vencidos</h2>
          <ul className="mt-2 space-y-2">
            {overdue.map((f) => (
              <FollowUpRow key={f.id} followUp={f} />
            ))}
          </ul>
        </section>
      )}

      <section className="mt-8">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Próximos</h2>
        <ul className="mt-2 space-y-2">
          {upcoming.map((f) => (
            <FollowUpRow key={f.id} followUp={f} />
          ))}
          {upcoming.length === 0 && <p className="text-sm text-ink-muted">No hay follow-ups próximos.</p>}
        </ul>
      </section>

      <CompletedToggle label="Completados" count={completed.length}>
        {completed.map((f) => (
          <FollowUpRow key={f.id} followUp={f} />
        ))}
      </CompletedToggle>
    </div>
  );
}
