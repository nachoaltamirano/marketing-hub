import { NavLink } from 'react-router-dom';
import Logo from '../brand/Logo';
import { useUiStore } from '../../store/ui';

interface NavItem {
  to: string;
  label: string;
  end?: boolean;
}

const MAIN_ITEMS: NavItem[] = [
  { to: '/', label: 'Inicio', end: true },
  { to: '/proyectos', label: 'Proyectos' },
  { to: '/temas', label: 'Temas' },
  { to: '/tareas', label: 'Tareas' },
  { to: '/follow-ups', label: 'Follow-ups' },
  { to: '/calendario', label: 'Calendario' },
  { to: '/recursos', label: 'Recursos' },
  { to: '/favoritos', label: 'Favoritos' },
];

const SECONDARY_ITEMS: NavItem[] = [
  { to: '/buscar', label: 'Búsqueda' },
  { to: '/papelera', label: 'Papelera' },
];

const FOOTER_ITEMS: NavItem[] = [{ to: '/configuracion', label: 'Configuración' }];

function NavList({ items, collapsed }: { items: NavItem[]; collapsed: boolean }) {
  return (
    <nav className="flex flex-col gap-0.5">
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end ?? false}
          className={({ isActive }) =>
            `rounded-md px-3 py-2 text-sm font-medium transition-colors ${collapsed ? 'text-center' : ''} ${
              isActive ? 'bg-accent text-ink' : 'text-paper/80 hover:bg-white/5 hover:text-paper'
            }`
          }
        >
          {collapsed ? item.label.slice(0, 1) : item.label}
        </NavLink>
      ))}
    </nav>
  );
}

export default function Sidebar() {
  const { sidebarCollapsed, toggleSidebar } = useUiStore();

  return (
    <aside
      className={`flex h-full shrink-0 flex-col bg-ink transition-[width] duration-150 ${sidebarCollapsed ? 'w-16' : 'w-60'}`}
    >
      <div className="flex items-center justify-between px-4 py-5">
        {!sidebarCollapsed && <Logo variant="on-dark" height={22} />}
        <button
          onClick={toggleSidebar}
          aria-label={sidebarCollapsed ? 'Expandir menú' : 'Colapsar menú'}
          className="ml-auto rounded p-1 text-paper/60 hover:bg-white/10 hover:text-paper"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path
              d={sidebarCollapsed ? 'M6 3l5 5-5 5' : 'M10 3l-5 5 5 5'}
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-2">
        <NavList items={MAIN_ITEMS} collapsed={sidebarCollapsed} />
        <div className="my-3 border-t border-white/10" />
        <NavList items={SECONDARY_ITEMS} collapsed={sidebarCollapsed} />
      </div>

      <div className="border-t border-white/10 px-2 py-2">
        <NavList items={FOOTER_ITEMS} collapsed={sidebarCollapsed} />
      </div>
    </aside>
  );
}
