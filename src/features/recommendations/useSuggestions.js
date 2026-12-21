import { useCallback, useMemo, useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { createOutfit } from '../../services/outfits';
import { toFriendlyError } from '../../utils/errors';
import { buildSuggestions } from './engine';
import { DEFAULT_OCCASION } from './occasions';

const NO_EXCLUDED_KEYS = [];

/** Day number, so "today's look" changes every day but stays stable within a day. */
export function todaySeed() {
  return Math.floor(Date.now() / 86400000);
}

/**
 * Suggestions from the user's real items + saved outfits, plus "save as outfit" handling.
 * `outfits` is only read when it changes identity (i.e. on reload), so a freshly saved
 * suggestion stays on screen as "Saved" instead of vanishing.
 */
export function useSuggestions({ items, outfits, limit, occasion = DEFAULT_OCCASION }) {
  const { userId, preferences } = useAuth();
  const [seed, setSeed] = useState(todaySeed());
  const [savedMap, setSavedMap] = useState({});
  const [savedSuggestions, setSavedSuggestions] = useState({});
  const [seenByOccasion, setSeenByOccasion] = useState({});
  const [savingKey, setSavingKey] = useState(null);
  const [saveError, setSaveError] = useState(null);

  const favoriteColors = preferences?.favorite_colors;
  const styleTags = preferences?.style_tags;
  const locallySavedOutfits = useMemo(
    () => Object.values(savedSuggestions).map(({ suggestion }) => ({ itemIds: suggestion.itemIds })),
    [savedSuggestions],
  );
  const excludeKeys = seenByOccasion[occasion] || NO_EXCLUDED_KEYS;
  const suggestions = useMemo(
    () => {
      const generated = buildSuggestions(items || [], {
        outfits: [...(outfits || []), ...locallySavedOutfits],
        preferences: { favoriteColors, styleTags },
        occasion,
        excludeKeys,
        limit,
        seed,
      });
      const justSaved = Object.values(savedSuggestions)
        .filter((entry) => entry.seed === seed && entry.suggestion.occasion === occasion)
        .map((entry) => entry.suggestion);
      return [...justSaved, ...generated].slice(0, limit);
    },
    [
      items,
      outfits,
      favoriteColors,
      styleTags,
      locallySavedOutfits,
      savedSuggestions,
      occasion,
      excludeKeys,
      limit,
      seed,
    ],
  );

  const shuffle = useCallback(() => {
    setSeenByOccasion((current) => ({
      ...current,
      [occasion]: [...new Set([...(current[occasion] || []), ...suggestions.map((item) => item.key)])],
    }));
    setSeed((current) => current + 1);
  }, [occasion, suggestions]);

  const save = useCallback(
    async (suggestion) => {
      setSavingKey(suggestion.key);
      setSaveError(null);
      try {
        const id = await createOutfit(userId, {
          name: suggestion.name,
          notes: `Suggested for ${suggestion.occasionLabel}.`,
          itemIds: suggestion.itemIds,
        });
        setSavedMap((current) => ({ ...current, [suggestion.key]: id }));
        setSavedSuggestions((current) => ({
          ...current,
          [suggestion.key]: { suggestion, seed },
        }));
      } catch (error) {
        setSaveError(toFriendlyError(error, 'Could not save the outfit.'));
      } finally {
        setSavingKey(null);
      }
    },
    [seed, userId],
  );

  return { suggestions, savedMap, savingKey, saveError, save, shuffle };
}
