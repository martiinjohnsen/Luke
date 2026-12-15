"use client";
import { useEffect, useState } from "react";
import type { AdventCalendar, Door, PrizeBasis, Theme } from "@/lib/model";
import { prefetch, warmData } from "@/lib/cloud/warm";
import { useAccount } from "./account-provider";
import { Dialog } from "./dialog";
import { Celebration } from "./door-transition";
import { DoorReveal } from "./recipient-view";

/** En premie du har vunnet: dagen, plasseringen og innholdet. */
export type WonPrize = { day: number; rank: number; places: number; basis?: PrizeBasis; door: Door };

/** Premiene du har vunnet i kalenderen (hentes fra tjeneren; bare vinnerne får innholdet). */
export function usePrizes(calendarId: string, enabled: boolean): { ready: boolean; prizes: WonPrize[] } {
  const { user } = useAccount();
  const key = `${user?.id ?? ""}:${calendarId}`;
  const [state, setState] = useState<{ key: string; prizes: WonPrize[] } | null>(() => { const prizes = user ? warmData("get_luke_prizes", user.id, calendarId) as WonPrize[] | undefined : undefined; return prizes ? { key, prizes } : null; });
  useEffect(() => {
    if (!user || !enabled) return;
    let alive = true;
    void prefetch("get_luke_prizes", user.id, calendarId).then((data) => { if (alive) setState({ key, prizes: Array.isArray(data) ? data as WonPrize[] : [] }); });
    return () => { alive = false; };
  }, [key, enabled]);
  if (!enabled || !user) return { ready: true, prizes: [] };
  return state?.key === key ? { ready: true, prizes: state.prizes } : { ready: false, prizes: [] };
}

/** Premiene som er vist på denne enheten. */
const seenKey = (userId: string, calendarId: string) => `luke:prizes-seen:${userId}:${calendarId}`;
export function unseenPrizes(userId: string, calendarId: string, prizes: WonPrize[]): WonPrize[] {
  try {
    const seen = JSON.parse(localStorage.getItem(seenKey(userId, calendarId)) ?? "[]") as number[];
    return prizes.filter((prize) => !seen.includes(prize.day));
  } catch { return []; }
}
export function markPrizeSeen(userId: string, calendarId: string, day: number) {
  try {
    const seen = JSON.parse(localStorage.getItem(seenKey(userId, calendarId)) ?? "[]") as number[];
    if (!seen.includes(day)) localStorage.setItem(seenKey(userId, calendarId), JSON.stringify([...seen, day]));
  } catch { /* Vises igjen neste gang. */ }
}

/** Gaven i kalenderfargen kommer fram midt på skjermen, rister, åpner seg, og man zoomes inn i den. */
export function PrizeTransition({ theme, onReveal, onComplete }: { theme: Theme; onReveal: () => void; onComplete: () => void }) {
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const reveal = setTimeout(onReveal, reduced ? 0 : 2050);
    const timeout = setTimeout(onComplete, reduced ? 0 : 2500);
    return () => { clearTimeout(reveal); clearTimeout(timeout); };
  }, [onReveal, onComplete]);
  return (
    <div className={`door-transition prize-transition theme-${theme}`} role="status" aria-label="Åpner premien">
      <div className="opening-glow" />
      <div className="prize-flight">
        <div className="prize-shake">
          <span className="prize-light" />
          <svg className="prize-gift" viewBox="0 0 160 150" aria-hidden="true">
            <g className="prize-box">
              <rect x="18" y="58" width="124" height="88" rx="8" className="prize-paper" />
              <rect x="18" y="58" width="124" height="14" fill="#000" opacity=".12" />
              <rect x="70" y="58" width="20" height="88" className="prize-ribbon" />
            </g>
            <g className="prize-lid">
              <path d="M80 36c-14-24-42-26-40-8 2 12 26 10 40 8Zm0 0c14-24 42-26 40-8-2 12-26 10-40 8Z" className="prize-ribbon" />
              <path d="M80 36c-10-14-28-17-29-8" className="prize-bow-shade" />
              <path d="M80 36c10-14 28-17 29-8" className="prize-bow-shade" />
              <rect x="8" y="34" width="144" height="28" rx="7" className="prize-paper" />
              <rect x="8" y="34" width="144" height="28" rx="7" fill="#fff" opacity=".14" />
              <rect x="70" y="34" width="20" height="28" className="prize-ribbon" />
              <circle cx="80" cy="36" r="8" className="prize-ribbon" />
            </g>
          </svg>
        </div>
      </div>
    </div>
  );
}

/** Premievinduet: som en luke, med premien og plasseringen. */
export function PrizeDialog({ prize, calendar, preview = false, zoom = false, onClose }: { prize: WonPrize; calendar: AdventCalendar; preview?: boolean; /** Kommer fra gaven (zoomes inn) i stedet for fra en knapp. */ zoom?: boolean; onClose: () => void }) {
  const door: Door = { ...prize.door, day: prize.day };
  return (
    <Dialog title="Din premie" onClose={onClose} {...(zoom ? { origin: null, enter: "zoom" as const } : {})} className="recipient-door-dialog prize-dialog" overlay={<Celebration effect="confetti" />}>
      <DoorReveal door={door} calendar={calendar} answers={{}} onAnswer={() => {}}
        heading="Din premie"
        intro={<p className="prize-place">{preview
          ? `Slik ser ${prize.places === 1 ? "vinneren" : `topp ${prize.places}`}${prize.basis === "total" ? " sammenlagt" : ""} premien fra ${prize.day}. desember.`
          : prize.basis === "total"
            ? `Du lå på ${prize.rank}. plass sammenlagt etter ${prize.day}. desember.`
            : `Du kom på ${prize.rank}. plass ${prize.day}. desember.`}</p>}>
        <div className="reveal-navigation">
          <button className="button secondary" onClick={onClose}>Tilbake til kalenderen</button>
        </div>
      </DoorReveal>
    </Dialog>
  );
}
