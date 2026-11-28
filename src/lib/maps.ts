/** Korte delingslenker fra Google Maps må slås opp på serveren før de kan vises. */
export function isShortMapLink(input: string): boolean {
  try {
    const url = new URL(input.trim());
    return url.protocol === "https:" && (url.hostname === "maps.app.goo.gl" || (url.hostname === "goo.gl" && url.pathname.startsWith("/maps")));
  } catch {
    return false;
  }
}

function decode(value: string): string {
  try {
    return decodeURIComponent(value.replace(/\+/g, " "));
  } catch {
    return value;
  }
}

/**
 * Finner stedet i en kartlenke (Google Maps, Apple Maps, OpenStreetMap m.fl.)
 * eller tar teksten som en adresse. Returnerer søket kartet skal vise.
 */
export function mapQueryFrom(input: string): string {
  const text = input.trim();
  if (!text) return "";
  if (!/^https?:\/\//i.test(text)) return text.slice(0, 300);
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    return "";
  }
  const params = url.searchParams;
  for (const key of ["q", "query", "daddr", "destination", "address", "ll", "sll", "center"]) {
    const value = params.get(key)?.trim();
    if (value) return decode(value).slice(0, 300);
  }
  const path = decode(url.pathname);
  // Google: /maps/place/Navn/@59.91,10.75,15z
  const place = path.match(/\/place\/([^/]+)/);
  if (place && !place[1].startsWith("@")) return place[1].replace(/\+/g, " ").slice(0, 300);
  const search = path.match(/\/search\/([^/]+)/);
  if (search && !search[1].startsWith("@")) return search[1].replace(/\+/g, " ").slice(0, 300);
  const at = path.match(/@(-?\d{1,3}\.\d+),(-?\d{1,3}\.\d+)/);
  if (at) return `${at[1]},${at[2]}`;
  // OpenStreetMap: #map=15/59.91/10.75
  const hash = url.hash.match(/map=\d+\/(-?\d{1,3}\.\d+)\/(-?\d{1,3}\.\d+)/);
  if (hash) return `${hash[1]},${hash[2]}`;
  return "";
}

export function mapEmbedUrl(query: string): string {
  return `https://maps.google.com/maps?q=${encodeURIComponent(query)}&z=14&output=embed`;
}

