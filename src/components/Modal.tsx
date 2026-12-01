import type { ReactNode } from 'react';

interface ModalProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

export default function Modal({ title, onClose, children }: ModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 backdrop-blur-sm"
      onClick={onClose}
    >
      <div className="w-full max-w-lg rounded-xl bg-paper p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-ultrawide text-xl text-ink">{title}</h2>
          <button
            onClick={onClose}
            aria-label="Cerrar"
            className="rounded p-1 text-ink-muted hover:bg-ink/10 hover:text-ink"
          >
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/** Clases compartidas por los formularios de los modales. */
export const fieldLabelClass = 'mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-muted';
export const textInputClass =
  'w-full rounded-lg border border-ink-muted/25 bg-white px-3 py-2 text-ink focus:border-accent focus:outline-none';
export const submitButtonClass =
  'w-full rounded-lg bg-accent px-4 py-2.5 font-medium text-ink transition hover:brightness-95 disabled:opacity-50';
