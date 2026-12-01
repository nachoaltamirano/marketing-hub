import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import type { SearchEntityType, SearchResult } from '../lib/types';

const ENTITY_LABELS: Record<SearchEntityType, string> = {
  project: 'Proyecto',
  task: 'Tarea',
  topic: 'Tema',
  follow_up: 'Follow-up',
  resource: 'Recurso',
};

function resultLink(result: SearchResult): string {
  switch (result.entity_type) {
    case 'project':
      return `/proyectos/${result.entity_id}`;
    case 'task':
      return `/tareas/${result.entity_id}`;
    case 'topic':
      return `/temas/${result.entity_id}`;
    case 'follow_up':
      return result.context_id ? `/tareas/${result.context_id}` : '/follow-ups';
    case 'resource':
      return '/recursos';
  }
}

export default function SearchPage() {
  const [query, setQuery] = useState('');
  const { data: results, isFetching } = useQuery({
    queryKey: ['search', query],
    queryFn: () => api.search(query),
    enabled: query.trim().length > 0,
  });

  return (
    <div className="mx-auto max-w-3xl px-8 py-10">
      <h1 className="font-ultrawide text-3xl text-ink">Búsqueda</h1>
      <input
        autoFocus
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Buscar proyectos, tareas, temas, follow-ups..."
        className="mt-6 w-full rounded-lg border border-ink-muted/25 bg-white px-4 py-3 text-ink focus:border-accent focus:outline-none"
      />
      <ul className="mt-6 space-y-2">
        {(results ?? []).map((result) => (
          <li key={`${result.entity_type}-${result.entity_id}`}>
            <Link
              to={resultLink(result)}
              className="flex items-center justify-between rounded-lg border border-ink-muted/15 bg-white/60 px-4 py-3 hover:border-accent hover:bg-white"
            >
              <span className="text-sm font-medium text-ink">{result.title}</span>
              <span className="text-xs uppercase tracking-wide text-ink-muted">{ENTITY_LABELS[result.entity_type]}</span>
            </Link>
          </li>
        ))}
        {query.trim() && !isFetching && (results ?? []).length === 0 && (
          <p className="text-sm text-ink-muted">Sin resultados para "{query}".</p>
        )}
      </ul>
    </div>
  );
}
