import { NextResponse } from "next/server";
import { isShortMapLink } from "@/lib/maps";

export const runtime = "nodejs";

const GOOGLE = /^(?:[a-z0-9-]+\.)*(?:google\.[a-z.]{2,6}|goo\.gl)$/i;

/** Slår opp en kort Google Maps-lenke (maps.app.goo.gl) og returnerer den fulle kartlenken. */
export async function GET(request: Request) {
  const input = new URL(request.url).searchParams.get("url") ?? "";
  if (input.length > 300 || !isShortMapLink(input)) return NextResponse.json({ error: "Ugyldig kartlenke." }, { status: 400 });
  let current = input;
  try {
    for (let hop = 0; hop < 4; hop += 1) {
      const response = await fetch(current, { redirect: "manual", signal: AbortSignal.timeout(5000), headers: { "User-Agent": "Mozilla/5.0 (Luke)" } });
      const location = response.headers.get("location");
      if (!location || response.status < 300 || response.status >= 400) break;
      const next = new URL(location, current);
      if (next.protocol !== "https:" || !GOOGLE.test(next.hostname)) break;
      current = next.href;
      if (!isShortMapLink(current)) break;
    }
  } catch {
    return NextResponse.json({ error: "Fant ikke kartet bak lenken." }, { status: 502 });
  }
  if (current === input) return NextResponse.json({ error: "Fant ikke kartet bak lenken." }, { status: 404 });
  return NextResponse.json({ url: current }, { headers: { "Cache-Control": "no-store" } });
}
