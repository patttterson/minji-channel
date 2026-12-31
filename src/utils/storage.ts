export const mePlayer = storage.defineItem<string>('sync:mePlayer', { fallback: '' });
export const favoritesCompact = storage.defineItem<boolean>('sync:favoritesCompact', { fallback: false });
export const favorites = storage.defineItem<{ id: string; name: string; }[]>('sync:favorites', { fallback: [] });

// im not evil osk see
export const sessionId = storage.defineItem<string>('local:sessionId', { init: () => crypto.randomUUID() });
export const api = async (path: string) => {
  const key = `local:api:${path}` as const;
  const hit = await storage.getItem<{ until: number; res: any }>(key);
  if (hit && hit.until > Date.now()) return hit.res;
  const res = await fetch(`${location.origin}/api${path}`, { headers: { 'X-Session-ID': await sessionId.getValue(), 'X-Client': `minji-channel/${browser.runtime.getManifest().version}` } }).then(r => r.json()).catch(() => null);
  if (res?.success && res.cache?.cached_until) await storage.setItem(key, { until: res.cache.cached_until, res });
  return res;
};
