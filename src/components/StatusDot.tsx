import { STATUS_DOT_CLASSES, STATUS_LABELS, STATUSES } from '../lib/status';
import type { TaskStatus } from '../lib/types';

export function StatusDot({ status, title }: { status: TaskStatus; title?: string }) {
  return (
    <span
      title={title ?? STATUS_LABELS[status]}
      className={`inline-block h-2 w-2 shrink-0 rounded-full ${STATUS_DOT_CLASSES[status]}`}
    />
  );
}

export function UrgentDot() {
  return <span title="Urgente" className="inline-block h-2 w-2 shrink-0 rounded-full bg-urgent" />;
}

export function StatusSelect({ value, onChange }: { value: TaskStatus; onChange: (status: TaskStatus) => void }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value as TaskStatus)}
      className="rounded-lg border border-ink-muted/25 bg-white px-2.5 py-1.5 text-sm text-ink"
    >
      {STATUSES.map((status) => (
        <option key={status} value={status}>
          {STATUS_LABELS[status]}
        </option>
      ))}
    </select>
  );
}
