/** Mørk modus: Lys, Mørk eller Automatisk (følger enhetens innstilling). Lagres på enheten. */
export type ThemePreference = "light" | "dark" | "auto";
export const THEME_KEY = "luke:theme";
export const THEME_ALLOWED_KEY = "luke:theme-allowed";
/** Foreløpig bare for testkontoen. */
export const THEME_TESTERS = ["martin.johnsen@outlook.com"];
export const themeAllowed = (email?: string | null) => !!email && THEME_TESTERS.includes(email.trim().toLowerCase());
export function readThemePreference(): ThemePreference {
  try { const value = localStorage.getItem(THEME_KEY); return value === "dark" || value === "auto" ? value : "light"; } catch { return "light"; }
}
export function systemDark() {
  return typeof matchMedia === "function" && matchMedia("(prefers-color-scheme: dark)").matches;
}
export function applyTheme(allowed: boolean, preference = readThemePreference()) {
  const dark = allowed && (preference === "dark" || (preference === "auto" && systemDark()));
  const root = document.documentElement;
  if (dark) root.dataset.theme = "dark"; else delete root.dataset.theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", dark ? "#120e15" : "#f8f7f2");
}
/** Kjøres før første tegning (i <head>), så siden ikke blinker lyst før mørkt. */
export const themeBootScript = `(function(){try{if(localStorage.getItem("${THEME_ALLOWED_KEY}")!=="1")return;var t=localStorage.getItem("${THEME_KEY}");if(t==="dark"||(t==="auto"&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.dataset.theme="dark";}catch(e){}})();`;
