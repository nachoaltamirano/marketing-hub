import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import Logo from './brand/Logo';

/** Se muestra la primera vez que se abre la app, hasta que el usuario elige cómo empezar. */
export default function WelcomeModal() {
  const queryClient = useQueryClient();
  const init = useMutation({
    mutationFn: (withSampleData: boolean) => api.initializeWorkspace(withSampleData),
    onSuccess: () => {
      queryClient.invalidateQueries();
    },
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/70 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-xl bg-paper p-8 shadow-2xl">
        <Logo variant="on-light" height={20} className="mb-6" />
        <h1 className="font-ultrawide text-2xl text-ink">Bienvenido a Marketing Hub</h1>
        <p className="mt-2 text-sm text-ink-muted">Tu centro de trabajo de marketing. ¿Cómo querés empezar?</p>

        <div className="mt-6 flex flex-col gap-3">
          <button
            disabled={init.isPending}
            onClick={() => init.mutate(true)}
            className="rounded-lg bg-accent px-4 py-3 text-left font-medium text-ink transition hover:brightness-95 disabled:opacity-50"
          >
            Empezar con datos de ejemplo
            <span className="block text-xs font-normal text-ink/70">
              Carga proyectos y tareas de muestra para explorar la app.
            </span>
          </button>
          <button
            disabled={init.isPending}
            onClick={() => init.mutate(false)}
            className="rounded-lg border border-ink-muted/30 px-4 py-3 text-left font-medium text-ink transition hover:bg-ink/5 disabled:opacity-50"
          >
            Empezar vacía
            <span className="block text-xs font-normal text-ink-muted">Arrancar desde cero, sin datos precargados.</span>
          </button>
        </div>

        {init.isError && (
          <p className="mt-4 text-sm text-urgent">No se pudo inicializar el espacio de trabajo. Intentá de nuevo.</p>
        )}
      </div>
    </div>
  );
}
