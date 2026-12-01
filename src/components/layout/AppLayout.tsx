import { useEffect } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { listen } from '@tauri-apps/api/event';
import Sidebar from './Sidebar';
import TaskQuickView from './TaskQuickView';

export default function AppLayout() {
  const navigate = useNavigate();

  // El backend emite "open-task" cuando se hace click en "Abrir tarea" de una notificación de Windows.
  useEffect(() => {
    const unlisten = listen<string>('open-task', (event) => {
      navigate(`/tareas/${event.payload}`);
    });
    return () => {
      unlisten.then((fn) => fn());
    };
  }, [navigate]);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-paper">
      <Sidebar />
      <main className="flex-1 overflow-y-auto">
        <Outlet />
      </main>
      <TaskQuickView />
    </div>
  );
}
