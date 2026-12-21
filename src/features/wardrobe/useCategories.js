import { useCallback, useEffect, useState } from 'react';
import { fetchCategories } from '../../services/categories';
import { toFriendlyError } from '../../utils/errors';

/** Loads the category list (with database ids) once. */
export function useCategories() {
  const [state, setState] = useState({ categories: [], loading: true, error: null });

  const load = useCallback(async () => {
    setState((current) => ({ ...current, loading: true, error: null }));
    try {
      const categories = await fetchCategories();
      setState({ categories, loading: false, error: null });
    } catch (error) {
      setState({ categories: [], loading: false, error: toFriendlyError(error, 'Could not load categories.') });
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { ...state, reload: load };
}
