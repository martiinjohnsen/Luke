"use client";
import { GlassSettings } from "@/components/glass-settings";
import { ThemeSettings } from "@/components/theme-settings";
import { SettingsNav } from "@/components/settings-nav";
import { SignedInOnly } from "@/components/signed-in-only";

/** Utseende: lys, mørk eller automatisk, og hvordan knappene ser ut. */
export default function AppearancePage() {
  return (
    <div className="page-enter settings-page">
      <div className="page-heading"><h1>Utseende</h1></div>
      <SignedInOnly>
        <SettingsNav />
        <div className="settings-stack">
          <ThemeSettings />
          <GlassSettings />
        </div>
      </SignedInOnly>
    </div>
  );
}
