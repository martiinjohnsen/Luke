"use client";
import { useEffect, useState } from "react";
import type { AdventCalendar } from "@/lib/model";
import { rpcForUser } from "@/lib/cloud/client";
import type { BlockScore, DayScores, Scoring } from "@/lib/scoring";
import { useAccount } from "./account-provider";

/** Liten boks øverst til høyre før man starter: hvor mye man kan få (og miste). */
export function ScoreBadge({ scoring, withMinus = true, minusUnit = "ved feil" }: { scoring: Scoring; withMinus?: boolean; minusUnit?: string }) {
  return (
    <span className="score-badge" aria-label={`Opptil ${scoring.max} poeng${withMinus && scoring.minus > 0 ? `, minus ${scoring.minus} ${minusUnit}` : ""}`}>
      <strong>Maks {scoring.max} p</strong>
      {withMinus && scoring.minus > 0 && <small>−{scoring.minus} {minusUnit}</small>}
    </span>
  );
}

export const PROVISIONAL_NOTE = "Poengene kan endre seg når flere har gjennomført.";
const signed = (points: number) => `${points} poeng`;

/** Poengene for en gjennomført konkurranse, med merknad når de kan endre seg. */
export function ScoreLine({ score }: { score: BlockScore | null | undefined }) {
  if (!score) return null;
  return (
    <>
      <p className={`score-points${score.points <= 0 ? " is-low" : ""}`}>{signed(score.points)}</p>
      {score.provisional && <p className="score-note">{PROVISIONAL_NOTE}</p>}
    </>
  );
}

/**
 * Poengene for en mottakers luke fra tjeneren (alle konkurranser i luka).
 * Hentes på nytt når `trigger` endres (f.eks. når en quiz blir ferdig).
 */
export function useServerDayScores(calendar: AdventCalendar, day: number, trigger: string, enabled: boolean): DayScores | null {
  const { user } = useAccount();
  const [scores, setScores] = useState<DayScores | null>(null);
  useEffect(() => {
    if (!enabled || !user) return;
    let alive = true, retry: ReturnType<typeof setTimeout> | undefined;
    const load = (again: boolean) => void rpcForUser(user.id, "get_luke_entries", { p_calendar_id: calendar.id, p_day: day }).then(({ data, error }) => {
      if (!alive || error) return;
      const next = ((data as { scores?: DayScores } | null)?.scores ?? {}) as DayScores;
      setScores(next);
      // Tiden kan akkurat ha gått ut: tjeneren regner blokken som ferdig noen sekunder etter fristen.
      if (again && Object.values(next).some((score) => !score.done)) retry = setTimeout(() => load(false), 6500);
    });
    load(true);
    return () => { alive = false; if (retry) clearTimeout(retry); };
  }, [enabled, user?.id, calendar.id, day, trigger]);
  return scores;
}
