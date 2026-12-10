"use client";
import { usePathname, useRouter } from "next/navigation";
import { SETTINGS_PAGES } from "./topbar-menus";

/** Fanene øverst på Profil, Utseende, Kontakt og Innstillinger (samme valgbokser som Personer). */
export function SettingsNav() {
  const path = usePathname();
  const router = useRouter();
  return (
    <div className="filter-tabs settings-nav" role="group" aria-label="Profil og innstillinger">
      {SETTINGS_PAGES.map((page) => (
        <button key={page.href} type="button" className={path === page.href ? "active" : ""} aria-pressed={path === page.href} onClick={() => router.push(page.href)}>
          {page.name}
        </button>
      ))}
    </div>
  );
}
