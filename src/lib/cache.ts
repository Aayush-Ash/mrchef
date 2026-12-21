/**
 * Small in-process TTL cache. Enough for one server; put Redis behind the same
 * interface when the app runs on more than one instance.
 */
export interface Cache<V> {
  get(key: string): V | undefined;
  set(key: string, value: V, ttlMs?: number): void;
  delete(key: string): void;
}

export function createCache<V>(defaultTtlMs: number, maxEntries = 1000): Cache<V> {
  const store = new Map<string, { value: V; expires: number }>();
  return {
    get(key) {
      const hit = store.get(key);
      if (!hit) return undefined;
      if (hit.expires < Date.now()) {
        store.delete(key);
        return undefined;
      }
      return hit.value;
    },
    set(key, value, ttlMs = defaultTtlMs) {
      if (store.size >= maxEntries) {
        const oldest = store.keys().next().value;
        if (oldest !== undefined) store.delete(oldest);
      }
      store.set(key, { value, expires: Date.now() + ttlMs });
    },
    delete(key) {
      store.delete(key);
    },
  };
}
