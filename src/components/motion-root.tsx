"use client";
import { useEffect } from "react";
import { installMotion } from "@/lib/motion";
/** Starter de felles bevegelsene (utfolding, lister én etter én, knappen som åpnet et vindu). */
export function MotionRoot() {
  useEffect(() => {
    // Safari på iPhone gir ikke vinduenes bakgrunn (::backdrop) kalenderens farge: den arver ikke fargevariablene.
    // Det sjekkes én gang her (utenfor all annen oppdatering), og lukeovergangen bruker da samme standardfarge.
    try {
      const color = (theme: string) => {
        const probe = document.createElement("dialog");
        probe.className = "dialog";
        probe.style.cssText = `--theme-color:${theme};opacity:0;pointer-events:none;animation:none`;
        document.body.appendChild(probe);
        probe.showModal();
        const value = getComputedStyle(probe, "::backdrop").backgroundColor;
        probe.close();
        probe.remove();
        return value;
      };
      const focused = document.activeElement;
      if (color("rgb(255, 0, 0)") === color("rgb(0, 0, 255)")) document.documentElement.classList.add("backdrop-no-vars");
      if (focused instanceof HTMLElement) focused.focus({ preventScroll: true });
    } catch { /* Ingen sjekk. */ }
    return installMotion();
  }, []);
  return null;
}
