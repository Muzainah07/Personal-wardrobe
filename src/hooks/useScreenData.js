import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toFriendlyError } from '../utils/errors';

/**
 * Loads data when a screen opens and again every time it comes back into focus.
 *
 * returns { data, loading, refreshing, error, reload, setData }
 *  - loading    true only for the very first load (no data yet)
 *  - refreshing true while reloading with data already on screen
 *  - error      friendly message (old data stays visible if there is any)
 *
 * `loader` may use values from props/context; list them in `deps` so a change reloads.
 */
export function useScreenData(loader, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, refreshing: false, error: null });
  const requestId = useRef(0);
  const mounted = useRef(true);
  const loaderRef = useRef(loader);
  loaderRef.current = loader;

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const reload = useCallback(async () => {
    const id = requestId.current + 1;
    requestId.current = id;
    setState((current) => ({
      ...current,
      loading: current.data === null,
      refreshing: current.data !== null,
      error: null,
    }));
    try {
      const data = await loaderRef.current();
      if (mounted.current && id === requestId.current) {
        setState({ data, loading: false, refreshing: false, error: null });
      }
    } catch (error) {
      if (mounted.current && id === requestId.current) {
        setState((current) => ({
          ...current,
          loading: false,
          refreshing: false,
          error: toFriendlyError(error, 'Could not load data.'),
        }));
      }
    }
  }, deps);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  const setData = useCallback((updater) => {
    setState((current) => ({
      ...current,
      data: typeof updater === 'function' ? updater(current.data) : updater,
    }));
  }, []);

  return { ...state, reload, setData };
}
