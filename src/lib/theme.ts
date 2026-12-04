/** Utseende: Lys, Mørk eller Automatisk (følger enhetens innstilling). Lagres på kontoen og på enheten (for første tegning). */
export type ThemePreference = "light" | "dark" | "auto";
export const THEME_KEY = "luke:theme";
export const isThemePreference = (value: unknown): value is ThemePreference => value === "light" || value === "dark" || value === "auto";
export function readThemePreference(): ThemePreference {
  try { const value = localStorage.getItem(THEME_KEY); return isThemePreference(value) ? value : "auto"; } catch { return "auto"; }
}
export function writeThemePreference(value: ThemePreference) {
  try { localStorage.setItem(THEME_KEY, value); } catch {}
}
export function systemDark() {
  return typeof matchMedia === "function" && matchMedia("(prefers-color-scheme: dark)").matches;
}
export function applyTheme(preference = readThemePreference()) {
  const dark = preference === "dark" || (preference === "auto" && systemDark());
  const root = document.documentElement;
  if (dark) root.dataset.theme = "dark"; else delete root.dataset.theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", dark ? "#120e15" : "#f8f7f2");
}
/** Kjøres før første tegning (i <head>), så siden ikke blinker lyst før mørkt. */
export const themeBootScript = `(function(){try{var t=localStorage.getItem("${THEME_KEY}");if(t!=="light"&&t!=="dark")t="auto";if(t==="dark"||(t==="auto"&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.dataset.theme="dark";}catch(e){}})();`;
