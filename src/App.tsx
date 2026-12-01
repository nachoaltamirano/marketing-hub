import { useQuery } from '@tanstack/react-query';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { api } from './lib/api';
import AppLayout from './components/layout/AppLayout';
import WelcomeModal from './components/WelcomeModal';
import HomePage from './pages/HomePage';
import ProjectsPage from './pages/ProjectsPage';
import ProjectDetailPage from './pages/ProjectDetailPage';
import TopicsPage from './pages/TopicsPage';
import TopicDetailPage from './pages/TopicDetailPage';
import TasksPage from './pages/TasksPage';
import TaskDetailPage from './pages/TaskDetailPage';
import FollowUpsPage from './pages/FollowUpsPage';
import CalendarPage from './pages/CalendarPage';
import ResourcesPage from './pages/ResourcesPage';
import FavoritesPage from './pages/FavoritesPage';
import SearchPage from './pages/SearchPage';
import TrashPage from './pages/TrashPage';
import SettingsPage from './pages/SettingsPage';

export default function App() {
  const { data: initialized, isLoading } = useQuery({
    queryKey: ['workspace-initialized'],
    queryFn: api.isWorkspaceInitialized,
  });

  if (isLoading) return null;

  return (
    <BrowserRouter>
      {initialized === false && <WelcomeModal />}
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<HomePage />} />
          <Route path="proyectos" element={<ProjectsPage />} />
          <Route path="proyectos/:id" element={<ProjectDetailPage />} />
          <Route path="temas" element={<TopicsPage />} />
          <Route path="temas/:id" element={<TopicDetailPage />} />
          <Route path="tareas" element={<TasksPage />} />
          <Route path="tareas/:id" element={<TaskDetailPage />} />
          <Route path="follow-ups" element={<FollowUpsPage />} />
          <Route path="calendario" element={<CalendarPage />} />
          <Route path="recursos" element={<ResourcesPage />} />
          <Route path="favoritos" element={<FavoritesPage />} />
          <Route path="buscar" element={<SearchPage />} />
          <Route path="papelera" element={<TrashPage />} />
          <Route path="configuracion" element={<SettingsPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
