/** Når en konkurranse startes, midtstilles den i luka (eller toppen vises, hvis den er høyere enn skjermen). */
export function centerCompetition(element: Element | null) {
  if (!element) return;
  setTimeout(() => {
    if (!element.isConnected) return;
    const tall = element.getBoundingClientRect().height > window.innerHeight * 0.85;
    element.scrollIntoView({ block: tall ? "start" : "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, 80);
}
