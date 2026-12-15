import { rpcForUser } from "./client";

/**
 * Forhåndslasting: deltakerlista og premiene i mottatte kalendere hentes når appen starter,
 * så «Gårsdagens resultater» og premiene er klare når kalenderen åpnes (i stedet for å dukke opp etterpå).
 */
type Entry = { at: number; promise: Promise<unknown | null>; data?: unknown };
const caches = new Map<string, Map<string, Entry>>();
const FRESH = 120000;

function cacheFor(fn: string) {
  let cache = caches.get(fn);
  if (!cache) caches.set(fn, cache = new Map());
  return cache;
}
/** Henter (eller gjenbruker en fersk/pågående henting av) et kall for kalenderen. */
export function prefetch(fn: "get_luke_participants" | "get_luke_prizes", userId: string, calendarId: string): Promise<unknown | null> {
  const cache = cacheFor(fn), key = `${userId}:${calendarId}`, hit = cache.get(key);
  if (hit && Date.now() - hit.at < FRESH) return hit.promise;
  const entry: Entry = { at: Date.now(), promise: Promise.resolve(null) };
  entry.promise = Promise.resolve(rpcForUser(userId, fn, { p_calendar_id: calendarId }))
    .then(({ data, error }) => {
      if (error || data === null || data === undefined) { cache.delete(key); return null; }
      entry.data = data;
      return data;
    })
    .catch(() => { cache.delete(key); return null; });
  cache.set(key, entry);
  return entry.promise;
}
/** Ferdig hentet data (eller undefined). */
export function warmData(fn: "get_luke_participants" | "get_luke_prizes", userId: string, calendarId: string): unknown {
  return cacheFor(fn).get(`${userId}:${calendarId}`)?.data;
}
/** Nyere data fra en vanlig henting. */
export function storeWarm(fn: "get_luke_participants" | "get_luke_prizes", userId: string, calendarId: string, data: unknown) {
  cacheFor(fn).set(`${userId}:${calendarId}`, { at: Date.now(), promise: Promise.resolve(data), data });
}
