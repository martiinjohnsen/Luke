#!/usr/bin/env python3
"""Lager src/app/dark-theme.css fra src/app/globals.css.

Mørk modus: hver regel i globals.css som bruker en farge, får en tilsvarende regel under
html[data-theme="dark"] der fargen er "snudd" i lysstyrke (OKLab), med samme fargetone.
Lyst blir mørkt og mørk tekst blir lys. Skygger beholdes (hvite glanslys dempes kraftig).
Illustrasjoner (scener, avatarer, spillfigurer) og fill/stroke på SVG røres ikke.

Kjør på nytt etter endringer i globals.css:  python3 scripts/gen-dark-css.py
Håndjusteringer ligger i src/app/dark-tweaks.css (lastes etter denne filen).
"""
import math, re, sys, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "src/app/globals.css"
OUT = ROOT / "src/app/dark-theme.css"
DARK = 'html[data-theme="dark"]'

# Animasjoner og effekter beholder fargene fra lys modus (åpningseffekter, feiring, gnister, lykkekortenes forside m.m.).
SKIP_SELECTOR = re.compile(r"avatar|scene|artwork|snowflake|santa|whack-gift|whack-burst|reindeer|confetti|firework|luke-lockup|brand-mark|logo|opening-|door-chain|door-transition|celebration|effect-sparkles|sparkle|loading-star|luck-card-face|luck-card\.is-|podium-bubble|with-snow", re.I)
SKIP_PROPS = {"fill", "stroke", "stop-color", "flood-color", "lighting-color"}
SHADOW_PROPS = {"box-shadow", "text-shadow", "filter", "-webkit-filter"}

