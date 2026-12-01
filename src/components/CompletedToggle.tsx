import { useState, type ReactNode } from 'react';

/** Botón "▸ ✓ ... (n)" que muestra u oculta la lista de elementos completados. */
export default function CompletedToggle({
  label,
  count,
  className = 'mt-8 border-t border-ink-muted/15 pt-4',
  listClassName = 'mt-3 space-y-2',
  children,
}: {
  label: string;
  count: number;
  className?: string;
  listClassName?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  if (count === 0) return null;

  return (
    <div className={className}>
      <button onClick={() => setOpen((v) => !v)} className="text-sm font-medium text-ink-muted hover:text-ink">
        {open ? '▾' : '▸'} ✓ {label} ({count})
      </button>
      {open && <ul className={listClassName}>{children}</ul>}
    </div>
  );
}
