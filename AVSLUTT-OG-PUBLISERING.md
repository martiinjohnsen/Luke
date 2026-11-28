# Slik avslutter og publiserer en Luke-endring

Denne oppskriften er for en ny AI som overtar prosjektet. Arbeidsmappen er
`/Users/martinjohnsen/AI Prosjekter/Luke-kalender`, Git-fjernlageret er
`origin` (`https://github.com/martiinjohnsen/Luke.git`), og publisering skjer
automatisk fra `main` via Vercel. Les `AGENTS.md` og `LES-MEG.md` først.

## 1. Finn nøyaktig hva som er ditt

Kjør i Terminal, med prosjektmappen som arbeidsmappe:

```sh
git branch --show-current
git remote -v
git status --short
git diff --check
```

Sammenlign endrede filer med oppgaven. Ikke inkluder Martins andre lokale
endringer. Per 28. november 2026 ligger det egne endringer i `.gitignore` og
`README.md`, samt uregistrerte `CLAUDE.md`, `START-HER.md` og
`START-LUKE.command`; la dem være hvis de fortsatt finnes.

## 2. Skriv en etterprøvbar overlevering

Oppdater `LES-MEG.md` med dato, hva som faktisk ble endret, hvorfor, hvilke
tester som besto, om SQL ble endret, og hva som ennå ikke er verifisert. Skriv
ikke «publisert» før fjernlager og produksjon er kontrollert. Oppdater denne
filen igjen dersom status endres etter commit. Skriv aldri inn hemmeligheter.

## 3. Kontroller lokalt før commit

```sh
npm run check
git diff --check
git status --short
```

`npm run check` kjører TypeScript, enhetstester, isolerte databasetester og
produksjonsbygg. Rett reelle feil og kjør kontrollen på nytt etter endring.
Avatar-SVG kan i tillegg rendres lokalt i relevante kombinasjoner og ses i
stor størrelse. Databasetester skal aldri kjøres mot levende Supabase.

## 4. Legg bare oppgavens filer i commit

Bruk `git add -- <filnavn>` med en eksplisitt liste fra `git status`. For
avatarrettelsen 28. november er listen:

```sh
git add -- src/components/avatar.tsx scripts/generate-brand.mjs \
  src/app/layout.tsx public/sw.js public/icons/luke-apple-touch-v5.png \
  AVATAR-REFERANSE.md AVSLUTT-OG-PUBLISERING.md LES-MEG.md \
  backups/avatar-ok-2026-11-28.tar.gz backups/avatar-ok-2026-11-28.sha256
git diff --cached --stat
git diff --cached --check
git commit -m "Refine avatars and save recovery reference"
```

Ikke bruk `git add .` i en arbeidsmappe med andre endringer. Arkivet og
instruksjonene legges i samme commit som fungerende kode, slik at det finnes
en komplett referanse før neste AI starter.

## 5. Merk og push nøyaktig denne versjonen

Etter commit: kontroller at `git log -1 --oneline` viser den nye commiten.
Merk så den stabile versjonen og push både gren og merke:

```sh
git tag -a avatar-ok-2026-11-28 -m "Avatarreferanse før redo"
git push origin main
git push origin avatar-ok-2026-11-28
```

Hvis Terminal ikke kan slå opp `github.com`, bruk VS Code sin Source Control
for å pushe `main`. Push deretter merket via Source Control-menyens «Push
Tags»/«Push Tag», eller kjør tag-kommandoen når nettverket virker. Ikke anta
at et lokalt merke finnes på GitHub. Kontroller med `git status -sb` og
`git rev-parse HEAD origin/main` at lokal og fjern `main` har samme hash.

## 6. Kontroller publisering og avslutt loggen

Se at Vercel-deploy for akkurat denne commiten er «Ready», og kontroller den
publiserte appen på `https://luke-kalender.vercel.app` ved behov. For
iPhone-hjemskjermikon kan iOS beholde et gammelt installert ikon; sjekk den
genererte PNG-en først, og be Martin fjerne og legge til hjemskjermappen på
nytt hvis det gamle bildet fortsatt vises. Ikke slett appdata eller konto.

Skriv faktisk commit-hash, pushstatus, deploystatus og eventuelle begrensninger
i `LES-MEG.md`. Hvis loggen endres etter første push, commit og push bare
loggendringen som en egen commit. Da er både kode og sluttrapport bevart på
GitHub. Meld Martin kort hva som er klart og hva han må kontrollere visuelt.
