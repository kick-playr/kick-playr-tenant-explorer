'use client';
import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';

const navigationEvent = 'explorer-navigation';
function subscribe(notify: () => void) {
  window.addEventListener('popstate', notify);
  window.addEventListener(navigationEvent, notify);
  return () => {
    window.removeEventListener('popstate', notify);
    window.removeEventListener(navigationEvent, notify);
  };
}
const snapshot = () => window.location.search;
const serverSnapshot = () => '';

/** Update only navigation identifiers. Never pass credentials or form drafts. */
export function navigateQuery(changes: Record<string, string | null>, replace = false) {
  const url = new URL(window.location.href);
  for (const [key, value] of Object.entries(changes)) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  if (url.href === window.location.href) return;
  const index = Number(window.history.state?.explorerIndex ?? 0);
  window.history[replace ? 'replaceState' : 'pushState'](
    { ...window.history.state, explorerIndex: index + (replace ? 0 : 1) }, '', url,
  );
  window.dispatchEvent(new window.Event(navigationEvent));
}

export function useQueryState<T extends string>(key: string, fallback: T, allowed?: readonly T[]) {
  const search = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const candidate = new URLSearchParams(search).get(key) as T | null;
  const value = candidate && (!allowed || allowed.includes(candidate)) ? candidate : fallback;
  const set = useCallback((next: T | ((previous: T) => T)) => {
    const current = new URLSearchParams(window.location.search).get(key) as T | null;
    const previous = current && (!allowed || allowed.includes(current)) ? current : fallback;
    navigateQuery({ [key]: typeof next === 'function' ? next(previous) : next });
  }, [key, fallback, allowed]);
  return [value, set] as const;
}

/** Guard browser Back/Forward as well as tab buttons. Restore cancelled traversal. */
export function useNavigationGuard(busy: boolean, dirty: boolean, discard: () => void) {
  const current = useRef({ busy, dirty, discard });
  useEffect(() => { current.current = { busy, dirty, discard }; }, [busy, dirty, discard]);
  useEffect(() => {
    if (window.history.state?.explorerIndex == null)
      window.history.replaceState({ ...window.history.state, explorerIndex: 0 }, '');
    let index = Number(window.history.state.explorerIndex);
    let restoring = false;
    const update = () => { index = Number(window.history.state?.explorerIndex ?? 0); };
    const traverse = (event: PopStateEvent) => {
      const next = Number(event.state?.explorerIndex ?? 0);
      if (restoring) { restoring = false; return; }
      const { busy, dirty, discard } = current.current;
      if (busy || (dirty && !window.confirm('Discard unsaved changes?'))) {
        event.stopImmediatePropagation();
        if (index !== next) { restoring = true; window.history.go(index - next); }
        return;
      }
      index = next;
      if (dirty) discard();
    };
    window.addEventListener(navigationEvent, update);
    window.addEventListener('popstate', traverse, true);
    return () => {
      window.removeEventListener(navigationEvent, update);
      window.removeEventListener('popstate', traverse, true);
    };
  }, []);
}
