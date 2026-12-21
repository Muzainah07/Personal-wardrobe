import { useCallback, useMemo, useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { createOutfit } from '../../services/outfits';
import { toFriendlyError } from '../../utils/errors';
import { buildSuggestions } from './engine';

/** Day number, so "today's look" changes every day but stays stable within a day. */
export function todaySeed() {
  return Math.floor(Date.now() / 86400000);
}

/**
 * Suggestions from the user's real items + saved outfits, plus "save as outfit" handling.
 * `outfits` is only read when it changes identity (i.e. on reload), so a freshly saved
 * suggestion stays on screen as "Saved" instead of vanishing.
 */
export function useSuggestions({ items, outfits, limit }) {
  const { userId, preferences } = useAuth();
  const [seed, setSeed] = useState(todaySeed());
  const [savedMap, setSavedMap] = useState({});
  const [savingKey, setSavingKey] = useState(null);
  const [saveError, setSaveError] = useState(null);

  const favoriteColors = preferences?.favorite_colors;
  const suggestions = useMemo(
    () => buildSuggestions(items || [], { outfits: outfits || [], preferences: { favoriteColors }, limit, seed }),
    [items, outfits, favoriteColors, limit, seed],
  );

  const shuffle = useCallback(() => {
    setSavedMap({});
    setSeed((current) => current + 1);
  }, []);

  const save = useCallback(
    async (suggestion) => {
      setSavingKey(suggestion.key);
      setSaveError(null);
      try {
        const id = await createOutfit(userId, {
          name: suggestion.name,
          notes: null,
          itemIds: suggestion.itemIds,
        });
        setSavedMap((current) => ({ ...current, [suggestion.key]: id }));
      } catch (error) {
        setSaveError(toFriendlyError(error, 'Could not save the outfit.'));
      } finally {
        setSavingKey(null);
      }
    },
    [userId],
  );

  return { suggestions, savedMap, savingKey, saveError, save, shuffle };
}
