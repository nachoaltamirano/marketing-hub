import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import Modal, { fieldLabelClass, submitButtonClass, textInputClass } from './Modal';
import RichTextEditor from './RichTextEditor';

interface NewTaskModalProps {
  onClose: () => void;
  defaultProjectId?: string;
  defaultTopicId?: string;
}

export default function NewTaskModal({ onClose, defaultProjectId, defaultTopicId }: NewTaskModalProps) {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [showDetails, setShowDetails] = useState(false);
  const [projectId, setProjectId] = useState(defaultProjectId ?? '');
  const [topicIds, setTopicIds] = useState<string[]>(defaultTopicId ? [defaultTopicId] : []);

  const { data: projects } = useQuery({ queryKey: ['projects'], queryFn: api.listProjects });
  const { data: topics } = useQuery({ queryKey: ['topics'], queryFn: api.listTopics });

  const create = useMutation({
    mutationFn: () =>
      api.createTask({
        title: title.trim(),
        description_html: description || null,
        project_id: projectId || null,
        topic_ids: topicIds.length > 0 ? topicIds : null,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      onClose();
    },
  });

  function toggleTopic(id: string) {
    setTopicIds((current) => (current.includes(id) ? current.filter((t) => t !== id) : [...current, id]));
  }

  return (
    <Modal title="Nueva tarea" onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (title.trim()) create.mutate();
        }}
        className="space-y-4"
      >
        <div>
          <label className={fieldLabelClass}>Título</label>
          <input
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ej: Armar banner para la nueva Elite 3"
            className={textInputClass}
          />
        </div>

        <div>
          <label className={fieldLabelClass}>Descripción</label>
          <RichTextEditor
            content={description}
            onChange={setDescription}
            placeholder="Qué hay que hacer, contexto, notas..."
          />
        </div>

        {!showDetails && (
          <button
            type="button"
            onClick={() => setShowDetails(true)}
            className="text-sm font-medium text-ink-muted hover:text-ink"
          >
            + Agregar detalles
          </button>
        )}

        {showDetails && (
          <div className="space-y-3 rounded-lg border border-ink-muted/15 p-3">
            <div>
              <label className={fieldLabelClass}>Proyecto</label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full rounded-lg border border-ink-muted/25 bg-white px-3 py-2 text-sm text-ink"
              >
                <option value="">Sin proyecto</option>
                {(projects ?? []).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={fieldLabelClass}>Temas</label>
              <div className="flex flex-wrap gap-1.5">
                {(topics ?? []).map((topic) => (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => toggleTopic(topic.id)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium ${
                      topicIds.includes(topic.id)
                        ? 'border-accent bg-accent text-ink'
                        : 'border-ink-muted/25 bg-white text-ink-muted'
                    }`}
                  >
                    {topic.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        <button type="submit" disabled={!title.trim() || create.isPending} className={submitButtonClass}>
          Crear tarea
        </button>
      </form>
    </Modal>
  );
}
