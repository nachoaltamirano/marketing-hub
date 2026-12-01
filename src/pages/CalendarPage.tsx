import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { useUiStore } from '../store/ui';

const WEEKDAYS = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];
const MONTHS = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

interface CalendarEvent {
  date: string;
  title: string;
  kind: 'deadline' | 'followup';
  taskId: string;
}

function pad2(n: number): string {
  return n.toString().padStart(2, '0');
}

function toDateKey(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

/** Celdas del mes, empezando el lunes. null = celda vacía de relleno. */
function monthCells(year: number, month: number): (Date | null)[] {
  const leading = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (Date | null)[] = [];
  for (let i = 0; i < leading; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

export default function CalendarPage() {
  const openQuickView = useUiStore((s) => s.openQuickView);
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());

  const { data: tasks } = useQuery({ queryKey: ['tasks'], queryFn: api.listTasks });
  const { data: followUps } = useQuery({ queryKey: ['follow-ups'], queryFn: api.listFollowUps });

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    const add = (e: CalendarEvent) => map.set(e.date, [...(map.get(e.date) ?? []), e]);
    for (const t of tasks ?? []) {
      if (t.deadline && !t.completed_at) add({ date: t.deadline, title: t.title, kind: 'deadline', taskId: t.id });
    }
    for (const f of followUps ?? []) {
      if (!f.completed) add({ date: f.date, title: f.title, kind: 'followup', taskId: f.task_id });
    }
    return map;
  }, [tasks, followUps]);

  const cells = monthCells(year, month);
  const todayKey = toDateKey(now);

  function prevMonth() {
    if (month === 0) {
      setYear((y) => y - 1);
      setMonth(11);
    } else setMonth((m) => m - 1);
  }

  function nextMonth() {
    if (month === 11) {
      setYear((y) => y + 1);
      setMonth(0);
    } else setMonth((m) => m + 1);
  }

  return (
    <div className="mx-auto max-w-5xl px-8 py-10">
      <div className="flex items-center justify-between">
        <h1 className="font-ultrawide text-3xl text-ink">Calendario</h1>
        <div className="flex items-center gap-3">
          <button onClick={prevMonth} className="rounded p-1.5 text-ink-muted hover:bg-ink/10 hover:text-ink">
            ←
          </button>
          <span className="w-40 text-center text-sm font-medium text-ink">
            {MONTHS[month]} {year}
          </span>
          <button onClick={nextMonth} className="rounded p-1.5 text-ink-muted hover:bg-ink/10 hover:text-ink">
            →
          </button>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-7 gap-px overflow-hidden rounded-xl border border-ink-muted/15 bg-ink-muted/15">
        {WEEKDAYS.map((d) => (
          <div key={d} className="bg-paper px-2 py-1.5 text-center text-xs font-semibold uppercase text-ink-muted">
            {d}
          </div>
        ))}
        {cells.map((day, i) => {
          const key = day ? toDateKey(day) : null;
          const events = key ? (eventsByDate.get(key) ?? []) : [];
          const isToday = key === todayKey;
          return (
            <div key={i} className="min-h-24 bg-white/60 p-1.5 align-top">
              {day && (
                <>
                  <div
                    className={`mb-1 inline-flex h-5 w-5 items-center justify-center rounded-full text-xs ${
                      isToday ? 'bg-accent font-semibold text-ink' : 'text-ink-muted'
                    }`}
                  >
                    {day.getDate()}
                  </div>
                  <div className="space-y-0.5">
                    {events.slice(0, 3).map((e, j) => (
                      <button
                        key={j}
                        onClick={() => openQuickView(e.taskId)}
                        title={e.title}
                        className={`block w-full truncate rounded px-1 py-0.5 text-left text-[11px] font-medium ${
                          e.kind === 'deadline' ? 'bg-status-en-proceso/25 text-ink' : 'bg-accent/40 text-ink'
                        }`}
                      >
                        {e.title}
                      </button>
                    ))}
                    {events.length > 3 && <div className="text-[11px] text-ink-muted">+{events.length - 3} más</div>}
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex items-center gap-4 text-xs text-ink-muted">
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm bg-status-en-proceso/60" /> Deadline
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm bg-accent/60" /> Follow-up
        </span>
      </div>
    </div>
  );
}
