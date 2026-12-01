import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import Modal, { fieldLabelClass, submitButtonClass, textInputClass } from '../components/Modal';

function NewProjectModal({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const create = useMutation({
    mutationFn: () => api.createProject({ name: name.trim(), description: description.trim() || null }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      onClose();
    },
  });

  return (
    <Modal title="Nuevo proyecto" onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) create.mutate();
        }}
        className="space-y-4"
      >
        <div>
          <label className={fieldLabelClass}>Nombre</label>
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ej: Carrera Baires 15K"
            className={textInputClass}
          />
        </div>
        <div>
          <label className={fieldLabelClass}>Descripción</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            className={textInputClass}
          />
        </div>
        <button type="submit" disabled={!name.trim() || create.isPending} className={submitButtonClass}>
          Crear proyecto
        </button>
      </form>
    </Modal>
  );
}

export default function ProjectsPage() {
  const [showNew, setShowNew] = useState(false);
  const { data: projects } = useQuery({ queryKey: ['projects'], queryFn: api.listProjects });

  return (
    <div className="mx-auto max-w-5xl px-8 py-10">
      <div className="flex items-center justify-between">
        <h1 className="font-ultrawide text-3xl text-ink">Proyectos</h1>
        <button
          onClick={() => setShowNew(true)}
          className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-ink hover:brightness-95"
        >
          + Nuevo proyecto
        </button>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {(projects ?? []).map((project) => (
          <Link
            key={project.id}
            to={`/proyectos/${project.id}`}
            className="block rounded-xl border border-ink-muted/15 bg-white/60 p-5 transition hover:border-accent hover:bg-white"
          >
            <h3 className="font-ultrawide text-lg text-ink">{project.name}</h3>
            {project.description && (
              <p className="mt-2 text-sm text-ink-muted line-clamp-2">{project.description}</p>
            )}
          </Link>
        ))}
      </div>

      {showNew && <NewProjectModal onClose={() => setShowNew(false)} />}
    </div>
  );
}
