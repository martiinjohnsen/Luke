"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { rpcForUser } from "@/lib/cloud/client";
import { useAccount } from "./account-provider";
import { Icon } from "./icons";

/** En usett innsending til utfordringen (eieren). */
export type UnseenEntry = { calendarId: string; day: number; userId: string; at: string };

// Felles for alle kalenderkortene: hentes én gang (og på nytt når appen vises igjen), ikke per kort.
let cache: { user: string; at: number; data: UnseenEntry[] } | null = null;
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();
function load(user: string, force = false) {
  if (!force && cache?.user === user && Date.now() - cache.at < 15000) return;
  if (loading) return;
  loading = Promise.resolve(rpcForUser(user, "get_luke_unseen_entries", {})).then(({ data, error }) => {
    if (!error && Array.isArray(data)) { cache = { user, at: Date.now(), data: data as UnseenEntry[] }; listeners.forEach((listener) => listener()); }
  }).catch(() => {}).finally(() => { loading = null; });
}

/** Usette innsendinger til utfordringen i kalenderne du eier (nyeste først). */
export function useUnseenEntries(): UnseenEntry[] {
  const { user } = useAccount();
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!user) return;
    const update = () => setTick((tick) => tick + 1);
    listeners.add(update);
    load(user.id, true);
    const visible = () => { if (document.visibilityState === "visible") load(user.id); };
    document.addEventListener("visibilitychange", visible);
    return () => { listeners.delete(update); document.removeEventListener("visibilitychange", visible); };
  }, [user?.id]);
  return user && cache?.user === user.id ? cache.data : [];
}

/** Lenken som åpner konkurranseoversikten på innsendingen (uten å åpne den). */
export function entryHash(entry: { day: number; userId: string }) { return `#utfordring-${entry.day}-${entry.userId}`; }
export function parseEntryHash(hash: string): { day: number; user: string } | null {
  const match = /^#utfordring-(\d{1,2})-([\w-]+)$/.exec(hash);
  return match ? { day: Number(match[1]), user: match[2] } : null;
}

/** Forsiden: nye innsendinger til utfordringen. Trykk tar deg til den nyeste. */
export function CompetitionBadge({ calendarId }: { calendarId: string }) {
  const list = useUnseenEntries().filter((entry) => entry.calendarId === calendarId);
  if (!list.length) return null;
  return (
    <Link className="greeting-badge glass-choice" href={`/calendar/${calendarId}${entryHash(list[0])}`} aria-label={`${list.length} ${list.length === 1 ? "ny innsending" : "nye innsendinger"} til utfordringen`}>
      <Icon name="trophy" size={14} /><span>{list.length}</span>
    </Link>
  );
}
