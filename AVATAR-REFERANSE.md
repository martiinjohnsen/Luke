# Avatarreferanse 28. november 2026

Dette er Martins «ok»-punkt før et mulig nytt avatarforsøk. Arkivet
`backups/avatar-ok-2026-11-28.tar.gz` inneholder de faktiske kildefilene for
figurer, valg, konto og visning, samt avatarrelaterte SQL-migrasjoner og tester.
Arkivet er lagret i Git. Det kan pakkes ut uten Git-historikk, og Git-merket
`avatar-ok-2026-11-28` peker på samme publiserte versjon når merket finnes.

## Filene som styrer avatarene

- `src/components/avatar.tsx`: SVG-tegning, alle ni figurer, hodeplagg og halsplagg.
- `src/components/avatar-picker.tsx`: redigeringsvalg og forhåndsvisning.
- `src/lib/avatar.ts`: lovlige verdier, norske navn og standardavatar per figur.
- `src/components/account-panel.tsx`, `account-provider.tsx`, `shell.tsx`,
  `calendar-participants.tsx` og `src/app/globals.css`: lagring og visning.
- `supabase/migrations/*avatar*` og `supabase/tests/*avatar*`: lagringshistorikk
  og isolerte databasetester. Historiske migrasjoner skal ikke redigeres ved redo.

Én farge (`color`) brukes til både hodeplagg og halsplagg. Eldre `hatColor`
aksepteres ved lesing, men styrer ikke tegningen. Det finnes ni figurer og
tilbehørsvalgene i `avatarChoices`; standardfiguren velges stabilt fra bruker-ID.
Julenissen starter med rød nisselue uten halsplagg, snømannen med skjerf uten
lue, og de øvrige standardkombinasjonene står i `defaultAvatar`.
Pepperkakemannen har rundt hode med ett bitt på høyre side og firkantede armer.

## Trygg måte å prøve en ny utgave på

Kjør kommandoene i Terminal fra prosjektmappen. Lag en egen gren før en annen
AI endrer avatarene:

```sh
cd "/Users/martinjohnsen/AI Prosjekter/Luke-kalender"
git switch -c avatar-redo
```

Da ligger «ok»-versjonen fortsatt på `main` og i arkivet. Ikke kjør
`git reset --hard` i en arbeidsmappe med egne endringer.

## Hent tilbake avatarfilene

Se innholdet med `tar -tzf backups/avatar-ok-2026-11-28.tar.gz`. For å få
tilbake alle filene i arkivet i den aktive grenen:

```sh
tar -xzf backups/avatar-ok-2026-11-28.tar.gz
npm run check
git diff --stat
```

Dette pakker bare ut filene som er listet i arkivet. Se gjennom differansen før
commit; spesielt `globals.css` og konto-/menyfilene kan ha fått andre endringer
siden dette referansepunktet. For én enkelt fil kan Git hente den fra merket:

```sh
git restore --source avatar-ok-2026-11-28 -- src/components/avatar.tsx
```

Kontroller arkivets integritet med `shasum -a 256
backups/avatar-ok-2026-11-28.tar.gz` og sammenlign med
`backups/avatar-ok-2026-11-28.sha256`.
