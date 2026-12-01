import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import Modal, { fieldLabelClass, submitButtonClass, textInputClass } from '../components/Modal';

function NewTopicModal({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const [name, setName] = useState('');

  const create = useMutation({
    mutationFn: () => api.createTopic({ name: name.trim() }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['topics'] });
      onClose();
    },
  });

  return (
    <Modal title="Nuevo tema" onClose={onClose}>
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
            placeholder="Ej: Partnerships"
            className={textInputClass}
          />
        </div>
        <button type="submit" disabled={!name.trim() || create.isPending} className={submitButtonClass}>
          Crear tema
        </button>
      </form>
    </Modal>
  );
}

export default function TopicsPage() {
  const [showNew, setShowNew] = useState(false);
  const { data: topics } = useQuery({ queryKey: ['topics'], queryFn: api.listTopics });

  return (
    <div className="mx-auto max-w-4xl px-8 py-10">
      <div className="flex items-center justify-between">
        <h1 className="font-ultrawide text-3xl text-ink">Temas</h1>
        <button
          onClick={() => setShowNew(true)}
          className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-ink hover:brightness-95"
        >
          + Nuevo tema
        </button>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {(topics ?? []).map((topic) => (
          <Link
            key={topic.id}
            to={`/temas/${topic.id}`}
            className="rounded-full border border-ink-muted/25 bg-white/60 px-4 py-1.5 text-sm font-medium text-ink transition hover:border-accent hover:bg-white"
          >
            {topic.name}
          </Link>
        ))}
      </div>

      {showNew && <NewTopicModal onClose={() => setShowNew(false)} />}
    </div>
  );
}
