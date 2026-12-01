import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import type { FavoriteEntityType } from '../lib/types';

export default function FavoriteButton({ entityType, entityId }: { entityType: FavoriteEntityType; entityId: string }) {
  const queryClient = useQueryClient();
  const { data: isFavorite } = useQuery({
    queryKey: ['favorite', entityType, entityId],
    queryFn: () => api.isFavorite(entityType, entityId),
  });
  const toggle = useMutation({
    mutationFn: () => api.toggleFavorite(entityType, entityId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['favorite', entityType, entityId] });
      queryClient.invalidateQueries({ queryKey: ['favorites'] });
    },
  });

  const label = isFavorite ? 'Quitar de favoritos' : 'Marcar como favorito';

  return (
    <button
      onClick={() => toggle.mutate()}
      aria-label={label}
      title={label}
      className={`text-xl leading-none ${isFavorite ? 'text-accent' : 'text-ink-muted/40 hover:text-ink-muted'}`}
    >
      {isFavorite ? '★' : '☆'}
    </button>
  );
}
