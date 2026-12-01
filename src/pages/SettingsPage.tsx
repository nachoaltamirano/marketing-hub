import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import type { ImportMode } from '../lib/types';

const cardClass = 'mt-6 rounded-xl border border-ink-muted/15 bg-white/60 p-5';

export default function SettingsPage() {
  const queryClient = useQueryClient();
  const [importMode, setImportMode] = useState<ImportMode>('merge');
  const [message, setMessage] = useState<string | null>(null);

  const { data: backups } = useQuery({ queryKey: ['backups'], queryFn: api.listBackups });
  const { data: retention } = useQuery({ queryKey: ['backup-retention'], queryFn: api.getBackupRetention });
  const latestBackup = (backups ?? [])[0];
  const { data: notificationsEnabled } = useQuery({
    queryKey: ['notifications-enabled'],
    queryFn: api.getNotificationsEnabled,
  });

  const setNotifications = useMutation({
    mutationFn: (enabled: boolean) => api.setNotificationsEnabled(enabled),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications-enabled'] }),
  });
  const setRetention = useMutation({
    mutationFn: (days: number) => api.setBackupRetention(days),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['backup-retention'] }),
  });
  const exportBackup = useMutation({
    mutationFn: api.exportBackup,
    onSuccess: (path) => {
      if (path) setMessage(`Backup exportado a: ${path}`);
    },
  });
  const importBackup = useMutation({
    mutationFn: () => api.importBackup(importMode),
    onSuccess: (summary) => {
      if (summary) {
        setMessage(
          `Importación completa: ${summary.projects} proyectos, ${summary.tasks} tareas, ${summary.topics} temas, ${summary.follow_ups} follow-ups.`,
        );
        queryClient.invalidateQueries();
      }
    },
    onError: (err) => setMessage(`Error al importar: ${err}`),
  });

  return (
    <div className="mx-auto max-w-2xl px-8 py-10">
      <h1 className="font-ultrawide text-3xl text-ink">Configuración</h1>

      <section className="mt-8 rounded-xl border border-ink-muted/15 bg-white/60 p-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-ultrawide text-lg text-ink">Notificaciones</h2>
            <p className="mt-1 text-sm text-ink-muted">Avisos de Windows para follow-ups y deadlines próximos.</p>
          </div>
          <button
            onClick={() => setNotifications.mutate(!notificationsEnabled)}
            className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
              notificationsEnabled ? 'bg-accent' : 'bg-ink-muted/30'
            }`}
          >
            <span
              className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
                notificationsEnabled ? 'translate-x-5' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>
      </section>

      <section className={cardClass}>
        <h2 className="font-ultrawide text-lg text-ink">Backup</h2>
        <p className="mt-1 text-sm text-ink-muted">
          {latestBackup
            ? `Último backup local: ${new Date(latestBackup.created_at).toLocaleString()}`
            : 'Todavía no se generó ningún backup local.'}
        </p>
        <div className="mt-3 flex items-center gap-2 text-sm text-ink-muted">
          <span>Mantener los últimos</span>
          <input
            type="number"
            min={1}
            max={60}
            value={retention ?? 14}
            onChange={(e) => setRetention.mutate(Number(e.target.value))}
            className="w-16 rounded-lg border border-ink-muted/25 bg-white px-2 py-1 text-ink"
          />
          <span>backups diarios</span>
        </div>
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            onClick={() => exportBackup.mutate()}
            disabled={exportBackup.isPending}
            className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-ink hover:brightness-95 disabled:opacity-50"
          >
            Exportar backup (Excel)
          </button>
        </div>
      </section>

      <section className={cardClass}>
        <h2 className="font-ultrawide text-lg text-ink">Importar backup</h2>
        <p className="mt-1 text-sm text-ink-muted">
          Antes de importar se crea automáticamente una copia de seguridad de los datos actuales.
        </p>
        <div className="mt-3 flex items-center gap-4 text-sm text-ink">
          <label className="flex items-center gap-1.5">
            <input
              type="radio"
              checked={importMode === 'merge'}
              onChange={() => setImportMode('merge')}
              className="accent-accent"
            />
            Combinar con los datos actuales
          </label>
          <label className="flex items-center gap-1.5">
            <input
              type="radio"
              checked={importMode === 'replace'}
              onChange={() => setImportMode('replace')}
              className="accent-accent"
            />
            Reemplazar todo
          </label>
        </div>
        <button
          onClick={() => {
            const confirmText =
              importMode === 'replace'
                ? 'Esto va a reemplazar TODOS los datos actuales por los del archivo. ¿Continuar?'
                : 'Esto va a combinar el archivo con los datos actuales. ¿Continuar?';
            if (window.confirm(confirmText)) importBackup.mutate();
          }}
          disabled={importBackup.isPending}
          className="mt-4 rounded-lg border border-ink-muted/25 px-4 py-2 text-sm font-medium text-ink hover:bg-ink/5 disabled:opacity-50"
        >
          Importar backup (Excel)...
        </button>
      </section>

      <section className={cardClass}>
        <h2 className="font-ultrawide text-lg text-ink">Google Calendar</h2>
        <p className="mt-1 text-sm text-ink-muted">
          Integración opcional, de solo lectura, para ver reuniones de Google Calendar junto a los deadlines y
          follow-ups locales en el Calendario. Está desactivada por defecto y todavía no tiene credenciales configuradas
          — el Calendario funciona igual sin ella.
        </p>
      </section>

      {message && (
        <p className="mt-4 rounded-lg border border-ink-muted/15 bg-white/60 px-4 py-3 text-sm text-ink">{message}</p>
      )}
    </div>
  );
}
