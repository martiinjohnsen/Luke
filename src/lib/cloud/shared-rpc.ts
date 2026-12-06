import { rpcForUser } from "./client";
import { competitionRunning } from "@/lib/center-competition";

/**
 * Samme henting fra flere steder samtidig (f.eks. alle konkurransene i en luke som henter dagens resultater):
 * én forespørsel deles, og svaret gjenbrukes noen sekunder. Feil gjenbrukes ikke.
 */
type Result = Awaited<ReturnType<typeof rpcForUser>>;
const cache = new Map<string, { at: number; promise: Promise<Result> }>();
export function sharedRpc(userId: string, name: string, args: Record<string, unknown>, maxAge = 5000): Promise<Result> {
  const key = `${userId}|${name}|${JSON.stringify(args)}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < maxAge) return hit.promise;
  const promise = Promise.resolve(rpcForUser(userId, name, args)).then(
    (result) => { if (result.error) cache.delete(key); return result; },
    (error) => { cache.delete(key); throw error; },
  );
  cache.set(key, { at: Date.now(), promise });
  return promise;
}
/** Etter en innsending: neste henting skal være fersk. */
export function forgetShared(name: string) {
  for (const key of cache.keys()) if (key.split("|")[1] === name) cache.delete(key);
}
/** Jevnlige hentinger i bakgrunnen: bare når appen vises, og ikke mens en konkurranse pågår (ingenting flytter seg da). */
export function backgroundOk() {
  return document.visibilityState === "visible" && !competitionRunning();
}
