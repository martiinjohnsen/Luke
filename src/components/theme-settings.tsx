"use client";
import { useEffect, useId, useState } from "react";
import { useAccount } from "./account-provider";
import { Icon } from "./icons";
import { applyTheme, readThemePreference, themeAllowed, THEME_ALLOWED_KEY, THEME_KEY, type ThemePreference } from "@/lib/theme";

const CHANGE = "luke:theme-change";

/** Setter temaet på siden: følger valget, og ved «Automatisk» enhetens lys/mørk-innstilling. */
export function ThemeHost() {
  const { user, ready } = useAccount();
  const allowed = themeAllowed(user?.email);
  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(THEME_ALLOWED_KEY, allowed ? "1" : "0"); } catch {}
    const update = () => applyTheme(allowed);
    update();
    const media = typeof matchMedia === "function" ? matchMedia("(prefers-color-scheme: dark)") : null;
    media?.addEventListener("change", update);
    window.addEventListener(CHANGE, update);
    window.addEventListener("storage", update);
    return () => { media?.removeEventListener("change", update); window.removeEventListener(CHANGE, update); window.removeEventListener("storage", update); };
  }, [ready, allowed]);
  return null;
}

const OPTIONS: { value: ThemePreference; label: string }[] = [
  { value: "light", label: "Lys" },
  { value: "dark", label: "Mørk" },
  { value: "auto", label: "Automatisk" },
];

/** Valget under Konto (foreløpig bare for testkontoen). */
export function ThemeSettings() {
  const { user } = useAccount();
  const id = useId();
  const [value, setValue] = useState<ThemePreference>("light");
  useEffect(() => setValue(readThemePreference()), []);
  if (!themeAllowed(user?.email)) return null;
  function choose(next: ThemePreference) {
    setValue(next);
    try { localStorage.setItem(THEME_KEY, next); } catch {}
    window.dispatchEvent(new Event(CHANGE));
  }
  return (
    <section className="settings-card theme-settings" aria-labelledby={`${id}-title`}>
      <div className="settings-card-heading"><span className="soft-icon"><Icon name="moon" size={24} /></span><div><h2 id={`${id}-title`}>Utseende</h2><p>Lyst, mørkt eller automatisk etter innstillingen på enheten.</p></div></div>
      <div className="theme-choice" role="radiogroup" aria-label="Utseende">
        {OPTIONS.map(option => <button key={option.value} type="button" role="radio" aria-checked={value === option.value} className={`glass-choice${value === option.value ? " is-active" : ""}`} aria-pressed={value === option.value} onClick={() => choose(option.value)}>{option.label}</button>)}
      </div>
    </section>
  );
}