# ---------- farger ----------
def srgb_to_lin(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
def lin_to_srgb(c):
    c = max(0.0, min(1.0, c))
    return 12.92 * c if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055
def to_oklab(r, g, b):
    r, g, b = srgb_to_lin(r), srgb_to_lin(g), srgb_to_lin(b)
    l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b
    m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b
    s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b
    l, m, s = l ** (1 / 3), m ** (1 / 3), s ** (1 / 3)
    return (0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
            1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
            0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s)
def from_oklab(L, a, b):
    l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
    m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
    s = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3
    r = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s
    g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s
    bb = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s
    return lin_to_srgb(r), lin_to_srgb(g), lin_to_srgb(bb)

def flip(r, g, b):
    """Lys flate -> mørk flate, mørk tekst -> lys tekst. Fargetonen beholdes, metningen dempes litt."""
    L, A, B = to_oklab(r, g, b)
    L2 = 0.17 + (1 - L) * 0.83       # hvit -> 0.17 (nesten svart), svart -> 1. Hvitt blir svart, ikke grått.
    chroma = 0.85 if L > 0.75 else 0.95  # lyse pastellflater blir litt mindre mettet i mørkt
    A, B = A * chroma, B * chroma
    if L > 0.97 and math.hypot(A, B) < 0.01:  # nesten hvitt: nøytral, nesten svart flate
        A, B = A + 0.004, B - 0.005
    return from_oklab(L2, A, B)

def parse_hex(h):
    h = h[1:]
    if len(h) in (3, 4):
        h = "".join(ch * 2 for ch in h)
    r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    a = int(h[6:8], 16) / 255 if len(h) == 8 else 1.0
    return r, g, b, a

def fmt(r, g, b, a):
    to = lambda v: max(0, min(255, round(v * 255)))
    if a >= 0.999:
        return "#%02x%02x%02x" % (to(r), to(g), to(b))
    return "#%02x%02x%02x%02x" % (to(r), to(g), to(b), to(a))

COLOR = re.compile(r"#[0-9a-fA-F]{8}\b|#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3,4}\b|rgba?\([^()]*\)|\bwhite\b|\bblack\b")

def literal(tok):
    t = tok.lower()
    if t == "white": return 1, 1, 1, 1
    if t == "black": return 0, 0, 0, 1
    if t.startswith("#"): return parse_hex(t)
    nums = re.findall(r"[-\d.]+%?", t)
    vals = []
    for i, n in enumerate(nums[:4]):
        if n.endswith("%"): v = float(n[:-1]) / 100
        else: v = float(n) / (255 if i < 3 else 1)
        vals.append(v)
    while len(vals) < 4: vals.append(1.0)
    return tuple(vals)

TEXT_PROPS = {"color", "-webkit-text-fill-color", "caret-color", "text-decoration-color"}
BORDER = re.compile(r"^(border|outline|column-rule)")

def full_box_border(prop, val):
    """Ramme rundt hele boksen i en nøytral, lys linjefarge (ikke farget markering)."""
    if prop not in ("border", "border-color") or "none" in val or re.match(r"^0(px)?\b", val.strip()): return False
    if "var(--line" in val or "var(--glass-border" in val: return True
    m = COLOR.search(val)
    if not m: return False
    r, g, b, a = literal(m.group(0))
    L, A, B = to_oklab(r, g, b)
    return L > 0.8 and math.hypot(A, B) < 0.05

# Små merkelapper (tall-bobler, piller, merker): lyse pastellfarger blir en synlig, farget boble, ikke nesten svart.
SMALL_SELECTOR = re.compile(r"(?<!ac)count|pill|badge|chip|\btag\b|-tag\b|bubble|\.dot\b|-dot\b", re.I)

def map_value(value, shadow, text=False, border=False, small=False):
    def sub(m):
        r, g, b, a = literal(m.group(0))
        if small and not shadow and not text and not border:
            L, A, B = to_oklab(r, g, b)
            if math.hypot(A, B) > 0.012 and ((a >= 0.999 and L > 0.8) or (a < 0.3 and L > 0.6)):
                k = 2.2 if L > 0.8 else 0.9
                nr, ng, nb = from_oklab(0.36, A * k, B * k)
                return fmt(nr, ng, nb, 1 if a >= 0.999 else 0.85)
        if shadow:
            L = to_oklab(r, g, b)[0]
            if L > 0.8:   # hvitt glanslys i skygger: nesten borte i mørkt
                return fmt(1, 1, 1, a * 0.10)
            return fmt(0, 0, 0, min(1, a * 2.2))  # skygger litt tydeligere mot mørk bakgrunn
        L0 = to_oklab(r, g, b)[0]
        if not text and not border and L0 > 0.86 and a < 0.999:
            # Dekkende hvite paneler (vinduer, kort) -> mørk flate. Halvgjennomsiktige hvite bokser oppå dem -> en litt
            # lysere fast flate (--lift), så boksene skiller seg ut uten ramme og uten å bli gråere for hvert lag.
            if a >= 0.6: return f"color-mix(in srgb, var(--surface, #17151a) {round(a * 100)}%, transparent)"
            return "var(--lift, #1f1d23)"
        if not text and not border and L0 > 0.97 and a >= 0.999 and math.hypot(*to_oklab(r, g, b)[1:]) < 0.02:
            return "var(--surface, #25202a)"  # helt hvite flater: temastyrt mørk flate
        nr, ng, nb = flip(r, g, b)
        if border:  # rammer og skillelinjer skal synes
            L, A, B = to_oklab(nr, ng, nb)
            if L < 0.5: nr, ng, nb = from_oklab(0.5, A * 1.4, B * 1.4)
        if text:  # tekst skal alltid være lett å lese mot mørk bakgrunn
            L, A, B = to_oklab(nr, ng, nb)
            if L < 0.9: nr, ng, nb = from_oklab(0.9, A, B)
        return fmt(nr, ng, nb, a)
    return COLOR.sub(sub, value)

# ---------- css ----------
def strip_comments(css):
    return re.sub(r"/\*.*?\*/", "", css, flags=re.S)

def split_top(s, sep):
    out, depth, cur, quote = [], 0, [], None
    for ch in s:
        if quote:
            cur.append(ch)
            if ch == quote: quote = None
            continue
        if ch in "\"'": quote = ch
        elif ch == "(": depth += 1
        elif ch == ")": depth -= 1
        if ch == sep and depth == 0:
            out.append("".join(cur)); cur = []
        else:
            cur.append(ch)
    out.append("".join(cur))
    return out

def prefix(sel):
    sel = sel.strip()
    if not sel: return None
    if sel.startswith(":root"): return DARK + sel[5:]
    if re.match(r"html\b", sel): return DARK + sel[4:]
    return DARK + " " + sel

def blocks(css):
    """Gir (prelude, body) for hvert blokknivå."""
    i, n = 0, len(css)
    while i < n:
        j = css.find("{", i)
        if j < 0: return
        prelude = css[i:j].strip()
        # Setninger uten blokk (f.eks. @import ...;) foran selektoren hoppes over.
        if ";" in prelude and not prelude.startswith(("@media", "@supports", "@container", "@layer")):
            prelude = prelude.rsplit(";", 1)[1].strip()
        depth, k = 1, j + 1
        while k < n and depth:
            if css[k] == "{": depth += 1
            elif css[k] == "}": depth -= 1
            k += 1
        yield prelude, css[j + 1:k - 1]
        i = k

def convert(css):
    out = []
    for prelude, body in blocks(css):
        if prelude.startswith("@"):
            if re.match(r"@(media|supports|container|layer)", prelude):
                inner = convert(body)
                if inner.strip(): out.append(f"{prelude} {{\n{inner}}}\n")
            continue  # @keyframes, @font-face, @import osv.
        sels = [s for s in split_top(prelude, ",") if s.strip()]
        if not sels or all(SKIP_SELECTOR.search(s) for s in sels): continue
        sels = [s for s in sels if not SKIP_SELECTOR.search(s)]
        palette_sel = any(re.search(r"calendar-palette|\.theme-|recipient-view", x) for x in sels)
        decls = []
        for d in split_top(body, ";"):
            if ":" not in d: continue
            prop, val = d.split(":", 1)
            prop = prop.strip(); val = val.strip()
            if not prop or prop in SKIP_PROPS or prop.startswith("--scene"): continue
            if not COLOR.search(val) and full_box_border(prop, val):
                decls.append("  border-color: var(--box-edge, #ffffff0a);")
                continue
            if not COLOR.search(val):
                # Kalenderens farger (temafargen) i lys modus: gjentas i mørk modus, ellers vinner en generert fast farge
                # fra en generell regel (f.eks. lilla fremdriftsstrek i en grønn kalender). Variablene er satt for mørk modus.
                if palette_sel and "var(" in val and (prop in TEXT_PROPS or prop.startswith(("background", "border", "outline", "accent-color", "box-shadow"))):
                    decls.append(f"  {prop}: {val};")
                continue
            if full_box_border(prop, val):
                # Rammer rundt hele bokser og knapper: nesten usynlige i mørk modus. Boksene skiller seg ut med en
                # litt lysere flate i stedet (som Instagram), ikke med en lys strek rundt. Skillelinjer (én side) beholdes.
                decls.append("  border-color: var(--box-edge, #ffffff0a);")
                continue
            small = prop.startswith("background") and any(SMALL_SELECTOR.search(x) for x in sels)
            new = map_value(val, prop in SHADOW_PROPS or (prop.startswith("--") and "shadow" in prop), prop in TEXT_PROPS, bool(BORDER.match(prop)) or (prop.startswith("--") and ("line" in prop or "border" in prop or "edge" in prop)), small)
            if new != val: decls.append(f"  {prop}: {new};")
        if decls:
            pre = ",\n".join(p for p in (prefix(s) for s in sels) if p)
            out.append(pre + " {\n" + "\n".join(decls) + "\n}\n")
    return "".join(out)

def main():
    css = strip_comments(SRC.read_text())
    body = convert(css)
    OUT.write_text("/* Generert av scripts/gen-dark-css.py fra globals.css. Ikke rediger for hånd. */\n" + body)
    print(f"{OUT.relative_to(ROOT)}: {body.count('{')} regler, {len(body)//1024} kB")

if __name__ == "__main__":
    main()
