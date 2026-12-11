import { useState, useSyncExternalStore } from 'react';
import type { Table } from './schema';

// ---------------------------------------------------------------------------
// A tiny reactive layer over SQLite.
// Every table has a version counter. Repos call notify('posts') after a write;
// every useQuery() that lists that table re-runs its (sync) query.
// ---------------------------------------------------------------------------

const versions: Record<string, number> = {};
const listeners = new Set<() => void>();
const changeListeners = new Set<(tables: Table[]) => void>();

export function notify(...tables: Table[]) {
  for (const t of tables) versions[t] = (versions[t] ?? 0) + 1;
  listeners.forEach((l) => l());
  changeListeners.forEach((l) => l(tables));
}

/** Non-React listener for every notify() . Returns an unsubscribe. */
export function onDataChange(fn: (tables: Table[]) => void): () => void {
  changeListeners.add(fn);
  return () => {
    changeListeners.delete(fn);
  };
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

/**
 * Run a synchronous repo read and re-run it whenever one of `tables` changes.
 *
 *   const posts = useQuery(['posts'], () => listPosts({ boardId }), [boardId]);
 *
 * `deps` are extra values the query closes over (like useMemo deps).
 */
export function useQuery<T>(tables: Table[], query: () => T, deps: readonly unknown[] = []): T {
  const key = tables.join('|');
  const stamp = useSyncExternalStore(subscribe, () => key.split('|').map((t) => versions[t] ?? 0).join('.'));
  const inputs = [key, stamp, ...deps];
  const [cache, setCache] = useState(() => ({ inputs, value: query() }));
  if (!sameInputs(cache.inputs, inputs)) {
    // inputs changed: re-run the query right now (render-time state update, no extra frame)
    const next = { inputs, value: query() };
    setCache(next);
    return next.value;
  }
  return cache.value;
}

function sameInputs(a: readonly unknown[], b: readonly unknown[]) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (!Object.is(a[i], b[i])) return false;
  return true;
}
