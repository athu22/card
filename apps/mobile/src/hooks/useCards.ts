import type { BusinessCard } from '@smartcard/shared';
import { useCallback, useEffect, useState } from 'react';
import { listMyCards } from '../services/cards.service';
import { useAuth } from './useAuth';

export function useCards() {
  const { user, configured } = useAuth();
  const userId = user?.id ?? null;
  const [cards, setCards] = useState<BusinessCard[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const fetchCards = useCallback(
    async (isRefresh = false) => {
      if (!configured || !userId) {
        setCards([]);
        setLoading(false);
        return;
      }

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      try {
        const result = await listMyCards(userId);
        setCards(result);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load business cards');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [configured, userId]
  );

  useEffect(() => {
    fetchCards(false);
  }, [fetchCards]);

  const refresh = useCallback(() => fetchCards(true), [fetchCards]);

  return {
    cards,
    loading,
    refreshing,
    error,
    refresh,
    setCards,
  };
}
