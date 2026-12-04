"use client";
import { useEffect, useId, useState } from "react";
import { authMessage, rpcForUser, supabase } from "@/lib/cloud/client";
import { useAccount } from "./account-provider";
import { Icon } from "./icons";
import { applyTheme, isThemePreference, readThemePreference, writeThemePreference, type ThemePreference } from "@/lib/theme";

const CHANGE = "luke:theme-change";

/** Henter valget fra kontoen (følger brukeren mellom enheter) og lagrer det på enheten. */
async function loadTheme(userId: string) {
  const { data, error } = await rpcForUser(userId, "luke_theme", { p_theme: null });
  if (error) throw error;
  const theme = (data as { theme?: unknown } | null)?.theme;
  return isThemePreference(theme) ? theme : "auto";
}

/** Setter temaet på siden: følger valget, og ved «Automatisk» enhetens lys/mørk-innstilling. */
export function ThemeHost() {
  const { user, ready } = useAccount();
  const userId = user?.id ?? null;
  useEffect(() => {
    const update = () => applyTheme();
    update();
    const media = typeof matchMedia === "function" ? matchMedia("(prefers-color-scheme: dark)") : null;
    media?.addEventListener("change", update);
    window.addEventListener(CHANGE, update);
    window.addEventListener("storage", update);
    return () => { media?.removeEventListener("change", update); window.removeEventListener(CHANGE, update); window.removeEventListener("storage", update); };
  }, []);
  useEffect(() => {
    if (!ready || !userId) return;
    let active = true;
    const sync = () => void loadTheme(userId).then((theme) => {
      if (!active || theme === readThemePreference()) return;
      writeThemePreference(theme);
      window.dispatchEvent(new Event(CHANGE));
    }).catch(() => {});
    sync();
    const channel = supabase().channel(`theme:${userId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "luke_theme_settings", filter: `user_id=eq.${userId}` }, sync).subscribe();
    const visible = () => { if (document.visibilityState === "visible") sync(); };
    window.addEventListener("focus", sync);
    document.addEventListener("visibilitychange", visible);
    return () => { active = false; window.removeEventListener("focus", sync); document.removeEventListener("visibilitychange", visible); void supabase().removeChannel(channel); };
  }, [ready, userId]);
  return null;
}

const OPTIONS: { value: ThemePreference; label: string }[] = [
  { value: "light", label: "Lys" },
  { value: "dark", label: "Mørk" },
  { value: "auto", label: "Automatisk" },
];

/** Valget under Konto. */
export function ThemeSettings() {
  const { user } = useAccount();
  const id = useId();
  const [value, setValue] = useState<ThemePreference>("auto");
  const [error, setError] = useState("");
  useEffect(() => {
    setValue(readThemePreference());
    const update = () => setValue(readThemePreference());
    window.addEventListener(CHANGE, update);
    return () => window.removeEventListener(CHANGE, update);
  }, []);
  async function choose(next: ThemePreference) {
    setValue(next); setError("");
    writeThemePreference(next);
    window.dispatchEvent(new Event(CHANGE));
    if (!user) return;
    const { error } = await rpcForUser(user.id, "luke_theme", { p_theme: next });
    if (error) setError(authMessage(error));
  }
  return (
    <section className="settings-card theme-settings" aria-labelledby={`${id}-title`}>
      <div className="settings-card-heading"><span className="soft-icon"><Icon name="moon" size={24} /></span><div><h2 id={`${id}-title`}>Utseende</h2><p>Lyst, mørkt eller automatisk etter innstillingen på enheten.</p></div></div>
      <div className="theme-choice" role="radiogroup" aria-label="Utseende">
        {OPTIONS.map(option => <button key={option.value} type="button" role="radio" aria-checked={value === option.value} className="button secondary theme-choice-option" aria-pressed={value === option.value} onClick={() => void choose(option.value)}>{option.label}</button>)}
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
    </section>
  );
}
