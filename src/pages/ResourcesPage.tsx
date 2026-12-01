import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { openUrl } from '@tauri-apps/plugin-opener';
import { api } from '../lib/api';

const dashedInputClass =
  'rounded-lg border border-dashed border-ink-muted/30 bg-transparent px-2.5 py-1.5 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none';

function ResourceGroupCard({ groupId, groupName }: { groupId: string; groupName: string }) {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [renaming, setRenaming] = useState(false);
  const [newName, setNewName] = useState(groupName);

  const { data: resources } = useQuery({ queryKey: ['resources'], queryFn: api.listResources });
  const groupResources = (resources ?? []).filter((r) => r.group_id === groupId);

  const create = useMutation({
    mutationFn: () => api.createResource(groupId, title.trim(), url.trim()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['resources'] });
      setTitle('');
      setUrl('');
    },
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.deleteResource(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['resources'] }),
  });
  const rename = useMutation({
    mutationFn: () => api.renameResourceGroup(groupId, newName.trim()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['resource-groups'] });
      setRenaming(false);
    },
  });
  const removeGroup = useMutation({
    mutationFn: () => api.deleteResourceGroup(groupId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['resource-groups'] });
      queryClient.invalidateQueries({ queryKey: ['resources'] });
    },
  });

  return (
    <div className="rounded-xl border border-ink-muted/15 bg-white/60 p-5">
      <div className="flex items-center justify-between gap-2">
        {renaming ? (
          <input
            autoFocus
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onBlur={() => newName.trim() && rename.mutate()}
            onKeyDown={(e) => e.key === 'Enter' && rename.mutate()}
            className="font-ultrawide text-lg text-ink focus:outline-none"
          />
        ) : (
          <h3
            onClick={() => setRenaming(true)}
            className="cursor-text font-ultrawide text-lg text-ink"
            title="Click para renombrar"
          >
            {groupName}
          </h3>
        )}
        <button
          onClick={() => {
            if (window.confirm(`¿Eliminar el grupo "${groupName}" y sus links?`)) removeGroup.mutate();
          }}
          className="text-xs text-ink-muted hover:text-urgent"
        >
          Eliminar grupo
        </button>
      </div>

      <ul className="mt-3 space-y-1.5">
        {groupResources.map((resource) => (
          <li key={resource.id} className="flex items-center justify-between gap-2">
            <button
              onClick={() => openUrl(resource.url)}
              className="truncate text-sm font-medium text-ink underline-offset-2 hover:text-accent hover:underline"
              title={resource.url}
            >
              {resource.title}
            </button>
            <button
              onClick={() => remove.mutate(resource.id)}
              className="shrink-0 text-xs text-ink-muted hover:text-urgent"
            >
              ✕
            </button>
          </li>
        ))}
        {groupResources.length === 0 && <p className="text-sm text-ink-muted">Sin links todavía.</p>}
      </ul>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (title.trim() && url.trim()) create.mutate();
        }}
        className="mt-3 flex flex-col gap-1.5"
      >
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Título" className={dashedInputClass} />
        <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://..." className={dashedInputClass} />
        <button type="submit" className="self-start text-xs font-medium text-accent hover:underline">
          + Agregar link
        </button>
      </form>
    </div>
  );
}

export default function ResourcesPage() {
  const queryClient = useQueryClient();
  const [groupName, setGroupName] = useState('');
  const { data: groups } = useQuery({ queryKey: ['resource-groups'], queryFn: api.listResourceGroups });

  const createGroup = useMutation({
    mutationFn: () => api.createResourceGroup(groupName.trim()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['resource-groups'] });
      setGroupName('');
    },
  });

  return (
    <div className="mx-auto max-w-4xl px-8 py-10">
      <h1 className="font-ultrawide text-3xl text-ink">Recursos</h1>
      <p className="mt-2 text-sm text-ink-muted">
        Links de referencia que usás seguido: guías de marca, drives, portales de agencia.
      </p>

      {groups && groups.length === 0 && (
        <p className="mt-6 text-sm text-ink-muted">Todavía no hay grupos. Creá el primero abajo.</p>
      )}

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {(groups ?? []).map((g) => (
          <ResourceGroupCard key={g.id} groupId={g.id} groupName={g.name} />
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (groupName.trim()) createGroup.mutate();
        }}
        className="mt-6"
      >
        <input
          value={groupName}
          onChange={(e) => setGroupName(e.target.value)}
          placeholder="+ Nuevo grupo (ej: Brand guidelines)"
          className="w-full max-w-xs rounded-lg border border-dashed border-ink-muted/30 bg-transparent px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
        />
      </form>
    </div>
  );
}
