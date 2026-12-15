# Les meg først – Luke

Overlevering til nye Codex-samtaler. Sist oppdatert 28. november 2026.
Dette er prosjektets varige arbeidsnotat, ikke en full kopi av tidligere samtaler.
Les også `AGENTS.md` og relevante deler av `README.md` før arbeidet starter.

## Hold overleveringen levende

Martin har uttrykkelig bedt om at dokumentasjonen oppdateres fortløpende.
Dette er en fast del av arbeidet i hver samtale, også når det ikke endres kode.
Agenten skal legge til og oppdatere relevant informasjon uten å vente på en
ny påminnelse eller be om godkjenning for hver vanlig dokumentasjonsendring.

- Noter nye uttrykte preferanser, rettelser, prioriteringer og ønsker om hvordan
  samarbeidet skal foregå når de kommer frem i samtalen.
- Oppdater prosjektstatus ved nye funksjoner, feil, løsninger, beslutninger,
  publiseringer, SQL-endringer, testresultater og oppdagede begrensninger.
- Skriv ned hva som gjenstår og neste konkrete steg, slik at en annen terminal
  kan fortsette uten å gjette. Oppdater senest før du avslutter en arbeidsøkt,
  og underveis når viktig ny informasjon ellers kan gå tapt.
- Erstatt utdaterte beskrivelser med gjeldende informasjon. Behold kort, datert
  historikk når den forklarer et viktig valg; unngå motstridende instruksjoner
  og gjentakelser. Skill bekreftede fakta fra forslag og usikkerhet.
- Oppdater også `AGENTS.md` hvis det gjelder en varig arbeidsregel, og annen
  relevant dokumentasjon hvis arbeidsflyten eller oppsettet er endret.
- Ta vare på nyttig kontekst, ikke alle meldinger. Registrer uttrykte ønsker,
  ikke antatte personlighetstrekk. Ikke lagre passord, nøkler eller tokens.

Denne vedlikeholdsregelen ble lagt til 9. november 2026 etter Martins ønske.

## Plan: App Store til jul 2027 (besluttet 30. november 2026)

Luke kjøres som nettapp (PWA) julen 2026. Før neste år skal den inn i App Store
(og gjerne Google Play), pakket med Capacitor rundt dagens Next.js-app. Gjenstår:
Martin registrerer Apple-utviklerkonto (ca. 1 100 kr/år); push-varsler når en luke
åpnes; sletting av konto i appen; personvernerklæring; rapportere/blokkere
brukere (brukerlaget innhold); «Logg inn med Apple» hvis det finnes annen
tredjepartsinnlogging; skjermbilder/ikon. Anslag: ca. én ukes arbeid pluss
Apples gjennomgang. Start helst i god tid (høst 2027).

## Hvor prosjektet ligger

### Oppstart av nye arbeidsøkter (lagt til 9. november 2026)

Martin ønsker alltid spørsmålet «Er du klar for å starte litt redigering av
nettsiden din?» før arbeidsverktøyene åpnes i en ny redigeringsøkt. Vent på ja.
`START-LUKE.command` spør først, åpner VS Code og fem lagrede Chrome-faner,
og tilbyr Codex eller Claude med en ferdig prompt om å lese overleveringen.
`START-HER.md` forklarer fremgangsmåten og bruk fra en AI som allerede er startet.
I en ny samtale svarte agenten feil på «klar for startup?» fordi den ikke
undersøkte Luke-mappen først. Øktens oppgitte arbeidsmappe var hjemmemappen,
selv om Martin hadde gitt tilgang til Luke-mappen. Agenten opprettet deretter
en `AGENTS.md` i hjemmemappen. Martin ønsker ingen agentfiler der; filen ble
fjernet. Oppstartsinstruksjonene skal holdes i Luke-mappen. Martin sa «ikke
enda» til selve oppstarten. Åpne ikke appene før et nytt, tydelig ja.
Dette er et avvik agenten må håndtere ved å sjekke prosjektmappen når Luke-
oppstart nevnes, ikke ved å legge filer i hjemmemappen.
`CLAUDE.md` peker Claude til samme instruksjoner. Fanene ligger i en lokal,
Git-ignorert liste, `oppstart-faner.local.txt`; listen må vedlikeholdes ved behov.
Oppstarten er ikke SQL- eller publiseringstillatelse, og bekrefter ingen innlogging.
Oppstartsfilen er kontrollert med syntakssjekk og simulert kjøring. I en ny
arbeidsøkt 9. november fullførte `./START-LUKE.command --confirmed` uten feil
etter godkjent kjøring utenfor sandkassen. Første forsøk i sandkassen fant
ikke VS Code; dette er ikke bevis på at appen mangler. Appvinduene og
innloggingene er ikke visuelt kontrollert, og oppstart av en ekstra
AI-samtale er fortsatt ikke prøvd.

- Hovedmappe på Martins Mac: `/Users/martinjohnsen/AI Prosjekter/Luke-kalender`.
- Git-remote kontrollert lokalt 27. november 2026: `https://github.com/martiinjohnsen/Luke.git`.
- Nettside oppgitt i README: `https://luke-kalender.vercel.app`.
- Tidligere ChatGPT-prosjekt: **Martin – Spillkoding**.
- Den siste samtalen vi åpnet der heter **Utforsk nettsideprosjektet**:
  https://chatgpt.com/g/g-p-6938284bd0188191beddf792f9489841/c/6aeadae3-4324-83ed-a1e5-664635fe9504
- En eldre arbeidskopi ligger under `/Users/martinjohnsen/.codex/.chatgpt-projects/g-p-6938284bd0188191beddf792f9489841/luke`.
  Hovedmappen over skal brukes til videre arbeid. Ikke kopier gamle filer over nyere kode ukritisk.
- Den gamle mappens `luke-oppdatering/publiser-luke.command` ble brukt da Martin selv limte inn kommandoer i VS Code. Undersøk alltid skriptet før eventuell bruk; det gjelder en bestemt tidligere retting.

## Hva vi lager

Luke er en mobiltilpasset adventskalender med 24 luker, innhold, quiz,
Google-innlogging, deling og mottakerfremdrift. Prosjektet bruker Next.js,
React, TypeScript og Supabase. Betalingskode for Stripe finnes i prosjektet.
Les kildekoden for gjeldende funksjoner og grenser.

Venner har allerede begynt å bruke nettsiden, ifølge Martin. Eksisterende
kalendere, invitasjoner, eierskap og fremdrift må overleve oppdateringer.
Detaljerte krav til lagring og tester står i `AGENTS.md`.

## Martins arbeidsmåte og preferanser

Dette er uttrykte ønsker fra samtalen, ikke antatte personlige egenskaper:

- Svar på norsk bokmål, vennlig, konkret og uten unødvendig teknisk språk.
- Martin er ny til Codex og Terminal. Forklar forskjellen på Finder,
  Terminal, VS Code, prosjektmappe og selve Codex-samtalen når det er relevant.
- Ved manuelle steg: si nøyaktig hvor det skal skrives eller klikkes.
  «Gå til mappen og skriv» er ikke tydelig nok. Forklar for eksempel at
  `cd` skrives i Terminal, og at mappen kan dras inn etter et mellomrom.
- Han ønsker effektiv bruk av tid og credits. Gjør kodearbeid i filer og kjør
  én relevant lokal kontrollrunde etter en fokusert endring, og gjenta bare
  ved konkret feil eller ny kodeendring. Databaserettigheter og lagring skal
  fortsatt kontrolleres meningsfullt. Send ferdig kode eller presise erstatninger med
  filsti, slik at han kan lime dem inn i VS Code og eventuelt SQL i Supabase.
  Han kan selv kontrollere utseende og vanlige funksjoner på nettsiden, og gjør
  som regel dette uansett. Ikke naviger fysisk gjennom alle UI-steg i Chrome
  som standard; det bruker uforholdsmessig mye ressurser.
- Bruk Chrome når Stripe, Supabase, Vercel, innlogging eller annen ekstern
  tjeneste faktisk må konfigureres eller kontrolleres der. Gjør nødvendig
  arbeid, men hold nettleserbruken målrettet. Avklar kort hva Martin skal
  sjekke selv og hva agenten faktisk har verifisert. Denne presiseringen ble
  uttrykkelig gitt etter betalingsarbeidet 9. november 2026 og erstatter
  forventningen om at agenten fysisk tester alle nettsidefunksjoner i Chrome.
- Han vil kunne fortsette fra nye terminaler uten å forklare alt på nytt.
  Hold denne filen oppdatert og la viktige beslutninger stå skriftlig.
- Han har bedt om reasoning effort **medium**. Dette er en preferanse;
  faktisk innstilling må velges eller verifiseres i klienten. En bekreftelse
  i vanlig tekst endrer ikke nødvendigvis innstillingen.
- Han ønsker færre gjentatte tillatelsesspørsmål. Utfør autorisert arbeid
  selvstendig innenfor gjeldende tillatelser; ikke anta at `--yolo` er aktivert.
- Ikke send ham rundt i innstillinger basert på gjetninger. Si hva som er
  kontrollert, hva som er usikkert og hva som faktisk mangler.
- Vær nøye med designønsker. Det siste konkrete ønsket var at illustrasjonen
  på Mine kalendere skal fylle boksen helt ned til kanten, uten mellomrom.

## Nylige beslutninger og kodehistorikk

Pågående arbeid 9. november 2026: Martin vil ta opp igjen integrasjonen av
Stripe-betaling for kalenderdeling. Han er logget inn i Stripe og har bedt om
at alle beslutninger, endringer og kontroller dokumenteres fortløpende her,
slik at en ny terminal kan fortsette. Første kontroll viser at betalingskoden
og testene finnes, mens `PAID_SHARING_ENABLED` fortsatt er `false` og gratis
deling er aktiv. Kontroll i innloggede arbeidsfaner viste at Stripe-kontoen
«Luke» har et testmiljø med testnøkkel. Ingen hemmelige nøkkelverdier er
kopiert til prosjektet eller denne filen. Supabase-prosjektets produksjons-
database har `luke_share_orders`, `luke_billing_ready()` og
`luke_free_sharing_ready()`. En skrivefri SQL-kontroll viste
`billing_livemode=false`, 0 delingskjøp, 5 kalendere og
`free_sharing_ready=1`; autentiserte brukere har fortsatt tilgang til gratis
invitasjonsfunksjon. Vercel-prosjektet viser ingen miljøvariabler og siste
produksjonsdeploy er klar på commit `d180a8a`. Lokalt finnes verken
`.env.local` eller `.vercel/project.json`; Vercel-, Supabase-, Stripe- og
GitHub-CLI er ikke installert i denne terminalen. Ingenting er aktivert
eller publisert. Martin valgte uttrykkelig å starte med Stripe-testbetalinger
etter anbefaling fra agenten. Hold gratis deling aktiv på den offentlige
nettsiden mens testoppsettet verifiseres. Bevar eksisterende kalendere og
fremdrift.
Stripe Workbench i «Test mode» viste ingen eksisterende webhook-destinasjon.
`npm test` besto med 107 tester, isolerte databasetester besto, og
`npm run build` og `npm run typecheck` besto. Første `npm run check` stoppet
på utdaterte genererte Next-typer; byggingen oppdaterte dem, og typekontroll
gikk deretter gjennom. Ingen kodeendring er gjort i betalingsflyten ennå.
Videre kontroll: Supabase har en eksisterende maskert `sb_secret_…`-nøkkel,
og Vercel har et skjema for Secret-miljøvariabler. `git ls-remote origin`
feilet fordi denne terminalen ikke kan slå opp `github.com`; Git-push er
derfor ikke bekreftet som tilgjengelig. Før opprettelse av Stripe-webhook
eller lagring av Stripe-/Supabase-hemmeligheter i Vercel ble Martin bedt om
en konkret bekreftelse: dette gir Vercels server privilegert tilgang til
Luke-databasen. Martin svarte «ja! bare gjør alt!» og godkjente dermed den
beskrevne testkoblingen med Stripe-webhook og Secret-variabler i Vercel.
Ingen hemmelige verdier skal skrives her.
Etter godkjenningen ble Stripe-testdestinasjonen «Luke testbetaling»
opprettet med ID `we_1UZxVbJfAPNNWEhw5CJBHARk`, URL
`https://luke-kalender.vercel.app/api/stripe/webhook`, snapshot-hendelser
`checkout.session.completed`, `checkout.session.async_payment_succeeded`
og `charge.refunded`, API-versjon `2026-10-28.endive`. Vercel fikk fem
Secret-variabler for Production: `STRIPE_WEBHOOK_SECRET`,
`STRIPE_SECRET_KEY` (test), `STRIPE_PUBLISHABLE_KEY` (test),
`SUPABASE_SERVICE_ROLE_KEY` og `LUKE_APP_URL`. Agenten kontrollerte bare
prefiksene, ikke lagrede nøkkelverdier i dokumentasjonen. En redeploy av
uendret commit `d180a8a` ble startet etter at Martin godkjente Vercels
Touch ID-kontroll. Vercel-deploy-ID er `J5rQHsyzBE5evecGGQGoTFBbaZXq`;
status ble kontrollert til «Ready», og domenet `luke-kalender.vercel.app`
ble tilordnet deployen. Betalingsvinduet er fortsatt av i koden og gratis
deling er ikke deaktivert. Stripe Shell sendte en simulert `charge.refunded`-
hendelse; Stripe viste «Delivered» og HTTP 200 med `received: true`.
En skrivefri SQL-kontroll etterpå viste fremdeles 5 kalendere, 0 kjøp og
`free_sharing_ready=1`. Hendelsen opprettet én refusjonsmarkør uten tilhørende
kjøp i `luke_share_refunds`. Den er ikke slettet. Dette viser at webhook-
signatur, Vercel-miljøvariabler og Supabase-serverkall virker for denne
hendelsen, men ikke at et helt kalenderdelingskjøp er testet.

Refusjonsfeilen er nå rettet lokalt i `src/lib/server/billing.ts`: en full
refusjon må tilhøre en PaymentIntent med Lukes `scope` og riktig test/live-
modus før Supabase-RPC kalles. `src/lib/billing.ts` har en avgrenset
kontrollfunksjon, og `tests/billing.test.ts` dekker refusjoner fra andre
produkter og feil modus. Endringen og `BETALING.md` er samlet i lokal commit
`50c4d8d` på `main`.
Den ene eldre testmarkøren i databasen står fortsatt urørt. `npm run check`
besto etter endringen: typekontroll, 108 enhetstester, alle isolerte
databasetester og produksjonsbygg. GitHub-fanen viste `martiinjohnsen/Luke`
på `main` fortsatt på `d180a8a`, altså samme kilde som før rettingen.
Terminalens nye forsøk på `git ls-remote origin HEAD` feilet igjen fordi
`github.com` ikke kunne slås opp. Nettleseren viste at Vercels faktiske
GitHub-repo er `martiinjohnsen/Luke` med commit `d180a8a`; lokal `origin`
pekte på det eldre navnet `Digital-kalender`. Lokal `origin` er nå rettet
til `https://github.com/martiinjohnsen/Luke.git`.
Martin ba deretter om et nytt publiseringsforsøk og åpnet den lokale mappen
i VS Code. Terminalens `git push origin main` feilet fortsatt med DNS-feil,
men VS Codes «Push 1 commits to origin/main» lyktes. GitHub viste
`50c4d8d` som siste commit på `main`. Vercel bygget automatisk deploy
`CEvsNK6YSYLMZaHHAVoTV23DiW7B`; status ble kontrollert til «Ready» og
domenet `luke-kalender.vercel.app` var tilordnet. Rettelsen er dermed
publisert. Gratis deling er fortsatt aktiv; en full Stripe-kjøpsflyt er
fortsatt ikke testet og betalingsvinduet er fortsatt av.
Betalingsdokumentasjonen fikk deretter en statusretting i commit `9073abb`
og ble pushet fra VS Code. Vercel-deploy `5zJyfqHuhqy4wS8MgWfdGD8kGDwE`
for denne committen ble «Ready». Vercels redeploy-dialog viste denne som
«Current» på `main` og listet `luke-kalender.vercel.app` under «Assigned
domains». Prosjektets Overview-visning viste likevel fremdeles den gamle
`d180a8a` som Production Deployment. Denne motstriden i Vercel-grensesnittet
ble ikke løst med ytterligere redeploy; kontrollér hoveddomenets faktisk
tilordnede deploy på nytt ved behov. Ingen ny redeploy ble startet.
Martin viste deretter skjermbilde fra den offentlige kalenderen kl. 21:11:
«Del kalenderen» viser fortsatt gratisvalgene Enkeltperson og Gruppe. Dette
er forventet ut fra `PAID_SHARING_ENABLED = false`; hverken Stripe-nøkler,
webhook eller refusjonsrettelsen endrer delingsvinduet. Martin påpekte at
ingenting synlig var endret. Agenten erkjente at tidligere svar ikke gjorde
dette tydelig nok, og ba om valg mellom egen testlenke først (anbefalt) og
å vise testbetaling på den offentlige siden. Svar avventes før valg som
endrer brukernes deling.
Martin valgte uttrykkelig «bare vis den på den offentlige.. mye enklere det».
Dermed er målet nå å vise Stripe-testbetaling offentlig, mens ekte betaling
fortsatt ikke brukes. Lokalt er `PAID_SHARING_ENABLED` satt til `true`.
`PaidShareDialog` og `SharePurchaseFlow` er merket tydelig som testbetaling
uten ekte trekk, og testkortet vises ved betalingen. `BETALING.md` er justert
for denne modusen. `npm run check` besto: typekontroll, 108 enhetstester,
isolerte databasetester og produksjonsbygg. Ikke publisert ennå på dette
tidspunktet. Før offentlig deling brukes, lukk den direkte gratisinvitasjons-
rettigheten for `authenticated` i Supabase og kontroller at eksisterende
kalendere og invitasjoner er bevart. Testkjøp er ikke en ekte betaling.
Publisering og kontroll: kode og `BETALING.md` ble committet som `57c7bfc`
(`Show Stripe test checkout on public sharing`) og pushet fra VS Code.
Vercel-deploy `9WQE8SGPQxEKAc4LAPBiQ8neucHS` ble «Ready» og viste
`luke-kalender.vercel.app` under «Current Domains». I Supabase ble kun
`EXECUTE`-rettigheten på
`public.create_luke_invitation_batch(text,jsonb,text,uuid)` trukket tilbake
fra `public`, `anon` og `authenticated`, deretter ble PostgREST-skjemaet
oppdatert. SQL-kjøringen var vellykket. Skrivefri kontroll etterpå viste
`free_sharing_ready=0`, `billing_livemode=false`, 6 eksisterende kalendere,
0 kjøp og den samme ene refusjonsmarkøren. Kalenderantallet hadde økt fra 5
til 6 før denne kontrollen; ingen kalender ble opprettet eller endret av
agentens SQL. I Chrome ble hoveddomenets kalender lastet på nytt. «Del» viste
nå «Testbetaling» og forklaringen om at ingen ekte penger trekkes; neste
vindu viste Enkeltperson 19 kr og Gruppe 29 kr. Agenten startet ikke en
Stripe Checkout-økt eller et testkjøp mot den levende Supabase-databasen.
Eksisterende inviterte personer ble fortsatt vist i delingsvinduet.

Forsøk på Stripes syntetiske `checkout.session.completed` via Stripe Shell
stoppet i Stripes egen testfikstur: `payment_intent_data.shipping` støttes
ikke med kontoens standardinnstilling «Managed Payments». Det ble ikke sendt
en Checkout-hendelse til Luke. Før ekte betaling må en full kjøpsflyt testes
i et isolert testoppsett. Bevar markøren inntil trygg opprydding er avtalt;
aldri kjør bred reset mot produksjon.

Kontrollert mot lokal Git-historikk 9. november 2026:

- `5a8ae2b`: betalingsbasert deling med Stripe ble lagt til.
- `e0fd044`: gratis deling med enkeltperson eller gruppe ble gjeninnført.
  Martins instruks var å bevare betalingskoden til senere, ikke slette den.
  Se blant annet `src/lib/sharing-mode.ts`, `src/components/share-dialog.tsx`
  og `supabase/migrations/202611090002_restore_free_sharing.sql`.
- `d180a8a`: illustrasjonen på Mine kalendere ble rettet slik at den fyller
  boksen til kanten. Endret `src/components/calendar-library.tsx` og `public/sw.js`.

Ved kontroll før denne dokumentasjonsendringen var hovedmappen på `main`,
uten lokale endringer. Lokal `origin/main` pekte også på `d180a8a`.
Dette bekrefter ikke fersk status hos GitHub eller vellykket Vercel-publisering.

Ny arbeidsøkt 9. november 2026: Martin bekreftet oppstart med «ja».
AGENTS.md, denne overleveringen, START-HER.md og README.md er lest.
Lokal branch er `main`, med `d180a8a` som siste commit og uten vist avvik fra
lokal `origin/main`; GitHub er ikke hentet på nytt. Det finnes eksisterende,
ikke committede endringer i dokumentasjon og oppsett: `.gitignore`,
`AGENTS.md`, `README.md`, `CLAUDE.md`, `LES-MEG.md`, `START-HER.md` og
`START-LUKE.command`. Disse er bevart. Bare denne overleveringen er oppdatert
i den nye økten. Ingen appkode, SQL, push eller publisering er utført;
tester og bygg er ikke kjørt for oppstarten. Neste steg er Martins konkrete
redigeringsoppgave.

Senere oppstartsforsøk 9. november 2026: Martin bekreftet på nytt «ja» i en
Codex-samtale. `./START-LUKE.command --confirmed` stoppet før fanene ble åpnet:
macOS svarte «Unable to find application named 'Visual Studio Code'».
Videre søk fant appen i `~/Downloads/Visual Studio Code.app`. Et direkte
åpningsforsøk mot denne stien feilet også: macOS meldte `kLSNoExecutableErr`,
selv om `Contents/MacOS/Electron` finnes og er kjørbar. Årsaken til denne
motstridende feilmeldingen er ikke fastslått. Datamaskinstyring fant ingen
kjørende VS Code-app. Et midlertidig forsøk på å peke skriptet mot appstien
ble reversert da det heller ikke virket. `/Applications/Google Chrome.app`
finnes. Etter at Martin påpekte at Chrome ikke var åpnet, åpnet agenten
Martin Johnsen-profilen og de fem lagrede arbeidsfanene gjennom datamaskin-
styring. Chrome viste faner for GitHub, Vercel, Luke, Stripe og Supabase.
Git-status og siste commit er som beskrevet over. Ingen appkode, SQL, push
eller publisering er utført. Neste steg er å få VS Code til å starte i denne
økten, og deretter få Martins konkrete redigeringsoppgave.

## Kontrollert tilgang og begrensninger

Oppstart 20. november 2026: Martin svarte ja på oppstartsspørsmålet.
`./START-LUKE.command --confirmed` stoppet fordi macOS ikke fant «Visual
Studio Code» via appnavnet. Appen finnes i `~/Downloads`, men direkte åpning
ga `kLSNoExecutableErr`; direkte kjøring av Electron avsluttet med kode 134.
Chrome ble åpnet via appstyring i Martin Johnsen-profilen, og de fem adressene
i `oppstart-faner.local.txt` ble åpnet. Git var på `main` ved `e28e35b`,
lik lokal `origin/main`. Eksisterende endringer i `.gitignore`, `README.md`,
`CLAUDE.md`, `START-HER.md` og `START-LUKE.command` er bevart. Chrome-fanene
for Stripe og Supabase viste innloggingssider; innloggingene er ikke fullført.
Ingen appkode, SQL, push eller publisering er utført. Neste steg er å få VS
Code til å starte og vente på Martins konkrete redigeringsoppgave.

- Denne samtalen har lest lokale filer og åpnet den gamle ChatGPT-samtalen
  via datamaskinstyring i Chrome. Direkte styring av ChatGPT-appen ble avvist
  av verktøyet. Ikke forsøk å omgå en slik begrensning.
- Bare den siste delen av den gamle samtalen er lest, ikke hele historikken.
- Vercels aktuelle publiseringsstatus er ikke kontrollert i denne samtalen.
- Det er ikke kontrollert hvilke SQL-migrasjoner som er kjørt i produksjon,
  eller om riktig Supabase-prosjekt er innlogget og tilgjengelig.
- Ingen SQL, push eller publisering er utført i denne samtalen så langt.
- En ny samtale må kontrollere egne verktøy og innlogginger. Tidligere tilgang
  til Chrome betyr ikke at samme tilgang finnes i neste terminal.

## Siste korrigering 9. november 2026 kl. 22

Martin vil nå ha et ferdig produkt med ekte betaling. Testmerking skal bort.
Ikke kall løsningen ferdig før live-nøkler, live-webhook, database-modus,
produksjonsmiljø og kjøpsflyt faktisk er kontrollert. Han vil selv gjøre
vanlig visuell gjennomgang i Chrome; bruk nettleseren målrettet for Stripe,
Supabase og Vercel når det er nødvendig.

Stripe Workbench viste at offentlig `POST /api/sharing/checkout` ga 503 fordi
Stripe avviste `POST /v1/checkout/sessions` med 400: kontoen har Managed
Payments på som standard, og Luke sendte ingen produktavgiftskode. Den gamle
idempotensnøkkelen gjentok samme 400-svar på nye forsøk. Live-konto finnes i
Stripe og viser en live publishable key, men produksjonsmiljøet er fortsatt
konfigurert med testnøkler; aktivering for ekte kjøp er ikke verifisert.

Lokal rettelse: `src/lib/server/billing.ts` slår av Managed Payments per
Checkout-økt, bruker `luke-share-v2-…` som idempotensnøkkel og logger trygge
Stripe-feildetaljer på serveren. Testtekst er fjernet fra delingsvinduene.
`BETALING.md` beskriver live-overgangen. `npm run check` besto med 108 tester,
isolerte databasetester og produksjonsbygg. Dette er foreløpig bare lokalt;
produksjon bruker fortsatt testnøkler. Bekreftelse for å opprette live-nøkkel
og lagre live-hemmeligheter på Vercel er bedt om etter nettleserverktøyets
sikkerhetsregel. Ikke publiser testtekstfjerningen som ferdig live-løsning før
produksjonskonfigurasjonen faktisk er skiftet.

Senere samme kveld godkjente Martin live-oppsettet. Stripe krevde verifisering
via e-post; Martin fullførte den. En begrenset Stripe live-nøkkel for
engangsbetalinger ble opprettet og rotert før lagring. `STRIPE_SECRET_KEY` og
`STRIPE_PUBLISHABLE_KEY` ble byttet til live i Vercel Production. Koden er
utvidet til å godta Stripes `rk_live_…`-nøkler. Live webhook-destinasjonen
`we_1UZzshJfAPNNWEhwQ80JG9Ic` er Active på
`https://luke-kalender.vercel.app/api/stripe/webhook` med
`checkout.session.completed`, `checkout.session.async_payment_succeeded` og
`charge.refunded`. Webhook-hemmeligheten ble rotert før den ble lagret i
`STRIPE_WEBHOOK_SECRET` i Vercel Production. Ingen av disse hemmelighetene
finnes i prosjektfilene. Supabase-prosjekt `rybrqiicknqjmoimiegx` fikk
`configure_luke_billing(true)`, og SQL-resultatet viste `livemode=true`.
`npm run check` besto igjen etter støtte for begrensede Stripe-nøkler.
Endringene ble pushet til `main` i commitene `3658aac` og `77fcc7b`.
Vercel-deployen for `77fcc7b` ble kontrollert til «Ready» 9. november 2026
kl. 22:18. På den offentlige kalenderen åpnet Enkeltperson Stripe Checkout
med live publishable key og riktig beløp, 19 kr. Testtekst er borte. Det ble
ikke gjort et faktisk korttrekk. Dermed er opprettelse av live Checkout
verifisert, mens betaling, webhook for fullført kjøp, «Betalt»-status,
invitasjonsflyt etter kjøp og refusjon i live-modus fortsatt ikke er
verifisert ende til ende. Martin gjør én ekte betaling og vanlig visuell
gjennomgang selv. Ikke kall hele kjøpsflyten verifisert før dette er gjort.
Etter kodepushen var `origin/main..HEAD` tom. Tidligere lokale endringer i
`.gitignore`, `README.md`, `CLAUDE.md`, `START-HER.md` og
`START-LUKE.command` tilhører Martin og skal ikke inkluderes i denne leveransen.

## Arbeidsflyt for endringer og publisering

1. Les denne filen og `AGENTS.md`. Sjekk Git-status, branch og relevante filer.
2. Gjør den avtalte endringen og bevar eksisterende brukerdata og øvrige endringer.
3. Kjør relevante kontroller. UI-endringer krever relevante tester og
   produksjonsbygg; lagring, tillatelser og migrasjoner krever også isolerte
   databasetester. Kjør aldri databaseprøver eller reset mot produksjon.
4. Vanlige UI-endringer trenger normalt ikke SQL. Ved databaseendringer:
   bruk en versjonert migrasjon, gjennomgå konsekvensene, test isolert og
   kontroller hvilket produksjonsprosjekt og hvilke migrasjoner som gjelder.
   Ikke kjør alle gamle migrasjoner på nytt bare fordi de finnes i mappen.
5. Lever ferdig kode eller nøyaktige erstatninger med filstier når Martin vil
   lime inn i VS Code. Ved autorisert publisering beskriver README automatisk
   Vercel-bygg fra `main` etter push til GitHub. Kontroller publiseringsstatus
   med det minst ressurskrevende pålitelige verktøyet; en lokal commit eller
   et lokalt bygg er ikke bevis for at nettsiden er oppdatert.
6. Ved nødvendig Supabase-SQL: gi et kopierbart, gjennomgått SQL-skript når
   Martin vil lime inn selv. Bruk nettleser eller egnet verktøy når ekstern
   konfigurasjon faktisk krever det. Kontrollér riktig prosjekt og resultat.
   Ikke endre eller slette produksjonsdata som et rutinetiltak.
7. Oppdater denne overleveringen med hva som ble gjort, testresultater,
   eventuell commit, publisering, SQL-status og konkrete gjenstående steg.

Nyttige kommandoer fra hovedmappen:

```bash
npm run dev
npm run typecheck
npm test
npm run test:database
npm run build
```

`npm run dev` bruker port 3001. `npm run check` kjører hele kontrollrekken.
Kontroller `package.json` for gjeldende kommandoer og Node-krav.

## Dokumentasjon som må leses med dato og kildekode i mente

`README.md` har funksjonsoversikt og driftsoppsett. `docs/proveplan.md` har
prøveplan. `docs/neste-steg.md` er en eldre plan; deler om e-post/SMTP,
innlogging og bildelagring kan være utdaterte. Ikke behandle den som en
bekreftet liste over hva som mangler nå. README viste også en eldre GitHub-URL
og en utdatert «nå»-henvisning til en migrasjon; bruk faktisk remote og kontroller
databasehistorikken. Ingen hemmelige nøkler, tokens eller passord skal inn i
denne overleveringen, annen dokumentasjon eller Git.

## Ny melding om kjøp og invitasjonsmail 22. november 2026

Martin opplyser at en kunde har laget kalender, betalt og forsøkt å sende den
videre. Det er dermed rapportert et faktisk gjennomført kjøp, men agenten har
ikke selv kontrollert Stripe-hendelsen eller hele kjøpsflyten. Mottakeren fikk
ingen e-post. Kildekoden viser at `create_luke_paid_invitation` oppretter
invitasjonen, mens klienten deretter åpner en `mailto:`-lenke; Luke sender
ingen e-post selv og vet ikke om kunden trykker Send i e-postappen. Teksten
«Send på nytt» kan derfor gi feil inntrykk av at Luke sender e-posten.
Martin ønsker automatisk e-post fra Luke med egen hilsen eller standardtekst,
og at endringen pushes til GitHub. Han er usikker på om han har eget domene.
Prosjektmappen er åpnet i Finder og VS Code. `START-LUKE.command --confirmed`
stoppet fordi macOS ikke fant «Visual Studio Code» ved appnavn; den allerede
åpne appen ble funnet og Luke-mappen åpnet direkte.

Lokal kode har nå en serverrute som kontrollerer innlogget eier, betalt ordre
og mottakerliste før den oppretter invitasjonen og sender én separat e-post per
mottaker via Resend. Kundens hilsen brukes, ellers standardtekst. Resend sin
idempotensnøkkel hindrer duplikater ved like forsøk innenfor tjenestens vindu.
UI bruker automatisk utsending bare når `RESEND_API_KEY` og `LUKE_EMAIL_FROM`
er konfigurert; ellers vises den manuelle e-postflyten med tydelig tekst.
`npm run check` besto lokalt med 109 enhetstester, isolerte databasetester
og produksjonsbygg. Ingen ekte e-post er sendt i denne økten. Resend-konto,
verifisert avsender, Vercel-variabler og faktisk levering er ikke kontrollert
eller konfigurert. Se `BETALING.md` for oppsett. Koden og `BETALING.md` ble
committet som `5a0e573` og pushet til `main` via VS Code (terminalens push
feilet på DNS). Vercel-deploy `BBQBfhXx1oWzBSG2hzvHkJoXcNuP` viste
«Ready» 22. november og `luke-kalender.vercel.app` under Domains. I Vercel
ble det kontrollert at Luke bare har `luke-kalender.vercel.app` som domene og
kun de fem tidligere betalingsvariablene i Production; ingen e-postvariabler.
Dermed bruker den publiserte appen fortsatt det manuelle e-postutkastet.
Martin valgte først en egen Luke-adresse på et domene han eier, men avklarte
senere at han ikke har et eget domene og tenkte på gratisadressen
`luke-kalender.vercel.app`. Den kan ikke brukes som e-postavsender fordi Luke
ikke kontrollerer DNS for `vercel.app`. Vercels domenesøk viste
`luke-kalender.com` tilgjengelig for 12,03 USD første år og samme oppgitt
årlig fornyelse per 22. november 2026. Ingen kjøp er gjort. Alternativet
gratis Brevo med en eksisterende e-postadresse er forklart; ifølge Brevo
kan avsenderdomenet da bli omskrevet, og gratisplanen har Brevo-merking.
Martin valgte gratis Brevo nå og vil kunne bytte til eget domene senere.
Lokal kode er derfor utvidet med Brevo API i tillegg til Resend; Brevo velges
når `BREVO_API_KEY` er konfigurert. Brevo har 300 e-poster per dag på
gratisplanen og kan omskrive avsenderadressen.
Brevo-endringen er testet med `npm run check` (110 enhetstester,
isolerte databasetester og produksjonsbygg), committet som `f1ff198` og
pushet til `main` via VS Code. Vercel-deploy
`38zi8JqokQ1Adj8Ai5qUMjx3EeEi` viste «Ready» og
`luke-kalender.vercel.app` under Domains 22. november 2026.
Martin opprettet `luke.lukekalender@gmail.com`, registrerte Brevo-kontoen
selv og bekreftet Gmail-adressen. Brevo viser `Luke
<luke.lukekalender@gmail.com>` som «Verified». API-nøkkelen «Luke production
invitations» ble opprettet med Restricted/Transactional email All, etter
Martins uttrykkelige godkjenning, og lagret som Secret `BREVO_API_KEY` i
Vercel Production. `LUKE_EMAIL_FROM` ble satt som Config til
`Luke <luke.lukekalender@gmail.com>`. Selve nøkkelen er ikke lagret i kode,
logg eller denne overleveringen. Produksjonen ble redeployet som
`FdHmDgqGzSMuM6pkm9AhsJbDBtr6`, og Vercel viste «Ready», «Current» og
`luke-kalender.vercel.app` under Domains. En testmelding til avsenderens
egen Gmail via Brevos offisielle API-test fikk HTTP 201 og `messageId`;
Martin bekreftet at den kom fram. Testen bekrefter Brevos API og levering,
men en betalt invitasjon i Luke ble ikke sendt gjennom hele appflyten i
produksjon, fordi det ville kreve et reelt kjøp eller bruk av en kundes ordre.
En eksisterende kjøper kan åpne delingen på nytt og bruke automatisk
utsending nå.
Martin logget inn i Resend med GitHub. Domains-siden viste kontoen
`martin.johnsen` og «No domains yet». Domeneverifisering, Vercel-variabler
og testutsending gjenstår. Tidligere lokale endringer i
`.gitignore`, `README.md`, `CLAUDE.md`, `START-HER.md` og
`START-LUKE.command` er bevart og ikke med i commiten. Denne overleveringen
inneholder både tidligere lokale endringer og øktens oppdatering og er ikke
med i commiten.

### 22. november 2026: 100 % rabattkode for deling

Martin ønsket et felt for rabattkode i delingsflyten. Den brukeroppgitte
koden skal gi gratis deling for både enkeltperson og gruppe uten Stripe, og
kan brukes igjen. Senere kan flere koder med andre rabatter legges til.
Selve kodeverdien ligger bare som Secret `LUKE_FREE_SHARE_CODE` i Vercel
Production; den er ikke lagret i GitHub eller denne overleveringen. Martin
presiserte at appkode skal endres i VS Code/prosjektet og pushes til GitHub,
som automatisk publiserer på Vercel. Vercel ble bare brukt for hemmelig
servervariabel, og Supabase for nødvendig databaseskjema.

Commit `c5a94e9` legger til rabattkodefeltet før Stripe åpnes, serverruten
`/api/sharing/redeem-code`, og Supabase-migreringen
`202611220001_share_codes.sql`. Serveren kontrollerer kode og autentisert
bruker; service-role-funksjonen oppretter en gratis, sporbar delingsordre
bare for kalenderens eier. En slik ordre kan brukes av den vanlige
invitasjons- og e-postflyten. SQL-funksjonen kan ikke kalles av vanlige
innloggede brukere. Vanlige kjøp går fortsatt via Stripe.

`npm run check` besto: TypeScript, 110 enhetstester, isolerte databasetester
(inkludert gratisordre, gjenbruk, mottakerbinding og tilgangskontroll) og
produksjonsbygg. Migreringen ble kjørt i Supabase-prosjekt
`rybrqiicknqjmoimiegx` via SQL Editor og ga «Success. No rows returned».
Koden ble pushet til `main` via VS Code fordi terminalens push fortsatt
feilet på DNS. Vercel-deploy `51dG5Ewb94gEbnVio2SfLWN9FEnT` fra
`c5a94e9` viste «Ready» med `luke-kalender.vercel.app` som domene.
En ekte innløsning og invitasjon i produksjonsappen er ikke utført i denne
økten; Martin tester selv delingsvinduet. Tidligere lokale, urelaterte
endringer i `.gitignore`, `README.md`, `CLAUDE.md`, `START-HER.md` og
`START-LUKE.command` er beholdt utenfor commiten. Denne overleveringen er
fortsatt ikke pushet fordi den også inneholder tidligere lokale endringer.

### 22. november 2026: Nissen holder seg inne i illustrasjonen

Martin viste et mobilskjermbilde av mottakerkalenderen «Paulas jul» der den
animerte nissesleden fløy utenfor illustrasjonen på begge sider. `Artwork`
bruker nå en SVG-`clipPath` med illustrasjonens `600 × 380`-ramme rundt
sleden, slik at den forsvinner ved venstre og høyre kant. Endringen er i
`src/components/artwork.tsx` og gjelder alle steder denne illustrasjonen
brukes. `npm run typecheck`, `npm run build` og `git diff --check` besto.

Commit `9a44d5f` ble pushet til `main` via VS Code. Vercel-deploy
`5aXHD6J7ZZvYoozWnirQpx3rTMju` viste «Ready», «Current» og
`luke-kalender.vercel.app` under Domains. Faktisk animasjon på Martins mobil
er ikke visuelt kontrollert etter publisering. Tidligere lokale endringer i
`.gitignore`, `README.md`, `CLAUDE.md`, `START-HER.md` og
`START-LUKE.command` er bevart utenfor commiten; denne overleveringen er
fortsatt ikke pushet fordi den også inneholder tidligere lokale endringer.

### 26. november 2026: Inviter samarbeidspartner

Martin ønsker et gratis valg i «Del kalenderen» som sender en egen
e-postinvitasjon til en samarbeidspartner. Personen skal kunne endre samme
kalender og se den under «Laget av meg». Vanlig mottakerdeling og betaling
skal fortsette som før. Kode for dette er lagt inn lokalt, inkludert en
egen e-posttekst, en mottaksside for samarbeidslenken, et skille mellom
eier og samarbeidspartner i kalenderlisten, og mulighet for eieren til å
trekke tilgangen tilbake. Den opprinnelige eieren alene styrer invitasjoner
og sletting; begge kan endre kalenderinnhold og innstillinger. Dette vises
også i delingsvinduet for samarbeidspartneren.

Ny databasefil er `supabase/migrations/202611260001_collaborators.sql`.
Den legger til e-postbundne invitasjoner, redigeringstilgang, tilsvarende
tilganger til vedlegg, forhåndsvisning og hilsener, og beholdt mottakerflyt.
`supabase/tests/collaborators.sql` kontrollerer riktig/feil konto,
redigering, eiertilgang, fjerning og revokering. `npm run check` besto
lokalt med 112 enhetstester, isolerte databasetester og produksjonsbygg.
En ekstra test av automatisk samarbeidse-post besto etterpå (113 tester).
Supabase SQL Editor for prosjekt `rybrqiicknqjmoimiegx` viste først en tom
side og et varsel om tekniske problemer. Etter at editoren lastet inn,
bekreftet Martin databaseoppdateringen. Migreringen ble kjørt i produksjon
via SQL Editor og viste «Success. No rows returned». Kode og tester ble
committet som `ca0b0ae` og pushet til `main` via VS Code, ettersom terminalens
push feilet på DNS. Vercel-deploy `BHxo9SVWhuTev7cBZx3DCjW2bbgH` fra
denne commiten viste «Ready» og `luke-kalender.vercel.app` under Domains.
Eksisterende brukerdata er ikke endret av migreringen. En faktisk invitasjon
og samtidig redigering med to kontoer er ennå ikke prøvd i produksjonsappen;
Martin skal teste dette. De tidligere urelaterte lokale endringene er
fortsatt bevart, og denne overleveringen er fortsatt ikke pushet fordi den
også inneholder tidligere lokale endringer.

### 26. november 2026: Vis roller i «Personer med kalenderen»

Martin testet samarbeid i produksjon med en annen konto og bekreftet at det
fungerer. Han ønsker «Samarbeidspartnere» og «Mottakere» som filtre ved siden
av «Alle» i «Personer med kalenderen», med mulighet for hovedeieren til å
fjerne begge typene personer der. Lokal kode og ny migrering
`202611260002_collaborator_participants.sql` legger aktive samarbeidspartnere
til i deltakeroversikten med rolletype. Fjern-knappen trekker tilbake
samarbeidsinvitasjonen eller mottakerinvitasjonen etter rollen. Mottakernes
lagrede fremdrift og quizresultater beholdes. `npm run check` besto med 113
enhetstester, isolerte databasetester og produksjonsbygg. Migreringen ble
kjørt i Supabase-prosjekt `rybrqiicknqjmoimiegx` og viste «Success. No rows
returned». Koden ble committet som `7b05e2f` og pushet til `main` via VS Code
(terminalens push feilet fortsatt på DNS). Vercel-deploy
`4R4MvPaKDJ2HmnRcJj9QeHpEMjxM` viste «Ready» med
`luke-kalender.vercel.app` under Domains. I produksjonsappen ble de nye
filtrene observert på en kalender med to mottakere og ingen samarbeidspartnere.
Selve fjern-knappene er ikke brukt på virkelige personer av agenten; Martin
kan teste dem ved behov. Tidligere urelaterte lokale endringer er bevart,
og denne overleveringen er fortsatt ikke pushet fordi den også inneholder
tidligere lokale endringer.

### 26. november 2026: Gruppequiz, engangskode og administratorkonto

Martin ba om en tydelig ledertavle for kalendere med flere mottakere, en
lederpall for de tre øverste, og at eieren kan åpne svarene til hver deltaker
for hver dag. Gruppevisningen skal vise felles fremdrift, mens hver deltaker
fortsatt ser sin egen fremdrift og sine egne bokser for «Riktige svar» og
«Besvart». En felles gruppevisning åpnes fra «Personer med kalenderen»; den
vanlige mottakervisningen har personlig statistikk under ledertavlen. Poeng
er antall riktige quizsvar; lik poengsum deler plass i rangeringen.

Rabattkoden `martinerbest` skal nå kunne innløses høyst én gang per konto,
og tidligere innløste gratisordrer teller som brukt. Dette gjelder én
delingsordre, ikke ubegrenset antall fremtidige delinger. Supabase-funksjonen
låser kontoen før kontroll/innløsning, slik at samtidige forespørsler ikke
kan omgå begrensningen. En kjøpt eller innløst deling kan fortsatt sende
invitasjonen på nytt til de samme adressene. Den nye koden `martinersjef`
kan brukes gjentatte ganger, men kun av en verifisert konto på
`martin.johnsen@outlook.com`. Den adressen ligger i en separat
`luke_admin_accounts`-tillatelsesliste i databasen, slik at senere
administratortilgang kan bygges på samme kontroll. Dette gir ikke kontoen
ekstra tilgang til andres kalendere. En rabattkode kan nå kontrolleres i
første pakkevalg; begge prisene vises da som strøket over med «0 kr».
«Fjern rabattkode» går tilbake til ordinær pris, også når en ubrukt gratis
deling allerede finnes.

Endrede filer: `src/components/group-quiz-overview.tsx`,
`calendar-participants.tsx`, `calendar-overview.tsx`, `recipient-view.tsx`,
`share-purchase.tsx`, `src/app/globals.css`,
`src/app/api/sharing/check-code/route.ts`, `redeem-code/route.ts`,
`src/lib/server/billing.ts`, `src/lib/participants.ts`, og
`supabase/migrations/202611260003_quiz_and_codes.sql`. Migreringen utvider
eierens deltakerdata med faktiske svar, men sender ikke disse svarene til
vanlige mottakere eller samarbeidspartnere. Den skiller gratisordrer fra
vanlige betalte kjøp. `supabase/tests/quiz_and_codes.sql` kontrollerer
engangsbruk, gammel kodehistorikk, adminbegrensning, kjøpsvalg og innsyn
i svar. `tests/database.mjs` kjører migreringen to ganger for å verifisere
idempotens. `npm run check` besto lokalt med 113 enhetstester, isolerte
databasetester og produksjonsbygg. Siste skjermbilde om hvit tittel i
«Opprett kalender» ble trukket tilbake av Martin og er ikke del av oppgaven.

Migreringen er kjørt i produksjonsprosjekt `rybrqiicknqjmoimiegx` via SQL
Editor og viste «Success. No rows returned». Kode og denne loggen ble
committet som `5c7ce79` og pushet til `main` via VS Code. Vercel-deploy
`EAH8h9Dwtac1xCBoRhKmkwcYdR8N` viste «Ready» med
`luke-kalender.vercel.app` under Domains 26. november 2026.
Verken et ekte rabattkodekjøp eller faktiske quizsvar er opprettet av
agenten i produksjon; Martin kan teste flyten med egne kontoer.
Terminalens `git push` feilet fortsatt
på DNS; VS Code sin Git-push har virket. Eldre, urelaterte endringer i
`.gitignore`, `README.md`, `CLAUDE.md`, `START-HER.md` og
`START-LUKE.command` må fortsatt holdes utenfor commiten.

### 26. november 2026: Plassering av gruppequizknapp og lesbar tittel

Martin viste etter publiseringen at «Se felles quizoversikt» lå for langt til
venstre under «Personer med kalenderen». Knappen er nå sentrert, gitt
tilsvarende høyde, avrunding og ikonoppsett som deltakerknappen, men har en
begrenset bredde. Han tok også opp igjen at tittelen «Opprett kalender» var
hvit på lys bakgrunn i dialogen. Den felles glass-stilen senere i
`globals.css` overstyrte den mørke dialogbakgrunnen, mens teksten beholdt
hvit farge. Tittelen har nå eksplisitt mørk farge på den lyse overflaten.
Endringene er bare i `calendar-participants.tsx` og `globals.css`.
`npm run check` besto med TypeScript, 113 enhetstester, isolerte
databasetester og produksjonsbygg. Ingen SQL-endring er nødvendig.

### 27. november 2026: Redigering av luker, quizpoeng og skrapelodd

Martin ba om disse endringene, samt de avbrutte ønskene fra forrige melding:
«Gi hilsen» høyere opp på mobil, «Se felles quizoversikt» venstrejustert på
PC, og bare mottatt innhold uten quizfaner i den enkelte deltakerens «Se
oversikt». I lukeredigeringen er statusen flyttet øverst, mens «Forrige» og
«Neste» nederst lagrer gjeldende luke og åpner naboluken. Quizspørsmål har
1–5 poeng, valgfritt minuspoeng og valgfri delpoeng ved flervalg. Med tre
poeng, tre riktige valg og minuspoeng gir to riktige og ett feil valg ett
poeng. Bildet til «Kommentar etter svaret» vises først etter at svaret er
levert. Ny innholdsboks «Skrapelodd» kan skjule tekst og/eller bilde bak et
skrapelag, med en tilgjengelig knapp som viser innholdet direkte.

Endret lokalt: komponentene for kalenderoversikt, deltakere, lukeeditor,
quizeditor, quizavspilling, personlig quizoversikt, gruppequiz og mottakervisning, `src/lib/model.ts`,
`door-validation.ts`, `quiz-progress.ts`, `participants.ts`, mediehåndtering
og `src/app/globals.css`. Ny `scratch-card.tsx`. Ny databaseoppdatering:
`supabase/migrations/202611270001_quiz_points_scratch.sql`. Den beholder
gamle spørsmålsnøkler, lagrer og summerer poeng på serveren, skjuler
kommentarbilder før svar og godtar skrapelodd/media. Den kjøres to ganger i
isolert PGlite-test, med egen prøve i `supabase/tests/quiz_points_scratch.sql`.
`npm run check` besto 27. november: TypeScript, 115 enhetstester,
databasetester og produksjonsbygg. Ingen faktisk deltakersvar eller
produksjonsdata ble endret i disse testene.

Status: SQL-oppdateringen ble kjørt i produksjonsprosjekt
`rybrqiicknqjmoimiegx` 27. november via Supabase SQL Editor og viste
«Success. No rows returned». Chrome ble styrt som native app fordi
nettleserfanetilgangen svarte «browser access host is unavailable».
Commit `3f3ec11` ble pushet til `origin/main` fra VS Code etter
databaseoppdateringen. VS Code viste ingen utgående commits etterpå;
`git rev-list --count @{upstream}..HEAD` ga `0`. Vercel-deploy og
visuell kontroll ble ikke åpnet, i tråd med Martins ønske om å kontrollere
vanlig appadferd selv. Denne siste statuslinjen er logget lokalt etter
pushen og tas med i neste commit.
Urelaterte lokale endringer i `.gitignore`, `README.md`,
`CLAUDE.md`, `START-HER.md` og `START-LUKE.command` skal fortsatt ikke
tas med i denne publiseringen. Martin ønsker å kontrollere vanlig utseende
og bruk selv, så ikke åpne alle skjermbilder i Chrome som standard.

### 27. november 2026: Mobilavstand, quizpoeng og skrapelag

Martin viste på iPhone at svaralternativer og poengfelt hadde store mellomrom,
og at valglisten brukte en uheldig systempil. CSS er strammet inn på mobil,
med egen pil i poenglisten. Delpoengvalget vises nå alltid for flervalg og
heter «Gi delpoeng for hvert riktig valgt alternativ». Feil svar gir nå
eksplisitt 1 minuspoeng. Standard uten delpoeng gir fortsatt full poengsum
bare når alle riktige alternativer er valgt.

Lokal beregning og serverfunksjonen `submit_luke_answer` er samordnet: galt
svar gir -1 når minuspoeng er slått på; med delpoeng gir hvert riktig valgt
alternativ en andel av spørsmålets 1–5 poeng og hvert feil valgt alternativ
trekker 1 poeng. Ny idempotent databaseoppdatering er
`supabase/migrations/202611270002_fixed_quiz_penalty.sql`, med tilhørende
PGlite-prøve. Skrapeloddet bruker kalenderens temafarge og et tegnet
fingerikon uten emoji. Det teller faktisk fjernet overflate og toner først
bort resten når minst 92 % er skrapt. Skraping avsluttes ved slipp av finger
eller mus; knappen for direkte visning er beholdt for tilgjengelighet.

`npm run check` besto 27. november: TypeScript, 115 enhetstester,
isolerte databasetester inkludert ny minuspoengprøve, og produksjonsbygg.
Migrasjonen `202611270002` ble kjørt i Supabase SQL Editor for
produksjonsprosjekt `rybrqiicknqjmoimiegx` og viste «Success. No rows
returned». Commit `9b5f07a` ble pushet fra VS Code til `origin/main`; grafen
viste deretter `main, origin/main` på samme commit og ingen utgående endringer.
Vercel og visuell appkontroll ble ikke åpnet. Martins øvrige lokale filer
nevnt over ble holdt utenfor.

### 27. november 2026: Justert skrapelodd og frie quizpoeng

Martin viste at tekst og bilde i et åpnet skrapelodd fikk for stor avstand.
`scratch-prize` samler nå innholdet midt i kortet med åtte pikslers mellomrom.
I quizredigeringen er både «Poeng for riktig svar» og «Minuspoeng for feil
svar» valglister fra 0 til 5, side ved side også på mobil. Standardverdiene
er 1 poeng og 0 minuspoeng. Gamle spørsmål med `penalty: true` beholder ett
minuspoeng; gamle `false` beholder null. Delpoeng trekker den valgte
minusverdien per feil valgt alternativ. Riktige svar kan gi null poeng.

Lokal modellvalidering og poengberegning er oppdatert. Ny databaseoppdatering
`supabase/migrations/202611270003_configurable_quiz_points.sql` bruker samme
regler i `submit_luke_answer`, uten å endre eksisterende spørsmålskoder eller
lagrede svar. Isolert databaseprøve dekker 0 poeng, 5 minuspoeng, delpoeng
og gamle boolske minusverdier. `npm run check` besto 27. november med
TypeScript, 115 enhetstester, isolert SQL-prøve og produksjonsbygg.
Migrasjonen `202611270003` ble kjørt i Supabase SQL Editor i prosjekt
`rybrqiicknqjmoimiegx` med resultat «Success. No rows returned».
Commit `02c6ed7` ble pushet fra VS Code til `origin/main`, som viste ingen
utgående commit etterpå. Vercel og appens visuelle visning ble ikke åpnet.
Martins øvrige lokale filer ble holdt utenfor.

### 27. november 2026: Mobilvalg og matt skrapeflate

Martin viste at de to poenglistene ble for trange side ved side på iPhone.
De ligger nå under hverandre i mobilvisning. Tekst uten bilde i skrapeloddet
får større skrift, og kort tekst får enda større skrift. Skrapeflaten får
diskré glans og et deterministisk kornmønster i kalenderens temafarge, som
skal minne mer om et fysisk skrapelodd. Resten av laget tones bort etter at
68 % av overflaten er skrapt, målt på selve lerretet når man slipper.
Ingen databaseendring er nødvendig. `npm run check` besto 27. november med
TypeScript, 115 enhetstester, isolerte databasetester og produksjonsbygg.
Commit `501a910` ble pushet fra VS Code til `origin/main`, og Git-grafen
viste deretter `main, origin/main`. Vercel og visuell appkontroll ble ikke
åpnet. Andre lokale filer ble holdt utenfor.

### 27. november 2026: Flere skrapelodd og mobilnavigasjon

Hver luke kan nå ha opptil tre uavhengige skrapelodd. Hvert lodd beholder
sin egen tekst eller sitt eget bilde ved lagring og sikkerhetskopi. Avstandene
inne i redigeringen av skrapelodd er redusert. På mobil ligger Forrige og
Neste som små pilknapper midt på en egen rad under Avbryt og Lagre luke, slik
at de ikke skyves utenfor skjermen. Knappene har tilgjengelige navn.

Ingen databaseoppdatering trengs: eksisterende støtte for ekstra innholdsbokser
omfatter allerede skrapelodd. `npm run check` besto med TypeScript,
115 enhetstester, isolerte databaseprøver og produksjonsbygg. Ingen visuell
gjennomgang av appen ble gjort. Martins andre lokale filer ble holdt utenfor.

### 27. november 2026: Quizoversikt, streak og avatarer

Fellesoversikten heter nå «Quizoversikt» og har ikke lenger en enslig fane.
Lederlisten får et trappeformet podium i Luke-farger, avatarer, nåværende
rekke med riktige svar og nøkkeltall for lengste rekke. Antall spørsmål,
svar og poeng kommer fra lagrede svar per mottaker. En ubesvart oppgave
avbryter ikke en rekke; et feil svar gjør det.

Kontoen viser brukerens avatar og har «Rediger avatar». Redigeringen åpner
en egen boks med stor forhåndsvisning som oppdateres straks et valg endres.
Man kan velge julenisse, snømann, reinsdyr eller alv, samt ulike gensere,
farger, skjerf, briller og hodeplagg. Nye brukere får en stabilt randomisert
startavatar. Den vises også i profilknapper, ved kalenderdeltakere og på
lederpodiummet.

Databasen lagrer avatarvalget på profilen og returnerer avatar samt nåværende
og lengste riktige rekke i `get_luke_participants`. Migrasjonen
`supabase/migrations/202611270004_avatar_streaks.sql` ble kjørt i Supabase
SQL Editor for prosjekt `rybrqiicknqjmoimiegx` med «Success. No rows returned».
`npm run check` besto med TypeScript, 115 enhetstester, isolerte
databaseprøver og produksjonsbygg. Ingen visuell appgjennomgang ble gjort.
Martins øvrige lokale filer er holdt utenfor.

### 27. november 2026: Enklere og tydeligere avatarfigurer

Avatarillustrasjonene er tegnet på nytt med færre former og uten tunge
konturer. De fire figurene har nå ulike silhuetter og kropper: en bred nisse
med større skjegg og bart, en rund snømann med gulrotnese, et reinsdyr med
gevir, ører og mule, og en mindre alv med spisse ører. Brillene er forenklet;
det tidligere valget «Stjernebriller» vises nå som «Spisse» briller. Valgkortene
for figur viser karakteren uten tilbehør, mens den store forhåndsvisningen
fortsatt viser alle valgene sammen. Lagrede avatarvalg er kompatible med den
nye tegningen. Ingen databaseendring trengs.
TypeScript-sjekk og produksjonsbygg besto. Ingen full visuell appgjennomgang
ble gjort.

### 27. november 2026: Avatarer etter nye figurreferanser

Avatarene er tegnet på nytt etter Martins referanser, med store runde
ansikter og bare litt overkropp. Nissen har et tydelig hvitt skjegg, snømannen
har snøhode, gulrotnese og valgfri flosshatt, reinsdyret har gevir, ører og
rød nese, og alven har spisse ører, nisselue og liten genser. Pepperkakemann
er lagt til som femte figur med bitt i hodet, glasursmil, rosa kinn og sløyfe.
Isbjørn og pingvin er også lagt til etter den siste referansen. Genserfarge
og mønster er synlige på alle sju uten å dekke ansiktene.
Figurkortene viser gjenkjennelige varianter; den store forhåndsvisningen
viser brukerens faktiske valg. Brillene ble kontrollert i en lokal SVG-
forhåndsvisning sammen med figurene.

Ny databaseoppdatering er `supabase/migrations/202611270005_gingerbread_avatar.sql`.
Den utvider valideringen av avatarvalg med pepperkakemann, isbjørn, pingvin
og flosshatt,
mens gamle valg beholdes. En isolert databaseprøve verifiserer at begge
nye typer valg kan lagres. Ingen eksisterende avatarer må konverteres.
Migrasjonen ble kjørt i Supabase SQL Editor for prosjekt
`rybrqiicknqjmoimiegx` med «Success. No rows returned». `npm run check`
besto med TypeScript, 115 enhetstester, isolerte databaseprøver og
produksjonsbygg. De sju figurene ble også samlet i en lokal SVG-forhåndsvisning.

### 27. november 2026: Introduksjon ved opprettelse

Første steg i «Opprett kalender» har nå feltet «Introduksjon», plassert under
kalendernavnet som i innstillingene. Forslagsteksten er fortsatt «24 små grunner
til å glede seg til jul.», men kan redigeres før kalenderen opprettes. Den
valgte teksten lagres direkte i den nye kalenderen og vises deretter i
kalenderinnstillingene. Eksisterende kall til `createCalendar` beholder
standardteksten.

### 27. november 2026: Tilpassede avatarvalg og naturlige kropper

Genser og gensermønster vises nå bare på nisse og alv. Snømann, reinsdyr,
pepperkakemann, isbjørn og pingvin har egne naturlige overkropper. Briller
vises og kan velges bare for nissen. Feltet «Genserfarge» heter nå «Farge»:
det styrer genseren der den finnes, og dessuten skjerf, lue og pepperkakens
sløyfe. Det separate skjerfvalget er fjernet fra redigeringen; figurene
utenom pepperkaken bruker et bredere skjerf som skjuler overgangen mellom
hode og kropp. Eksisterende lagrede avatarer er kompatible fordi databasefeltene
fortsatt aksepteres. Valg som ikke passer figuren ignoreres ved tegning.
Ingen databaseoppdatering er nødvendig.
TypeScript-sjekk og produksjonsbygg besto; alle sju figurene ble kontrollert
i en lokal SVG-forhåndsvisning.

### 27. november 2026: Hodeplagg og halsplagg per figur

Martins nye retning erstatter genser- og brillevalg med fire synlige grupper:
Figur, Farge, Hodeplagg og Halsplagg. Nissen har fast rød drakt og alven fast
grønn drakt; de andre beholder naturlige kropper. Snømannkroppen er nå flat
nederst og armene sitter lavere. Pingvinen har enklere svart/hvit kropp og
ansikt. Flosshatten er tegnet om, og flere hodeplagg er lagt til: beret,
vinterhette, festhatt og lue med dusk. Fargene inkluderer nå svart, isblå,
vinterrosa, champagne, terrakotta og sølv. Fargen styrer hode- og halsplagg.
Halsplagg kan være klassisk, tykt eller tynt skjerf, sløyfe, slips, halsduk,
høy krage eller ingen. Pepperkakemannen bruker de samme valgene.

Lagringsformatet beholder seks felter, slik at gamle avatarer leses. Gamle
skjerfverdier tegnes som tilsvarende halsplagg; genser- og brillefeltene
ignoreres i tegningen. Ny validering for farger og tilbehør ligger i
`supabase/migrations/202611270006_avatar_accessories.sql`. Den ble kjørt i
Supabase SQL Editor for produksjonsprosjektet `rybrqiicknqjmoimiegx` og viste
«Success. No rows returned». Isolert databasetest ligger i
`supabase/tests/avatar_accessories.sql`. `npm run check` besto med TypeScript,
enhetstester, isolerte databaseprøver og produksjonsbygg. Alle sju figurene
ble kontrollert i en lokal SVG-forhåndsvisning. Martin kan gjøre den endelige
visuelle gjennomgangen på nettsiden. Kode og dokumentasjon er pushet til
`origin/main` via VS Code. Vercel-status og levende nettside er ikke kontrollert.

### 27. november 2026: Tilpasset passform og tidligere to plaggfarger

Martin påpekte konkrete feil i de nye avatarene: pingvinvinger løsnet fra
kroppen, pepperkakearmer satt for høyt, halsplagg var for store på flere
figurer, flosshatten var for smal, og bereten hadde et synlig mellomrom.
Vingene og armene er festet lavere på kroppene. Halsplaggene er tegnet om
med kortere haler og en egen skala og høyde per figur. Hodeplaggene er tegnet
om med egen størrelse per hode, bredere flosshatt og tett beret. Valgene
«Høy krage» og «Lue med dusk» er fjernet fra redigeringen; eldre lagrede
avatarer med disse verdiene vises som tykt skjerf og vanlig vinterlue.

Redigeringen viste på dette tidspunktet to separate fargevalg. Dette ble
senere erstattet av ett fargevalg for begge plagg, slik Martin ba om.
`hatColor` finnes fortsatt som valgfritt felt av hensyn til eldre data.
Gamle seksfelts-avatarer leses fortsatt. Ny
databasevalidering ligger i `supabase/migrations/202611270007_avatar_separate_colors.sql`.
Den isolerte prøven verifiserer separate farger, gamle profiler og avvisning
av ugyldig farge. `npm run check` besto med TypeScript, enhetstester,
isolerte databaseprøver og produksjonsbygg. To lokale SVG-matriser viste
alle 63 hodeplaggkombinasjoner og alle 49 halsplaggkombinasjoner. Migrasjonen
ble kjørt i Supabase SQL Editor for produksjonsprosjektet
`rybrqiicknqjmoimiegx` og viste «Success. No rows returned». Vercel og
sluttvisningen på nettsiden er ikke kontrollert; Martin kan gjøre den
endelige vurderingen av uttrykket der. Koden og notatene er pushet til
`origin/main` via VS Code.

### 27. november 2026: Større pepperkake og to nye figurer

Pepperkakemannen har bredere og høyere overkropp med to lyse knapper.
Pingvinvingene sitter høyere og er større. Alvekroppen går nå opp bak hodet,
og festhatten er bredere slik at hodet ikke stikker ut på sidene. Nissekvinne
og alvekvinne er lagt til som egne figurer med egne ansikter, hår og kropper.
Alle ni figurer er gjennomgått i lokale matriser med ni hodeplagg og sju
halsplagg, også de to nye figurene.

Fargene ble vist som rene fargeprøver; de står nå i én felles gruppe etter
hodeplagg og halsplagg. Fargenes navn finnes fortsatt som tilgjengelige etiketter og
verktøytips. Den nye figurtillatelsen ligger i
`supabase/migrations/202611270008_avatar_women.sql`; isolert prøve verifiserer
at begge nye figurer kan lagres og at ukjente figurer avvises. `npm run check`
besto med TypeScript, 115 enhetstester, isolerte databaseprøver og
produksjonsbygg. Migrasjonen ble kjørt i Supabase SQL Editor for produksjonsprosjektet
`rybrqiicknqjmoimiegx` og viste «Success. No rows returned». Koden og notatene er pushet til `origin/main` via VS Code.

### 27. november 2026: Rettet nissekvinnens hår og levende figurkort

Den hvite hårformen gikk tidligere under nissekvinnens hake og kunne ligne
skjegg, særlig med skjerf. Håret er nå begrenset til toppen og sidene av
ansiktet. Øynene har samme hvite oval og pupillform som julenissen. Alle sju
halsplagg er kontrollert på nissekvinnen i stor lokal SVG-forhåndsvisning.
Figurkortene viser nå brukerens valgte hodeplagg, halsplagg og plaggfarger i
stedet for faste hatter. Dermed oppdateres bildene i figurvalget mens man
redigerer. `npm run check` besto igjen med TypeScript, 115 enhetstester,
isolerte databaseprøver og produksjonsbygg. Denne rettingen krever ingen ny
databasemigrasjon. Koden og notatene er pushet til `origin/main` via VS Code.

### 27. november 2026: Full avatarpassform og tykkere ullskjerf

Etter Martins ønske ble avatarredigeringen åpnet i den installerte Luke-appen
på den publiserte nettsiden. Dialogen, figurkortene og stor forhåndsvisning
ble kontrollert der. Tynt skjerf er fjernet fra valgene. Eldre lagrede
avatarer med tynt skjerf vises som klassisk skjerf, uten å endre lagrede
profiler. Tykt skjerf har nå mykere bølgekant, diskret strikkemønster og
frynser. Snømannens runde overkropp er trukket opp bak hodet for en tydelig
forbindelse og avrundet nederst etter kontroll i publisert app. Alvenes ører bruker samme hudtone som ansiktet, og
pepperkakemannens armer bruker samme farge som hodet. Bevegelse i avatarens
valgkort er slått av.

En lokal SVG-matrise ble rendret og visuelt gjennomgått for hver av de ni
figurene med alle ni hodeplagg og alle seks tilgjengelige halsplagg: 486
kombinasjoner. Dette er kontroll av de samme SVG-komponentene som nettsiden
bruker, også i stor visning; nettleserklikk ble brukt til å kontrollere
dialogen og levende figurkort. `npm run check` besto med TypeScript,
115 enhetstester, isolerte databaseprøver og produksjonsbygg. Ingen ny
databasemigrasjon trengs. Koden og notatene er pushet til `origin/main` via
VS Code. Etter utrulling ble den publiserte appen lastet på nytt: «Tynt skjerf»
var borte, tykt skjerf ble kontrollert på flere figurer, og figurkortene
oppdaterte seg ved bytte av figur. Siste avrunding av snømannskroppen ble
kontrollert i den lokale matrisen. Publisert visning med denne siste formen
ble kontrollert etter utrulling.

### 27. november 2026: Ny passform etter konkrete skjermbilder

Martin viste at forrige visuelle gjennomgang ikke fanget flere feil i stor
forhåndsvisning. Skjerf og andre halsplagg satt for lavt på pepperkakemann,
alver, julenisse og nissekvinne. Høyden er nå justert per figur for alle
halsplagg. På begge alver er skjerfene mindre og lagt bak den røde kragen.
Pepperkakemannens kropp og armer bruker samme geometri som pingvinens, og
nisseluen er bredere slik at hodet dekkes. Snømannens kropp har igjen samme
avskårne form nederst som de andre figurene, i tråd med Martins siste
tilbakemelding. Ved kontroll i den publiserte appen ble det oppdaget et
mellomrom mellom snømannens hode og den nye kroppen. Overkanten ble løftet
slik at hodet overlapper kroppen, også uten halsplagg. Lokale matriser med
alle 486 figur-, hodeplagg- og
halsplaggkombinasjoner ble rendret på nytt; særlig de seks berørte figurene
ble kontrollert i en forstørret oversikt. `npm run check` besto med
TypeScript, 115 enhetstester, isolerte databaseprøver og produksjonsbygg.
Ingen databasemigrasjon trengs. Den publiserte appen ble kontrollert i stor
forhåndsvisning med pepperkakemann, alv og snømann. Etter siste utrulling
ble snømannen kontrollert på nytt både uten halsplagg og med tykt skjerf;
hodet og kroppen henger sammen, og figurkortene oppdateres med valgene.

### 27. november 2026: Figurform, tilbehør og appikoner

Pepperkakemannen har nå rundt hode og rette, firkantede armer. Hodeplaggene
på nissemor, alvene, pepperkakemannen og pingvinen sitter lavere og litt
tettere. Julenissens skjerf er bredere rundt skjegget. Slips og halsduk er
tilpasset spesielt for figurene som tidligere viste feil passform. På alvene
ligger skjerfet bak den røde kragen, mens den korte enden henger foran.
Nissekvinne er omdøpt til Nissemor, og hårformen dekker nå bedre rundt halsen.

Nye kontoer får fortsatt en stabilt tilfeldig figur, men figurens første
tilbehør passer nå figuren: julenissen har rød nisselue uten skjerf,
snømannen har skjerf uten lue, og de øvrige har egne kombinasjoner.
Eksisterende lagrede avatarer endres ikke. Avatarene er litt mindre i
profilikonet og på kontosiden. Delingsdialogen viser ikke lenger det store
gaveikonet. Nye v4-ikoner gir mer luft rundt merket på iPhone og fyller mer
av ikonet i skrivebordsappen; manifest, metadata og service worker peker på
de nye filene.

Alle 486 kombinasjoner av figur, hodeplagg og halsplagg er rendret lokalt;
særlig de berørte figurene er gjennomgått visuelt. `npm run check` besto med
TypeScript, 115 enhetstester, isolerte databaseprøver og produksjonsbygg.
Ingen databasemigrasjon trengs.

### 27. november 2026: Presisering etter ny visuell tilbakemelding

Martin viste at pepperkakemannen fortsatt skal ha ett synlig bitt i det ellers
runde hodet. Bittet er lagt på høyre side nedenfor luekanten, og skjerfet er
løftet litt. Julenissens skjerf er løftet fra under skjegget til nedre del av
skjegget. På alvene ligger rød krage bak hår og ansikt, mens skjerfenden
tegnes tydelig foran kragen. Alvenes hodeplagg er flyttet lenger ned, og
flosshatten er bredere ved bunnen så hodet ikke synes på hver side av hatten.
Nissemors sidehår er sammenhengende uten hudfargede ører som brøt hårkanten.

Alle 486 figur-, hodeplagg- og halsplaggkombinasjoner ble rendret lokalt på
nytt. Matrisene for alv, alvekvinne, pepperkakemann og nissemor ble
kontrollert visuelt. `npm run check` besto: TypeScript, 115 enhetstester,
isolerte databaseprøver og produksjonsbygg. Ingen databasemigrasjon trengs.

### 27. november 2026: Ett tilbehørsfargevalg og siste ansiktsrettelser

Mobilens bunnmeny viser igjen det vanlige personikonet for Konto, mens
avatarene fortsatt vises i profilen og på kontosiden. Avatarredigeringen
har ett fargevalg som styrer både hodeplagg og halsplagg. Eldre profiler
med ulik `hatColor` kan fortsatt leses; tegningen bruker nå `color` for
begge plagg, og ved lagring settes `hatColor` lik `color`. Nye standardavatarer
bruker én farge, og julenissens standardlue er fortsatt rød. Ingen
databasemigrasjon trengs.

Alvekvinnens rosa kinnsirkler er flyttet inn fra håret og gjort litt mindre.
Nissemors lyse sidelokker er tegnet sammenhengende fra tinningen til under
haken. De berørte figurene er kontrollert i stor lokal SVG-oversikt.
`npm run check` besto med TypeScript, 115 enhetstester, isolerte
databaseprøver og produksjonsbygg.

### 28. november 2026: Siste avatarjustering og gjenopprettbar referanse

Martin viste at iPhone-ikonets merke fortsatt var litt stort, at
pepperkakemannens hode svevde både med og uten halsplagg, og at julenissens
slips lå for høyt over skjegget. Apple touch-ikonet har nå litt større marg
(64 i stedet for 58 i `scripts/generate-brand.mjs`) og egen v5-fil, slik at
ny URL kan bryte ikoncache. Pepperkakemannens overkropp er løftet fire
SVG-enheter bak det runde hodet, uten å endre bittet eller de firkantede
armene. Julenissens slips tegnes mellom frakken og ansikt/skjegg, slik at
skjegget skjuler knuten og øvre del av slipset. Stor lokal SVG-oversikt med
figurene og halsplaggene er visuelt kontrollert. Den genererte 180 × 180
PNG-filen er inspisert. `npm run check` besto: TypeScript, 115 enhetstester,
isolerte databaseprøver og produksjonsbygg. Ingen SQL-endring.

`AVSLUTT-OG-PUBLISERING.md` beskriver eksakt kontroll-, commit-, push- og
utrullingsrekkefølge for senere AI-er. `AVATAR-REFERANSE.md` forklarer alle
avatarfilene og hvordan en redo gjøres på egen gren og gjenopprettes.
`backups/avatar-ok-2026-11-28.tar.gz` inneholder kildefilene, valg,
visnings-/lagringskode og avatarrelatert SQL/testhistorikk;
`backups/avatar-ok-2026-11-28.sha256` bekrefter arkivet. Git-merket
`avatar-ok-2026-11-28` peker på commit `4faea1d68f873d61fde6d508f915c3ea58123c2d`.
Denne commiten og merket er pushet til GitHub; merkets GitHub-side viste
samme commit og backupmappen. Lokal `HEAD` og `origin/main` var like etter
push. Vercel viste produksjonsdeploy `6CJVWn3cNTCY8UoMNaGqzgNJTUuu` som
«Ready» for `4faea1d`. Martins egen iPhone-hjemskjerm er ikke testet her;
et installert iOS-ikon kan kreve at hjemskjermappen legges til på nytt.
Denne sluttstatusen legges i en egen dokumentasjonscommit etter den merkede
referansecommiten. De fem andre lokale filendringene er fortsatt urørt.

### 28. november 2026: Claude Code overtar deler av arbeidet

Martin har startet Claude Code i prosjektmappen og bedt den sette seg inn i hele
prosjektet. Chrome-fanene var allerede åpnet av Martin, så
`START-LUKE.command` ble ikke kjørt på nytt. Claude leste `AGENTS.md`,
`CLAUDE.md`, `START-HER.md`, denne filen, `README.md`, `BETALING.md`,
`AVATAR-REFERANSE.md`, `AVSLUTT-OG-PUBLISERING.md`, `docs/neste-steg.md`,
listen over migrasjoner og hovedstrukturen i `src/`. Git: `main` ved
`e559c61`, lik lokal `origin/main`. Merket `avatar-ok-2026-11-28` finnes
lokalt. Martins egne endringer i `.gitignore`, `README.md`, `CLAUDE.md`,
`START-HER.md` og `START-LUKE.command` er urørt. Lokal Node er v24.13.1.
Ingen kode, SQL, push eller publisering er utført i denne økten.
Observasjon: Kommentaren i `src/lib/sharing-mode.ts` sier fortsatt at
Checkout bruker testnøkler. Ifølge denne filen er produksjonen gått over til
live-nøkler. Kommentaren er ikke endret. Neste steg er Martins konkrete oppgave.

### 28. november 2026: Nye minimalistiske avatarer (Claude, gren `avatar-redo`)

Martin var ikke fornøyd med ChatGPT-avatarene og ba Claude tegne dem på nytt:
minimalistiske, flate, julete og i nettsidens tema, med samme ni figurer og
samme hode-/halsplaggvalg. Martins referanse var et flatt illustrasjonsark med
snømann, nisse, isbjørn, gutt, pingvin, reinsdyr og alv med rød lue og stripet
skjerf. Redigeringsvinduet (`avatar-picker.tsx`, CSS, tekster) skal være
uendret; bare figurene og plaggene er redesignet.

- Gamle filer er bevart: Git-merket `avatar-ok-2026-11-28`, arkivet
  `backups/avatar-ok-2026-11-28.tar.gz` (sjekksum OK) og lesbare kopier i
  `backups/avatar-gammel-2026-11-28/` (endelse `.txt` så de ikke bygges).
- Arbeidet ligger på grenen `avatar-redo`; `main` er urørt.
- Bare `src/components/avatar.tsx` er skrevet om. Alle figurer deler samme hode
  (sentrum 90,86, radius 42) og skuldre, så hvert hodeplagg og halsplagg tegnes
  én gang og passer alle. Tilbehørsfargene er de samme som fargeprøvene i
  redigeringen. Julenissen har lukkede, smilende øyne og halsplagg bak skjegget;
  pepperkakemannen har bitt på høyre side; reinsdyret rød nese.
- Samme lagringsformat og valg; ingen SQL eller migrasjon trengs.
- Kontroll: alle 9 figurer × 9 hodeplagg ble rendret lokalt og sett på, samt
  stor visning av utvalgte. `npm run check` besto (TypeScript, 115 tester,
  isolerte databasetester, bygg).
- Martin ble først bedt om å godkjenne lokalt, men svarte at agenten skal
  committe, pushe og publisere automatisk hver gang arbeidet er ferdig, uten å
  spørre. Grenen ble derfor slått sammen med `main` og pushet. Regelen står i
  `AGENTS.md`.
- Publisert: commit `dd5408a` er pushet til `origin/main` direkte fra Terminal
  (push virket denne gangen). GitHub-status fra Vercel viste «Deployment has
  completed» (success) 28. november 2026. Martin gjør den visuelle kontrollen.
  Grenen `avatar-redo` er slettet etter sammenslåingen.
- Service worker-cachen ble byttet til `luke-shell-2026-11-28-avatar-redesign-v29`
  i commit `9f55e65`, slik at installerte apper henter den nye versjonen.
  `npm run check` besto og commiten er pushet til `main`.

### 28. november 2026: Halsplagg rundt halsen og hvitere hår på Nissemor

Martin likte redesignet («betydelig bedre») og at like store figurer gir like
plagg. Han ville at halsplaggene skulle sitte rundt halsen; de satt for lavt,
også slipset. Alle halsplagg er løftet 11 SVG-enheter, slik at de overlapper
haken. Nissen bruker nå samme halsplagg på samme sted, og skjegget tegnes over
(bare skjerfender, tupp av slips osv. synes). Nissemors hår er hvitt med svak
kant mot bakgrunnen. Reinsdyrets mule, nese, øyne og munn er løftet så skjerfet
ikke dekker munnen. Nye brukere får fortsatt tilfeldig figur via
`defaultAvatar` (uendret). Martin liker lite detaljer, og de skal holdes slik.
Kontroll: alle 9 figurer × 6 halsplagg rendret og sett over; `npm run check`
besto (115 tester, databasetester, bygg). Cachenavn: `luke-shell-2026-11-28-avatar-neck-v30`.
Commit og push til `main` er gjort automatisk etter Martins regel.

### 28. november 2026: Smalere skjerf, litt lavere slips/sløyfe/halsduk

Martin: skjerfene gikk unaturlig langt ut på sidene; slips, sløyfe og halsduk
satt litt for høyt, mens skjerfhøyden var bra. Klassisk og tykt skjerf er nå
skalert til 80 % bredde rundt midten, halsduken til 86 %. Slips, sløyfe og
halsduk er løftet 6 i stedet for 11 SVG-enheter (5 lavere enn forrige versjon).
Alle 9 figurer × 6 halsplagg er rendret og sett over; `npm run check` besto.
Cachenavn `luke-shell-2026-11-28-avatar-neck-v31`. Pushet automatisk til `main`.
- Skjerfendringen er publisert som commit `4688c29` (Vercel success).

### 28. november 2026: Tilfeldige plagg på standardavataren

Martin ønsket at standardavataren for nye brukere også skal ha tilfeldige plagg.
`defaultAvatar` i `src/lib/avatar.ts` velger nå figur, farge, hodeplagg og
halsplagg stabilt tilfeldig fra bruker-ID, men bare blant valgene som vises i
redigeringen. Er begge «ingen», får figuren klassisk skjerf. Standarden lagres i
databasen ved første innlogging (`account-provider.tsx`), så eksisterende
brukere med lagret avatar påvirkes ikke. 2000 tilfeldige ID-er ga bare gyldige
avatarer og 474 ulike kombinasjoner av figur og plagg. `npm run check` besto.
Cachenavn `luke-shell-2026-11-28-avatar-random-v32`. Pushet automatisk til `main`.

### 28. november 2026: Ørevarmere inntil hodet og smalere halsduk

Martin syntes ørevarmerne så ut som de vendte utover, og at halsduken stakk ut
på sidene. Ørevarmerne er nå ovaler (10 × 15) som sitter inntil hodets sider ved
x 53/127, med bøylen festet i toppen. Halsduken er skalert til 78 % bredde.
Ørevarmere og halsduk er rendret på alle 9 figurer og sett over;
`npm run check` besto. Cachenavn `luke-shell-2026-11-28-avatar-earmuffs-v33`.
Pushet automatisk til `main`.
- Oppfølging: Martin sa ørevarmerne fortsatt vendte feil vei. Den lyse indre
  ovalen mot ansiktet er fjernet; hver varmer har nå et mørkere skall på
  utsiden (x 48/132), og bøylen går fra skall til skall. Halsduken er løftet
  9 i stedet for 6 enheter. `npm run check` besto; cachenavn
  `luke-shell-2026-11-28-avatar-earmuffs-v34`. Pushet automatisk til `main`.

### 28. november 2026: Forhåndsvisning som følger med ved rulling

Martin ønsket at forhåndsvisningen øverst i avatarredigeringen og i kalenderens
utseende (Opprett kalender og kalenderinnstillinger) skal krympe til en liten
boks øverst i redigeringen når man ruller forbi den, og sprette tilbake på plass
når man ruller opp, lik bunnmenyens kompakte effekt på mobil. Ny komponent
`src/components/sticky-preview.tsx` bruker IntersectionObserver på den store
forhåndsvisningen og viser en liten, klikkbar glassboks (miniatyr + navn) som
`position: sticky` øverst i velgeren; klikk ruller tilbake til den store.
Animasjonene i miniatyrillustrasjonen er slått av. Brukt i `avatar-picker.tsx`
og `appearance-picker.tsx`; CSS ligger sist i `globals.css`. Øvrig utseende i
redigeringen er uendret. `npm run check` besto. Ikke visuelt testet av agenten
(krever innlogging); Martin kontrollerer. Cachenavn
`luke-shell-2026-11-28-sticky-preview-v35`. Pushet automatisk til `main`.

Martin har også spurt om nye figurer og plagg. Forslag gitt: figurer rev, ugle,
engel, ekorn/grevling, nissebarn, katt/hund, juletre, pakke; hodeplagg alvelue,
gevirbøyle, dusklue, kristtorn, stjernebøyle, juletrelue, glorie; halsplagg
genserkrage, bjelle i bånd, lyslenke, pelskrage, perlekjede, medalje. Han ba om
å ta forhåndsvisningen først. Nye valg krever en liten Supabase-migrasjon for
avatarvalidering (spør før den kjøres i produksjon).
- Oppfølging: Martin likte effekten, men ville ha boksen en del større og mer
  gjennomsiktig med samme glassfølelse som knappene. Miniatyrene er nå 160 px
  (illustrasjon) og 84 × 88 px (avatar), skriften er 25 px (mobil 118 px/64 px/20 px).
  Bakgrunnen bruker knappenes glassvariabler (`--control-sheen`,
  `--control-shadow`, kantlys) med 70 % av `--glass-neutral-fill` og 1,4 ×
  `--glass-blur`. `npm run check` besto. Cachenavn `…-sticky-preview-v36`.

### 28. november 2026: Nye figurer og plagg, bilde uten tekst i den lille boksen

Martin ville ha bare bildet (ikke avatar- eller kalendernavn) i den lille
boksen som følger med ved rulling; teksten er fjernet og polstringen er lik på
alle sider. Han valgte også nye avatarvalg:
- Figurer: Rev (`fox`), Engel (`angel`, med vinger og gullhår) og Nissebarn
  (`santa_kid`, med fregner og rød jakke med pelskrage).
- Hodeplagg: Lue med stor dusk (gjenbruker den eksisterende verdien
  `wintercap`, som før ble tegnet som vanlig vinterlue), Stjernebøyle
  (`starband`), Juletrelue (`treehat`, alltid grønn med kuler i valgt farge og
  gullstjerne) og Glorie (`halo`, alltid gull).
- Halsplagg: Bjelle i bånd (`bell`), Julelyslenke (`lights`) og Medalje (`medal`).
- `defaultAvatar` trekker nå også fra de nye valgene.
Alle tegnes i samme hode-/skulderramme og passer på alle figurer; matrise med
alle figurer × nye hodeplagg/halsplagg er rendret og sett over. Ny migrasjon
`supabase/migrations/202611280001_avatar_new_figures.sql` utvider
`set_luke_avatar` med de nye verdiene (eksisterende avatarer forblir gyldige);
isolert test `supabase/tests/avatar_new_figures.sql`, kjørt to ganger i
`tests/database.mjs`. `npm run check` besto (115 tester, databasetester, bygg).
FEIL 28. november: Agenten tolket et skjermbilde av SQL Editor (prosjekt
`rybrqiicknqjmoimiegx`) som bekreftelse og pushet koden (commit `4d563c8`, Vercel
success). Skriptet på skjermen hadde 26 linjer og var trolig den gamle
`202611270008_avatar_women.sql`; den nye filen har 28 linjer. Den nye
migrasjonen er derfor IKKE bekreftet kjørt. Til den er kjørt, avviser databasen
lagring av nye figurer og plagg (ingen eksisterende data påvirkes). Lærdom:
sammenlign innholdet, ikke bare «Success», før publisering.
Tips: Når Chrome-verktøy mangler, kan agenten se Martins skjerm med
`screencapture` og hente frem en Chrome-fane med AppleScript.

### 28. november 2026: «Gjør alltid alt selv»

Martin vil ikke gjøre manuelle steg selv: agenten skal alltid utføre alt,
inkludert kjøring av gjennomgått og testet SQL i Supabase (produksjon), Vercel-
og Stripe-steg og kontroll. Regelen står i `AGENTS.md`. Begrensning i denne
økten: Claude in Chrome-verktøyene var ikke tilkoblet, og Chrome har «Tillat
JavaScript fra Apple Events» av, så agenten kunne ikke styre Supabase-fanen i
bakgrunnen. Tastetrykk ble ikke brukt fordi Martin jobbet i Word (risiko for å
skrive i dokumentet hans). Migrasjonen `202611280001_avatar_new_figures.sql`
var fortsatt ikke bekreftet kjørt da dette ble skrevet.
- LØST 28. november kl. ca. 12:50: Martin slo på Chrome-innstillingen «Vis →
  Utvikler → Tillat JavaScript fra Apple Events». Agenten åpnet en ny spørring
  i SQL Editor for prosjekt `rybrqiicknqjmoimiegx`, satte innholdet via sidens
  Monaco-editor, kontrollerte at det var identisk med
  `202611280001_avatar_new_figures.sql` (29 linjer i editoren) og trykket Run:
  «Success. No rows returned». En skrivefri kontroll med `pg_get_functiondef`
  viste at `set_luke_avatar` nå godtar `fox` og `halo` (true/true). De nye
  figurene og plaggene kan dermed lagres i produksjon. Koden var allerede
  publisert i `4d563c8`.

#### Slik kjører agenten SQL i Supabase uten Claude in Chrome

NB: Naviger aldri bort fra en SQL-side med ulagrede endringer (gir dialogen «Vil du forlate nettstedet?»). Bli i samme editor og bytt innholdet.

Krever at «Tillat JavaScript fra Apple Events» er på i Chrome (Martin har slått
det på). Bruk `osascript` med `tell application "Google Chrome" … execute tab …
javascript` mot fanen med `rybrqiicknqjmoimiegx/sql`. AppleScript-JS kjører i
et isolert miljø; for å nå editoren, legg SQL-teksten i et data-attributt og
injiser et `<script>` som bruker `monaco.editor.getEditors()[0]` og
`executeEdits` på modellen. Les tilbake og sammenlign med filen før du klikker
Run-knappen (`button` med teksten «Run»), og les resultatet fra sideteksten
eller `[role=gridcell]`. Bruk aldri innloggingsnøkkelen fra localStorage
(blokkert av tilgangskontrollen), og send aldri tastetrykk mens Martin jobber
i en annen app.

### 28. november 2026: Englegutt/-jente og nissegutt/-jente

Martin ønsket navnene Englegutt, Englejente, Nissegutt og Nissejente, og at
nissebarna står rett etter Julenisse og Nissemor. `angel` heter nå Englegutt
(korte gullkrøller, uten langt hår) og `santa_kid` heter Nissegutt (uendret
tegning). Nye figurer: `angel_girl` (Englejente, langt gullhår) og `santa_girl`
(Nissejente, rødbrunt hår med to musefletter og røde strikk, uten fregner).
Rekkefølgen i `avatarChoices.character` er nå: julenisse, nissemor, nissegutt,
nissejente, snømann, reinsdyr, alv, alvekvinne, pepperkakemann, isbjørn,
pingvin, rev, englegutt, englejente. Nye kontoer lagrer standardavataren ved
første innlogging, så endret rekkefølge påvirker ikke eksisterende brukere.
Migrasjon `202611280002_avatar_kids.sql` (godtar `angel_girl`, `santa_girl`),
isolert test `avatar_kids.sql`. `npm run check` besto. Agenten kjørte
migrasjonen selv i SQL Editor (`rybrqiicknqjmoimiegx`) med innholdskontroll
(identisk med filen): «Success. No rows returned». Skrivefri kontroll viste
true/true for begge nye verdier. Koden ble pushet etter dette. Cachenavn
`luke-shell-2026-11-28-avatar-kids-v38`.

### 28. november 2026: Smalere julelys, lavere medalje, felles barneøyne, større boks

Martin: julelysene stakk ut på sidene, medaljen så rar ut og måtte lenger ned.
Julelyslenken er skalert til 80 % bredde. Medaljen tegnes uten løft: båndet
starter rett under haken og selve medaljen sitter på brystet (sentrum y 162).
Alle fire barn (nissegutt, nissejente, englegutt, englejente) har samme øyne
som nissegutten (r 4,4 med hvit glans). Fregnekinnene gjelder nissegutt og
nissejente, ikke englene (Martins presisering). Den følgende forhåndsvisnings-
boksen er større: avatar 112 × 118 px, illustrasjon 220 px (mobil 84 × 88 /
160 px). `npm run check` besto. Ingen SQL. Cachenavn `…-avatar-kids-v39`.

### 28. november 2026: Animasjoner i den lille forhåndsvisningen

Martin vil at den lille boksen med kalenderforsiden skal vise animasjonene
(snøfall, slede, stjerner osv.), ikke et stillbilde. `appearance-picker.tsx`
sender nå samme `scene` til miniatyren som til den store forhåndsvisningen.
`npm run check` besto. Cachenavn `luke-shell-2026-11-28-preview-animations-v40`.

### 28. november 2026: Flere farger, sortering og ny figurrekkefølge

- Avatarfarger: sju nye (`wine` Gløgg, `peach` Fersken, `sage` Salvie, `pine`
  Furu, `teal` Nordlys, `sky` Himmelblå, `lavender` Lavendel), 19 totalt.
  Rekkefølgen i `avatarChoices.color` er sortert etter fargetone.
  Migrasjonen `202611280003_avatar_colors.sql` er kjørt i produksjon FØR
  push, innholdet er sjekket mot fila (`same:true`) og
  `pg_get_functiondef` viser lavender og santa_girl (true/true). Test:
  `supabase/tests/avatar_colors.sql`.
- Kalenderfarger: seks nye temaer (`mulled` Gløgg, `peach` Fersken, `cocoa`
  Kakao, `sage` Salvie, `lavender` Lavendel, `graphite` Grafitt), 15 totalt,
  sortert etter fargetone i `THEMES`. Hvert tema har egne `--scene-*`- og
  `--theme-*`-variabler i `globals.css`, så hele kalenderen (mottakervisning,
  forhåndsvisning, kort, skrapelodd, dørovergang) følger fargen. Ingen SQL
  trengs for temaer.
- Kalenderens fargevalg vises nå som runde prikker uten navn, likt avatar-
  redigeringen (navnet ligger i `title`/`aria-label`).
- Figurrekkefølge i redigeringen: nisser, alver, engler, så dyr, snømann og
  pepperkake. `defaultAvatar` trekker fortsatt fra den gamle, faste listen
  (figurer og de 12 opprinnelige fargene), slik at standardavatarer som
  allerede er vist ikke endrer seg.
- `npm run check` besto. Cachenavn `luke-shell-2026-11-28-more-colors-v41`.

### 28. november 2026: Forsidefigurer i avatarstil, dybde og nye gjenstander

- `avatar.tsx`: tegningen er skilt ut i `AvatarArt` (uten svg-ramme, valgfri
  `tint`/`hatTint`). `AvatarFigure` gir samme resultat som før.
- `scene-details.tsx`: `SceneSanta`, `SceneSnowman` (svart flosshatt, rødt
  skjerf), `SceneReindeer` (avatarhode på solid kropp), og nye `SceneAngels`
  (englegutt og englejente som svever i himmelen til venstre),
  `SceneFox`, `ScenePenguin` og `SceneSled`. Den gamle `Santa` er fjernet.
  `Reindeer` brukes fortsatt bare i sleden.
- Dybde i `artwork.tsx`: bakre rad ved snøkanten (juletre, ski, presanger,
  rev, engler), fremre rad lenger ned og større (nisse, snømann, kjelke med
  pingvin, reinsdyr, lykter i hvert hjørne). Ski flyttet til x 212, liten
  presang flyttes til høyre når ski er på. Pingvinen sitter på kjelken når
  begge er på. Fyrverkeri flyttet litt, så det ikke treffer englene.
  Alt er sjekket med alle gjenstander på i alle seks motivene, uten overlapp.
- Nye valgfrie felter i `SceneSettings`: `angels`, `fox`, `penguin`, `sled`
  (mangler = av; gamle kalendere er uendret). Ingen SQL.
- Forhåndsvisningsboksen som følger med ved rulling er større: avatar
  150 × 158, illustrasjon 300 px (mobil 110 × 116 / 220 px).
- `npm run check` besto. Cachenavn `luke-shell-2026-11-28-scene-figures-v42`.

### 28. november 2026: Reinsdyr forfra, uten kjelke og pingvinlue

Martin syntes reinsdyrkroppen (avatarhode på sidekropp) så forferdelig ut.
`SceneReindeer` står nå rett forfra som nissen og snømannen: avatarhodet,
rund kropp, lys mage i ett stykke, fire bein med hover. Kjelken er fjernet
helt (valg, felt og tegning; et lagret `sled` ignoreres). Pingvinen har ikke
lue lenger. Reven beholdes. Cachenavn `luke-shell-2026-11-28-reindeer-v43`.

### 28. november 2026: Snømann med to baller, ny granskog og tre nye motiver

- `AvatarArt` har `headOnly` (snømann og reinsdyr tegnes uten avatarens
  skuldre), slik at scenekroppene er hele former uten synlig skjøt.
  `SceneSnowman` har to runde snøballer under hodet igjen. `SceneReindeer`
  har én sammenhengende kropp med lys mage.
- Granskog (`ForestScene`) er tegnet på nytt: lagvise trær med snø på
  greinene, lysere trær bak, stort midttre med lysslynge og stjerne.
- Nye motiver: `church` (Kirke), `gingerbread` (Pepperkakehus) og `igloo`
  (Iglo). Lagt til i `SceneSettings.house`, `isScene` og testene. Ingen SQL.
- Ski flyttet til x 222 og den lille presangen til +80, så snømannens arm
  ikke treffer skiene. Cachenavn `luke-shell-2026-11-28-motifs-v44`.

### 28. november 2026: Roligere granskog, pepperkakemann og tre motiver til

- Granskog: bakgrunnstrærne er fjernet (Martin syntes det ble for mye).
  Nå er det bare midttreet med lys og stjerne og to snødekte trær ved siden av.
- Ny gjenstand `gingerbreadMan` (Pepperkakemann): bakre rad, x 505, til
  venstre for reven og litt større. `AvatarArt headOnly` gjelder også
  pepperkake.
- Nye motiver: `gingerbreadVillage` (Pepperkakelandsby), `market`
  (Julemarked med boder og lysslynge) og `mountain` (Fjellhytte under
  snødekte fjell). Ingen SQL. Cachenavn `luke-shell-2026-11-28-gingerbread-v45`.

### 28. november 2026: Himler, animasjoner, rekkefølge, lukk forhåndsvisning, favikon

- Julemarked: lysslyngen henger nå under hver bod (fra stolpe til stolpe),
  ikke fritt i lufta.
- Himmel: «Overskyet» har nye, runde, flate skyer i snøfargen. Nye himler:
  `milkyway` (Melkeveien), `aurora` (Nordlys, rolig bølgende) og `dusk`
  (Skumring, varm glød mot horisonten). Lagt til i `SceneSettings.sky`/`isScene`.
- Nye animasjoner: `crystals` (Snøkrystaller), `blinkingLights` (Blinkende
  julelys, CSS på alle lyspærer i motivene), `smoke` (Røyk fra pipa; bare
  Hus, Byhus og Fjellhytte har pipe). Fyrverkeriet skytes nå opp som en
  rakett før det smeller, i flere farger og fire steder.
- Rekkefølge: Gjenstander = figurer først, så ting. Motiv = hus, byhus,
  hytte, kirke, juleby, pepperkakehus, pepperkakelandsby, fjellhytte, iglo,
  julemarked, vinterpark, granskog. Himler og animasjoner er også sortert.
- `StickyPreview` har en lukkeknapp (×). Den holder seg skjult til den store
  forhåndsvisningen har vært synlig igjen, og dukker opp igjen ved neste
  rulling nedover. Gjelder både avatar og kalender.
- Favikon: nytt `luke-favicon-v5.svg` + 32/64 px PNG med mørk lilla avrundet
  bakgrunn og mindre ruter, som appikonet (`layout.tsx`, `sw.js`).
- Cachenavn `luke-shell-2026-11-28-skies-animations-v46`. Ingen SQL.

### 28. november 2026: Røyk og blinkende lys som standard, uten pyntet juletre

- Røyk fra pipa (Hus, Byhus, Fjellhytte) og blinkende julelys er alltid på
  (ikke lenger valg; feltene er fjernet fra `SceneSettings`).
- «Pyntet juletre» er fjernet som valg og tegnes ikke lenger (`christmasTree`
  finnes fortsatt i modellen for eldre kalendere, men ignoreres).
- Nordlyset er dempet (lavere opasitet, langsommere bølging).
- Snøkrystallene faller kontinuerlig: 14 krystaller jevnt fordelt i tid.
- Vinterbrisen er litt tregere (grunntid 4,3 s mot 3,1 s).
- Cachenavn `luke-shell-2026-11-28-defaults-v47`.

### 28. november 2026: Penere lukkeknapp på forhåndsvisningen

Lukkeknappen (×) på forhåndsvisningen som følger med sitter nå inne i
bildets øvre høyre hjørne som et lite, mørkt og gjennomsiktig merke med
hvitt kryss, ikke utenfor rammen. Cachenavn `luke-shell-2026-11-28-close-badge-v48`.

### 28. november 2026: Julelyslenke lavere, slips uten krage

Julelyslenken på avatarene er flyttet ned (forskyvning −3 i stedet for −8),
så den ligger ved halsen. Den hvite kragen på slipset er fjernet.
Cachenavn `luke-shell-2026-11-28-neck-fix-v49`.

### 28. november 2026: Medaljebånd under haken, smalere lyslenke

Medaljebåndene starter bak hodet og maskeres bort der de overlapper hodet
(maske med sirkel 90,86 r43), så de ser ut til å gå under haken. Julelyslenken
er smalere (skala 0,7 mot 0,8). Cachenavn `luke-shell-2026-11-28-medal-v50`.

### 28. november 2026: Hilsener av/på, forhåndsvisning per luke, profilikon

- `AdventCalendar.greetings` (valgfri boolean; mangler = på). Bryteren
  «Hilsener tilbake» ligger i topplinjen i kalenderredigeringen (før
  Forhåndsvis). Når den er av, får mottakerne verken spørsmålet om hilsen
  etter en luke, «Gi hilsen»-knappen eller hilseskjemaet (`recipient-view.tsx`).
  Feltet går til mottakerne via `luke_public_document` uten SQL. Merk: det er
  skjult i appen, ikke sperret på serveren.
- Lukeredigeringen har «Forhåndsvis» øverst til venstre for krysset (bare
  ikon på mobil). Den viser utkastet med `DoorReveal` (trukket ut av
  `DoorViewer`), spiller åpningseffekten, og quizsvar lagres bare lokalt.
  «Rediger»/«Tilbake til redigering» går tilbake; skjemaet forblir montert
  (`hidden`), så ingenting går tapt. `Dialog` har fått `actions`.
- «Personer med kalenderen» viser det vanlige profilikonet igjen, ikke en avatar.
- Ny test for `greetings`. Cachenavn `luke-shell-2026-11-28-door-preview-v51`.

### 28. november 2026: Hilsen-bryteren flyttet inn i «Hilsener tilbake»-raden

Bryteren i topplinjen ødela mobilvisningen. Den ligger nå inne i raden
«Hilsener tilbake» (`GreetingInbox`, props `enabled`/`onEnabledChange`),
til venstre for pilen, med «På»/«Av». Topplinjen er som før.
Cachenavn `luke-shell-2026-11-28-greetings-row-v52`.

### 28. november 2026: Quiztype «Riktig rekkefølge»

- `QuizQuestion.type` kan være `"order"`. Eier skriver alternativene i riktig
  rekkefølge (2–12, kan flyttes opp/ned i editoren). Svar: `{ order: number[] }`
  = indekser i alternativene slik mottakeren så dem.
- Delte kalendere: `luke_safe_questions` stokker alternativene stabilt med
  `luke_order_perm(nøkkel, n)` (md5-sortering, aldri fasiten som start).
  `submit_luke_answer` oversetter tilbake, gir poeng per riktig plass
  (`poeng · treff/n − minuspoeng · feil`, fullt når alt er riktig) og lagrer
  `correctOrder` (visningsindekser) og `answerOrder` (eierens rekkefølge)
  i resultatet. `luke_preview_payload` godtar `order` uten å sortere.
- Lokalt (eierens forhåndsvisning) stokker `door-quiz-player.tsx` selv.
  Mottaker drar elementene (pekerdra) eller bruker pilknappene.
- Migrasjonen `202611280004_quiz_order.sql` er kjørt i produksjon FØR push;
  innholdet er sjekket (`same:true`) og `pg_get_functiondef` viser endringene
  (true/true/true/true). Tester: `supabase/tests/quiz_order.sql`,
  `tests/quiz-order.test.ts`. Cachenavn `luke-shell-2026-11-28-quiz-order-v53`.

### 28. november 2026: Ryddig editor for «Riktig rekkefølge», ny gruppe «Konkurranse»

- Hver plass er nå én linje: nummer, felt, opp, ned og fjern
  (`.answer-option-row.order-option-row`, egne kolonner også på mobil).
- «Legg til» i lukeredigeringen er delt i to grupper: «Legg til» (innhold)
  og «Konkurranse» (foreløpig Quiz; nye konkurransetyper legges her via
  `competitionBlocks` i `door-editor.tsx`).
- Cachenavn `luke-shell-2026-11-28-tidy-order-v54`.

### 28. november 2026: Tallboksene i «Riktig rekkefølge» på linje

Tallboksen fyller hele radhøyden, tallet står midt i (sans-serif, tabulære
tall), og feltet har ikke lenger ekstra toppmarg, så boks, felt og knapper
står på linje. Cachenavn `luke-shell-2026-11-28-order-align-v55`.

### 28. november 2026: «Riktig rekkefølge» med poeng per plass, dra-editor og skrapeloddikon

- Poeng gis nå per riktig plassering (`poeng · treff − minuspoeng · feil`).
  Ny avkrysning `exactOrder` («Mottakeren må ha helt riktig rekkefølge»):
  da gis alle poengene eller minuspoengene én gang. `exactOrder` påvirker ikke
  spørsmålsnøkler. Migrasjonen `202611280005_quiz_order_scoring.sql` er kjørt
  i produksjon før push og verifisert (true/true/true).
- Editoren viser alternativene som dra-bokser som hos mottakeren
  (`OrderOptionsEditor` i `door-questions.tsx`): nummer til venstre, skrivefelt,
  kryss og gripehåndtak (dra, eller piltaster på håndtaket).
- Tallene i mottakerens bokser er sentrert.
- Nytt ikon `scratch` (skrapelodd) brukes i «Legg til» og lukeoversikten.
- Cachenavn `luke-shell-2026-11-28-order-drag-v56`.

### 28. november 2026: Konkurranseoversikt, utmerkelser og minuspoeng én gang

- «Quizoversikt» heter nå «Konkurranseoversikt» (`competition-overview.tsx`).
  Eier: egen knapp over «Personer med kalenderen» og «Hilsener tilbake» i
  redigeringen (knappen inne i personlisten er fjernet). Viser ledertavle,
  utmerkelser, felles fremdrift og «Svar dag for dag» (`GroupQuizOverview`).
- Mottaker: eget kort «Konkurranseoversikt» under «Kalenderoversikt»
  (som nå bare viser innhold). Rekkefølge: pall, ledertavle med merker,
  felles fremdrift, «Dine resultater» (besvart, poeng, riktige, feil,
  utmerkelser og egne dager som kan åpnes og viser quizen som i luka).
  Mottakere ser ikke andres svar dag for dag.
- Felles fremdrift = dag/24 (avslører ikke antall spørsmål). Undertekst:
  hvor mange deltakere som har fullført dagens konkurranse (`todayDone`).
- Utmerkelser (`awards` i `lib/participants.ts`): «Morgenfugl» (lavest snitt
  minutter fra luka ble tilgjengelig kl. 00 norsk tid til første åpning) og
  «Lengst quizstreak» (tidligere «Lengste rekke med riktige svar»).
- Migrasjonen `202611280006_competition_overview.sql`: `luke_progress.opened_at`
  (første åpningstid per luke; eldre åpninger har ingen tid), ny
  `open_luke_door`, `get_luke_participants` med `openDelay`, `todayDone`,
  `todayCompetition`. «Riktig rekkefølge» uten krav: minuspoeng én gang ved
  feil rekkefølge. Kjørt i produksjon før push, verifisert (5 × true).
- Editoren for «Riktig rekkefølge» har piler opp/ned og kryss med boks.
- `quiz-overview.tsx` og `QuizLeaderboard` er fjernet (erstattet).
- Cachenavn `luke-shell-2026-11-28-competition-v57`.

### 28. november 2026: Konkurranseoversikt for én person eller flere, eierens persondetaljer

- `CompetitionOverview` har to visninger: «Én person» (overskrift «Fremdrift»,
  ingen ledertavle/utmerkelser) og «Flere» («Felles fremdrift», ledertavle,
  utmerkelser). Mottakere får automatisk riktig visning (flere enn én
  deltaker = flere). Eier (redigering) og eier i forhåndsvisning har en
  bryter øverst ved krysset; uten nok deltakere vises eksempeldeltakere.
- Eier: knappen vises alltid når kalenderen har konkurranser. «Svar dag for
  dag» viser en boks per person per dato (avatar, navn, kort oppsummering);
  klikk viser svarene som i luka (`DoorQuizPlayer readOnly`). Svar fra
  tjeneren matches på dag og spørsmålsnummer (`ownerAnswers`), og
  rekkefølgesvar vises i eierens rekkefølge (`answerOrder`).
- Utmerkelser vises både som bokser og som merker ved navnet (side om side).
  Likt resultat gir utmerkelsen til alle; har ingen kvalifisert seg, går den
  til en stabil tilfeldig deltaker (`awards` i `lib/participants.ts`).
- «Dine resultater»: Gjennomførte konkurranser x/y (y = dager med konkurranse
  hittil), Poeng, Riktige svar, Streak, (Utmerkelser i flere-visning).
  «Feil» er fjernet. Alle dager med konkurranser vises; låste er grå.
- Kortene «Kalenderoversikt» og «Konkurranseoversikt» står tettere.
- `group-quiz-overview.tsx` er fjernet (erstattet). Ingen SQL.
- Cachenavn `luke-shell-2026-11-28-competition-v58`.

### 28. november 2026: Fleksible invitasjoner, lenkedeling og endre e-post

Migrasjoner `202611280007_flexible_invitations.sql` og
`202611280008_release_orphan_orders.sql` er kjørt i produksjon FØR push og
verifisert (funksjoner finnes, anon har ikke tilgang, 0 foreldreløse kjøp).
Test: `supabase/tests/flexible_invitations.sql` (sjekker tabeller uten RLS).

- Feil Google-konto: mottakersiden (`/receive`) viser «Koble invitasjonen til
  denne Google-kontoen» når feilen er «annen e-postadresse». `rebind_luke_invite`
  flytter en ubrukt ENKELTPERSON-invitasjon til kontoens e-post (også på
  kjøpet). Gruppeinvitasjoner kan ikke flyttes (én lenke deles av mange
  adresser), tatt invitasjon kan ikke overtas, og tilbaketrukne kontoer nektes.
- Endre e-post: knapp på enkeltperson-kjøp i «Dine delingskjøp».
  `change_luke_share_email` trekker tilbake den gamle adressen (gammel lenke
  virker ikke, tilgang fjernes) og lager ny invitasjon på samme kjøp;
  `send-invitation` har `replace: true`.
- Kjøp blir ledige igjen (`luke_release_share_order`, ny `batch_id`) når alle
  mottakere er fjernet, når lenken fjernes, og ved «Stopp deling».
- Lenkedeling: et ubrukt gruppekjøp kan deles som lenke («Del som lenke»).
  `luke_share_orders.link_token/link_active`, `luke_link_members`.
  Kortet viser «Lenke · …», antall som har koblet seg til, av/på-bryter og
  «Kopier lenke». Av = ingen nye, de som er med beholder tilgang.
  Under «Invitasjoner» vises «Lenke · Gruppe · x har koblet seg til»;
  søppelbøtta fjerner alle som kom inn via lenken (med mindre de har egen
  invitasjon) og frigjør kjøpet.
- Mobil: kjøpskortene legger knappene under teksten.
- Cachenavn `luke-shell-2026-11-28-invitations-v59`.

### 28. november 2026: Oversikt runde 3, egen fugl, «Fjern kjøpet»

- «Dine resultater»: dager som ikke er gjennomført viser bare «Ikke
  gjennomført» (ikke antall/type) og kan ikke åpnes. Påbegynte dager vises
  «Delvis gjennomført». Detaljene vises alltid skrivebeskyttet.
- Ingen emojier: `BirdMark` (flat blågrå fugl, tegnet i SVG) for Morgenfugl,
  `flame`-ikonet for streak. Merkene på ledertavlen viser bare symbolet,
  samlet på én linje (`.award-badges`). «Du» vises ikke to ganger.
- Overskrift «Utmerkelser» over boksene (to i bredden også på mobil).
  Personboksene i «Svar dag for dag» er mindre: 4 per rad (PC), 2 (mobil).
- Dialogtittelen er «Oversikt», og bryteren er kompakt på mobil, så krysset vises.
- Gruppepakken nevner «Del på e-post eller med lenke». «Dine delingskjøp» heter
  «Dine kjøp». Ubrukte kjøp og ufullførte betalinger har «Fjern kjøpet» (rød)
  med bekreftelse. Migrasjon `202611280009_remove_share_order.sql`
  (`removed_at`, `remove_luke_share_order`; kjøpet beholdes skjult og merket brukt,
  og `luke_release_share_order` henter det aldri fram igjen) er kjørt i
  produksjon før push og verifisert. Test: `supabase/tests/remove_share_order.sql`.
- Cachenavn `luke-shell-2026-11-28-overview-v60`.

### 28. november 2026: Utmerkelser to i bredden, riktige svar x/y, ingen fokusring ved åpning

- Utmerkelsesboksene står alltid to i bredden (en eldre mobilregel strakk siste
  boks over hele bredden; overstyrt for `.competition-awards`).
- «Dine resultater»: utmerkelser vises som merker uten navn. «Riktige svar på
  quiz» vises som riktige / spørsmål man har kunnet svare på hittil.
- `Dialog` setter fokus på selve vinduet når det åpnes (ikke første knapp),
  med mindre et skrivefelt har autofokus. Fokusring vises ikke på knapper på
  berøringsskjerm; på PC vises den bare ved tastaturnavigasjon (:focus-visible).
- Cachenavn `luke-shell-2026-11-28-focus-v61`.

### 28. november 2026: Tidsquiz, slagord, kalenderkort og brytere

- Slagord overalt: «Små luker, litt nærmere» (endret til «Små luker, store gleder» i v176) (tittel/delingsforhåndsvisning,
  manifest og forsiden).
- Kalenderkort: status («Underveis», «Alle luker fylt» osv.) står til høyre for
  navnet, ikke over bildet.
- «Helt riktig rekkefølge» og «delpoeng» er brytere (`.quiz-scoring-switch`).
- Tidsquiz (under «Konkurranse»): en quizblokk der hvert spørsmål har
  `timeLimit` (s) og `timedGroup` (= blokkens ID, «quiz» eller «quiz:2»).
  En luke kan ha én vanlig quiz og én tidsquiz (`blockLimit("quiz")` = 2).
  Fristen settes i editoren (`TIMED_LIMITS`), og `syncTimedQuestions` holder
  gruppen samlet ved lagring. NB: tjenerens innholdsvakt tillater ikke ekstra
  felt på ekstra-blokker, derfor ligger fristen på spørsmålene.
- Tjener (`202611280010_timed_quiz.sql`, kjørt og verifisert i produksjon før
  push): tidsquiz-spørsmål sendes skjult (`luke_masked_question`, tittel
  «Tidsquiz») til mottakeren starter med `start_luke_timed_quiz` (lagrer
  starttid én gang, returnerer spørsmålene). `submit_luke_answer` krever start,
  avviser svar etter fristen (+3 s slingring), gir fartsbonus på riktige svar
  (opptil dobbelt) og lagrer brukt tid i millisekunder (`result.seconds`).
- Mottaker: «Trykk for å starte tidsquizen» (fingerikon, frist og advarsel),
  nedtelling i sekunder med hundredeler, deretter «Brukte 2.45 s av 2:00».
  Eier ser brukt tid per person i «Svar dag for dag»; mottaker i egne dager.
  «Raskeste tidsquiz» vises under «Dine resultater». Nye ikoner: `hourglass`
  (timeglass), `tap` (finger). Svar rettet av tjeneren bruker alltid
  tjenerens poengsum (`quizQuestionScore`).
- Tester: `supabase/tests/timed_quiz.sql`, utvidet `tests/quiz-order.test.ts`,
  oppdatert `tests/multiple-blocks.test.ts`. Cachenavn `…-timed-quiz-v62`.

### 28. november 2026: Tidsquiz-finpuss, brytere, kortstatus, SQL uten «Gå ut»

- Kalenderkort: statusen står som rolig tekst til høyre for navnet (ingen ramme).
- «Helt riktig rekkefølge»/«delpoeng»: liten bryter med tekst ved siden av
  (`.quiz-scoring-check.quiz-scoring-toggle`), ingen stor boks.
- Tidsfrist: tallfelt i sekunder (5–3600, standard 30) med samme stil som
  poengvalget, i stedet for nedtrekksliste.
- Tidsquiz hos mottaker: overskriften «Dagens spørsmål» vises også for
  tidsquiz; forklaringen ligger inne i startboksen; etter svar står
  «Du brukte: 2.45 s» (eier: «Brukte …»). Ekte mottakere får tiden fra
  tjeneren; i forhåndsvisning vises tiden bare i økten (ellers «Fullført»).
  «Raskeste tidsquiz» fylles derfor bare for ekte mottakere.
- SQL i Supabase: hjelpeskriptet navigerer ikke lenger bort fra SQL-editoren
  (det utløste Chromes «Vil du forlate nettstedet?» som Martin måtte trykke på).
  Er fanen allerede på `/sql/...`, byttes bare innholdet i editoren og kjøres.
- Cachenavn `luke-shell-2026-11-28-timed-quiz-v63`.

### 28. november 2026: Tidsfrist kan skrives fritt, brukt tid i forhåndsvisning

- `TimeLimitInput` (door-editor): tekstfelt med tall, kan tømmes mens man
  skriver; gyldig verdi 5–3600 lagres, og ved blur rettes verdien.
  «sekunder» står på linje inne i feltet. «(opptil dobbelt)» er fjernet.
- Forklaringen i startboksen er mindre og i kursiv.
- Forhåndsvisning/lokale kalendere: brukt tid lagres på enheten
  (`localStorage` `luke:timed-used:<kalender>:<dag>:<gruppe>`), så det står
  «Du brukte: x» og «Raskeste tidsquiz» fylles også der. Lokal tid brukes bare
  for egne, lokalt rettede svar (aldri for andres svar i eieroversikten).
- Cachenavn `luke-shell-2026-11-28-timed-quiz-v64`.

### 28. november 2026: Kart og setningsgåte

- Kart (ny boks under «Legg til», maks én per luke): `door.map = {query,url}`.
  Eieren skriver en adresse eller limer inn en lenke fra Google Maps, Apple
  Maps eller OpenStreetMap (`src/lib/maps.ts` finner stedet). Korte
  `maps.app.goo.gl`-lenker slås opp i `/api/maps/resolve` (bare Google-verter,
  maks fire omdirigeringer). Kartet vises som innebygd Google-kart
  (`MapBlock` i door-content) uten API-nøkkel.
- Setningsgåte (under «Konkurranse»): en quizblokk med ett
  «Riktig rekkefølge»-spørsmål med `sentence:true`, `exactOrder:true` og
  tidsfrist (standard 60 s). Eieren skriver beskrivelse og setning (opptil
  12 ord), og ordene lagres som alternativer. Mottakeren får samme startboks
  som tidsquizen, overskriften «Dagens setningsgåte», og drar ordbrikkene
  (eller trykker på et ord og så der det skal stå). Quizgrensen per luke er nå
  tre: vanlig quiz, tidsquiz og setningsgåte (`quizBlockType`).
- Like ord (f.eks. «det» to ganger) teller som riktig plassering både på
  tjeneren og i klienten (`orderHits`).
- Migrering `202611280011_map_sentence.sql` (kjørt og verifisert i produksjon
  før push): `luke_guard_calendar_media` tillater `map`,
  `luke_masked_question` merker setningsgåter, `submit_luke_answer` teller
  like ord som riktige. Test: `supabase/tests/map_sentence.sql`,
  `tests/map-sentence.test.ts`.
- SQL-resultater i Supabase leses fra `.rdg-cell`-elementene (de står ikke i
  `innerText`).
- Cachenavn `luke-shell-2026-11-28-map-sentence-v65`.

### 29. november 2026: Tydelig dra-og-slipp, konkurransetegn, kommentar med lyd, egen rekkefølge

- `useDragReorder` (`src/components/drag-reorder.tsx`): elementet som dras
  løftes og følger pekeren (kopi i et lag på `document.body`), og plassen det
  havner på står som en stiplet luke (`.is-placeholder`) til man slipper.
  Brukes i «Riktig rekkefølge» (mottaker og editor), setningsgåten og
  «Velg selv rekkefølgen». Lukeredigeringens bokser (`ContentStack`) skjuler
  kilden og viser en åpen plass (`.block-drop-slot`) der boksen havner.
- Konkurransetype vises som tegn i hjørnet av «Dagens …»-overskriften
  (`CompetitionMarks`: quiz, timeglass for tidsquiz, ordbrikker for
  setningsgåte). Oversikten skriver typen («Setningsgåte · 3 poeng») i stedet
  for «1 spørsmål».
- Brukt tid i forhåndsvisning lagres nå sammen med svaret (`response.seconds`,
  også i `luke_preview_payload`), så oversikten viser tiden i stedet for
  «Fullført».
- «Kommentar til besvarelsen» (tidligere «Kommentar etter svaret») har tekst,
  lite bilde og lyd (`explanationAudio`, opptak eller fil) for alle quiztyper
  og setningsgåten (`CommentEditor`). Bildet vises maks ca. 220×160 px.
- Eieren kan velge rekkefølgen mottakeren ser alternativene/ordene i
  (`question.shuffle`, `ShuffleEditor`). Setningsgåten har ferdig beskrivelse
  «Sett ordene i riktig rekkefølge!».
- Migrering `202611290001_shuffle_comment_audio.sql` (kjørt og verifisert i
  produksjon før push): `luke_question_perm`, `luke_safe_question`,
  `submit_luke_answer`, `luke_door_media`, `luke_preview_payload`,
  `luke_question_key` (lyd endrer ikke nøkkelen). Test:
  `supabase/tests/shuffle_comment_audio.sql`.
- Cachenavn `luke-shell-2026-11-29-drag-comments-v66`.

### 29. november 2026: Skriv et tall, Dagens utfordring, memory og puslespill

- Nye bokser under «Konkurranse» (maks én av hver per luke):
  `door.number {prompt}`, `door.challenge {title,body}`,
  `door.memory {size 4|6, cards, timeLimit}` og
  `door.puzzle {image, size 3|4|5, timeLimit}`. Kort er `sym:<navn>` (18
  egentegnede julesymboler i `memory-symbols.tsx`) eller et opplastet bilde;
  samme symbol kan bare brukes på ett par. Puslespill- og memorybilder
  beskjæres til kvadrat ved opplasting.
- Mottakeren: `competition-blocks.tsx` (`NumberBlock`, `ChallengeBlock`,
  `MemoryBlock`, `PuzzleBlock`). Memory og puslespill har samme startboks som
  tidsquizen, og klokka går på tjeneren (`start_luke_game`, samme
  `luke_timed_starts` med gruppe `game:<blokk>`). Utfordringen sender inn tekst,
  bilde og/eller lyd (lagret som «reply»-vedlegg, som hilsener tilbake).
  Forhåndsvisning lagrer innsendinger på enheten (`luke:entries:<kal>:<dag>`).
- Poeng (foreløpig): tall 3 alene / 2 med én / 1 med to / 0 med flere (endrer
  seg når flere velger); memory og puslespill 3 poeng + fartsbonus (opptil
  dobbelt); utfordringen rangeres av eieren uten poeng ennå.
- Oversikten: dagene viser typene, poeng fra innsendinger telles med, eieren
  ser innsendingene per person og rangerer utfordringen («Rangér
  innsendingene», `rank_luke_entry`).
- Migrering `202611290002_entry_competitions.sql` (kjørt og verifisert i
  produksjon før push): tabell `luke_entries` (RLS, ingen direkte tilgang),
  `submit_luke_entry`, `get_luke_entries`, `start_luke_game`,
  `rank_luke_entry`, poeng i `get_luke_participants`, vakt/medier/lesetilgang
  og opprydding for nye vedlegg. Test: `supabase/tests/entry_competitions.sql`,
  `tests/entry-competitions.test.ts`.
- Cachenavn `luke-shell-2026-11-29-competitions-v67`.

### 29. november 2026: Tettere konkurranseredigering, tegn til venstre, synlig dra-kopi

- Konkurransetegnet står til venstre for «Dagens …»-overskriften og er større.
- Tettere luft i redigeringen av setningsgåte, tall, utfordring, memory,
  puslespill, kart og «Kommentar til besvarelsen» (labels uten ekstra
  toppmarg i disse rutenettene, mindre luft under skillestreken).
- Dra-kopien (`useDragReorder`) legges nå i nærmeste `<dialog>` (modal i
  topplaget) i stedet for `document.body`, ellers lå den usynlig bak dialogen.
- Cachenavn `luke-shell-2026-11-29-tighter-v69`.

### 29. november 2026: «Velg et tall» og like overskrifter

- «Skriv et tall» heter nå «Velg et tall». Forklaringen nevner ikke poengsatser
  (de skal endres), bare at flere like valg gir færre poeng og at det lønner seg
  å være alene. Gamle «Skriv et tall!»-overskrifter vises som «Velg et tall!».
- Feltet heter «Overskrift» både i «Velg et tall» og setningsgåten.
- Cachenavn `luke-shell-2026-11-29-pick-number-v71`.
- Forhåndsvisning av «Velg et tall», utfordring, memory og puslespill for eier/samarbeidspartner lagres på enheten; bare `access === "received"` sender til tjeneren (ellers «Kalenderen er ikke tilgjengelig»). Cachenavn `luke-shell-2026-11-29-preview-entries-v72`.

### 29. november 2026: Prosent i «Velg et tall», låst utfordring, lydfil i forhåndsvisning

- «Velg et tall» viser prosent per tall etter valget. Poeng (aldri forklart
  ordrett for mottakeren): 100 minus andelen som valgte samme tall; har alle så
  langt valgt samme tall, deles 100 på antallet (alene 100, to 50, tre 33).
- Dagens utfordring kan ikke endres etter innsending (knappen er fjernet, og
  `submit_luke_entry` beholder første innsending).
- Utfordringsskjemaet er venstrestilt, plassholder «Skriv noe …», og
  forhåndsvisningen kan legge ved en lydfil (lagres ikke på enheten).
- Gamle «Skriv et tall!»-overskrifter vises som «Velg et tall!» også i editoren.
- Migrering `202611290003_number_percent.sql` (kjørt og verifisert i
  produksjon før push). Test `supabase/tests/number_percent.sql`.
- Cachenavn `luke-shell-2026-11-29-number-percent-v73`.

### 29. november 2026: Puslespill med løftet bit, memory 4×4, ikoner, luft i oversikten

- `useDragReorder` har bytte-modus (`onDrop`): brukes i puslespillet. Biten
  løftes og følger fingeren, plassen under står åpen, og biten som lå der vises
  der den løftede kom fra til man slipper. Trykk på to biter bytter fortsatt.
- Memory: bare 4 × 4 (8 par) for nye; kortene stokkes tilfeldig hver gang
  spillet startes. Bildeknappen er en like stor boks sist i symbolraden.
  Gamle 6 × 6 kan byttes til 4 × 4.
- Puslespill: 3 × 3 eller 4 × 4 (5 × 5 vises bare for eksisterende).
- Ikoner: puslebit kvadratisk, memorykortet bak skjules bak det fremste.
- Oversikten: luft mellom flere konkurranser samme dag.
- Cachenavn `luke-shell-2026-11-29-puzzle-drag-v74`.

### 29. november 2026: Spill på tid fortsetter etter lukking, ferdiglastede bilder, nullstilt forhåndsvisning

- Juks hindret: memory, puslespill, tidsquiz og setningsgåte nullstilles ikke
  og klokka stopper ikke om luka lukkes og åpnes igjen. Mottakere: tjeneren
  sier når spillet startet (`luke_entry_state` gir `started` og `now`,
  migrering `202611290004_game_resume.sql`, kjørt og verifisert før push), og
  fremdrift (funne par, bitenes plass) lagres på enheten
  (`luke:game:<kal>:<dag>:<blokk>`). Tidsquiz husker start i
  `luke:timed-start:<kal>:<dag>:<gruppe>` og fortsetter automatisk.
- Bilder: signerte adresser deles i en hurtigbuffer (`media.tsx`), og memory-
  og puslespillbilder hentes og lastes før spillet starter
  (`usePreloadedImages`), så «Henter bildet …» ikke vises på kortene.
- «Start på nytt» i forhåndsvisningen sletter også konkurranser lagret på
  enheten (`clearLocalCompetitions`).
- Cachenavn `luke-shell-2026-11-29-resume-v75`.

### 29. november 2026: Oversiktens dager – «Flere», kun ferdige dager kan åpnes

- Dagslisten i «Dine resultater»/«Resultater for …»: flere konkurranser samme
  dag vises som «Flere · <sum> poeng». En dag kan bare åpnes når alt er
  gjennomført; ellers står det «Ikke gjennomført» eller «Ikke gjennomført alt»
  (så uløste setningsgåter o.l. ikke kan ses).
- I oversikten har boksene ingen «Dagens …»-overskrift; tegn, navn og poeng
  (eller tid/plassering) står i en overskrift inne i hver boks, også for vanlig
  quiz (sum poeng).
- Cachenavn `luke-shell-2026-11-29-overview-days-v76`.

### 29. november 2026: Nytt poengsystem (maks/minus per konkurranse, tid og plassering)

Martin ba om et nytt poengsystem. Migrering `202611290005_relative_scoring.sql` er kjørt
og kontrollert i produksjon før push. Kontrollen omfattet funksjonsdefinisjoner og
rettigheter, og `luke_scores` er kjørt på alle kalendere uten feil.

- **Innstillinger per konkurranse:**
  - Hver konkurranse har `maxScore` (0–100, standard 100) og `minusScore` (0–100, standard 0).
  - For quiz, tidsquiz og setningsgåte ligger innstillingene på alle spørsmålene i blokken.
    `luke_question_key` utelater feltene, så nøklene er uendret.
  - For de andre konkurransene ligger innstillingene på `door.number`, `door.challenge`,
    `door.memory` og `door.puzzle`.
  - Tall og utfordring har bare maks poeng.
  - De gamle valgene per spørsmål er fjernet fra redigeringen: poeng 0–5, minuspoeng,
    delpoeng og poeng per plassering.
  - Hvert svar må nå være helt riktig.
- **Utregning:** `luke_scores` på tjeneren og `src/lib/scoring.ts` i appen bruker samme regler.
  - Ytelse:
    - Vanlig quiz: andel riktige.
    - På tid: andel riktige × (0,2 + 0,8 × fart).
    - Fart = (1+cos(π·(t/T)^1,3))/2.
    - Den som fullfører innen tiden får aldri under 20 %.
  - Når flere er ferdige: 0,65·ytelse + 0,35·(0,2 + 0,8·plassering).
  - Poeng = maks × dette − minus × andel feil.
  - Alene ferdig, og i forhåndsvisningen: bare ytelsen teller.
  - Tiden ute uten å bli ferdig teller som ferdig, med minuspoeng.
  - Velg et tall: andelsregelen skalert til maks.
  - Utfordring: 1. plass gir maks, sist rangerte får ned mot 20 %.
  - Samarbeidspartnere telles ikke med.
- **Visning:**
  - En liten boks øverst til høyre før start viser «Maks X p» og eventuelt «−Y ved feil».
    For quiz, tall og utfordring sitter den til høyre i overskriften.
  - Etter gjennomføring vises poengene. Når flere deltar og ikke alle er ferdige, vises
    «Poengene kan endre seg når flere har gjennomført».
  - Per-spørsmål-poengene er fjernet.
  - Oversikten bruker `scores` fra `get_luke_participants`. Dagsum og totalsum er summen
    av konkurransene.
  - `get_luke_entries` gir `scores` for alle konkurranser i luka.
- **Forhåndsvisning:** «Start på nytt» vises alltid. Med «Lagre fremdrift» på tømmer den
  også kontolagringen via `reset_luke_preview`.
- **Tester:** `tests/scoring.test.ts` og `supabase/tests/relative_scoring.sql`.
  Eksempler: 30 av 60 sekunder alene gir 72. Når en annen er raskere, faller det til 54.

### 29. november 2026: Mildere tidskurve og plassering (±10 %)

Martin syntes plasseringen talte for mye. Han ville også at starten av fristen skulle koste mindre.
Migrering `202611290006_gentler_scoring.sql` er kjørt og kontrollert i produksjon før push.

- **Tidskurven:** de første 10 % av fristen er gratis. Deretter er fart = (1+cos(π·x'^1,1))/2,
  der x' = (t/T − 0,1)/0,9. Bunnen på 20 % er uendret.
  - 5 av 20 sekunder gir 96 poeng.
  - 30 av 60 sekunder gir 71 poeng.
  - 18 av 20 sekunder gir 23 poeng.
- **Plassering:** endrer egen score med høyst ±10 %, beregnet som ×(1 + 0,1·(2r − 1)).
  Poengene blir aldri over maks og aldri under 20 %.
  - 71 alene blir 64 for den dårligste.
  - Med maks 40 blir 28 til 26 for den dårligste.

### 29. november 2026: Frist som justeres etter resultatene, og to forklaringstekster

Migrering `202611290007_adaptive_limit.sql` er kjørt og kontrollert i produksjon før push.

- **Fristjustering:** når minst to er ferdige med en konkurranse på tid, regnes farten som om
  fristen var 1,5 × tiden til den tregeste.
  - Gjelder tidsquiz, setningsgåte, memory og puslespill.
  - Den justerte fristen blir aldri lengre enn avsenderens frist.
  - Har noen gått ut på tid, gjelder avsenderens frist uendret.
  - Formålet er å skille deltakerne når avsenderen har satt fristen for romslig.
  - Eksempel med 120 sekunders frist: 20 og 30 sekunder ga før 100 og 87 poeng, nå 86 og 43.
  - Lokalt og i forhåndsvisningen er man alene, så der skjer ingen justering.
- **Forhåndsvisningen:** en kursiv linje under bryterne forklarer at de bare gjelder
  forhåndsvisningen, og at lukene alltid er låst til datoen for mottakerne.
- **Delingsvinduet:** under «Inviter samarbeidspartner» står det at kalenderen fortsatt
  kan redigeres etter deling, og at endringene oppdateres hos mottakerne.
  Dette gjelder både gratis og betalt deling.
- **«Start på nytt» med «Lagre fremdrift» på:** først vises en «Er du sikker?»-boks, med samme
  oppsett som når man sletter en kalender. Boksen forklarer at den lagrede testfremdriften slettes,
  og at kalenderen og mottakerne ikke påvirkes.
  Uten lagring nullstilles forhåndsvisningen direkte, som før.
- **Oversikten:** «Raskeste tidsquiz» heter nå «Raskeste oppgave». Den tar med beste tid fra
  tidsquiz, setningsgåte, memory og puslespill.
- **Feilretting:** i forhåndsvisningen skrev en innsending over de andre i samme luke.
  For eksempel slettet utfordringen tallet man hadde valgt i «Velg et tall».
  Hver konkurranse hadde sin egen kopi av `luke:entries:<kalender>:<dag>`. Nå leses det
  lagrede først, og den nye innsendingen legges til.
- **Quizredigering:** mer luft under «Legg til alternativ», både før bryteren for valgt rekkefølge og før streken til «Kommentar til besvarelsen».

### 29. november 2026: «Kommentar til besvarelsen» på alle konkurranser

«Velg et tall», «Dagens utfordring», memory og puslespill har fått kommentarfeltet med
tekst, bilde og lyd. Feltene er `explanation`, `explanationImage` og `explanationAudio`
på `door.<konkurranse>`, og typen heter `AuthorNote`.

- **Visning:** kommentaren vises i luka under poengene når oppgaven er gjennomført.
  Det gjelder også når tiden har gått ut. Den vises ikke i konkurranseoversikten.
- **Databasen:** migrering `202611290008_entry_notes.sql` legger bilder og lyd fra kommentaren
  til i `luke_door_media`. Da kontrolleres vedleggene ved lagring, og mottakerne kan lese dem.
  Migreringen er kjørt og kontrollert i produksjon før push.
- **Mediekopiering:** bildene og lyden er også med i `media-workspace.ts` og `cloud/media.ts`.
- **Konkurranseredigering:** forklaringen av hver konkurranse står nå øverst, før tidsfrist og andre felt. «0–100» står ved siden av «Maks poeng» og «Minuspoeng ved feil», og feltene er smalere og nærmere teksten.

### 2026-11-29: Oversikten røper ikke fremtidige konkurranser
- «Gjennomførte konkurranser» og «Riktige svar på quiz» teller bare til og med i dag (i forhåndsvisningen: til og med siste åpnede luke).
- Alle 24 datoene står i listen, også dager uten konkurranse («Ingen konkurranse» når dagen er åpnet, ellers «Åpner …»).
- Poengboksen ligger inne i quizkortet også i oversikten; 0 og minuspoeng vises i rødt.

### 2026-11-29: Reaksjon på pallen, nye utmerkelser, riktig telling
- De tre på pallen har alltid en reaksjon som svever i en snakke-, tenke- eller skrikeboble over figuren (standard: et fast, tilfeldig ord eller en emoji, f.eks. «Yay», «Hahaha!», i snakkeboble). Den som står på pallen kan bytte til ett eget ord på høyst 10 tegn eller én emoji (lagres automatisk; migrering `202611290010`/`202611290011`). Boblene tegnes i full størrelse rundt ordet, så de vokser med ordet uten å bli strukket. Alle i kalenderen ser den. Lagres i `luke_reactions` (migrering `202611290009_podium_reactions.sql`, RPC `set_luke_reaction`/`get_luke_reactions`). I forhåndsvisningen lagres egen reaksjon bare på enheten.
- Nye utmerkelser: Lynrask (raskeste oppgave på tid) og Skarpest (flest riktige quizsvar; likt antall avgjøres av kortest snittid på oppgavene). Deles bare ut når noen har kvalifisert seg.
- «Dine resultater»: Riktige svar på quiz, Gjennomførte konkurranser, Poeng, deretter resten. Hver konkurranse teller for seg (quiz + setningsgåte = 2), setningsgåter teller ikke som quizsvar. I forhåndsvisningen er «hittil» til og med siste dag man har gjort noe på.
- «Felles fremdrift» følger datoen (1. desember = 4 %), også i forhåndsvisningen.

### 2026-11-29: Dagens endring, mer statistikk, flere eksempeldeltakere
- Ledertavla og «Dine resultater»: grønn trekant opp med dagens poeng (eller rød ned) til venstre for summen, og pil opp/ned med antall plasser klatret i dag til høyre (prikk og 0 ved samme plass). Regnes ut fra poengene per dag (`dailyTrends` i `participants.ts`).
- «Dine resultater» har også Tregeste oppgave (rød), Raskeste oppgave (grønn) og Beste dag.
- Morgenfugl-ikonet er en strektegning som de andre utmerkelsene.
- Forhåndsvisning med «Flere»: fem eksempeldeltakere som får poeng og tider ut fra eierens egne resultater hver dag (Eksempel A litt bedre, de andre litt dårligere). «I dag» er den siste dagen eieren har testet, så fremdrift, dagens resultater og klatring vises som om det var den dagen.

### 2026-11-29: Memory 4 × 2 / 4 × 3, egen forhåndsvisning i luka
- Memory kan være 4 × 2 (8 kort), 4 × 3 (12 kort) eller 4 × 4 (16 kort), valgt i «Antall kort» til venstre for tidsfristen (`door.memory.rows`; mangler = 4). Parene vises kompakt i redigeringen (6 par som 3 × 2).
- «Forhåndsvis» inne i luka bruker et eget, midlertidig lager (`<kalender-id>~luke-preview`) som tømmes hver gang man åpner eller lukker forhåndsvisningen. Ingenting derfra blandes med kalenderens forhåndsvisning eller lagres.

### 2026-11-29: Nye konkurranser «Poengsamling» og «Reaksjonstid»
- Poengsamling (`door.collect`): 2–10 bokser (`boxes`, standard 10), fordelt jevnt fra 100 og ned (f.eks. 3 bokser = 100/70/30; skalert til maks poeng). Tjeneren godtar bare boksene som finnes (migrering `202611290014_reaction_image.sql`). Man får boksens poeng bare hvis ingen andre valgte samme boks; ellers 0. Fordelingen vises etter at man har valgt og oppdateres jevnlig. Ingen minuspoeng.
- Reaksjonstid (`door.reaction`: `target` = memoryfigur eller eget bilde (lukevedlegg), `count` = 1/2/4/9/16): etter «Start» er feltet blankt i 3–5 s (tilfeldig; tjeneren godkjenner fra 2,5 s, migrering `202611290013_reaction_sooner.sql`), så dukker figurene opp. Tiden måles fra figurene tegnes til trykket (pointerdown). Tjuvstart, feil figur, ingen trykk innen 10 s eller å lukke luka underveis gir minuspoengene. Poeng: 170 ms eller raskere = full fart, 750 ms eller tregere = bunnen 20 % (migrering `202611300017_reaction_middle.sql`), med vanlig plasseringsjustering. Reaksjonstiden teller ikke som «raskeste oppgave».
- Tjeneren (migrering `202611290012_collect_reaction.sql`): utvidet `luke_entries.block`, innholdsvakten, kommentarvedlegg, `start_luke_game`, `submit_luke_entry` (reaksjon godkjennes bare 100 ms–10 s), `luke_entry_state` (`boxes`) og `luke_scores`.
- Eksempeldeltakerne i forhåndsvisningen velger også bokser.

### 2026-11-29: «Lagkamp» og «Del eller stjel»
- Lagkamp (`door.teams`: `count` 2|4, `prizes` per plass, standard 20/0): legges til under «Legg til → Konkurranse», men vises ikke i luka. Den dagen deles deltakerne tilfeldig i lag (fast per kalender og dag), og summen av alle poengene deres den dagen teller for laget. Når dagen er over (23:59 norsk tid) får alle på laget premien for lagets plass (rad `teams` i `luke_scores`). «Dagens lag» vises under ledertavla med avatarer, navn og lagpoeng (`get_luke_teams`). Dagens status («har fullført i dag») teller ikke lagkampen.
- Del eller stjel (`door.steal`, `maxScore` = beløpet): man pares tilfeldig med en annen (`luke_steal_pairs`; oddetall: den siste pares også med nr. 1). Del+del = halvparten hver, stjel+del = alt til den som stjal, stjel+stjel = 0. Avgjøres når dagen er over; svarte ikke partneren, brukes en annen tilfeldig som svarte. Partner (navn og avatar) og resultat hentes med `get_luke_steal`. Valg etter at dagen er over avvises.
- Migrering `202611290016_teams_steal.sql`. I forhåndsvisningen er partneren en eksempeldeltaker og resultatet vises med en gang; lagene trekkes av eksempeldeltakerne og deg.

### 2026-11-29: «Enten eller», og resultater så snart alt er avgjort
- Enten eller (`door.either`: `question`, `a`, `b`, `maxScore`): alle velger A eller B. De som valgte det færrest valgte, får poengene; flertallet 0; likt gir halvparten til alle. Fordelingen holdes skjult til det er avgjort (migrering `202611290017_either.sql`).
- Resultatene kommer så snart alt er avgjort, ikke først 23:59 (migrering `202611290018_early_results.sql`): Del eller stjel når begge i paret har valgt (ellers ved dagens slutt, med ny partner), Enten eller når alle har valgt, Lagkamp når alle er ferdige med dagens konkurranser.

### 2026-11-29: Poengboks ved overskriften, «medhjelper» i lagkamp, fordeling når alt er avgjort
- Poengboksen (maks og minuspoeng) står nå alltid ved overskriften til konkurransen, også for tidsquiz, setningsgåte, memory, puslespill og reaksjonstid.
- «Velg et tall» og «Poengsamling»: fordeling og poeng vises når alle har valgt eller dagen er over (migrering `202611290019_settled_numbers.sql`). Når dagen er over, er ingen poeng lenger foreløpige. Tekstene nevner ikke klokkeslett.
- Lagkamp: ved ujevne lag får laget med færrest en «medhjelper (lagets snitt)» som teller med lagets snittpoeng.

### 29. november 2026: Quiz og tidsquiz er slått sammen
- «Legg til» har bare «Quiz» (og Setningsgåte). Øverst i quizen er en bryter «På tid» med tidsfristen ved siden av; spørsmål og poeng beholdes når den skrus av og på (bare `timeLimit`/`timedGroup` endres via `withTimeLimit`).
- Inntil to quizer (med eller uten tid) og én setningsgåte per luke. Mottakeren ser «Quiz» også for quiz på tid.
- Cachenavn `luke-shell-2026-11-29-quiz-switch-v117`.

### 29. november 2026: «Ett riktig holder» og ryddigere «På tid»
- Alternativspørsmål med flere riktige svar har en bryter under alternativene: «Må velge alle de riktige svarene» / «Holder å velge ett av de riktige svarene» (`anyCorrect`). Bryteren er grå og inaktiv før minst to svar er merket riktige. Mottakeren velger da ett alternativ (radioknapp). Tjeneren retter dette i `submit_luke_answer` (migrasjon `202611290020_any_correct.sql`, kjørt og kontrollert i produksjon); test i `supabase/tests/any_correct.sql`.
- Quizen: forklaringsteksten øverst igjen, så «På tid»-bryteren, og «Tidsfrist for hele quizen» med feltet under bryteren.
- Cachenavn `luke-shell-2026-11-29-any-correct-v118` (v119: mindre luft over «På tid»).

### 29. november 2026: Kommentaren ser ut som en notatlapp
- «Kommentar til besvarelsen» (`CommentEditor`, `.answer-comment-editor`) har lys gul papirfarge, brettet hjørne oppe til høyre og tynn kant, så den skiller seg fra resten av redigeringen. Samme komponent brukes i alle konkurransene (quizspørsmål, setningsgåte og alle innsendingskonkurransene), så alle får samme utseende.
- Cachenavn `luke-shell-2026-11-29-comment-note-v120`.

### 29. november 2026: Ikon ved overskriften i redigeringen
- Hver blokk i luke-redigeringen (konkurranser og alt annet: bilde, video, lenke, skrapelodd osv.) har ikonet sitt foran overskriften, det samme som på «Legg til»-knappen (`iconFor` i `ContentStack`, `blockIcons` i `door-editor.tsx`; setningsgåte bruker «words»). Bare for avsender; mottakeren ser ikke disse ikonene.
- Cachenavn `luke-shell-2026-11-29-block-icons-v121`.
- Senere samme kveld: ikonene er 20 px, og kommentarfeltet ser mer ut som en post-it (svakere gul `#fdf8e6`, litt mørkere limstripe øverst, krøllet skygge nede til høyre). Cachenavn `luke-shell-2026-11-29-postit-v122`.

### 29. november 2026: Del/Stjel-knappene i nettsidens stil
- «Del» og «Stjel» har myke pastellflater med tynn kant som resten av siden (gull `#fbf4e1`/`#ecdcae`, rød `#fbecee`/`#efcbd0`); valgt knapp får sterkere tone og en myk ring. Cachenavn `luke-shell-2026-11-29-steal-buttons-v123`.
- Mottakerens «Kommentar fra …» (`.quiz-author-comment`) har samme post-it-utseende som «Kommentar til besvarelsen» i redigeringen, venstrestilt. Cachenavn `luke-shell-2026-11-29-comment-postit-v124`.
- Post-it-lappen er tegnet på nytt: flat gul `#fcf3cf`, teipbit øverst på midten (`::before`), brettet hjørne nede til høyre (`::after` + avskåret bakgrunn), skygge med `drop-shadow`. Samme for redigeringen og mottakeren. Cachenavn `luke-shell-2026-11-29-postit-tape-v125`.
- Del eller stjel: reglene viser ikke tall lenger («dere deler summen», «du får hele summen, den andre ingenting»), og knappene har samme glasseffekt som de andre valgknappene (`--control-sheen`/`--control-shadow`, gull- og rødtone via `--tone`). Cachenavn `luke-shell-2026-11-29-steal-glass-v126`.
- Kommentarlappen følger kalenderens farge (`--theme-color`, lilla `#756383` når ingen kalenderfarge gjelder, f.eks. i redigeringen), som en mørkere pastelltone (`color-mix(in oklch, … 22%, #fff)`). Hos mottakeren er lappen bare så bred som innholdet (220–380 px), sentrert og med sentrert tekst; lang tekst brytes og bilder skaleres, så lappen vokser i høyden. Cachenavn `luke-shell-2026-11-29-note-theme-v127`.

### 29. november 2026: Instrukser i kursiv, ingen «Dagens …»-overskrifter
- Mottakerens instrukser i konkurransene (`.competition-rules`, `.timed-quiz-warning`, `.reaction-steps`, `.quiz-instruction`, `.puzzle-hint`) står i kursiv.
- Overskriftene i luka heter bare «Quiz», «Setningsgåte», «Velg et tall», «Memory», «Puslespill», «Utfordring» (ikke «Dagens …»). Redigeringen beholder navnene sine. Cachenavn `luke-shell-2026-11-29-italic-rules-v128`.

### 30. november 2026: Lagkamp som bryter, minimerte nye blokker, kommentar ved tidsavbrudd
- Redigeringen: «Minimer alle / Vis alle» har en pil som blokkene. Nye blokker (innhold og konkurranser) legges til minimert. En tynn strek skiller «Legg til» og «Konkurranser» (flertall).
- Lagkamp er ikke lenger en egen boks: en bryter øverst under «Konkurranser» (`.teams-toggle`) med antall lag og poeng per plass i en lett ramme. `teams` filtreres bort fra innholdsrekkefølgen i redigeringen; dataformatet (`door.teams`) er uendret.
- Dra-og-slipp (`useDragReorder`) følger pekeren på `window` fra pekeren trykkes til den slippes. Før kunne slippet gå tapt på PC når ordet flyttet seg i DOM-en (setningsgåten «hang fast»).
- Avsenderens kommentar vises også når tiden gikk ut før et spørsmål ble besvart. Ny RPC `get_luke_missed_comments(calendar, day, group)` (migrasjon `202611300001_missed_comments.sql`, kjørt i produksjon) gir kommentarene først når egen tid er ute. Overskriften er «Kommentar fra X:» med en tynn strek under. Cachenavn `luke-shell-2026-11-30-teams-switch-v129`.
- Senere samme morgen: alle poengfelt (`ScoreInput`, maks og minus i alle konkurranser og lagkamp-premiene) har «p» bak tallet, kan blas med musehjul/to fingre når pekeren er over feltet (bare PC, `wheel` med `passive: false`), piltaster opp/ned, markerer tallet ved fokus og fjerner ledende nuller («020» → «20»). «Antall lag» er like stor som poengboksene med samme pil som de andre nedtrekkslistene. Alle blokker i luka starter minimert når luka åpnes (validering viser alt). Cachenavn `luke-shell-2026-11-30-score-wheel-v130`.
- Rulling i poengfeltene er fjernet igjen (ble kaotisk); man skriver bare inn tallet, «p» står fortsatt bak. Overskriftene i redigeringen heter «Legg til ting», «Legg til konkurranser» og «Legg til åpningseffekt», og en tynn strek skiller innholdet man har lagt til fra «Legg til ting». Cachenavn `luke-shell-2026-11-30-headings-v131`.

### 30. november 2026: Treff nissen, Finn forskjellen og ordgåte
- **Treff nissen** (`door.whack: { grid: 4|9|16|25, timeLimit: 30|45|60, maxScore, minusScore }`): 50 nisser (rød lue, skjegg) og 10 alver (grønn lue) titter opp av gaver i et rutenett. Rekkefølgen lages av `whackSchedule` i `src/lib/whack.ts` (seedet med starttiden, så spillet fortsetter likt etter at luka lukkes). Resultatet sendes automatisk når spilletiden er ute. Poeng = maks × nisser/50 − minus × alver/10 (`whackPoints`, samme på tjeneren), ingen plasseringsjustering.
- **Finn forskjellen** (`door.spot: { character, part, variant, timeLimit, maxScore, minusScore }`): avatar uten egne klær; `src/components/spot-figure.tsx` tegner lue, halsplagg, knapper, nål, julekule og snøfnugg med 3 varianter hver. Avsender velger figur og trykker på bedrageren (høyre) for å endre én ting; «Tilbakestill» gjør dem like. Mottakeren trykker på forskjellen; spill på tid som memory, hvert feil trykk gir +3 s (`value.misses`).
- **Ordgåte**: bryteren «Ett ord (ordgåte)» i setningsgåten setter `letters: true`; alternativene er bokstavene (store, maks 14). Rettes som setningsgåten (like bokstaver godtas på hverandres plass). `luke_masked_question` sender `letters` og tittelen «Ordgåte» før start.
- Migrasjon `202611300002_new_games.sql` (kjørt i produksjon og verifisert før push): blokkliste i `luke_entries`, `luke_guard_calendar_media`, `luke_door_media`, `luke_masked_question`, `luke_scores`, `start_luke_game`, `submit_luke_entry`. DB-test `supabase/tests/new_games.sql`.
- Nye ikoner: `mallet`, `spot`, `letters`. Service worker v132.
- Justert etter Martins test (v133, migrasjon `202611300003_whack_per_elf.sql`, kjørt og verifisert i produksjon): Treff nissen har spilletid 10/15/20/30 s (45/60 godtas fortsatt for eldre luker). Antallet følger tiden (`whackCounts`: 40 nisser og 20 alver per 30 s; 10 s = 13 og 7). Minuspoeng er nå et fast tall per alv (0–10, standard 2), og merket viser «−2 per alv». Beskrivelsen i redigeringen nevner ikke antall. Nytt hammerikon.
- Finn forskjellen: endringene er diskrete (fasong, størrelse, plassering eller noe som mangler, aldri farge). `AvatarArt` har fått `hatTransform`/`neckTransform`. Snømannen og pepperkakemannen tegnes med glatt overkropp (ingen egne knapper). Feil trykk gir +1 s (før 3). Standard tidsfrist er 10 s. Trykkområdene sjekkes i rekkefølgen julekule, snøfnugg, nål, knapper, halsplagg, lue. Teksten er «Trykk på feilen ved bedrageren».
- v134 (migrasjon `202611300004_games_tuning.sql`, kjørt og verifisert): Finn forskjellen endrer form eller bytter til noe lignende, aldri bare litt størrelse eller plassering (unntak: skjerfet kan bli smalere). Lua kan sitte mer på skrå (−13°) eller byttes til et lignende hodeplagg. Knapper: en mangler, eller en er en stjerne. Nålen blir sirkel, hjerte eller rute. Julekula får stripe, stjerneform eller dråpeform. Snøfnugget blir stjerne, kors eller snøball. Feil trykk tar 1 s av gjenværende tid med en gang. Tjeneren avviser innsending når tid + feil > frist.
- «Minuspoeng ved tiden ute» brukes i feltet og poengmerket for memory, puslespill og Finn forskjellen (`minusUnitFor`). Quiz og reaksjonstid beholder «ved feil».
- Poengfelt: ved fokus tømmes feltet, og tallet står som grå hint (ingen markering). Treff nissen: 46 nisser og 23 alver per 30 s. Brettet er mindre på mobil (`min(100%, 380px, 46vh)`), har faste celler og ingen dobbeltrykk-zoom, og ruller seg inn i bildet ved start.
- Quiz og setnings-/ordgåte på tid får lesetid: de første `min(4 s, 40 % av fristen)` er gratis (`quizTimedPerformance`, og i `luke_scores` for blokker som starter med «quiz»).
- v135: Når en konkurranse startes (memory, puslespill, Treff nissen, Finn forskjellen, reaksjonstid, quiz og setnings-/ordgåte på tid), midtstilles boksen i luka (`centerCompetition` i `src/lib/center-competition.ts`; høyere enn skjermen gir toppen). Treff nissen: figuren klippes med `clip-path` bak gaven (Safari), og rutenettet har faste rader.
- v136: Treff nissen-figurene er litt mindre (60 % av gavebredden), så lua ikke kuttes av raden over. Test i mobilstørrelse viste at midtstillingen ved start virker for memory, Treff nissen og Finn forskjellen.
- v137: Gavefargene i Treff nissen trekkes tilfeldig per spill (`giftColors`), uten like farger ved siden av eller rett over hverandre.
- v138: Skjulte figurer i Treff nissen ligger dypere (translateY 140 %), så alvens dusk ikke titter fram over gaven før figuren kommer opp.
- v139: Treff nissen-figurene stiger opp fra lokkets overkant og overlapper aldri gaven (Safari tegnet av og til skjegget oppå gaven). Første figur kommer etter 1,6 s (1,1 s på 10 s-spill).
- v140: Treff nissen starter etter 2 s (1,5 s på 10 s-spill), og så øker tempoet gradvis (`curve = p^0.72` over hele spilletiden): rolig i starten, litt tettere enn det gamle snittet på slutten. Figurene er synlige 1,45 → 0,9 s (1,25 → 0,8 s på korte spill).
- v141 (migrasjon `202611300005_more_santas.sql`, kjørt og verifisert): 52 nisser og 26 alver per 30 s. Tempokurven er brattere (`p^0.6`): rolig start, raskere slutt. Med få gaver kortes synlig tid ned (`localGap × gaver × 0,8`), så figurene aldri kolliderer i samme gave.
- v142 (migrasjon `202611300006_even_more_santas.sql`, kjørt og verifisert): 64 nisser og 32 alver per 30 s. Kortere synlig tid: 1,25 → 0,68 s (1,1 → 0,62 s på korte spill), minst 0,42 s.
- v143: Synlig tid i Treff nissen krymper i takt med tempoet (følger tidskurven `p^0.6`): ca. 1,2 s i starten, 0,77 s midtveis, 0,55 s på slutten (10 s: 1,0 → 0,5 s). Minst 0,4 s.
- v144: Slutten av Treff nissen var nesten umulig. Synlig tid krymper nå mildere: ca. 1,3 s i starten, 0,94 s midtveis, 0,75 s på slutten (10 s: 1,1 → 0,7 s; 2x2 minst 0,6 s). Minst 0,5 s.
- v145: Synlig tid i Treff nissen tilbake til v142 (lineært 1,25 → 0,68 s; 10 s: 1,1 → 0,62 s), men opptil 8 % kortere mot slutten (faktor 1 − 0,08·p²): slutt ca. 0,63 s (10 s: 0,59 s). Minst 0,42 s.
- v146: Martin ville ha litt kortere enn v145 på slutten: faktor 1 − 0,12·p² (opptil 12 % kortere enn v142), slutt ca. 0,60 s (10 s: 0,55 s).
- v147 (30. november 2026): Treff nissen enda en anelse kortere på slutten (faktor 1 − 0,15·p², slutt ca. 0,58 s). To nye konkurranser:
  «Prøv lykken» (`door.luck`) og «Koppelek» (`door.shell`), begge med bare maks poeng. Man starter med 1/3 av maks og kan stikke av
  eller spille videre i opptil 5 runder (33, 50, 62, 75, 88, 100 % av maks); taper man, får man 0. Prøv lykken: fire kort vises,
  snus, samles og deles ut; gull-sjanse 3, 3, 2, 1, 1 av fire. Koppelek: gullklump under én av tre kopper, 5/7/9/11/14 bytter med
  0,6/0,45/0,34/0,25/0,17 s per bytte. Tjeneren avgjør alt: tabell `luke_gambles` og RPC `play_luke_gamble(calendar, day, block,
  action, pick)` (state/start/stop/pick/shuffle), og resultatet lagres i `luke_entries` (value: rounds, outcome, points). Koden er i
  `src/lib/gamble.ts` (lokale regler for forhåndsvisning) og `GambleBlock` i `competition-blocks.tsx`. Migrering
  `202611300007_gamble.sql` er kjørt i produksjon og verifisert (tabell, funksjon, rettigheter, constraint, poeng, vakt). Cachenavn
  `luke-shell-2026-11-30-gamble-v147`.
- v148: Prøv lykken og koppelek justert. Start på 0 poeng, hver klarte runde gir 20 % av maks (0/20/40/60/80/100). Prøv lykken:
  7 av 8, 5 av 8, 2 av 4, 2 av 4, 1 av 4 gullkort (`LUCK_CARDS`/`LUCK_GOLD`), og en kort stokkeeffekt i bunken. Koppelek: 3/6/9/12/15
  bytter (0,7/0,5/0,36/0,26/0,17 s per bytte); alle byttene er nå én sammenhengende Web Animation per kopp (bare transform/3D),
  så de ikke hakker. Gullklumpens startplass bestemmes når runden er klar og vises før man spiller. Oppsett: stige øverst, så
  kortene/koppene, så «Du har X poeng» og knappene (runde 1: bare «Start første runde»); «Spill videre» følger kalenderfargen.
  Migrering `202611300008_gamble_ladder.sql` er kjørt i produksjon og verifisert. Cachenavn `luke-shell-2026-11-30-gamble-ladder-v148`.
- v149: Prøv lykken og koppelek beholder boksens høyde når en runde starter (min-height låses), og spillet vokser i stedet
  (kortene til 340 px, koppene til 520 px bredde). Koppene er større generelt. Prøv lykken runde 2: 6 av 8 gullkort. Migrering
  `202611300009_luck_round_two.sql` er kjørt i produksjon og verifisert. Cachenavn `luke-shell-2026-11-30-gamble-size-v149`.
- v150: Memory-kortenes bakside har samme utseende som kortene i Prøv lykken (stripemønster, hvit kant og gullstjerne), men i kalenderfargen (`--theme-color`). Cachenavn `luke-shell-2026-11-30-memory-backs-v150`.
- v151: Innhold i vinduene (luka og redigeringen) tegnet seg sent når man blar (blanke knapper i «Legg til …»). Årsak: `backdrop-filter` på hver knapp/boks inne i `.dialog-scroll`. Det er slått av der (vinduet, toppen, bunnen og den flytende minivisningen beholder det). Cachenavn `luke-shell-2026-11-30-dialog-paint-v151`.
- v152: Baksiden på kortene i Prøv lykken følger også kalenderfargen (som memory). Cachenavn `luke-shell-2026-11-30-luck-backs-v152`.
- v153: Memory-brettet er mindre (høyst 460 px og høyst skjermhøyden − 470 px, minst 260 px), så hele brettet får plass i vinduet etter sentrering. Cachenavn `luke-shell-2026-11-30-memory-fit-v153`.
- v154: Koppene i koppeleken følger kalenderfargen (kanten litt mørkere). Cachenavn `luke-shell-2026-11-30-cups-theme-v154`.
- v155: Memory-brettet større igjen (høyst 500 px, høyst skjermhøyden − 330 px, minst 300 px). Koppelek: gullklumpen skjules helt (uten overgang) før byttene starter, og koppene er litt raskere (0,62/0,44/0,32/0,23/0,155 s per bytte). Cachenavn `luke-shell-2026-11-30-cups-faster-v155`.
- v156: Koppelek vanskeligere fra start: 4/6/9/12/15 bytter og 0,5/0,4/0,3/0,22/0,155 s per bytte. Migrering `202611300010_shell_harder_start.sql` kjørt i produksjon og verifisert. Cachenavn `luke-shell-2026-11-30-cups-start-v156`.
- v157: Koppene «hoppet» etter stokkingen: alle knapper har `transition: transform .18s`, så når sluttplassen ble satt etter animasjonen, gled koppene fra startplassen. `.shell-cup` har nå `transition: none`. Cachenavn `luke-shell-2026-11-30-cups-nojump-v157`.
- v158: Prøv lykken gullkort: 7 av 8, 6 av 8, 3 av 4, 2 av 4, 3 av 4 (Martins ønske; runde 5 lettere enn 4). Migrering `202611300011_luck_odds.sql` kjørt i produksjon og verifisert. Cachenavn `luke-shell-2026-11-30-luck-odds-v158`.
- v159: Martin mente 3, 2, 1 av 4: Prøv lykken gullkort 7 av 8, 6 av 8, 3 av 4, 2 av 4, 1 av 4. Migrering `202611300012_luck_odds_last.sql` kjørt i produksjon og verifisert. Cachenavn `luke-shell-2026-11-30-luck-odds2-v159`.
- v160: Prøv lykken og koppelek: poengstigen er ikke lineær lenger, men øker mer mot slutten: 0, 10, 25, 45, 70, 100 % av maks (+10, +15, +20, +25, +30). Migrering `202611300013_gamble_curve.sql` (luke_scores og play_luke_gamble) kjørt i produksjon og verifisert. Cachenavn `luke-shell-2026-11-30-gamble-curve-v160`.
- v161: Sortering av innholdsblokker i lukeredigeringen (`content-stack.tsx`) hoppet: alt innhold lukkes når man drar og åpnes når man slipper, så siden hoppet, og kanten-rullingen startet med en gang. Nå holdes blokken (den stiplede plassen) under pekeren når innholdet lukkes, og blokken blir liggende under pekeren når den slippes. Kantrulling bare etter at man har dratt 8 px, sone 64 px, fart opp til 14 px per bilde etter hvor nær kanten man er. `overflow-anchor: none` mens man sorterer. Cachenavn `luke-shell-2026-11-30-sort-steady-v161`.
- v162: Puslespill: brikker «hang fast» noen ganger. Årsak: et trykk med under 4 px bevegelse valgte brikken (trykk-for-å-bytte), og den ventet på et nytt trykk. Puslespillet er nå bare dra og slipp (et kort trykk gjør ingenting); hjelpeteksten er oppdatert. Cachenavn `luke-shell-2026-11-30-puzzle-drag-v162`.
- v163: Alle konkurranser uten tid (Velg et tall, Utfordring, Poengsamling, Del eller stjel, Enten eller) har samme startboks som spillene på tid (`EntryStart`, pekefinger, «Trykk for å starte …», forklaringen i kursiv). Forklaringen er flyttet fra selve spillet til startboksen. Åpnet huskes på enheten (`luke:game:…:open`), og startboksen vises ikke når man allerede har svart. Reaksjonstid bruker samme trykkeboks. Vanlig quiz uten tid har ingen startboks. Cachenavn `luke-shell-2026-11-30-start-boxes-v163`.
- v164: «Fjern lyd»-knapp i `AudioInput` (ved siden av «Spill inn på nytt»/«Velg lydfil») når det finnes en lyd; gjelder alle steder lyd brukes (kommentarer, lydhilsen i luka, utfordring, mottakerens hilsen/tilbakemelding). Cachenavn `luke-shell-2026-11-30-remove-audio-v164`.
- v165: Poengsamling tillater 2–20 bokser. Over 10 bokser rundes verdiene til nærmeste 5 (alle forskjellige, 20 bokser: 100, 95 … 5); 2–10 som før. Rutenettet har høyst 5 kolonner. Migrering `202611300014_collect_twenty.sql` (submit_luke_entry) kjørt i produksjon og verifisert. Cachenavn `luke-shell-2026-11-30-collect-twenty-v165`.
- v166: Memory-kortene har ikke stripemønster lenger (Martin ble uvel av det): ensfarget kalenderfarge med svak toning, hvit kant og gullstjerne. Cachenavn `luke-shell-2026-11-30-memory-plain-v166`.
- v167: Tidsquiz og setnings-/ordgåte var for snille ved korte frister (10 s: 5,5 s ga 96). Gratis lesetid er nå høyst 3 s og høyst 15 % av fristen (før 4 s / 40 %); 10 s: 5,5 s gir 75, 4 s gir 93. Gjennomgang av alle poengsystemer 30. november: memory/puslespill/finn forskjellen (halv tid = 71), reaksjon (200 ms = 100, 1,8 s = 20), Treff nissen, vanlig quiz, poengsamling, del/stjel, enten/eller, prøv lykken/koppelek stemmer med reglene og med tjeneren. Migrering `202611300015_quiz_reading_time.sql` (luke_scores) kjørt i produksjon og verifisert (0,751). Cachenavn `luke-shell-2026-11-30-quiz-reading-v167`.
- v168: Dagens lag viser plassering på hvert lag («1. plass», «2. plass» …; likt gir samme plass) i stedet for «Leder»/«Vant». 1. plass er gull, de andre nøytrale. Cachenavn `luke-shell-2026-11-30-team-places-v168`.
- v169: Lagene sorteres etter plass (lederen til venstre; fire lag: oppe venstre, oppe høyre, nede venstre, nede høyre). Dagens lag ligger nå i ledertavla mellom pallen (og «Din reaksjon» for de tre øverste) og tabellen; overskriften «Ledertavle» står over tabellen i stedet for over pallen. Uten ledertavle (én person) vises lagene som før. Cachenavn `luke-shell-2026-11-30-team-order-v169`.
- v170: Oversikt: «Felles fremdrift» står over utmerkelsene. Dagens lag: kort instruks i kursiv («Laget med flest poeng til sammen får ekstra poeng hver …»), større plassbokser i gull/sølv/bronse og en liten premieboks (+20 p) per lag. Pallen bruker samme medaljefarger (`--gold-*`, `--silver-*`, `--bronze-*`, dempede). Cachenavn `luke-shell-2026-11-30-medals-v170`.
- v171: Avatarene på lagkortene ligger tettere (−22 px overlapp, mobil −20 px). Cachenavn `luke-shell-2026-11-30-team-avatars-v171`.
- v172: Lagmedlemmene fikk ledertavlas bokser etter at lagene ble flyttet inn i ledertavla; nå vanlige rader igjen, sortert etter poeng med nummer foran. Ny lag-instruks: «Laget med flest poeng til sammen får ekstra poeng. De kommer når alle er ferdige …». Ledertavla viser bare topp 10 («Ledertavle – topp 10»); er du lenger ned, står du rett under med din egen plass, poeng og alt. Cachenavn `luke-shell-2026-11-30-top-ten-v172`.
- v173: Navnene på lagkortene står tettere (gap 1 px, linjehøyde 1,3). Cachenavn `luke-shell-2026-11-30-team-rows-v173`.
- v174: Avatarredigeringen åpnes automatisk på profilen rett etter hver innlogging (Google-innlogging fra profilen setter `sessionStorage luke:login-avatar`; åpnes når avataren er hentet). Ikke når innloggingen sender videre (invitasjon eller ny kalender). Cachenavn `luke-shell-2026-11-30-login-avatar-v174`.
- v175: Avatarredigeringen: fargevalget står rett under figurvalget (før hodeplagg og halsplagg). Cachenavn `luke-shell-2026-11-30-avatar-colors-v175`.
- v176: Slagordet er nå «Små luker, store gleder» (tittel/deling, manifest og forsiden). Oversikten har dagens dato som overskrift øverst. «Felles fremdrift» er fjernet. «Utmerkelser» heter nå «Alle utmerkelser» og vises tre i bredden med mindre bokser. Morgenfugl viser hvilket klokkeslett personen i snitt åpner. Nye utmerkelser: Skilpadden (tregeste oppgave), Dummest (færrest riktige quizsvar, bæsjikon) og Taper (færrest poeng, tommel ned). De deles bare ut når ikke alle står likt. Cachenavn `luke-shell-2026-11-30-awards-v176`.
- v177: Utmerkelser: navnet står til høyre for ikonet, og flere navn skrives «A, B og C». Ved likt resultat avgjør snittiden på oppgavene: raskest får de gode utmerkelsene (streak, Skarpest), tregest får Dummest og Taper. «Dine resultater» har en ny boks: «Gjennomsnittlig tid». Oversikten har samme skillelinje som kalenderredigeringen over Dagens lag, Ledertavle, Alle utmerkelser og Dine resultater. Cachenavn `luke-shell-2026-11-30-awards-v177`.
- v178: Reaksjonstid er strengere: 150 ms eller raskere gir full fart, 600 ms eller tregere gir bunnen 20 % (før 250 ms / 1,8 s). 250 ms gir 82 % før plasseringsjustering, og 400 ms gir 56 %. Migrering `202611300016_reaction_stricter.sql` (luke_scores) er kjørt i produksjon og verifisert. Test: `supabase/tests/reaction_stricter.sql`. Utmerkelsesboksene har samme gullfarge som utmerkelsesmerkene. Cachenavn `luke-shell-2026-11-30-reaction-v178`.
- v179: Puslespill og memory: når spillet startes, ruller visningen så spillet står midt på skjermen (`useCenterOnStart`). Puslespillbrettet tilpasses skjermhøyden (`min(480px, max(260px, 100dvh - 340px))`), så hele brettet og «Hold for å se bildet» synes samtidig, også på PC. Cachenavn `luke-shell-2026-11-30-puzzle-fit-v179`.
- v180: Reaksjonstid er litt snillere igjen: 170 ms eller raskere gir full fart, 750 ms eller tregere gir bunnen 20 %. 250 ms gir 89 %, 300 ms 82 % og 400 ms 68 % før plasseringsjustering. Migrering `202611300017_reaction_middle.sql` er kjørt i produksjon og verifisert. Cachenavn `luke-shell-2026-11-30-reaction-v180`.
- v181: «Din reaksjon» på pallen tar høyst 7 bokstaver (før 10). Grensen settes i appen. Tjeneren godtar fortsatt opptil 10, så lagrede reaksjoner beholdes. Cachenavn `luke-shell-2026-11-30-reaction-word-v181`.
- v182: «Din reaksjon» tar høyst 6 bokstaver. Cachenavn `luke-shell-2026-11-30-reaction-word-v182`.
- v183: Skrikeboblen på pallen er flyttet 5–6 px mot venstre. Cachenavn `luke-shell-2026-11-30-shout-v183`.
- v184: Tankeboblen på pallen er flyttet 3 px mot venstre. Cachenavn `luke-shell-2026-11-30-thought-v184`.
- v185: Del kalenderen: OBS-teksten minner om å be mottakerne sjekke søppelposten hvis invitasjonen ikke dukker opp. Cachenavn `luke-shell-2026-11-30-spam-note-v185`.
- v186: Lagkamp og sene svar.
  - **Lagkamp:** Den som ikke har gjort alle dagens konkurranser før dagen er over, teller som snittet av resten av laget, akkurat som medhjelperen ved ujevne lag. Dette gjelder bare lagets sum; personens egne poeng er uendret. Lagsum = snittet av dem som gjorde alt × det største laget.
  - **Lagvisningen:** viser «(snitt)» ved dem det gjelder (`get_luke_teams` gir `done` per medlem).
  - **Sene svar:** Man kan fortsatt gjøre konkurranser fra tidligere dager. «Del eller stjel» og «Enten eller» godtas også etter at dagen er over.
  - **Rettferdighet:** Sene svar endrer aldri poengene til dem som svarte i tide. Tall, poengsamling, enten eller, del eller stjel, fartsskala og plassering måles mot dem som svarte i tide, pluss den sene selv. Den sene får resultatet med en gang.
  - **Fristen:** «I tide» betyr før dagen var over (`luke_deadline`). Dager som var over da kalenderen ble laget, har ingen frist (`luke_calendars.created_at`).
  - **Database:** `luke_answers` har fått `created_at`. Ny `luke_score_rows` (poeng per konkurranse og `counts` = deltatt i tide); `luke_scores` og `get_luke_teams` bruker den.
  - Migrering `202611300018_teams_late.sql` er kjørt i produksjon og verifisert. Test: `supabase/tests/teams_late.sql` (erstatter `either.sql` i «latest»-runden). Cachenavn `luke-shell-2026-11-30-teams-late-v186`.
- v187: Sene svar måles mot dem som svarte i tide og alle som svarte før seg (den som er to dager for sent, får også med den som var én dag for sent). Det gjelder tall, poengsamling, enten eller, del eller stjel og plassering. Ingen andres poeng endres. Lagpremien går bare til dem som gjorde dagens konkurranser i tide; den som telte som lagets snitt, får ikke premien, og forklaringen sier det. Migrering `202611300019_teams_late_two.sql` er kjørt i produksjon og verifisert. Cachenavn `luke-shell-2026-11-30-teams-late-v187`.
- v188: Prøv lykken og koppelek: «Stikk av med 56 p» står på én linje på mobil (hardt mellomrom, nowrap og 14 px skrift; 13 px under 370 px bredde). Cachenavn `luke-shell-2026-11-30-stop-button-v188`.
- v189: Koppelek har litt flere bytter per runde: 6, 9, 12, 15, 18 (før 4, 6, 9, 12, 15). Farten er uendret. Migrering `202611300020_shell_more_swaps.sql` (play_luke_gamble) er kjørt i produksjon og verifisert. Cachenavn `luke-shell-2026-11-30-shell-swaps-v189`.
- v190 (1. desember): Delingslenke for eksisterende brukere. Etter innlogging sendes man til en ventende invitasjon med en gang, uten å vente på at egne kalendere er lastet (`store.cloud`). Avatarredigeringen åpnes ikke da. På mottakssiden kan lagring av egne utkast (`syncNow`, maks 5 s) og oppdatering etterpå (`refresh`, maks 8 s) aldri stoppe koblingen; feil der ignoreres. Tjeneren (`accept_luke_invite`) godtok allerede eksisterende brukere. Cachenavn `luke-shell-2026-12-01-invite-existing-v190`.
- v191: Dagens lag: «(snitt)» og snittregningen vises først når dagen er over (`view.ended`). Før det teller alle med poengene de har så langt. På mobil står bare fornavnet i lagene og i Alle utmerkelser (`PersonName`/`firstName`, klassene `.name-full`/`.name-first`). Deler flere fornavn, legges forbokstaven i neste navn til («Maja E.»). Cachenavn `luke-shell-2026-12-01-first-names-v191`.
- v192 (1. desember, hastefiks): Mottakere fikk «Sikkerhetskopien har ugyldig eller ufullstendig innhold» og «Kalenderen er ikke tilgjengelig» da luke 1 åpnet. Årsak: tjeneren sender skjulte tidsspørsmål som `type: "text"` med `masked: true`, men `isQuizQuestion` krevde `type: "order"` for `sentence`. Da ble hele kalenderen avvist. Nå godtas `sentence` på skjulte spørsmål. Verifisert mot de offentlige dokumentene i produksjon: alle 8 delte kalendere består `isCalendar`. Cachenavn `luke-shell-2026-12-01-masked-sentence-v192`.
- Etter hastefiksen v192 (1. desember): Alle 8 delte kalendere er kontrollert slik mottakerne får dem med alle 24 luker åpne (`luke_public_document` med år 2025, hentet som base64 fordi datagriden i SQL-editoren legger inn mellomrom). Alle består `isCalendar`. En ekte mottakers `get_luke_workspace` består `parseCloudSnapshot`. Personlisten bruker 73–128 ms, poengene 25–37 ms og lagene 23–26 ms; tregheten rundt kl. 09 var en belastningstopp. Regresjonstest i `tests/calendar.test.ts` (skjulte setnings- og ordgåter).
- v193 (1. desember, belastning):
  - `get_luke_participants` tok 9–27 s under belastning fordi spørsmålsnøklene ble regnet ut to ganger per deltaker. Nå regnes de ut én gang (`202611300021_perf_participants.sql`), og kallet tar 1,3 s under belastning. `luke_entry_state` regner ut dagens poeng én gang (før to ganger).
  - Appene spør sjeldnere: personliste, reaksjoner, lag, poeng per luke, fordeling og del eller stjel hvert 30. sekund (før 15).
  - Setnings- og ordgåte godkjennes automatisk når ordene står riktig. Ved start får hvert spørsmål `check` = sha256 av «nøkkel:ordene i riktig rekkefølge» (`202611300022_sentence_check.sql`). `SentencePlayer` sammenligner med `crypto.subtle` (lokalt mot fasiten) og sender inn selv. «Send svar» står fortsatt.
  - Begge migreringene er kjørt i produksjon og verifisert; `check` fra tjeneren er lik appens utregning. Cachenavn `luke-shell-2026-12-01-load-sentence-v193`.
- v194 (1. desember): En lagret kopi på enheten som ikke består `parseBackup`, stopper ikke lenger appen; da hentes alt fra tjeneren (`provider.tsx`). Tidsquizens lagrede start heter nå `luke:timed-start:v2:…`, så starter fra før nullstillingen av luke 1 ikke starter klokka av seg selv. Hele luke 1 er testet som mottaker mot produksjon (tidsquiz, setningsgåte, puslespill, reaksjonstid, personliste og lag) med tilbakerulling. Cachenavn `luke-shell-2026-12-01-reset-safe-v194`.
- v195 (1. desember): Rettferdig tid. Før ble tiden målt på tjeneren fra start til svaret kom fram, så ventetid på nettet ble regnet som brukt tid (3 s svar ble registrert som 6 s).
  - **Appen:** Ved en ny start starter klokka når spørsmålet eller spillet vises (`Date.now()`, ikke tjenerens starttid). Telefonens tid sendes med som `clientSeconds` i tidsquiz, setnings-/ordgåte, memory, puslespill og finn forskjellen (uten straffesekunder).
  - **Tjeneren:** `luke_fair_seconds(server, client)` godtar telefonens tid hvis den er høyst tjenerens tid + 0,5 s, og bruker høyst 8 s kortere enn tjenerens tid; ellers tjenerens tid (`202611300023_fair_seconds.sql`). Svar avvises først etter fristen + 1 s målt slik.
  - Verifisert i produksjon med 3 s kunstig forsinkelse: 0,8 s og 1,234 s ble registrert. Luke 1 i hovedkalenderen er nullstilt på nytt etterpå. Cachenavn `luke-shell-2026-12-01-fair-time-v195`.
- Marginen i `luke_fair_seconds` er økt til 15 s (`202611300024_fair_seconds_margin.sql`, kjørt i produksjon og verifisert).
- v196 (1. desember, ca. kl. 10): API-et (PostgREST) svarte 503 «Could not query the database for the schema cache». Loggen viste «Timed out acquiring connection from connection pool»: tilkoblingene var opptatt av `save_luke_workspace` fra en app som prøvde å lagre et utdatert utkast hvert sekund («Kalenderen er endret på en annen enhet»).
  - **Tjeneren:** `save_luke_workspace` avviser ugyldige lagringer før den låser (`202611300025`), venter høyst 3 s på låser og tar bare én lagring om gangen per person med `pg_try_advisory_xact_lock` (`202611300027`). Tellertabellen fra `202611300026` er fjernet igjen. API-et svarte normalt rett etterpå.
  - **Appen:** Sanntidsendringer (svar, åpninger, profiler, medlemskap) gir høyst én henting av hele kontoen per 15 s (før etter 180 ms for hver endring). Cachenavn `luke-shell-2026-12-01-calm-v196`.
- v197: Utmerkelser vises bare når nøyaktig én person har dem. Står flere likt, eller har ingen kvalifisert seg, står det «Ingen ennå» uten forklaring; det finnes ikke lenger noen tilfeldig vinner. Merkene på ledertavla følger samme regel. Cachenavn `luke-shell-2026-12-01-awards-one-v197`.
- v198 (1. desember, ca. kl. 10.20): Databasen var overbelastet («canceling statement due to statement timeout», enkle kall opptil 9 s).
  - **Sanntid av:** Alle tabeller er tatt ut av `supabase_realtime` (`202611300028_realtime_off.sql`). Sanntid sjekket hver endring mot hver tilkoblede telefon og var den største faste belastningen. Appen spør uansett jevnlig. Etterpå svarte kall på cirka 0,12 s.
  - **Nye forsøk:** Innsending av quizsvar og spillresultater, og start av tidsquiz og spill, prøves på nytt ved forbigående feil (`rpcWithRetry` i `src/lib/cloud/client.ts`: opptil 5 forsøk, 1–4 s mellom).
  - **Klokka stopper** mens et svar eller resultat sendes (`frozen` i tidsquizen og `useTimedGame`), så tiden ikke går ut mens nettet er tregt.
  - **Tid ved nye forsøk:** `luke_fair_seconds` godtar telefonens tid opptil 60 s kortere enn tjenerens måling (`202611300029_fair_seconds_retry.sql`). Cachenavn `luke-shell-2026-12-01-retry-v198`.
- v199: Dagens lag: medhjelperen har plassnummer som de andre og heter «Medhjelper (snitt)». Gjennom dagen er snittet regnet av dem som har spilt minst én av dagens konkurranser (`played` fra `get_luke_teams`, `202611300030_teams_played.sql`), og lagsummen er medlemmenes poeng pluss medhjelpere. Når dagen er over gjelder snittet av dem som gjorde alt. Alle 24 luker i hovedkalenderen er testet mot produksjon med år 2025 og tilbakerulling (åpne, tidsquiz med svar, alle konkurranser, poeng, lag, personliste, konto): 82 kall, ingen feil og ingen over 1 s. Cachenavn `luke-shell-2026-12-01-helper-v199`.
- v200: Reaksjonstid. Målingen er uendret: start i `requestAnimationFrame` når figurene tegnes (`performance.now()`), stopp på trykkets `event.timeStamp`; nettet er ikke involvert.
  - **Problemet:** Feilet innsendingen, gikk spillet tilbake til start, og «startet men aldri trykket» sendte inn «feil».
  - **Nå:** Det målte resultatet beholdes (fase `unsent`) med «Send på nytt» og nøyaktig samme tid. Det lagres også på enheten (`luke:reaction-pending:…`) og sendes når luka åpnes igjen.
  - **Tjeneren** godtar et resultat innen 15 min etter start (før 40 s; `202611300031_reaction_resend.sql`, kjørt og verifisert). Cachenavn `luke-shell-2026-12-01-reaction-safe-v200`.
- v201: Tidsquiz og setningsgåte startet av seg selv når luka ble åpnet. Årsaken var lagrede starter på enheten (`luke:timed-start:v2:…`) eller gamle svar i minnet fra før nullstillingen; appen kalte da `start_luke_timed_quiz`.
  - **Nå:** Mottakere kaller bare `get_luke_timed_quiz` (`202611300032_timed_quiz_resume.sql`). Den gir spørsmål og starttid hvis tjeneren har en start, ellers null, og starter aldri noe. En ny start skjer bare når man trykker.
  - **Opprydding:** Automatiske starter uten svar i luke 1 i hovedkalenderen er slettet, så de berørte kan starte selv. Cachenavn `luke-shell-2026-12-01-no-autostart-v201`.
- v202: Del eller stjel viser potten («Potten er 40 poeng», samme stil som i koppeleken) mellom partneren og valgene. Cachenavn `luke-shell-2026-12-01-steal-pot-v202`.
- v203: Startsperre. Én deltaker fikk setningsgåten startet 0,49 s etter quizen. Ved et dobbelttrykk flyttet oppsettet seg, og trykk nummer to traff neste startknapp. `startAllowed()` (`src/lib/center-competition.ts`) ignorerer trykk på alle startknapper innen 1,5 s etter forrige start: tidsquiz og setningsgåte, «Trykk for å starte»-boksene, memory, puslespill, Treff nissen, finn forskjellen, reaksjonstid, Prøv lykken og Koppelek. Cachenavn `luke-shell-2026-12-01-start-guard-v203`.
- v204: Alle «Trykk for å starte»-knapper spør først «Er du sikker på at du har lest instruksene nøye og vil starte?» (`confirmStart()` med `window.confirm`, samme type melding som ved sletting av kalender). Velger man å starte, åpnes oppgaven og sentreres som før. Sperren mot dobbelttrykk (1,5 s) regnes fra meldingen lukkes. Cachenavn `luke-shell-2026-12-01-confirm-start-v204`.
- v205: Startbekreftelsen er en vanlig dialog i appens stil («Start oppgaven?», «Gå tilbake» og «Start»), ikke telefonens egen boks. `StartConfirmHost` (`src/components/start-confirm.tsx`) ligger i `Shell`. `confirmStart()` returnerer et løfte, og startknappene venter på svaret. Cachenavn `luke-shell-2026-12-01-start-dialog-v205`.
- v206: Hilsener tilbake vises som murvegg (`column-count` 3 / 2 / 1), så korte hilsener fyller plassen under de lange. Ny datorad («Alle», «1. des.», …) over personraden; filtrene virker sammen, og antallet på hver knapp følger det andre filteret. Cachenavn `luke-shell-2026-12-01-greetings-v206`.
- v207: Datoraden i Hilsener tilbake vises alltid når det finnes hilsener (før bare fra to dager). Personraden er sortert med flest hilsener først. Cachenavn `luke-shell-2026-12-01-greetings-v207`.
- v208: Versjonskonflikt («Kalenderen er endret på en annen enhet …») ga en rød melding uten knapp, og appen sto fast med «Lagring feilet». Den lagret også i løkke.
  - **Nå:** Appen bruker den nyeste versjonen fra skyen, legger det utdaterte utkastet i en sikkerhetskopi på enheten (`luke:draft-backup:<bruker>` i localStorage) og viser bare «Kalenderen er oppdatert fra en annen enhet.» Det gjelder både ved innlasting (`hasVersionConflict`) og ved lagring (40001).
  - Andre lagringsfeil viser fortsatt «Prøv igjen». Cachenavn `luke-shell-2026-12-01-calm-conflict-v208`.
- v209: Når «Start oppgaven?» lukkes, går fokus tilbake til luka. Den lilla fokusrammen rundt hele innholdet er skjult for `dialog`, `.dialog-scroll` og `[tabindex="-1"]`. Knapper og felt beholder sin. Cachenavn `luke-shell-2026-12-01-no-outline-v209`.
- Fartsskala: bare de som klarte oppgaven teller når fristen strammes inn til 1,5 × tregeste tid (`r.share>0` i `pace`, `202611300033_pace_success_only.sql`, kjørt og verifisert). Tidligere sto de som ikke klarte den, med full tid og trakk skalaen ut. `supabase/tests/relative_scoring.sql` godtar både gammel og ny verdi, fordi den også kjøres mot eldre migreringer.
- v210 (1. desember, kveld, publisert `cbb5277`): Puslespill: trykk på to biter for å bytte (i tillegg til dra og slipp; valgt bit markeres). Spill på tid (memory, puslespill, Treff nissen, finn forskjellen) får «Send på nytt» med samme tid når innsendingen feiler. Del eller stjel-knappen viser beløpet («Velg å stjele 40 poeng» / «Velg å dele 20 poeng»). Appen tåler et forenklet svar fra `submit_luke_entry` (`partial: true`).
- **Feilsøking 1. desember (Andreas/Selma):** Supabase-loggen viste mange «canceling statement due to statement timeout» (07–12 UTC) og 500 på `submit_luke_entry` kl. 10.32–10.33 UTC. Årsak: innsendingen regner ut dagens poeng (`luke_entry_state` → `luke_scores`) i samme kall; ved 8 s tidsavbrudd ble hele kallet, og dermed selve svaret, rullet tilbake. Selma og Tora mistet puslespill og reaksjon slik (Selmas reaksjon ble sendt på nytt etter 15,5 min og fikk «late»). Andreas sendte aldri inn puslespillet (40 s gikk ut); derfor trykk-for-å-bytte. Disk IO-varselet: 7,7 GB temp-filer, hovedsakelig PostgREST sin skjema-innlasting etter hver migrering (9 MB per gang). Sanntid (WAL-spørringen) er stoppet siden v198.
- **Kjørt i produksjon og verifisert 1. desember kveld** (funksjonsdefinisjoner, rettigheter, constraint og guard kontrollert): `202612010001_load_safety.sql` (svaret lagres selv om poengutregningen tar for lang tid; personlisten mellomlagrer poengene for hele kalenderen i 20 s i `luke_score_cache`; reaksjon kan sendes på nytt i 7 dager) og `202612010002_rps.sql` (Stein, saks, papir + Del eller stjel avgjøres igjen så snart begge har valgt – det falt ut i `202611300018`). Tester: `supabase/tests/load_safety.sql`, `rps.sql`. Eldre DB-tester kjøres med `luke.score_cache_seconds = 0`.
- **v211 (publisert):** Stein, saks, papir (`door.rps`, `RpsBlock`, nissehånd `SantaHand`, ikon `scissors`; seier = potten, likt/ingen motstander = halvparten), «Gårsdagens resultater» (`YesterdayResults`: første åpning hver dag for mottakere når flere deltar, `localStorage luke:yesterday:<id>`; hver gang i forhåndsvisningen med eksempeldeltakere), topp 3 i ledertavla med gull/sølv/bronse-ramme, «Medhjelper» i kursiv på mobil, lag-instruksen fjernet, klokkeslett på Hilsener tilbake. Cachenavn `luke-shell-2026-12-01-rps-yesterday-v211`. `npm run check` består.
- Nytt forsøk (Martin sa ja 1. desember): i luke 1 i Martins Julekalender er startene slettet for puslespill (Selma, Tora, Andreas, David) og reaksjonstid (Selma, Tora), og Selmas reaksjon med «late». Poengcachen for kalenderen er tømt. Martin sier fra til dem selv.
- Martin vil at agenten kjører migreringer og publiserer selv («hvorfor må jeg gjøre noe?»). Stoppes et steg av tillatelsessystemet, si det kort og be om et ja i chatten, ikke manuelle steg.
- v212: Stein, saks, papir: startteksten sier ikke lenger hva som slår hva. Nissehendene er tegnet på nytt sett ovenfra (håndbak, negler, ingen tommel på stein/saks), og armen kommer nedenfra; motstanderens hånd i resultatet kommer ovenfra (`is-flipped`). Gårsdagens resultater: overskriften er «Resultatene fra mandag 30. november», listen heter «Gårsdagens topp 10», og lagkampen vises med vinneren større på egen rad og de andre mindre under i rekkefølge (`TeamsBoard result`). Cachenavn `luke-shell-2026-12-01-hands-v212`.
- v213: **Faste lag** (migrering `202612010003_stable_teams.sql`, kjørt i produksjon og verifisert: alle 27 i hovedkalenderen har samme lag som før). Folk «byttet lag» fordi lagene ble stokket på nytt fra alle deltakerne ved hvert kall, så en ny deltaker forskjøv alle. Nå (`luke_team_order`): de som var med da dagen startet (kl. 00.00 Oslo), stokkes fast; de som kommer til senere, legges etter tur på laget med færrest. 1. desember 2026 bruker «da dette ble innført» (16.16 UTC) som start, så dagens lag ikke endret seg. Brukes av `luke_scores` og `get_luke_teams`. Test `supabase/tests/stable_teams.sql`.
- v213: Stein, saks, papir-hendene er hvite tegneseriehansker (tre fingre og tommel, én sammenhengende kontur ved å tegne formene to ganger, tre streker på håndbaken, hvit mansjett og rødt erme nedenfra), etter Martins referansebilder. Cachenavn `luke-shell-2026-12-01-gloves-teams-v213`.
- v214: Stein, saks, papir-hendene er nå piktogrammer etter Martins tredje referanse (hvit hånd på rød rute `#b3242f`, håndflate, tommel på toppen, fire fingre mot høyre; motstanderens hånd speilvendt i resultatet). Gårsdagens resultater: taperlaget (to lag) er smalere også på mobil (78 % PC, 82 % mobil) og ligger mot venstre. Cachenavn `luke-shell-2026-12-01-picto-v214`.
- v215: Martin ville ha nissearmen tilbake (rødt erme og hvit pelskant nedenfra), men hånda i piktogramstil fra referansen: hudfarget håndflate, tommel på siden og fire fingre som pinner oppover (stein korte, saks to lange litt fra hverandre, papir fire lange). Ingen rød rute. Motstanderens hånd kommer ovenfra i resultatet. Cachenavn `luke-shell-2026-12-01-arm-picto-v215`.
- v216: Gårsdagens lagkamp: stort plassnummer foran hvert lagkort («1.» størst, i gull; 2./3. i sølv/bronse; 4. nøytral), `.team-result-slot`. På mobil med fire lag er de tre små kortene strammere (ingen navneliste, ingen «poeng»-ord eller plassmerke, mindre avatarer) så nummeret får plass. Cachenavn `luke-shell-2026-12-01-team-places-v216`.
- v217: Plassnumrene i gårsdagens lagkamp står i en fast kolonne (40 px, mobil 24 px), høyrejustert og øverst i kortet, så alle lagkortene starter på samme linje og tallene står på linje uansett korthøyde. «1.» er mindre (36 px, mobil 26 px). Cachenavn `luke-shell-2026-12-01-team-places-v217`.
- v218: Gjennomgang før luke 2–24: belastningstest lokalt med innholdet i lukene og 20 brukere (880 kall, ingen feil, tregeste 0,1 s). Prøv lykken og koppelek sender valget med runden (100 + runde·10 + kopp) og prøver på nytt ved nettfeil; tjeneren gir samme utfall for et valg som sendes to ganger (`luke_gambles.last_outcome`, migrering `202612010004_gamble_retry`), og «Stikk av» to ganger gir ingen feil. Memory og puslespill: startknappen viser «Laster bildene …» til bildene er lastet (høyst 8 s), så klokka ikke går mens kortene er tomme. Cachenavn `luke-shell-2026-12-01-safe-picks-v218`.
- v219: «Riktige svar på quiz» hos mottakere: setningsgåten (maskert hos mottakeren, `sentence` uten `type: order`) telles ikke lenger som quizspørsmål, og antallet riktige tar tjenerens tall når det er høyere (mottakerens kopi av en tidsquiz er skjult, så svarnøklene kan ikke kobles lokalt). Tjeneren (`get_luke_participants`, migrering `202612010005_quiz_count_sentence`) teller ikke setningsgåter i riktige svar, streak, «Skarpest» og «Dummest». Cachenavn `luke-shell-2026-12-01-quiz-count-v219`.
- v220: Oversikten for avsenderen med mange medlemmer. Hilsener tilbake: datoraden beholdes, personfilteret er erstattet av en kompakt liste (navn, dato, klokkeslett, nyeste øverst) der man trykker for å åpne hilsenen (flere kan være åpne); uleste har farget kant og «Ny», og blir lest når de åpnes. Ledertavla og gårsdagens topp 10: plassnummeret står utenfor boksen til venstre, og «Se alle»/«Skjul alle» viser hele lista. Lagkortene: plassmerket øverst til høyre på linje med lagnavnet og premien under, topp 10 per lag med «Se alle». Gårsdagens lagkamp: to lag er like store side om side (vinneren har gløden), avatarene er avrundede firkanter også i de små kortene, og de små kortene på mobil er strammere. Svar dag for dag: dagene starter lukket, lagkampen står øverst, personboksene er mindre (seks i bredden på PC). Kalenderoversikten (innhold fra åpnede luker) er fjernet, både for mottakerne og «Se oversikt» per person; bare konkurranseoversikten står igjen. Cachenavn `luke-shell-2026-12-02-overview-lists-v220`.
- v221: Kalenderoversikten er tilbake (Martin ombestemte seg): kortet hos mottakerne og «Se oversikt» per person i medlemslista er som før v220. Cachenavn `luke-shell-2026-12-02-overview-back-v221`.
- v222: Kalenderoversikten: datoen med pil («3. desember →») er en egen knapp (pilleform med kant) som åpner luka den dagen. Cachenavn `luke-shell-2026-12-02-date-button-v222`.
- v223: Etter Martins gjennomgang: mindre avstand fra datoraden til første hilsen. Ledertavla: alle plassnumrene like (sirkel som før) utenfor boksen. Lagkort på mobil: plassmerke og premie under lagnavnet, så poengene holder seg i kortet. Svar dag for dag: personene i alfabetisk rekkefølge. Avgjort lagkamp: plassmerket under navnet, bare fornavn (også «Medhjelper»), tettere nummer og navn, to lag like høye; plassnumrene foran lagene er like store og i samme farge, og kortene starter på samme linje (også vinneren på mobil). Cachenavn `luke-shell-2026-12-02-team-cards-v223`.
- v224: Gårsdagens utmerkelser har samme bokser som «Alle utmerkelser» (liten tittel, ikon og navn venstrestilt, detalj under), men uten gullbakgrunn. Ikoner: pokal, tommel ned, timeglass, skilpadde, pil opp og pil ned. Cachenavn `luke-shell-2026-12-02-yesterday-awards-v224`.
- v225: «Personer med kalenderen» heter «Personer» og har hilsenene innebygd (egen «Hilsener tilbake»-seksjon er fjernet hos avsenderen). Bryteren «Tillat hilsener» står til høyre i raden. Under filtrene (Alle, Samarbeidspartnere, Mottakere, personer) er det en datorad for hilsenene; med en dato valgt vises bare de som sendte den dagen. Personene er små kort (seks i bredden på PC, tre på mobil) med navn, e-post, søppelbøtte og «Se hilsen» med dato og tid; «Se oversikt» og «x av 24 luker åpnet» er fjernet. De som sist sendte står først. Ulest hilsen: farget kant og «Ny hilsen»; trykk åpner hilsenen under kortet over hele bredden (flere kan være åpne), og den blir lest. Egne prøvehilsener har et eget kort. Ledertavla: plassnummeret i sirkelen uten punktum (sentrert). Dagboksene: like høye sifre, og bare poeng/ferdige uten «Flere». Cachenavn `luke-shell-2026-12-02-people-greetings-v225`.
- v226: Lagkortene: premien («+30 p») henger under plassmerket uten å ta plass, så avatarene og poengene står like høyt i alle kortene (også gårsdagens lagkamp på PC; på mobil står merkene under navnet). Personer: pila står helt til høyre, til høyre for «Tillat hilsener». Personkortene er fem i bredden på PC og to på mobil, med hele navnet, e-posten og tidspunktet for hilsenen. Cachenavn `luke-shell-2026-12-02-people-grid-v226`.
- v227: Personkortene: navnet står på én linje som fornavn og forbokstaver («Signe N. S.», hele navnet ved pekeren), og e-posten på én linje kuttet med … . Cachenavn `luke-shell-2026-12-02-people-oneline-v227`.
- v228: Personkortene: søppelbøtta er rød som de andre slett-knappene (`.block-remove`-fargene). Cachenavn `luke-shell-2026-12-02-red-trash-v228`.
- v229: «Del» (Del eller stjel) og «Stikk av med … p» (Prøv lykken, koppelek) er vanlige hvite knapper i stedet for gull. Prøv lykken: første runde gir alltid gull, også på tjeneren (migrering `202612020001_luck_first_round`), så ingen taper alt på første kort. Enten eller: beskrivelsen sier «alle poengene» i stedet for tallet, og siste setning er fjernet. Cachenavn `luke-shell-2026-12-02-white-buttons-v229`.
- v230: Del kalenderen: lenke-invitasjonen har «Vis alle», som viser alle mottakerne på rad og rekke (fornavn og forbokstaver, full e-post) uten avatarer eller bokser, med en rød slett-knapp per person (`revoke_luke_invitation`). Cachenavn `luke-shell-2026-12-02-link-members-v230`.
- v231: Alle bekreftelser bruker appens egen dialog i stedet for nettleserens «På … står det»-boks: `askConfirm` (`src/lib/confirm.ts`) med `ConfirmHost` i skallet. Gjelder fjerning av personer, samarbeidspartnere, invitasjoner og lenker, ny e-post for et kjøp, ulagrede innstillinger/endringer og lukking av en ulagret hilsen. Slett-handlinger har rød knapp. Cachenavn `luke-shell-2026-12-02-app-confirm-v231`.
- v232: «Vis alle» i Del kalenderen krasjet siden (useParticipants åpnet en ekstra sanntidskanal med samme navn som Personer-panelets, og Supabase kaster da en feil). Lista henter nå personene direkte med `get_luke_participants`, uten egen kanal. Cachenavn `luke-shell-2026-12-02-show-all-fix-v232`.
- v233: Ny delingsflyt. «Inviter samarbeidspartner» uten «· gratis». Pakkevalget er kompakt (rabattkodefeltet synes), gruppe har ikon med to personer. Velger man en pakke, åpnes betalingen med en gang (ingen «Fortsett til betaling»-knapp), med tettere avstander. Etter betaling: oppsummering (pakke, kalender, betalt/gratis), valg mellom e-post og lenke for både enkeltperson og gruppe. Enkeltperson-lenken er en engangslenke: bare én konto kan koble seg til (migrering `202612020002_person_link`, test `person_link.sql`); invitasjonslista viser «Engangslenke · brukt/ikke brukt». Mottakssiden: «Fortsett med Google» åpner Google-innloggingen direkte og kommer tilbake til `/receive?invite=…`, kalenderen legges til og åpnes, og avatarredigeringen kommer opp med en gang (`JoinAvatarHost`, `luke:join-avatar`). Innlogget bruker får kalenderen med en gang som før. Cachenavn `luke-shell-2026-12-02-share-flow-v233`.
- v234: Samlet deling. Hvert kjøp kan både deles som lenke og sendes på e-post (lenken lages første gang den kopieres). «Dine kjøp» viser «Engangslenke» (enkeltperson) eller «Lenke» (gruppe) med «Kopier lenke» og «Send e-post». Enkeltperson: den første som tar imot via lenke eller e-post får kalenderen; kjøpet forsvinner da fra «Dine kjøp» og personen står under «Invitasjoner». Fjernes personen, blir personen blokkert, og kjøpet kommer tilbake med ny lenke. Ny seksjon «Blokkerte kontoer» med «Angre» (`unblock_luke_account`). «Vis alle» viser bare personene fra akkurat den lenken. Rabattkode skrevet inn på pakkevalget gir delingen direkte ved valg av pakke. Begge pakkene viser «Velg». Røde slett-knapper og skillelinjer i Del-vinduet, tettere sendevindu. Migrering `202612020003_unified_share`, test `unified_share.sql`. Cachenavn `luke-shell-2026-12-02-unified-share-v234`.
- v235: «Dine kjøp» viser bare «Lenke · Gruppe» eller «Engangslenke · Enkeltperson», uten pris og rabattkode. Cachenavn `luke-shell-2026-12-02-share-title-v235`.
- v236: Enkeltperson-kjøpet i «Dine kjøp» heter bare «Engangslenke». Cachenavn `luke-shell-2026-12-02-share-title-v236`.
- v237: «Blokkerte kontoer» vises som enkle rader (navn, e-post, «Angre»), slik som «Vis alle», ikke i bokser. Cachenavn `luke-shell-2026-12-02-blocked-rows-v237`.
- v238: Mobil, «Dine kjøp»: bryteren for lenken står oppe til høyre ved tittelen, og «Kopier lenke» og «Send e-post» står på samme linje. Cachenavn `luke-shell-2026-12-02-share-mobile-v238`.
- v239: Hos mottakeren står «Konkurranseoversikt» øverst og «Kalenderoversikt» under. Cachenavn `luke-shell-2026-12-02-overview-order-v239`.
- Database 2. des. kveld: del eller stjel og stein, saks, papir trekker parene blant dem som var med da dagen startet (kl. 00.00); de som blir med senere, pares bare med hverandre og forskyver aldri trekningen (migrering `202612020004_stable_pairs`, test `stable_pairs.sql`). Dagens opprinnelige par kom tilbake.
- Database 2. des. kveld (2): en som kommer sent og står alene, får en tilfeldig deltaker som partner med en gang (enveis, den tilfeldige beholder sin egen partner). Migrering `202612020005_lone_partner`.
- v240: Selvoppdatering (`pwa.tsx`): appen laster seg inn på nytt når den hentes fram etter mer enn 10 minutter i bakgrunnen, eller når en ny versjon er tatt i bruk (ved neste retur til appen). Ser etter ny versjon ved retur og hvert 30. minutt. Aldri mens noen skriver i et felt, og ikke uten nett. Cachenavn `luke-shell-2026-12-02-self-refresh-v240`.
- v241: Færre kall mot serveren. Deltakerlista hentes hvert 75–105 s (før 30 s), endringsvarsler samles med 1,5–5,5 s tilfeldig forsinkelse og fokus henter bare hvis det er over 20 s siden sist. Lysstyrken (`luke_glass`) hentes bare ved retur, maks hvert 5. minutt (før hvert 30. s). Hilsener hvert 2–2,5 min, kalenderne hvert 75–105 s (midnatt og fokus som før), delingsvinduene og forhåndsvisningen hvert 45. s mens de er åpne. Konkurranser som venter på partner/resultat beholder 30 s mens de er åpne. Cachenavn `luke-shell-2026-12-02-lighter-polling-v241`.
- v242: Instruksene før start sier bare hvordan leken fungerer. Fjernet «Fordelingen kommer når …» (Velg et tall, Poengsamling), «Resultatet kommer så snart …» (Del eller stjel, Stein, saks, papir) og «Når alle har valgt eller dagen er over» (Enten eller). Ventemeldingene etter valget er som før. Cachenavn `luke-shell-2026-12-03-short-rules-v242`.
- v243: Enda kortere instrukser: fjernet «klarer du alle fem rundene …» (Prøv lykken, Følg koppen), «Blir det helt likt …» (Enten eller), «jo flere, jo flere poeng» (Treff nissen), «og du har bare ett forsøk» (Reaksjonstid) og «Du kan bare velge én gang» (Velg et tall, Poengsamling). Koppelek heter nå «Følg koppen». Cachenavn `luke-shell-2026-12-03-shorter-rules-v243`.
- v244: Hilsen tilbake og «Kommentar til besvarelsen»: knappene heter «Bilde» og «Spill inn» og står ved siden av hverandre; opptaket starter rett fra knappen (ingen egen «Lydhilsen»-boks, ingen «Velg lydfil» her). `AudioInput` har kompaktvalget `inline` med `before`. Gårsdagens lag: «Ditt lag» står under lagnavnet i de små lagkortene. Cachenavn `luke-shell-2026-12-03-media-buttons-v244`.
- v245: Quiz på tid (også setnings-/ordgåte): riktig svar gir minst 50 % av poengene (før 20 %), resten etter farten; rangeringen trekker aldri under 50 % (migrering `202612030001_quiz_floor`, poengene regnes om for alle dager). Merket i Personer-raden viser bare «1 ny» / «2 nye». Cachenavn `luke-shell-2026-12-03-quiz-floor-v245`.
- v246: Quiz på tid: poengene faller rett (lineært) med tiden over 2 × den tregeste riktige tiden (før en bue over 1,5 ×). Dagens quiz: 2,2 s 100, 3,0 s 93, 3,5 s 84, 3,9 s 76 (migrering `202612030002_quiz_linear`). Cachenavn `luke-shell-2026-12-03-quiz-linear-v246`.
- v247: Bilder i hilsener og «Kommentar til besvarelsen» lagres litt mindre (900 px, JPEG-kvalitet 0,70 mot 1200 px og 0,78), omtrent halv filstørrelse. Memory, puslespill, skrapelodd og bildeblokker er uendret (`compressImage(file, light)`). Data 3. des.: luke 1 i hovedkalenderen, quiz-svar som var urimelig raske etter nullstillingen (quiz 1 under 1,8 s, quiz 2 under 1,32 s, 9 svar) fikk medianen som tid (3,589 s / 2,64 s); opprinnelig tid ligger i `result.originalSeconds`. Cachenavn `luke-shell-2026-12-03-light-images-v247`.
- Database 3. des.: `luke_pair_overrides` lar eieren sette en annen partner for én deltaker i del eller stjel / stein, saks, papir (enveis). Brukt for Mina, luke 2, del eller stjel: partner Kaisa (stjal), så Mina fikk 0 i stedet for 30. Setningsgåten luke 1: også Henki og Mathilde (under 1,6 s) fikk medianen 2,64 s (migrering `202612030003_pair_override`).
- v248: Del eller stjel har et tredje valg, «Gjett stjel» (hvit knapp under Del og Stjel): stjeler motparten, får man en tredjedel av potten og motparten 0; deler motparten, får man 0 og motparten halvparten; to gjetninger gir 0. Knappen: «Velg å gjette stjel – 33 poeng» (migrering `202612030004_steal_guess`, test `steal_guess.sql`). Cachenavn `luke-shell-2026-12-03-steal-guess-v248`.
- v249: Stein, saks, papir har et knyttneve-ikon (`fist`) i stedet for saks, i luka og i redigeringen. Cachenavn `luke-shell-2026-12-03-fist-icon-v249`.
- v250: Del eller stjel: knappen heter «Gjett at motstander stjeler», og setningen om «Gjett stjel» er fjernet fra instruksen. Cachenavn `luke-shell-2026-12-03-guess-label-v250`.
- v251: Instruksen i del eller stjel: «Gjett at den andre stjeler: stjeler den andre, får du en tredjedel – ellers får du ingenting.» Cachenavn `luke-shell-2026-12-03-guess-rule-v251`.
- v252: Emojier i talebobla på pallen er litt mindre (24 px, mobil 20 px) med litt mer luft rundt. Cachenavn `luke-shell-2026-12-03-emoji-bubble-v252`.
- v253: Talebobla med emoji er i stedet høyere (mer luft over og under); emojistørrelse og bredde som før v252. Cachenavn `luke-shell-2026-12-03-tall-bubble-v253`.
- v254: Talebobla med emoji blir også bredere i takt med høyden, så den holder seg avlang. Cachenavn `luke-shell-2026-12-03-oval-bubble-v254`.
- v255: Emojien i talebobla er større på PC (34 px, før 27 px); mobil uendret (23 px). Cachenavn `luke-shell-2026-12-03-big-emoji-v255`.
- v256: Mørk modus (test, bare for martin.johnsen@outlook.com): «Utseende» under Konto med Lys / Mørk / Automatisk (følger enhetens innstilling), lagret på enheten (`luke:theme`). `src/lib/theme.ts`, `src/components/theme-settings.tsx` (`ThemeHost` i shell, `ThemeSettings` på kontosiden), oppstartsskript i `<head>` mot blink. Stilene: `src/app/dark-theme.css` genereres av `scripts/gen-dark-css.py` fra globals.css (lysstyrke snudd i OKLab, fargetone beholdt, tekst minst L 0,74, skygger beholdt, illustrasjoner/avatarer/scener urørt) – kjør skriptet på nytt etter endringer i globals.css. Håndjusteringer i `src/app/dark-tweaks.css` (grunnfarger, temafarger per kalendertema, toppkortet, bunnmenyen, logo `luke-lockup-v3-dark.svg`). Cachenavn `luke-shell-2026-12-03-dark-mode-v256`.
- v257: Mørk modus runde 2: glassflater blir et lyst slør (`--veil`), hele hvite flater `--surface`, rammer/skillelinjer minst L 0,42, lysere tekst og knapper (lyst glass med tydelig kant). I kalenderne settes `--veil`, `--surface`, `--bg`, `--paper` og `--line` fra temafargen, så en grønn kalender er tydelig grønn også i mørkt. Cachenavn `luke-shell-2026-12-03-dark-tone-v257`.
- v258: Mørk modus runde 3: ekte glass i knappene (farget gjennomsiktig fylling, glanslys i overkant, glansgradient, myk skygge), svake fargeglød i bakgrunnen (lilla i appen, temafarge i kalenderne), mer kontrast mellom bakgrunn/kort/rammer, hvitere tekst, lyst lag i overkant på kort. Cachenavn `luke-shell-2026-12-03-dark-glass-v258`.
- v259: Mørk modus runde 4: markeringsknapper (faner, filtre, valg) – den valgte har sterk temafarget fylling, lys kant og ring og hvit tekst; de andre har synlig ramme. Lukene (mottaker og redigering) har tydelig flate og ramme i temafargen. Glassflater og boksene inni lukene er mer synlige (slør minst 8 %). Lys/Mørk/Automatisk-valget viser bare det valgte som markert. Cachenavn `luke-shell-2026-12-03-dark-clear-v259`.
- v260: Mørk modus runde 5: nesten dekkende hvite flater (dialoger, paneler, a ≥ 0,6) blir mørk `--surface` med samme dekning i stedet for grått slør; skrivefelt uten egen bakgrunn (ingen boks i boks); fokus- og markeringsrammer og overskrifter i kalenderens temafarge; ingen boks bak figurene på pallen og ingen striper bak navnene i lagkortene; mørk tekst i den hvite talebobla; kalenderbildet klipper pynt ved kanten; sidemenyen og «tre prikker» som glass; litt lilla i glass og flater i appen. Cachenavn `luke-shell-2026-12-03-dark-fixes-v260`.
- v261: Svarnøkkelen følger fasiten: endrer eieren bare godkjente svar, riktige alternativer eller forklaring i et besvart spørsmål, flytter triggeren `luke_rekey_answers` svarene til den nye nøkkelen og retter dem på nytt (migrering `202612030005_rekey_answers.sql`; dag 3 i hovedkalenderen ble rettet for hånd, 25 svar). Eieren ser del eller stjel, stein, saks, papir og enten eller løpende i «Svar dag for dag», regnet som om dagen var over nå (`get_luke_owner_live`, migrering `202612030006_owner_live.sql`), og ingen «foreløpig»-merknad der. Søkefelt og sortering (Navn A–Å / Sist endret) under kategoriboksene i «Personer» (sist endret = siste hilsen) og i hver dag i «Svar dag for dag» (sist endret = siste innsending den dagen), komponent `list-tools.tsx`. Cachenavn `luke-shell-2026-12-03-search-live-v261`.
- v262: Søkefeltet i personlistene: skrivefeltet arver ikke dialogens polstring og bakgrunn (samme høyde som sorteringen). Cachenavn `luke-shell-2026-12-03-search-fit-v262`.
- v263: «Gårsdagens resultater» viser øverst (over lagkampen) hva alle valgte i velg et tall, poengsamling, enten eller, del eller stjel og stein, saks, papir, med poengene og egen rad markert (`get_luke_day_choices`, migrering `202612030007_day_choices.sql`; mottakere bare for dager som er over, eieren også i forhåndsvisningen når det finnes ekte svar). Eieren ser fordelingen i velg et tall og poengsamling i «Svar dag for dag» løpende. Cachenavn `luke-shell-2026-12-03-day-choices-v263`.
- v264: «Gårsdagens resultater» viser bare velg et tall, poengsamling og enten eller (ikke del eller stjel eller stein, saks, papir; `get_luke_day_choices` returnerer dem fortsatt, men de vises ikke). Cachenavn `luke-shell-2026-12-03-choices-trim-v264`.
- v265: Ingen tom seksjon i «Gårsdagens resultater» når dagen ikke hadde velg et tall, poengsamling eller enten eller. Cachenavn `luke-shell-2026-12-03-choices-empty-v265`.
- v266: «Svar dag for dag»: personene (søk, sortering, personbokser og svarene) står øverst, lagkampen under. Cachenavn `luke-shell-2026-12-03-teams-below-v266`.
- v267: Poengsamling i smale flater (container query på `.collect-boxes` under 420 px): antallet og «valgte» på hver sin linje, mindre tall, mindre luft; eierens svarboks har mindre polstring på mobil. Cachenavn `luke-shell-2026-12-03-collect-narrow-v267`.
- v268: Forhåndsvisningen av «Gårsdagens resultater» viser eksempelsvar (Eksempel A–E og eget testsvar) i velg et tall, poengsamling og enten eller når kalenderen ikke har ekte svar den dagen. Cachenavn `luke-shell-2026-12-03-choices-example-v268`.
- v269: «Gårsdagens resultater» viser velg et tall, poengsamling og enten eller som de samme boksene som i luka (readOnly med `result`): fordelingen av alles valg, eget valg markert og grønt/rødt etter utfallet, uten poeng og uten navneliste. Cachenavn `luke-shell-2026-12-03-choices-boxes-v269`.
- v270: Mørk modus: knapper og kort uten farge er svart glass med lys tekst (som filterknappene) i stedet for grå (`--veil` er nå et svakt hvitt slør, lukene bruker `--door-veil`), tydeligere tekst (lysere `--muted`, tekstgulv 0.8 i gen-dark-css.py), låste valgbokser uten nedtoning. Kalenderbildet klipper all pynt til bildeflaten (`sceneFrame` rundt hele scenen), så melkeveien og annen pynt ikke synes utenfor bildet. Cachenavn `luke-shell-2026-12-03-dark-black-v270`.
- v271: Velg et tall, poengsamling og enten eller stenges når dagen er over (migrasjon `202612040001_closed_choices.sql`, kjørt i produksjon): trigger på `luke_entries` avviser sene valg, `luke_score_rows` gir ferdig med 0 poeng for tall/poengsamling uten valg, `luke_entry_state` har `closed` og viser fordelingen også til dem som ikke valgte. I luka står «Dagen er over. Du valgte ikke.» med 0 poeng. Del eller stjel og stein, saks, papir kan fortsatt gjøres senere. Cachenavn `luke-shell-2026-12-04-closed-choices-v271`.
- v272: Lagkamp: den som har gjort minst én av dagens konkurranser i tide, teller med egne poeng (fra det som ble gjort i tide) og får premien; bare den som ikke gjorde noe, teller som lagets snitt. Snittet regnes av alle som gjorde noe. Migrasjon `202612040002_team_partial.sql` (kjørt i produksjon). Cachenavn `luke-shell-2026-12-04-team-partial-v272`.
- v273: Mørk modus: gen-dark-css.py gjentar kalenderregler (`.calendar-palette`/`.theme-`) som bruker variabler, så kalenderfargen ikke overstyres av faste lilla farger (fremdriftsstrek, tekster m.m.). Handlingsknapp og valgt fane følger glidebryteren (`--glass-action-fill`/`--glass-choice-fill`) også i mørk modus og skiller seg litt (valgt fane blekere). Kort og bokser litt lysere (`--veil` 65 %, lysere `--surface`), vanlige knapper forblir svarte. «Én person / Flere» uten ring. Lys modus: valgt Utseende-knapp vises. Cachenavn `luke-shell-2026-12-04-dark-theme-colors-v273`.
- v274: Mørk modus: quizvalg, bokstavene i svaralternativene, snøbryteren og teksten over lukene følger kalenderfargen. Cachenavn `luke-shell-2026-12-04-dark-theme-colors-v274`.
- v275: Mørk modus for alle brukere. Standard er «Automatisk» (følger enhetens lys/mørk). Valget lagres på kontoen (`luke_theme_settings` + RPC `luke_theme`, migrasjon `202612040003_theme_settings.sql`, kjørt i produksjon) og følger brukeren mellom enheter (realtime + ved fokus); kopien i `luke:theme` brukes av oppstartsskriptet mot blink. Testkonto-sperren (`THEME_TESTERS`) er fjernet. Tydeligere kalendere i mørk modus: egne lyse temafarger og mørke flater for alle 15 temaer i dark-tweaks.css, sterkere kanter, lysere kort og luker, tekst og hjelpetekst tonet med temafargen. Søkefeltene uten egen flate inne i feltet, ingen uskarphet bak knapper i mørk modus (ga en strek). Cachenavn `luke-shell-2026-12-04-dark-for-all-v275`.
- v276: «Svar dag for dag» (eier): del eller stjel og stein, saks, papir viser alltid den faste partneren mens dagen pågår; har partneren ikke valgt, står «Mot X, som ikke har valgt ennå» uten poeng. Før ble reservepartneren (`final_partner`, brukes bare når dagen er over og partneren ikke valgte) vist som partner, så det så ut som parene ble byttet. Migrasjon `202612040004_owner_live_partner.sql` (kjørt i produksjon). Parene selv var hele tiden uendret. Cachenavn `luke-shell-2026-12-04-owner-partner-v276`.
- v277: Tidsquiz: når tiden går ut, sendes det som er skrevet (skrivespørsmål) eller valgt (avkrysning) inn automatisk og rettes som vanlig, uten fartsbonus. Før gikk et svar som ikke rakk å bli sendt, tapt (luke 3: fire startet uten at noe kom inn). Kun klient (`QuestionPlayer` `timeUp`); tjeneren godtar telefonens tid innen grensen. Cachenavn `luke-shell-2026-12-04-timeup-send-v277`.
- v278: Mørk modus: glass (glanslys, innfelt lys, skygge) bare på handlingsknapper og det som er valgt. Vanlige knapper, ikke valgte faner/valg og valgboksene (velg et tall, poengsamling, enten eller, quizalternativer) er flate som tallboksene i oversikten. Ikke valgte punkter i sidemenyen er bare tekst, som i lys modus. «X nye» ved Personer har mørk tekst på lys merkelapp. Kun `dark-tweaks.css`. Cachenavn `luke-shell-2026-12-04-flat-neutral-v278`.
- v279: Mørk modus: ingen `backdrop-filter` på luker, kort, knapper og tallbokser (ga blinkende grå stripe øverst i den første lukeraden i Chrome). «X nye» ved Personer: mørk tekst med `!important` (den genererte regelen hadde `!important`). Cachenavn `luke-shell-2026-12-04-no-blur-v279`.
- v280: Tre prikker på kalenderkortene (`.card-menu > summary`): nøytral hvit ramme i stedet for lilla `--control-edge`. Cachenavn `luke-shell-2026-12-04-card-menu-v280`.
- v281: Mørk modus: «Én person / Flere» er matt som i lys modus (ingen glans; valgt del er en svak lysere flate). Martin kaller knapper og bokser uten glasseffekt «matt». Cachenavn `luke-shell-2026-12-04-matt-toggle-v281`.
- v282: Mørk modus: «Opprett kalender» i toppkortet på Mine kalendere har hvit tekst på litt mørkere lilla glass. Cachenavn `luke-shell-2026-12-04-hero-white-v282`.
- v283: Regelen er nå: alt man kan trykke på, er glass i både lys og mørk modus (også kryss, søppelbøtte, «Gi hilsen», «Start på nytt», «Til redigering», ikke valgte faner). Matt er bare det som ikke kan trykkes: låste valgbokser (f.eks. «Gårsdagens resultater») og låste quizalternativer. Erstatter den brede matt-regelen fra v278. «Én person / Flere»: valgt del er glass (`--choice-fill` + glans + skygge) i begge moduser. Bekreftelser (`askConfirm`) spurt inne i en kalender legges i kalenderens `.calendar-palette` (portal), så de får kalenderens farge i stedet for appens lilla. Cachenavn `luke-shell-2026-12-04-glass-clickable-v283`.
- v284: Glass/matt likt i lys og mørk: knapper som gjør noe (kryss, søppelbøtte, «Se hilsen», «Til redigering», «Start på nytt», vanlige knapper) er glass i begge moduser (lys: svak temafarget flate, glanslys og skygge). Valg som ikke er valgt (faner, filtre, navn, datoer i `.filter-tabs` m.fl.) er matte i begge; bare det valgte er glass. Tre prikker på kalenderkortene: ingen ring (gjennomsiktig kant). Hilsener som var nye da de ble åpnet, får samme markering (`.participant-greeting-body.is-new`) mens de vises. Cachenavn `luke-shell-2026-12-04-glass-matt-v284`.
- v285: Ett felles glass/matt-system nederst i `dark-tweaks.css` (gjelder lys og mørk): variabler `--g-fill/--g-edge/--g-shadow` (glass) og `--m-fill/--m-edge` (matt). Knapper som gjør noe = glass (lys: mer gjennomsiktig, temafarget flate, så glasset synes). Valg (faner, filtre, avatarer, svaralternativer, temavalg …) = matt når ikke valgt, glass med 1 px ramme når valgt (fjernet den ekstra ringen som gjorde valgt for tykk). Knapperegelen bruker `:where` (lav spesifisitet), så valgreglene alltid vinner. Cachenavn `luke-shell-2026-12-04-glass-system-v285`.
- v286: «Start på nytt» i forhåndsvisningen er glass (`.preview-options` er ikke en valggruppe). Dagradene i konkurranseoversikten (`.group-quiz-day-toggle`) er glass, siden de kan trykkes. Cachenavn `luke-shell-2026-12-04-glass-system-v286`.
- v287: Personrutene i konkurranseoversikten («Flere», `.owner-day-people > button`), «Én person / Gruppe» i deling (`.sharing-kind`) og memory-valgene i redigeringen følger valgregelen: valgt = glass, ikke valgt = matt. Cachenavn `luke-shell-2026-12-04-glass-people-v287`.
- v288: Lys modus: knappene som gjør noe har tydeligere glass (mer temafarget, halvgjennomsiktig flate, hvitt glanslys og skygge). Glass også på datoknappene i Kalenderoversikt (`.collection-item header > button`), «Fjern» og flytt-håndtaket i lukeredigeringen, og menyvalgene bak tre prikker. Mørk modus: kommentarlappene er lysere med mørk skygge (ikke glød) og hvit tekst; tydeligere grønt/rødt på riktig/feil; lukene har mer farge og svak glans. Cachenavn `luke-shell-2026-12-04-glass-notes-v288`.
- v289: Mørk modus, redigeringen: luker som ikke er fylt ut er matte og dempet (svak flate, stiplet ramme, dempet tall), som i lys modus. Bare utfylte luker har farge og glans. Cachenavn `luke-shell-2026-12-04-empty-doors-v289`.
- v290: Mørk modus: brytere har lys knott, lysere spor og tydelig ramme; på er lilla (#a283bb) eller kalenderfargen. Cachenavn `luke-shell-2026-12-04-switches-v290`.
- v291: Lys modus: glassknappene er gjennomsiktige i stedet for grå/fargede (fylling 26 % hvit med svak tone, skarp lys kant `inset 0 0 0 1px`, indre glød, myk skygge), som macOS-kontroller. Mørk modus uendret. Cachenavn `luke-shell-2026-12-04-clear-glass-v291`.
- v292: Lys modus: glassknappene enda lysere, klar hvit flate (`--g-fill: #ffffffbf`) som er lysere enn kortet bak, uten fargetone. Cachenavn `luke-shell-2026-12-04-clear-glass-v292`.
- v293: Profilbildet oppe til høyre (`.topbar .avatar`) følger glassknappene (samme kant og skygge); den hvite ringen i mørk modus er borte. Cachenavn `luke-shell-2026-12-04-avatar-ring-v293`.
- v294: Lys modus tilbake til det opprinnelige: knappene som gjør noe bruker igjen sitt eget glass fra `globals.css` (glassregelen med `--g-fill/--g-edge` gjelder nå bare mørk modus). Valgt i lys bruker `--control-shadow`. Mørk modus uendret. Cachenavn `luke-shell-2026-12-04-light-original-v294`.
- v295: Lys modus: samme knapper som i mørk er glass (også «Se hilsen», datoknappene, dagradene, profilbildet, flytt-håndtaket, menyvalg), men med det opprinnelige lyse glasset (`--neutral-fill` + `--control-sheen` + `--glass-shadow` + uskarphet). Hvilke knapper som er glass/matt er likt i begge moduser. Cachenavn `luke-shell-2026-12-04-light-original-v295`.
- v296: Mørk modus: utfylte luker i redigeringen litt mørkere (door-veil 11 %), nærmere knappene. Cachenavn `luke-shell-2026-12-04-darker-doors-v296`.
- v297: Mørk modus: hilsenene under Personer har nøytral mørk flate (#ffffff0b) i stedet for lilla `--surface`, som de hvite boksene i lys modus. Cachenavn `luke-shell-2026-12-04-greeting-bodies-v297`.
- v298: Lys modus: knappene som gjør noe er litt mer glass oppå det opprinnelige (lys innerkant, svak bunnkant, litt tydeligere skygge og kant i temafargen). Cachenavn `luke-shell-2026-12-04-more-glass-v298`.
- v299: Mørk modus: lukene hos mottakeren er nesten som vanlige bokser (door-veil 7 %, åpnet 13 %, ingen glansgradient, bare svakt lys i overkant og svakere kant). Cachenavn `luke-shell-2026-12-04-calm-doors-v299`.
- v300: Lys modus: tilbake fra v298 (ekstra kant og skygge fjernet); knappene som gjør noe har det opprinnelige glasset med en smule mørkere flate (`--neutral-fill` blandet med 5 % #5a4469). Cachenavn `luke-shell-2026-12-04-light-tint-v300`.
- v301: Lys modus: de brede knappene (Konkurranseoversikt, Personer, dagradene) har igjen ingen `backdrop-filter`; glassregelen fra v295 la den på og ga en mørk stripe i knappen. Cachenavn `luke-shell-2026-12-04-wide-noblur-v301`.
- v302: Konkurranse- og kalenderoversikt-kortene (`.recipient-quiz-card`) blinket ved peker over: uten `backdrop-filter`, myk overgang, og hover er bare litt lysere (mørk modus hoppet før til en mørk `--surface`-flate). Cachenavn `luke-shell-2026-12-04-card-hover-v302`.
- v303: Brede knapper (Konkurranseoversikt, Personer, dagradene): glansen er en jevn gradient ovenfra (180°) i stedet for `--control-sheen` (165°), som på så brede knapper ga en mørk flekk nede til venstre. Cachenavn `luke-shell-2026-12-04-wide-sheen-v303`.
- v304: Mørk modus, konkurranser: «Del», «Gjett at motstander stjeler», «Stikk av» og «Start første runde/Spill videre» følger kalenderfargen (før gull, fordi den genererte mørke regelen satte gull `--tone` med høyere spesifisitet); «Stjel» er tydelig rød; poengstigen i Følg koppen bruker kalenderfargen. Slette-/fjernknapper (`.block-remove`, `.participant-remove`, `.invitation-remove`, `.member-remove`) har alltid en svak rød tone og sterkere ved peker over, i lys og mørk; søppelbøttene i Del-vinduet har fått klassen `invitation-remove`. Cachenavn `luke-shell-2026-12-04-tones-v304`.
- v305: «Svar dag for dag»: dagradene (`.group-quiz-day-toggle`) har igjen ingen egen flate inni dagkortet (glassregelen ga en rute inni kortet). Cachenavn `luke-shell-2026-12-04-day-rows-v305`.
- v306: Den jevne glansen ovenfra på Konkurranseoversikt/Personer (v303) gjelder bare lys modus; i mørk modus har de igjen samme glans som de andre knappene. Cachenavn `luke-shell-2026-12-04-wide-dark-v306`.
- v307: Mørk modus: valgte faner har tydeligere farge (`--choice-fill` med 86 % aksentfarge og 1,35 x dekning). Konkurranser: valgbokser (velg et tall, poengsamling, enten eller, stein saks papir, finn forskjellen, quizalternativer, poengstigen) har tydelig ramme i kalenderfargen; baksiden av memory- og lykkekort er mørkere (var nesten hvite fordi kalenderfargen er lys i mørk modus). Følg koppen-knappene har litt mer glass i lys modus. Cachenavn `luke-shell-2026-12-04-games-v307`.
- v308: Prøv lykken: runde 2 har også 8 kort med 1 rødt (7 av 8), deretter 3 av 4, 2 av 4, 1 av 4 (`LUCK_GOLD` og migrasjon `202612040005_luck_second_round.sql`, kjørt og bekreftet i produksjon). Mørk modus: animasjoner og effekter (åpningseffekter, feiring, gnister, lykkekortenes forside, whack-gnister m.m.) beholder fargene fra lys modus (lagt til i `SKIP_SELECTOR` i `gen-dark-css.py`). Quizalternativer og bokstavboksene A–D, ordene i setningsgåten og reaksjonsbrettet har tydeligere ramme i mørk modus. «Start første runde»/«Spill videre» er handlingsknapper (glass i handlingsfargen) og «Stikk av» glass, lys og mørk. Røde knapper («Forkast endringer») har glass og lesbar tekst. Cachenavn `luke-shell-2026-12-04-games2-v308`.
- v309: Følg koppen/Prøv lykken-knappene har tydelig glass (glans ovenfra, lys kant, skygge) i lys og mørk. Mørk modus: quizsvarene har lysere flate, tydeligere ramme og hvit tekst. Cachenavn `luke-shell-2026-12-04-games3-v309`.
- v310: Mørk modus lysere og tydeligere overalt (Martins ønske: svart bakgrunn tåler lysere elementer): generatoren gir lysere flater (hvit -> L 0,265), rammer minst L 0,53 og tekst minst L 0,84; lysere `--surface`, `--paper`, `--line`, `--muted`, `--veil`, glass- og mattflater, også inne i kalenderne. Utfylte luker i redigeringen uten glansgradient (bare svakt lys i overkant), som lukene i kalenderen. Cachenavn `luke-shell-2026-12-04-brighter-dark-v310`.
- v311: Mørk modus: bakgrunnsgløden halvert og bakgrunnen/dialogflaten inne i kalenderne mindre farget (`--bg` 28 % temafarge, `--surface` 34 %, `--paper` 8 %); i stedet lysere bokser (generatorens glassbokser `max(13, a*40)` %), rammer (min. L 0,6), tekst (min. L 0,88), `--muted`, `--line`, glass- og mattflater. Cachenavn `luke-shell-2026-12-04-brighter-boxes-v311`.
- v312: Mørk modus enda tydeligere: glassbokser `max(18, a*55)` %, flip-grunnlag L 0,30, rammer min. L 0,66, tekst min. L 0,92; lysere `--muted`, `--line`, glass-/mattflater og kanter (også i kalenderne). Bakgrunnen uendret. Cachenavn `luke-shell-2026-12-04-brighter-boxes-v312`.
- v313: Mørk modus lagt om etter Martins grunnregel: hvitt i lys modus blir nesten svart (ikke grått eller farget), og bokser inni bokser blir ikke gråere for hvert lag men skilles med rammer som i lys modus. Generator: gjennomsiktig hvitt -> mørk `--surface` (ikke lyst slør), hvit -> L 0,17, nesten-hvitt nøytralt, rammer min. L 0,5, tekst min. L 0,9. Flater nesten svarte og nesten nøytrale også i kalenderne (`--surface` 16 % temafarge); rammer (`--line`) i kalenderfargen; glass- og mattknapper dempet igjen; bakgrunnsgløden svak; sidepanelet mørkt; pallen og lagplassene med gull/sølv/bronse som i lys modus; lagnavnene i lysere lagfarger; lukene og oversiktskortene hos mottakeren med tydelig ramme i kalenderfargen. Cachenavn `luke-shell-2026-12-04-black-base-v313`.
- v314: Mørk modus: vinduer inne i kalenderne nesten nøytralt svarte (`--surface` 6 % temafarge). Luke-åpningen hadde lys blits fordi `.door-transition` ble hoppet over av generatoren: nå mørk bakgrunn og dempet lys. Lys modus: «Bilde» og «Spill inn» på kommentarlappen i redigeringen er tydelige. Cachenavn `luke-shell-2026-12-04-black-base-v314`.
- v315: Mørk modus: vinduer og flater i kalenderne helt svarte (`--surface` #151417), bakgrunnen nesten uten kalenderfarge og uten glød; bare en svak undertone av kalenderfargen øverst i vinduene (`.dialog-header`), i lukene hos mottakeren og i lukene i redigeringen (som i lys modus). Glassknappene mer dempet (mindre grå), også de brede. Pallen med tydeligere gull/sølv/bronse. Cachenavn `luke-shell-2026-12-04-black-base-v315`.
- v316: Mørk modus: vinduene er ugjennomsiktig svarte (`--surface`), så kalenderfargen bak ikke skinner gjennom; overskriftsfeltet øverst har en svak tone av kalenderfargen (appens lilla utenfor kalenderne), som i lys modus. Valgt del av «Én person / Flere» har en tone av kalenderfargen. Cachenavn `luke-shell-2026-12-04-black-base-v316`.
- v317: Mørk modus uten rammer, som Instagram: bokser og knapper skiller seg ut med en litt lysere flate, ikke en strek rundt. Generatoren gjør hele rammer i nøytral linjefarge (`border`/`border-color` med `--line`, `--glass-border` eller lys nøytral farge) om til `var(--box-edge)` (nesten usynlig); skillelinjer på én side og fargede markeringer beholdes. Halvgjennomsiktige hvite bokser blir `var(--lift)` (fast, litt lysere), dekkende paneler `--surface`. Mørkegrå i stedet for nesten svart: `--bg` #151418, `--surface` #1f1e23, `--lift` #2a292f (svak kalenderfarge i kalenderne). Lukene uten ramme, med flate i svak kalenderfarge. Cachenavn `luke-shell-2026-12-04-no-outlines-v317`.
- v318: Finjustering av mørk modus. «Start første runde» og «Spill videre» i Følg koppen / Prøv lykken er ekte `button primary`/`button secondary`. Åpnede luker hos mottakeren har mer kalenderfarge, oversiktskortene litt glass. Lagfargen øverst på lagkortene og medaljerammene i tabellen er tilbake (den genererte `--box-edge`-regelen overstyrte dem). Pallen har fargede trinn uten lys ramme. Valgte faner og handlingsknapper har litt mer farge; nøytrale glassknapper har svakere glanslys (`--g-sheen`) og fylling. Skrivefelt, nedtrekk og søkefelt har tydelig ramme, «Din avatar» likeså. Koppene er mørkere. Døråpningen er mørk (bakgrunn `--bg`, dempede dører og innside). Snøprikkene på mottakersiden er skjult i mørk modus. Cachenavn `luke-shell-2026-12-04-dark-polish-v318`.
- v319: Mørk modus litt lysere: `--bg` #1c1b20, `--paper` #222127, `--surface` #27262c, `--lift` #33323a (svak kalenderfarge i kalenderne). Avstanden mellom nivåene er litt større. Lagkortene, hilsnene, valgkortene og låste valg bruker `--lift`, så de skiller seg fra kortet eller vinduet de ligger i. Lukene følger den lysere grunnfargen. Cachenavn `luke-shell-2026-12-04-dark-levels-v319`.
- v320: Pallen i lys modus ligner mørk modus: metallisk gull, sølv og bronse med en myk gradient og glanslys øverst, uten strek rundt. Tekst og medaljetall i en mørk tone av metallet. Cachenavn `luke-shell-2026-12-04-podium-metal-v320`.
- v321: Grunnfargen i mørk modus er tilbake til v318 (`--bg` #151418, `--surface` #1f1e23, `--lift` #2a292f); bokser inni kort bruker fortsatt `--lift`. Generatoren gjør lyse pastellbobler (selektorer med count, pill, badge, chip, tag, bubble, dot) om til en synlig farget boble i stedet for nesten svart, så tallboblene i filtrene og «24 av 24 klare» synes. Pillene i kalenderne har en tydelig tone av kalenderfargen. Glidebryterknotten er lys i mørk modus. Søkefeltene har litt svakere ramme (#ffffff1c), og matte valg er litt lysere (`--m-fill` #ffffff10). Medaljefargene (tabell, lag, gårsdagens resultater) er de samme metallfargene som pallen, i begge modusene. Bildet i forsideboksen på mobil klippes med `clip-path` og myk avrunding (Safari ignorerte avrundingen). Cachenavn `luke-shell-2026-12-04-badges-medals-v321`.
- v322: Bildet i forsideboksen på mobil har samme slags hjørne som på PC: et rundt hjørne (44 px) øverst til venstre i stedet for en ellipse. Cachenavn `luke-shell-2026-12-04-hero-corner-v322`.
- v323: Utmerkelsene i mørk modus: kortene under «Alle utmerkelser» har en varm, gyllen flate uten lys ramme (som i lys modus), og merkene ved navnene i ledertavla er en tydelig gyllen boble. Cachenavn `luke-shell-2026-12-04-awards-v323`.
- v324: Poengboksene på lagkortene (+15 p osv.) er litt lysere enn kortet i mørk modus, ikke mørkere. Cachenavn `luke-shell-2026-12-04-team-prize-v324`.
- v325: Alternativene i «Riktig rekkefølge» i redigeringen er matte skrivefelt (uten glanslys og skygge) i begge modusene, med samme ramme som de andre feltene i mørk modus. Pil-, kryss- og dra-knappene er fortsatt glass. Cachenavn `luke-shell-2026-12-04-order-edit-v325`.
- v326: Markert tekst i mørk modus har en tydelig lilla markering (som i lys modus) i stedet for en nesten svart. Cachenavn `luke-shell-2026-12-04-selection-v326`.
- v327: Quiz på tid: når bare ett svar kan velges, sendes svaret inn med en gang man trykker på et alternativ (`instant` på `QuestionPlayer` fra `TimedSection`). Ingen «Send svar»-knapp og ingen avkrysning først. Spørsmål med flere riktige svar og skrivespørsmål har fortsatt «Send svar». Cachenavn `luke-shell-2026-12-04-timed-one-tap-v327`.
- v328: Setningsgåte og ordgåte godkjennes først når brikken er sluppet (ikke mens man drar den over riktig plass), og har ingen «Send svar»-knapp. Knappen vises bare hvis svaret ikke kan sjekkes automatisk (mangler fingeravtrykk) eller innsendingen feilet. «Riktig rekkefølge» (delpoeng) har fortsatt «Send svar». «Tillat hilsener»: bare selve bryteren skrur av og på; teksten ved siden av gjør ingenting. Cachenavn `luke-shell-2026-12-04-drop-to-solve-v328`.
- v329: Tallboblene i mørk modus (filtrene, «Legg til ting», menyen) har tydelig lilla/kalenderfarge (`--control-accent` 62 %) med hvit tekst. Cachenavn `luke-shell-2026-12-04-count-bubbles-v329`.
- v330: Dagens utfordring. Mottakeren kan spille inn lyd (også i forhåndsvisningen, der lyden ikke lastes opp: `AudioInput` med `local`). I konkurranseoversikten vurderer eieren innsendingene i en lukket liste (som i luke-redigeringen) med søk og sortering: «Rangering» (lista er plasseringen; dra eller pil opp/ned; `order_luke_entries` lagrer hele rekkefølgen) eller «Gi poeng» (ingen plassering). Egne poeng (0 til maks, `score_luke_entry`) går foran plasseringen. Ny fordeling for plassering: maks for 1. plass, 10 % for sist, større sprang i toppen (`challengeRankPoints`, samme i SQL). Innsendinger eieren ikke har åpnet, er merket «Ny» (`owner_seen`, `see_luke_entries`), og antallet vises på «Konkurranseoversikt» og på dagen i «Svar dag for dag». Migrering `202612050001_challenge_points.sql` er kjørt og kontrollert i produksjon. Cachenavn `luke-shell-2026-12-05-challenge-points-v330`.
- v331: Utfordringslista: «Ny» og poengboblen tydelige i mørk modus, kortene på `--lift`, ingen tom poengboble, pila peker ned når kortet er åpent. Cachenavn `luke-shell-2026-12-05-challenge-polish-v331`.
- v332: Hvem som valgte hva i «Velg et tall», «Poengsamling» og «Enten eller»: trykk på et tall, en boks eller et alternativ for å se en enkel liste med navn og tidspunkt. Eieren ser det hele tiden (svar dag for dag), mottakerne i gårsdagens resultater og i luka når dagen er over (`get_luke_day_choices`, hentet én gang per luke). `pickers` i `EntryState`. Migrering `202612050002_choice_times.sql` (tidspunktet `at` i radene) er kjørt og kontrollert i produksjon. Cachenavn `luke-shell-2026-12-05-who-picked-v332`.
- v333: Utfordringslista i konkurranseoversikten har to deler: øverst (over en strek) det som ikke er vurdert ennå, sortert etter tid. Nye innsendinger har lilla ramme, og hver innsending står i egen boks. Under streken: plasseringen («Rangering»), eller de som har fått poeng, sortert etter poeng («Gi poeng»). Ved rangering legges en innsending nederst i plasseringen når den åpnes første gang. Tilbake til rangering fra «Gi poeng» rangeres de etter poengene. Gårsdagens resultater har boksen «Gårsdagens utfordring» øverst: topp 5 etter poengene fra avsenderen, med medaljefarger og «+poeng», og deg selv under hvis du er lenger ned. Innholdet i innsendingene vises ikke. Cachenavn `luke-shell-2026-12-05-challenge-board-v333`.
- v334: En innsending som er rangert eller har fått poeng, regnes som sett (ingen ramme, teller ikke som ny), også om den ikke er åpnet. Cachenavn `luke-shell-2026-12-05-ranked-is-seen-v334`.
- v335: Ny hilsen i mørk modus har lilla ramme rundt personkortet og knappen, som i lys modus (den genererte rammeregelen tok den, fordi rammen er blandet med `--line`). Cachenavn `luke-shell-2026-12-05-new-greeting-dark-v335`.
- v336: Skrapelodd i mørk modus: belegget tegnes på mørk grunn med kalenderfargen over, svakere glans og lys «Skrap her» (før ble det nesten hvitt). Cachenavn `luke-shell-2026-12-05-scratch-dark-v336`.
- v337: Lydfil og videolenke. «Kommentar til besvarelsen», «Hilsen tilbake» og «Dagens utfordring» har både «Spill inn» og «Lydfil» (`AudioInput` inline viser nå også filvalg), og «Video» for en YouTube-lenke (`video-link.tsx`). Mottakeren ser videoen som i luka (`VideoBlock`). Kommentarens video (`explanationVideo`) holdes skjult til mottakeren har svart, er med i svaret fra `submit_luke_answer` og i tidsquizens kommentarer, og endrer ikke svarnøkkelen. Hilsener har kolonnen `video` (`save_luke_greeting` med `p_video`, også prøvehilsener). Utfordringen godtar `video` i innsendingen. Migrering `202612050003_comment_video.sql` er kjørt og kontrollert i produksjon. Utfordringslista: en innsending lukkes når den flyttes ned under streken (rangering: når du lukker den etter å ha sett på den; gi poeng: når poengene lagres), og «Gi poeng» sorteres etter poeng som standard (like poeng får samme plass). Cachenavn `luke-shell-2026-12-05-video-links-v337`.
- v338: Mørk modus: valgt svar i konkurransene (tall, bokser, enten eller, stein-saks-papir, quizalternativ) er flatt som i lys modus, med 2 px ramme i kalenderfargen og svak farget flate, uten glans og skygge. Ordbrikkene og alternativene man drar (setningsgåte, ordgåte, rekkefølge) er flate. Cachenavn `luke-shell-2026-12-05-flat-picks-v338`.
- v339: Utfordringen: «Bilde», «Video», «Spill inn» og «Lydfil» står på én rad med vanlig knappestørrelse (som i kommentaren og hilsenen), i stedet for en kjempestor videoknapp. Cachenavn `luke-shell-2026-12-05-challenge-buttons-v339`.
- v340: Varsler: nye innsendinger til utfordringen vises med pokal og antall på kalenderkortet på forsiden (ny RPC `get_luke_unseen_entries`, migrering 202612050004_six_teams). Trykk på merket (forsiden eller «N nye» på «Konkurranseoversikt») åpner oversikten på dagen og ruller til den nyeste nye innsendingen (markeres, åpnes ikke; lenke `#utfordring-dag-person`). Hilsenmerket på forsiden og «N nye» på «Personer» går til kortet med den nyeste nye hilsenen (`#hilsen-person`). Lagkamp kan ha 6 lag (Pepperkakene, Englene): 3 × 2 på PC, 2 × 3 på mobil; i «Gårsdagens resultater» 3 × 2 overalt, og de små lagboksene viser premiepoengene under navnet (foran «Ditt lag»). Memory: 5 × 4 og 5 × 6 (5 × 6 smalere, samme plass). Treff nissen: 6 × 6 med litt større figurer; figurene er lenger oppe jo flere gaver (+10 % per rad over 3); alvene fordeles i tilfeldig tette biter gjennom hele spillet (aldri over tre på rad, de tre første er nisser). Følg koppen: siste runde 0,17 s per bytte (var 0,155). Puslespill: bildet vises helt, bitene glir til stokkede plasser, og tiden starter etterpå; instruksen står over brettet og «Hold for å se bildet» er en stor knapp under. Cachen `luke-shell-2026-12-05-notices-six-teams-v340`.
- v341: Utfordringen: mottakerne ser ikke poengene, plasseringen eller om avsenderen har gitt poeng før dagen er over (migrering 202612050005_hide_challenge_scores). `luke_score_rows` gir 0 poeng og «foreløpig» for utfordringen til andre enn eieren/medhjelpere før dagen er over; `luke_scores_cached` regner ut ferskt for eieren og lagrer bare mottakerversjonen i den felles mellomlagringen; `get_luke_participants` og `luke_entry_state` skjuler `rank` og `scored`. Mottakeren ser «… vurderer innsendingene. Poengene vises når dagen er over.» Cachen `luke-shell-2026-12-05-hidden-challenge-v341`.
- v342: Treff nissen 5 × 5 og 6 × 6: figurene litt mindre (6 × 6: 62 % av gaven, 5 × 5: 58 %) og vinduet ikke lenger forhøyet, så lua ikke forsvinner bak gaven over. Cachen `luke-shell-2026-12-05-whack-figures-v342`.
- v343: Puslespill: mens bitene stokkes vises klokka (full tid), streken, instruksen og «Hold for å se bildet» akkurat som når spillet er i gang, så ingenting flytter seg når tiden starter. Cachen `luke-shell-2026-12-05-puzzle-intro-v343`.
- v344: Puslespill: ruller bare fram til spillet én gang (når stokkingen begynner), ikke igjen når tiden starter (`GameStart centered`, `useCenterOnStart` hoppes over etter stokkingen). Cachen `luke-shell-2026-12-05-puzzle-scroll-v344`.
- v345: Treff nissen: figurene litt kortere oppe mot slutten (opptil 22 % kortere, var 15 %). Mot risting (6 × 6, venstre kolonne på iPhone): 2 px mellomrom på 6 × 6, hver gave i eget lag (`isolation`, `contain: layout`), figuren med `will-change: transform`, gaven med `translateZ(0)`. Cachen `luke-shell-2026-12-05-whack-steady-v345`.
- v346: Treff nissen 5 × 5 og 6 × 6: litt vanskeligere slutt. Tilleggstiden for store brett krymper mot slutten (`1 + extra * (1 - 0.45p)`), og tempokurven er `p^0.55` (var 0.6), så det kommer litt flere figurer de siste sekundene (ca. 21 → 23 de siste 5 s) og de er ca. 7–9 % kortere oppe. 3 × 3 og 4 × 4 uendret. Cachen `luke-shell-2026-12-05-whack-end-v346`.
- v347: Hilsener (Personer): den lilla «ny»-rammen rundt en hilsen forsvinner når hilsenen lukkes, så den ikke vises igjen ved neste åpning. Cachen `luke-shell-2026-12-05-greeting-seen-v347`.
- v348: Gårsdagens resultater, lagkampen: ingen stor vinnerboks og ingen glød; alle lag like store i plassrekkefølge – 2 side om side, 4 som 2 × 2, 6 som 3 × 2 (også på mobil). Førsteplassen har bare gullkant, «Ditt lag» uten ekstra ring. Nye lagfarger: Reinsdyrene lysebrun (#b88a5c), Snømennene lyseblå (#6aa3d4), Pepperkakene mørkebrun (#7a4524), Englene lysegrå (#a2a3ab); i mørk modus litt mørkere utgaver (Nissene og Alvene uendret). Cachen `luke-shell-2026-12-05-team-grid-v348`.
- v349: Konkurransevarselet: rullingen til innsendingen sjekkes på nytt etter 0,25, 0,9, 1,6 og 2,4 s og rulles videre hvis innhold som lastes inn over (lagkampen o.l.) har skjøvet den ned. Cachen `luke-shell-2026-12-05-notice-scroll-v349`.
- v350: Gårsdagens resultater, lagkampen: førsteplassen har ingen gullkant lenger og ser ut som de andre lagene (bare plassnummeret er gull). Cachen `luke-shell-2026-12-05-team-plain-v350`.
- v351: Mørk modus: streken mellom sidepanelet og innholdet og under toppen er svak (`--box-edge`), og toppen har ikke lenger lys innerkant (box-shadow fjernet). Cachen `luke-shell-2026-12-05-dark-edges-v351`.
- v352: Premie (ny bryter under «Legg til konkurranser» i luka, ved Lagkamp): `door.prize = {places: 1–10, door}` med tekst og vanlig innhold (gavekort, bilde, lyd, video, lenke, kart, opplevelse, skrapelodd). Vinnerne er topp N etter dagens poeng som i «Gårsdagens resultater». Migrering `202612050006_prizes.sql` (kjørt og bekreftet i produksjon): `luke_public_document` fjerner `prize` for mottakerne; `get_luke_prizes(calendar)` deler ut når dagen er over (venter mens utfordringsinnsendinger mangler poeng/plass) og lagrer i `luke_prize_claims` (beholdes); `luke_prize_media` og `luke_media_can_read` gir bare vinnerne tilgang til premiebildene; vakten validerer premien (ingen konkurranser). Klient: `prize-reveal.tsx` (gaveanimasjon i kalenderfargen, premievindu med konfetti), vises før gårsdagens resultater (sett-liste i localStorage), og i forhåndsvisningen for eieren som om eieren vant eksempeldagen. Premiene ligger også i Kalenderoversikt (merket «Premie»). Test `supabase/tests/prizes.sql`. Cachen `luke-shell-2026-12-05-prizes-v352`.
- v353: Utfordringen: poengene og plasseringene avsenderen gir, teller ikke noe sted (lag, pall, ledertavle, premie) før dagen er over, heller ikke i eierens visning. Eieren ser dem bare på innsendingene i rangeringen. Migrering `202612050007_challenge_after_day.sql` (kjørt og bekreftet i produksjon): `luke_score_rows` uten unntak for `luke_can_edit`. Cachen `luke-shell-2026-12-05-challenge-after-day-v353`.
- v354: Premien: «Valgfritt» står på samme linje som «Tekst», som ellers i luka (vanlig label, ikke grid). Cachen `luke-shell-2026-12-05-prize-text-v354`.
- v355: Svar følger med når et besvart spørsmål endres (tekst, bokstaver, tid, poeng osv.), ikke bare fasiten: `luke_rekey_answers` flytter svarene til den nye nøkkelen når plassen og typen er lik, og retter tekst/valg på nytt. Poengene (maks/minus/tid) regnes alltid ut fra luka slik den er nå. Migrering `202612050008_rekey_any_edit.sql` (kjørt og bekreftet i produksjon) flyttet også to svar på ordgåten 5. des. i Martins Julekalender som lå igjen under gammel nøkkel. Cachen `luke-shell-2026-12-05-rekey-any-edit-v355`.
- v356: Premie kan gis til «Dagens beste» (poengene den dagen) eller «Sammenlagt beste» (leder sammenlagt etter dagen), `door.prize.basis` = day|total; migrering `202612050009_prize_total.sql` (kjørt og bekreftet i produksjon). Lagring av en luke der noen har svart på konkurransene, spør «Er du sikker?» når noe som gir poeng er endret. Forhåndsvisningen har et datovalg (Alle luker åpne, I dag, 1.–24. desember) i stedet for «Åpne alle luker»; premien og gårsdagens resultater vises når en dato velges, ikke lenger automatisk. Konkurranseoversikt har knappen «Mangler i dag» (liste; «Send påminnelse» er ikke koblet til ennå). Cachen `luke-shell-2026-12-05-preview-date-v356`.
- v357: Push-varsler fra nettsiden (web push). Kortet «Slå på varsler» øverst i Mine kalendere spør om lov (må være et trykk; på iPhone bare når Luke er lagt til på hjemskjermen). Abonnementet lagres i `luke_push_subscriptions` (`save_luke_push`). «Send påminnelse» i «Mangler i dag» kaller `/api/push/remind`, som henter mottakerne med `luke_push_targets` (bare eier/samarbeidspartner, bare medlemmer, høyst én påminnelse per person og kalender hver andre time) og sender med `web-push`. VAPID-nøkkelen avledes fra `SUPABASE_SERVICE_ROLE_KEY` (HMAC) i `src/lib/server/push.ts`; den offentlige nøkkelen hentes fra `/api/push/key`. Byttes service role-nøkkelen, må alle slå på varsler på nytt. `sw.js` viser varselet og åpner kalenderen ved trykk. Migrering `202612050010_push.sql` (kjørt og bekreftet i produksjon). Cachen `luke-shell-2026-12-05-push-v357`.
- v358: Fem nye konkurranser (`src/components/arcade-games.tsx`): Tårn (`door.tower.speed` low/medium/high; isometrisk kloss som glir fram og tilbake, annenhver akse; poeng = høyde / beste høyde i dag), Slå nissen (`door.punch.timeLimit` 10–30 s; nissen blir gradvis forslått, `punchDamage`; poeng = slag / flest slag i dag), Trykk (`door.ring.timeLimit` 20–60 s; poeng = treff / `ringPossible`), Rytme (`door.rhythm.timeLimit` 20–60 s; tre baner, lange brikker må holdes, samme brikker for alle den dagen; poeng = treff / `rhythmPossible`) og Hemmelig bud (`door.bid.groupSize`, mangler = alle mot alle; by av egne poeng (`luke_bid_available`), høyeste bud i gruppen vinner potten, de andre taper budet, likt deler; avgjort når alle i gruppen har budt eller dagen er over; `get_luke_bid`). Søkefelt under «Legg til konkurranser» i lukeredigeringen. Migrering `202612050011_new_games.sql` (kjørt og bekreftet i produksjon). Cachen `luke-shell-2026-12-05-new-games-v358`.
- v359: Spillene finpusset etter Martins test: start ruller nå fram til spillet (startboksen og spillet er samme `Section`, `notStarted()` kalles som funksjon); kalenderfargen finnes alltid (`--theme-color` på `:root`, og lukeforhåndsvisningen i redigeringen får `theme-<tema>`), så Tårn og «Kommentar til besvarelsen» ikke blir svarte/grå. Tårn: raskere fart (1,4/2,2/3,1), klossen faller ferdig før resultatet. Slå nissen: ramme, stor slagteller, lua oppå panna, blir mer lei seg, tenner fra start og en sprekk etter hvert, neseblod i stedet for større nese, skadene flyttet innenfor hodet. Trykk: bare treff i midten, ball/teller/tidsring i kalenderfargen, høyst dobbelt fart og lengre avstand jo fortere (`ringSpeed`/`ringDistance`; migrering `202612050012_ring_tuning.sql`, kjørt og bekreftet: 34/54/84/114 mulige). Rytme: 3 s nedtelling, jevn rulling (`elapsedNow`), sprut ved treff, lange brikker spises opp i ringen mens man holder, strengere treffvindu, ingen markering mens man spiller. Hemmelig bud: startboks med instruksen, feltet over motstanderne, budene skjult til alle har budt (forhåndsvisning: «Se resultatet»), listen på rekke. Nye ikoner for Tårn og Hemmelig bud. Cachen `luke-shell-2026-12-05-games-polish-v359`.
- v360: Lukeforhåndsvisningen i redigeringen bruker Luke sin lilla (`--theme-color: var(--primary)` på `:root`), ikke kalenderens tema (v359 ga den kalenderfargen, f.eks. grønn). Cachen `luke-shell-2026-12-05-editor-purple-v360`.
- v361: Hemmelig bud har samme ramme som de andre konkurransene (`number-game bid-game`). Cachen `luke-shell-2026-12-05-bid-frame-v361`.
- v362: Spillene, runde 3. Hemmelig bud: «Er du sikker?» ved start (`confirmStart`) og ved bud, startet-merket ligger i `luke:game:<kal>:<dag>:bid` (nullstilles med forhåndsvisningen), «Alle poengene dine», høyst dobbelt så mye som potten (også på tjeneren), bare en liste over motstanderne. Rytme: farten 1,8→4,2 rader/s over 75 % av tiden, ingen brikker de siste 2,5 s (`rhythmProgress`, `RHYTHM_END`; mulig 55/88/138/187), 3 s nedtelling, brikkelaget flyttes direkte (ingen React-tegning per bilde), sprut og fontene ved hold, mildere treffvindu, berøring på brettet gir ikke zoom. Trykk og Slå nissen: 3 s nedtelling; Trykk har 1,5 s pause på slutten med stort tall, hvit strek, jevnere treffsone (strekens posisjon ved trykket) og ballen aldri for nær. Brettene blir stående etter spillet med resultatet under, så siden ikke hopper. Nissen: mindre lue og skjegg, munnen uten tenner, ser lik ut når tiden er ute, skader saktere, kuttet ved øyet, ingen dusk som faller, lysere ramme. Tårn: farten 1,9/2,5/3,3, jevn fargeovergang, sterkere tall, bitene som faller bak tårnet tegnes bak og beholder fargen, ingen «Ingen tidsfrist». Standardfargen er fast `#655078` (også i mørk modus). Mørk modus: «Start første runde»/«Spill videre» i Prøv lykken er lilla. Migrering `202612050013_rhythm_bid.sql` (kjørt og bekreftet). Cachen `luke-shell-2026-12-05-games-round3-v362`.
- v363: Spillene, runde 4. Rytme: bare det siste sekundet uten brikker (`RHYTHM_END = 1`; mulig 28/45/61/78/94/144/193 for 10–60 s), tydelig sprut og pulserende ring mens en lang brikke holdes. Trykk: et trykk teller bare når streken er høyst 8 grader før ballen (inntil 12 forbi). Rytme, Trykk og Tårn viser bare resultatet når spillet er ferdig (resultatet holdes i syne). Trykk og Rytme kan ha 10, 15, 20, 25, 30, 45 og 60 sekunder. Nissen: lua er rød helt ned til kanten og litt mindre; skadene kommer etter 1, 2,4, 4, 5,8, 7,6, 9,4 og 11,2 slag per sekund spilletid. Tårn: litt lavere brett, tallet nærmere tårnet, 3 s nedtelling. Nedtellingen (`GameCountdown`, `GAME_LEAD`) er et stort tall i en farget sirkel, også i Treff nissen. Migrering `202612050014_rhythm_end.sql` (kjørt og bekreftet). Cachen `luke-shell-2026-12-05-games-round4-v363`.
- v364: Spillene, runde 5. Alle nye spill bruker de vanlige overskriftene (`GameHeader`: klokke med tideler, rød de siste 10 s, fremdriftslinje). Rytme: treff, bom og hold endres direkte på brikken (`data-note`, klippet ved ringen), så det ikke hakker; kraftigere fontene og glød mens man holder; farten opp til 5 rader/s (migrering `202612050015_rhythm_faster.sql`; mulig 33/52/71/90/109/166/223 for 10–60 s). Trykk: «Du traff x av x mulige», ballen og streken fryser i 0,7 s før resultatet. Tårn: brettet nesten tilbake til gammel størrelse, mindre «perfekt»-margin (1,8 %). Tårn og Slå nissen: poeng = maks × (resultat − bunn) / (beste − bunn), der bunnen er snittet av de tre dårligste når minst fire har spilt (ellers 0), aldri under 0 (migrering `202612050016_relative_floor.sql`). Begge migreringene er kjørt og bekreftet. Cachen `luke-shell-2026-12-05-games-round5-v364`.
- v365: Tårn og Slå nissen: bunnen er det dårligste resultatet den dagen, men ekstremt lave resultater (under Q1 − 1,5 × IQR) regnes ikke med (erstatter «snittet av de tre dårligste» fra v364). Med færre enn fire resultater er bunnen 0. Migrering `202612050017_floor_outliers.sql` (kjørt og bekreftet). Cachen `luke-shell-2026-12-05-floor-outliers-v365`.
- v366: Spillene, runde 6. Tidslinjen under klokka følger klokka (overgangen på `progress` er 0,1 s, ikke 0,5 s). Trykk: streken, ballen og tidsringen flyttes direkte i SVG-en (ingen React-tegning per bilde), tidsringen i full kalenderfarge, raskere (4 % per vending, høyst 3×; `ringSpeed`/`ringDistance`; migrering `202612050018_ring_faster.sql`, kjørt og bekreftet: 17/28/40/53/66/106/146 mulige for 10–60 s). Slå nissen og Tårn tegner mindre per bilde (tårnet er `memo`). Rytme: mildere treffvindu (0,46 rad), lange brikker fyller hele ringen før de spises opp. Tårn: «perfekt»-margin 2,8 %. Start ruller selve spillet (`.timed-quiz.is-running`) midt på skjermen. Cachen `luke-shell-2026-12-05-games-round6-v366`.
- v367: Gaver i spillene. Tårn: hver kloss er en gave i fargene fra Treff nissen (`giftPalette`, nå eksportert), med bånd i kryss over toppen og ned langs sidene. Rytme: brikkene er gaver i banefargen (rød, gul, blå) med bånd og sløyfe, lange gaver har pil og «hold»; feltene nederst er avrundede rektangler. Trykk: ballen er en gave i kalenderfargen som alltid vender likt inn mot midten. Instruksene sier «gave». Når tiden er ute i Treff nissen, Slå nissen, Trykk og Rytme, fylles tidslinjen opp og tømmes igjen (`GameTimeBar`, `GAME_END` = 1,4 s) før resultatet. Cachen `luke-shell-2026-12-05-gifts-v367`.
- v368: Tårn: gavene i kalenderfargen (glir jevnt lysere og tilbake), med sløyfe på toppen; båndet følger gaven den kom fra (`Slab.rx/rz`), så biten som faller av er den riktige delen av gaven. Rytme: gavene har lokk, bånd på langs og tvers og sløyfe; lange gaver har «hold inne» under seg i stedet for pil, og den første lange gaven kommer alltid på rad 3. Trykk: streken er et juletre (toppen utover), ballen en julekule i kalenderfargen, og hvert treff henger en liten kule på treet. Kombo (`Combo`) spretter fram i hjørnet av brettet: treff på rad i Trykk og Rytme, «Perfekt» på rad i Tårn. Cachen `luke-shell-2026-12-05-tree-combo-v368`.
- v369: Trykk: avstanden til neste julekule øker like mye som farten (`ringDistance` = 70° × fart), så tiden til å reagere er lik hele veien (minst ca. 0,45 s). Mulige treff 17/25/34/42/51/77/102 for 10–60 s (migrering `202612050019_ring_distance.sql`, kjørt og bekreftet). Cachen `luke-shell-2026-12-05-ring-distance-v369`.
- v370: Instruksen i Hemmelig bud nevner ikke lenger maksbudet (det vises først hvis man prøver å by mer). Cachen `luke-shell-2026-12-05-bid-text-v370`.
- v371: Rytme uten kombo; instruksen sier «feltet» og nevner ikke pil. Trykk: juletreet er smalere og mindre (holder seg innenfor feltet), og det henges ikke lenger kuler på treet. Cachen `luke-shell-2026-12-05-slim-tree-v371`.
- v372: Tårn: sløyfa blir liggende på den øverste gaven til neste legges på; bånd og sløyfe blir mindre når gavene blir smale (ingenting stikker ut); instruksen sier «Trykk». Cachen `luke-shell-2026-12-05-tower-bow-v372`.
- v373: Trykk: julekula ligger litt lenger inn i feltet (radius 100), og juletreet har ikke stjerne. Cachen `luke-shell-2026-12-05-bauble-v373`.
- v374: Kombo står som «x3» midt på brettet under tallet (Trykk og Tårn), uten ordet «Kombo». Trykk viser «13 p» i midten, og farten (og avstanden) øker 5 % per vending opp til 3,8× (`ringPace`); mulige treff er uendret siden tiden per runde er den samme. Cachen `luke-shell-2026-12-05-combo-center-v374`.
- v375: Tårn: «perfekt»-margin 3,3 % (litt lettere), sløyfa med skygge, haler, mørk fold i løkkene og blank kant (mer 3D). Cachen `luke-shell-2026-12-05-tower-bow3d-v375`.
- v376: Ny konkurranse «Midten» (`door.middle`: groupSize ≥ 3, mangler = alle mot alle; `MiddleBlock`): alle velger 1–100, lavest og høyest i gruppen får 0, alle imellom får poengene; avgjort når alle i gruppen har valgt eller dagen er over (`luke_middle_groups`, `get_luke_middle`). Gruppene (også i hemmelig bud) er så mange av valgt størrelse som går opp, og resten fordeles én og én, så ingen står alene. Instrukser: Slå nissen starter med «Nissen har vært slem», Tårn uten «bomm helt …», Trykk slutter med «Treff flest mulig før tiden er ute». Migrering `202612050020_middle.sql` (kjørt og bekreftet). Cachen `luke-shell-2026-12-05-middle-v376`.
- v377: Mørk modus: lagene i Lagkampen har en tydelig boks (lysere bakgrunn og kant, lagfargen øverst). Cachen `luke-shell-2026-12-05-dark-teams-v377`.
- v378: Mørk modus, Lagkampen: lagfargen er en rett stripe øverst inni boksen (ikke en tykk, buet toppkant), boksen har jevn tynn kant. Cachen `luke-shell-2026-12-05-dark-teams2-v378`.
- v379: Mørk modus: standard kalenderfarge (uten tema) er `#9a83b4` (synes mot mørk bakgrunn i redigeringen og lukeforhåndsvisningen); tallet i «Mangler i dag» bruker `--primary`. Cachen `luke-shell-2026-12-05-dark-default-v379`.
- v380: Mørk modus: konkurranseikonene (`.competition-mark`) blandes med hvitt, så de synes uansett kalenderfarge. Cachen `luke-shell-2026-12-05-dark-icons-v380`.
- v381: Mørk modus for de nye spillene: lysere felt i Trykk (ring og tidsring), lyse tall (poeng, tårntall, kombo), lysere bakgrunn på brettene i Tårn, Rytme og Slå nissen, synlige baner og nedtelling. Cachen `luke-shell-2026-12-05-dark-games-v381`.
- v382: Mørk modus: standard kalenderfarge `#8a68b2` (mer mettet), poengene underveis i Trykk, Rytme og Slå nissen i hvitt, tidsringen og julekula i ren kalenderfarge. Tårngavene blander inn mindre hvitt (høyst 24 %) i begge moduser. Cachen `luke-shell-2026-12-05-dark-games2-v382`.
- v383: Tårn: bånd og sløyfe har samme bredde på bitene som faller av og bitene som blir liggende (`Slab.whole` = størrelsen på gaven biten kom fra). Cachen `luke-shell-2026-12-05-tower-ribbon-v383`.
- v384: Kombo (x3) spretter fram der den står (tallet ligger i en flyttet gruppe og skaleres rundt sitt eget punkt), ikke inn fra siden. Cachen `luke-shell-2026-12-05-combo-pop-v384`.
- v385: Ny instruks i Midten (Martins tekst). Cachen `luke-shell-2026-12-05-middle-text-v385`.
- v386: Mørk modus: boksen rundt konkurranseikonene er nøytral grå (`--lift`), bare ikonet følger kalenderfargen. Cachen `luke-shell-2026-12-05-neutral-marks-v386`.
- v387: Rytme: kraftigere sprut ved treff (ring som slår ut, 26 dråper i ulike størrelser, knitrende gnister) og tett, kontinuerlig sprut med gnister mens en lang gave holdes. Cachen `luke-shell-2026-12-05-rhythm-splash-v387`.
- v388: Mørk modus: kombo i Trykk er hvit som poengene. Cachen `luke-shell-2026-12-05-combo-white-v388`.
- v389: Mørk modus: boksene øverst i Hemmelig bud og Midten er nøytrale (`--lift`, svak kant). Cachen `luke-shell-2026-12-05-bid-boxes-v389`.
- v390: Tårn: ingen sløyfe på gavene (bare bånd i kryss). Cachen `luke-shell-2026-12-05-no-bow-v390`.
- v391: Mørk modus: tallet og kombo i Tårn er hvite. Cachen `luke-shell-2026-12-05-tower-white-v391`.
- v392: Rytme: kombo (treff på rad, nullstilles ved bom) under poengene, som står litt høyere; hvit i mørk modus. Cachen `luke-shell-2026-12-05-rhythm-combo-v392`.
- v393: Rytme: gnistene er fjernet; bare sprut (dråper og ring) ved treff og hold. Cachen `luke-shell-2026-12-05-no-sparks-v393`.
- v394: Mørk modus: boksene øverst i Hemmelig bud og Midten skiller seg mer ut (lysere grå, tydeligere kant, svak skygge; ikke lilla). Cachen `luke-shell-2026-12-05-bid-boxes2-v394`.
- v395: Rytme: ringen som slo ut ved treff er fjernet; bare dråpene spruter. Cachen `luke-shell-2026-12-05-no-ring-v395`.
- v396: Rytme: heller ingen glød bak feltet når man holder; bare sprut. Cachen `luke-shell-2026-12-05-only-splash-v396`.
- v397: Slå nissen: «slå han» (ikke «ham») i instruksen og redigeringen. Cachen `luke-shell-2026-12-05-han-v397`.
- v398: Trykk: 7 % raskere per vending, farten opptil 4,8×, avstanden til neste kule stopper på 3,8×. Mulige treff 17/25/34/42/52/85/117 for 10–60 s (migrering `202612050021_ring_top_speed.sql`, kjørt og bekreftet). Cachen `luke-shell-2026-12-05-ring-top-v398`.
- v399: Rytme: farten opp til 5,4 rader/s mot slutten. Mulige treff 35/55/75/95/116/176/237 for 10–60 s (migrering `202612050022_rhythm_top_speed.sql`, kjørt og bekreftet). Cachen `luke-shell-2026-12-05-rhythm-top-v399`.
- v400: Trykk: rettet feil ved høy fart der treet snudde av seg selv. Avstanden til kula måles nå langs veien treet går (ikke korteste vei rundt ringen), så en kule mer enn en halv runde unna ikke regnes som passert. Cachen `luke-shell-2026-12-05-ring-fix-v400`.
- v401: Trykk: avstanden til neste kule stopper på 3× (210°) og varierer bare ±15 %, så den verken kommer for langt unna eller for nær (minst ca. 0,3 s ved toppfart). Rytme: farten opp til 5,9 rader/s. Mulige treff: Trykk 17/25/34/45/58/99/140, Rytme 37/59/81/103/124/190/255 for 10–60 s (migrering `202612050023_ring_rhythm_tuning.sql`, kjørt og bekreftet). Cachen `luke-shell-2026-12-05-tuning-v401`.
- v402: Mørk modus: når man drar bokser (lukeredigering, rekkefølge-spørsmål), er boksen og slippstedet nøytralt grå, ikke lilla. Cachen `luke-shell-2026-12-05-drag-neutral-v402`.
- v403: Lukeredigering: Lagkamp og Premie kan skjules med en pil (`folded`, bare mens luka er åpen); de vises igjen hvis lagring stopper på en feil. Cachen `luke-shell-2026-12-05-fold-v403`.
- v404: Forhåndsvisningen: datovelgeren står på linje med resten (ingen marg over) og har pilen like langt inn som de andre velgerne (egen pil, `preview-date-select`). Cachen `luke-shell-2026-12-05-date-select-v404`.
- v405: Mobil: knappen heter bare «Mangler» (ikke «Mangler i dag») og overlapper ikke «N nye» på Konkurranseoversikt. Cachen `luke-shell-2026-12-05-missing-mobile-v405`.
- v406: Gjennomgang av mørk modus (skript som lister sterke aksentkanter/-skygger, lyse bakgrunner og mørk tekst i `globals.css` uten mørk overstyring for samme egenskap). Regel: valgt og nytt vises med fylt flate og dempet kant, ikke lys lavendel kant og lysring. Rettet: valgte faner/filtre/glassvalg/avatarvalg, valgte svar i konkurransene (også memory, finn forskjellen, setningsgåte, puslespill, stein saks papir), Prøv lykken-stigen, nye hilsener og innsendinger, åpent personkort, hover-kanter, startboksen i spillene og slippsteder; for lyse flater (lagavatarene i Lagkampen, notatlappen i utseende, avatarforhåndsvisningen); for mørk rød minus i Hemmelig bud. Fokusringer for tastatur er beholdt. Cachen `luke-shell-2026-12-05-dark-review-v406`.
- v407: Lagkamp og Premie: skjul/vis-knappen er samme glassknapp som «minimer» på innholdsboksene (`icon-button block-collapse`, pil til høyre når skjult, ned når åpen). Cachen `luke-shell-2026-12-05-fold-glass-v407`.
- v408: Slå nissen: instruksen sier «Slå han (trykk) så mange ganger …». Cachen `luke-shell-2026-12-05-punch-text-v408`.
- v409: Mørk modus: plassendringen på ledertavla (↑ 2, ↓ 3) er lysere. Cachen `luke-shell-2026-12-05-rank-change-v409`.
- v410: Gjennomgang 2 av mørk modus med lys modus som fasit (skript som finner mørke regler med kalenderfarge/lilla der lys ikke har det). Standard kalenderfarge i mørk er dempet grålilla `#7d6a92` (som `#655078` i lys), så stolper, valgt tall og «Innsendt» ikke blir lilla. Konkurransene har tydelig ramme (1,5 px) som i lys. Valgte svar nøytrale (grå flate, lys kant). Prøv lykken-stigen er gull som i lys. Statusmerket på kalenderkort uten farget flate, quiz-hjelpetekst grå. Lagkortene har samme oppbygning som i lys (tynn kant, lagfargen som toppkant), avatarstripen uten hvit kant. Test: utfordring sendt inn etter at dagen er over, kan få poeng og teller (`more_games.sql`). Cachen `luke-shell-2026-12-05-dark-parity-v410`.
- v411: Mørk modus: toppen av vinduene (der tittelen står) er nøytral grå som i lys modus, ikke kalenderfargen. Cachen `luke-shell-2026-12-05-dialog-header-v411`.
- v412: Mørk modus: bakteppet bak vinduene er et svakt slør i kalenderfargen (grønt i en grønn kalender), ikke lys lavendel. Cachen `luke-shell-2026-12-05-backdrop-v412`.
- v413: «Gårsdagens utfordring» står i en konkurranseboks som «Velg et tall». Eierens forhåndsvisning av gårsdagens resultater viser ekte tall når mottakere har spilt den dagen. «1 ny» på Konkurranseoversikt ligger som et merke øverst til venstre på mobil. Mørk modus: alle fremdrifts- og nedtellingslinjer har samme lyse farge, lysere «x av 24 klare»-boble og tall ved Personer/Mangler, tydeligere brikker i ord- og setningsgåter, lysere kortbakside, og «Spill videre» er en vanlig handlingsknapp. Ord- og setningsgåter (og rekkefølge) sendes inn når tiden går ut, og fasiten vises i rødt. Tårnet blir stående etter spillet. Cachen `luke-shell-2026-12-06-lines-v413`.
- v414: Mørk modus: tekstfelt, tekstområder og nedtrekkslister i hele appen har litt lysere bunn og tydeligere kant. Cachen `luke-shell-2026-12-06-fields-v414`.
- v415: Tårn: perfekt plassering vises som et mykt lys som toner ut (ikke et lysstyrkefilter som kunne blinke hvitt), og fargen glir tydeligere lysere oppover (5 % per gave, opptil 50 %) og tilbake. Mørk modus: fremdrifts- og nedtellingslinjer har samme farge som handlingsknappene (`--control-accent`). Cachen `luke-shell-2026-12-06-tower-v415`.
- v416: Mørk modus: alle tallsirkler og tellerbobler (antall igjen på «Legg til ting», «x av 24 klare», «1 ny», «Ny», filtertall, gjennomgangstall) har samme farge, handlingsfargen litt lysere enn før, med hvitt tall. Cachen `luke-shell-2026-12-06-badges-v416`.
- v417: Mørk modus: tekstfeltene dempet igjen (halvveis mellom før og v414): bunnen nesten som flaten, kanten litt svakere. Cachen `luke-shell-2026-12-06-fields-v417`.
- v418: Mørk modus: innholdsboksene i kalenderoppsummeringen (tekster, bilder, spørsmål …) er en smule lysere med litt tydeligere kant. Cachen `luke-shell-2026-12-06-summary-v418`.
- v419: Mørk modus: samme litt tydeligere bunn og kant på alle tallboksene (nøkkeltall og utmerkelser i resultatene, «Dine resultater»). Cachen `luke-shell-2026-12-06-boxes-v419`.
- v420: Mørk modus: tallboksene dempet til halvparten av økningen i v418/v419. Cachen `luke-shell-2026-12-06-boxes-v420`.
- v421: Mørk modus: «Maks x p»-merket ved konkurransene har litt lysere bunn og tydeligere kant. Cachen `luke-shell-2026-12-06-badge-v421`.
- v422: Midten: «Velg 1–100»-boksen er fjernet; før valget står bare «Poeng i midten», midtstilt. Etter valget vises også «Ditt tall». Cachen `luke-shell-2026-12-06-middle-v422`.
- v423: Rytme: lange «hold inne»-gaver kommer litt sjeldnere (sjanse per rad 14 % → 11 %, alle tider). Mulige poeng er uendret (telles per rad). Cachen `luke-shell-2026-12-06-rhythm-v423`.
- v424: Trykk: avstanden til neste kule stopper på 2,6 ganger startavstanden (før 3), så kulene kommer litt nærmere mot slutten; farten er uendret. Mulige treff (appen og `luke_ring_possible`, migrering `202612060001_ring_closer`, kjørt i produksjon før push): 10–60 s gir 17/25/36/49/64/112/159. Cachen `luke-shell-2026-12-06-ring-v424`.
- v425: Mørk modus: ikonboksene (`.soft-icon`, `.stat-icon`, `.quiz-card-icon`) har en dempet tone av handlingsfargen (fersken/sand beholder sin tone) i stedet for nesten svart. Koppene i Følg koppen er en anelse lysere. Cachen `luke-shell-2026-12-06-icons-v425`.
- v426: Trykk: toppfarten er farten man når på slutten av 15 s (2,7 ganger startfarten, før 4,8), for alle tider; fortere ble umulig. Migrering `202612060002_ring_top_speed` kjørt i produksjon før push. Mulige treff 10–60 s: 17/25/34/43/52/79/105. Cachen `luke-shell-2026-12-06-ringspeed-v426`.
- v427: Konkurranser står stille mens de pågår (klager 6. des.: «Slå nissen» og «Reaksjonstid» flyttet seg midt i spillet). `installCompetitionLock` i `src/lib/center-competition.ts` (startes i Shell): konkurransevinduet med `.timed-quiz.is-running` eller `.reaction-board` får `is-locked` (touch-action none, touchmove stoppes), så berøring i vinduet ikke ruller (ved siden av går fint); innhold over som vokser/krymper (deltakere, lagkamp o.l. som lastes på nytt) kompenseres ved å rulle feltet like mye; andre automatiske rullinger venter. Start-rullingen viser hele konkurransevinduet, målt mot luka-dialogens synlige høyde (ikke vinduet). Dialogbakgrunnen i lys modus følger kalenderfargen; kommentarlappen i mørk modus blandes i srgb (fikk blåstikk på grønn). Luke 6 i Martins Julekalender: Slå nissen, Tårn og Reaksjonstid nullstilt for alle, quizen for Henki.
- v428: Varsler til eieren. Når en deltaker lagrer en hilsen eller sender inn utfordringen, kaller klienten `/api/push/owner` (`notifyOwner` i `push-prompt.tsx`); ruten bruker tjenestenøkkelen mot `luke_owner_push_targets` (migrering `202612060003_owner_push.sql`, bare service_role), som sjekker medlemskap og at innsendingen er ny (siste 10 min, ulest/usett), gir høyst ett varsel per person/luke/type hvert 10. min (`luke_owner_pushes`) og teller alt nytt eieren ikke har sett (`luke_owner_unseen`). Varselet bærer `count`, og service workeren setter tallet på appikonet (`setAppBadge`); appen oppdaterer tallet selv via `get_luke_owner_unseen` (`useAppBadge` i Shell). Varselkortet nevner også hilsener og utfordringer. Test: `supabase/tests/owner_push.sql`.
- v429: «Dag for dag» viser konkurransene i samme rekkefølge som i luka (`ids` i `competitionDays` følger `doorBlockOrder`, `DayDetail` tegner etter `ids`). Ikke spilte spill i oversikten bruker felles `NotPlayed` (ikon, navn, 0 poeng, «Ikke spilt»), som Reaksjonstid.
- v430: Tårnet lagres på tjeneren etter innsendingen (`save_luke_tower_stack`, migrering `202612060004_tower_stack.sql`; lagres bare når antall gaver stemmer med resultatet) som `value.stack` ([x,z,w,d,rx,rz,whole] per gave, `packTower`/`unpackTower`). Oversikten (også eieren) viser det ferdige tårnet når det finnes; deltakeren bruker tjenerens tårn foran det lokale. Tårn spilt før v430 finnes bare på deltakerens enhet. Test: `supabase/tests/tower_stack.sql`.
- v431: Slå nissen: bare én finger av gangen teller (flere fingre samtidig, eller en ny før forrige er løftet, gir ett slag; fingre nede over 1 s glemmes). Tjeneren avviser ikke lenger for høye tall for punch/ring/rhythm, men setter dem ned til grensen; punch-grensen er 30 slag/s (migrering `202612060005_punch_cap.sql`, endrer gjeldende `submit_luke_entry` med replace på definisjonen). 6. des.: Henki fikk «Ugyldig resultat.» (over 200 slag på 10 s med flere fingre).
- v432: Start av tidsquiz og spill: «nystartet» avgjøres av om tjenerens starttid er etter trykket (omregnet med klokkeforskjellen), ikke av tiden mellom start og tjenerens svar. Før ga tregt nett med nye forsøk (`rpcWithRetry`, starten lagret på første forsøk) «Tiden er ute» før spørsmålene kom (Mina, 6. des.). Minas quizstart i luke 6 er slettet, så hun kan ta quizen.
- v433: Lettere for databasen. Målt 6. des. (pg_stat_statements): sanntidstjenestens lesing av endringsloggen var størst, selv om bare `luke_theme_settings` var med i sanntidsoppsettet. Alle `postgres_changes`-abonnementer er fjernet (tema, glass, hilsener, forhåndsvisning, konto, deltakere, deling); appen henter ved fokus/synlig/nett tilbake og jevnlig som før. Migrering `202612060006_no_realtime.sql` tar tabellen ut av `supabase_realtime`. `sharedRpc` (`src/lib/cloud/shared-rpc.ts`) deler `get_luke_entries` mellom konkurransene i luka (5 s, nullstilles ved innsending), og `backgroundOk()` stopper jevnlige hentinger mens en konkurranse pågår. Reaksjoner, lag og eierens live-visning hentes hvert 60. s (før 30/45). Neste mulige steg: mellomlagrede poeng i `get_luke_entries` (snitt 0,85 s).
- v434: Slå nissen: skadene kommer tidligere nå som bare én finger teller (`punchDamage`-trinn per sekund 0,6/1,4/2,3/3,3/4,4/5,5/6,6, før 1–11,2). Bare utseendet; poengene er uendret (andel av den beste).
- v435: Slå nissen: flere fingre annenhver gang teller (to tomler), bare trykk i samme øyeblikk (under 45 ms etter forrige slag) teller som ett. Erstatter «én finger nede av gangen» fra v431, som kunne miste slag når tomlene overlappet. Siste skade ved ca. 66 slag på 10 s (v434).
- v436: Rettferdigere relative poeng (migrering `202612060007_quarter_floor.sql`, endrer gjeldende `luke_score_rows` med replace). Tårn/slå nissen: beste maks, dårligste (også ekstremt lave) 1/4, 0 gir 0; imellom S-kurve rundt medianen med spredning = kvartilavstand/1,349 (`luke_rel_curve`, logistisk tilnærming til normalfordelingen), så en topp ikke presser de vanlige ned; under tre resultater rett linje. Tidsspill og reaksjonstid: bunn 1/4 (før 0,2), også i `src/lib/scoring.ts`. Luke 6 etterpå: slå nissen 74→8, 85 (median)→18, 104→30 av 30.
- v437: Hele konkurransevinduet i feltet ved start (6. des.: «Hold for å se bildet» i puslespill og bunnen av rytme var utenfor skjermen på mobil). `centerCompetition` (`src/lib/center-competition.ts`) gjør spillebrettene (`BOARDS`: puslespill, memory, treff/slå nissen, rytme, tårn, trykk, reaksjon, kopper, kort, finn forskjellen) smalere til vinduet får plass i luka-dialogens synlige høyde (ned til 45 % av opprinnelig bredde, `data-fit-width`), midtstiller, og sjekker på nytt etter 0,7 og 1,5 s. Puslespillet midtstilles igjen når brettet byttes etter stokkingen.
- v438: Varsler (eier og påminnelse) har tittelen «Luke» og kalendernavnet først i meldingen. iPhone viste «Martins Julekalender from Luke» (engelsk tekst fra iOS, ikke fra appen); forsøk på å få bort linjen ved at tittelen er lik appnavnet. Ikke bekreftet på telefon ennå.
- v439: Reaksjonstid: tidsgrensene følger antall figurer. Én figur som før (170 ms full fart, 750 ms bunnen); hver ekstra figur gir 18,7 ms mer til full fart og 50 ms mer til bunnen (16 figurer: 0,45 s og 1,5 s). Gjelder også luke 1 og 6 i ettertid (migrering 202612060008, kjørt i produksjon).
- v440: Start av konkurranse: vinduet som får plass, midtstilles; et høyt vindu (f.eks. quiz med mange svar) legges med toppen helt øverst i luka, uten overskriften med poeng over. Brettets tilpassede bredde ligger nå på konkurranseboksen (--fit-width), så puslespillet ikke blir stort igjen når stokkingen er ferdig. Sjekkes på nytt opptil 4 s etter start (quizen lastes).
- v441: Quiz med mange svaralternativer: fra 5 alternativer blir boksene lavere (40 px, mindre luft i spørsmålsboksen), fra 7 enda lavere (34 px), så hele spørsmålet får plass i luka på mobil. Bare CSS (:has), gjelder per spørsmål.
- v442: Når en konkurranse er ferdig, rulles poengboksen fram (bare poengboksen midtstilt; står brettet igjen, som tårnet og nissen, midtstilles vinduet fra tiden til poengene; «Kommentar fra …» tas ikke med). Ikke hvis en ny konkurranse er startet. Tårn, Trykk og Rytme viser «Beste kombo» i poengboksen; lagres som value.best (migrering 202612060009, kjørt i produksjon).
- v443: Rulling til poengene etter en konkurranse er fjernet igjen; i stedet krymper boksen synlig fra spillets høyde til poengboksen, og poengene glir inn. Låsen under spillet måler posisjonen mot innholdet i stedet for scrollTop (på iPhone dro den siden tilbake når man blar ved siden av), og de senere startsjekkene stopper når man blar selv. «Maks … p» står nå alltid ved overskriften i alle konkurranser, også under og etter spillet.
- v444: Overgangen til poengene animerer nå selve rammen rundt spillet (.timed-quiz), ikke seksjonen (den har ingen ramme, så v443 synte ikke). Rammen holdes i spillets høyde til poengene er klare og glir så til riktig høyde; poengboksen spretter fram (.is-popping).
- v445: Samme oppsett for resultatet overalt: visualisering, så poengboks, så kommentarlappen under. Stein, saks, papir: hendene står over poengboksen, ikke inni. Ord- og setningsgåte (ett spørsmål): «Helt riktig ord!» og poengene i én poengboks (i stedet for egen «Ordgåten er ferdig»), kommentaren under; riktig ord vises fortsatt i kortet ved feil. Hemmelig bud og Midten: deltakerlisten står over poengboksen.
- v446: Felles bevegelser i hele appen (src/lib/motion.ts, startes av MotionRoot i layout). Alle vinduer (Dialog) vokser ut av knappen som ble trykket og krymper tilbake inn i den når de lukkes (prop origin; null = ingen knapp; enter="zoom" fra midten). Neste steg i samme vindu kryssfades. [data-expand] foldes ut fra og inn i knappen (aria-expanded/trykket knapp), også med hidden-attributt; [data-stagger] i det som foldes ut kommer én etter én; [data-stagger-list]: nye rader kommer én etter én og fjernede glir bort («Se alle»/«Skjul alle»). Personer og hilsener tilbake har ramme rundt innholdet. Luka åpnes på ny måte: selve luka (kopi av knappen, kalenderens farger, lys/mørk) dras inn til midten, svinger opp og man dras inn i lyset; vinduet kommer fram mens man zoomes inn (ingen pause), og lukkes tilbake inn i luka. Premien: vinduet kommer fram mens man zoomes inn i gaven. Menyer spretter ut av knappen, bytte Én person/Flere glir inn, lukene og kalenderkortene kommer fram én etter én.
- v447: Vinduer starter nøyaktig over knappen (synlig fra første bilde, knappen skjult mens den «er» vinduet) og lander i den igjen (knappen skjult til kopien har landet, så sprett). Kopien ved lukking settes inn i vinduets egen forelder (ikke kopierte forfedre, som ga ekstra bakgrunnslag) og fjernes uansett etter EXIT_MS+400. Lukeåpningen er lettere (ingen stråler, ingen blur, ingen filter, zoom 4x), overlegget slipper trykk gjennom, og RecipientView har en sikring som åpner luka og fjerner overgangen etter 2,6 s. Mørk modus: tallene i filterknappene i Mine kalendere har lyst slør.
- v448: Vinduer forvandles fra og til selve knappen: en kopi av knappen (buttonCopy i motion.ts, i øverste lag via popover, med knappens egne farger) vokser med vinduet og tones over i det, og ved lukking tones vinduet over i knappekopien som lander der knappen står. Ingen inline visibility lenger: knapper og luker skjules med opacity-animasjoner som går tilbake av seg selv. Lukeåpningen: kopien tas da luka ble trykket (ingen hake før den er åpnet), tegnes i full størrelse med zoom (skarp, samme form) og krympes ned til knappen ved start. Ingen opacity-animasjon på ::backdrop og ingen blur på kopien ved lukking (flimret bildet på iPhone).
- v449: Vinduer strekkes ikke lenger: de klippes (clip-path inset) til knappens form der knappen står og åpner seg ut, med en liten overshoot (1,03) og tilbake; knappekopien har sin egen størrelse og tones ut. Ved lukking lukker vinduet seg inn til knappens form og glir dit, knappekopien tones inn, og knappen spretter som en fjær (bump 1,08 → 0,97 → 1). Første gang en luke åpnes: den står uåpnet på plassen (held) til 1,3 s etter at vinduet er lukket, så skifter den farge og haken og «Gi hilsen» spretter fram (.just-opened); «En hilsen tilbake» åpnes så ut av «Gi hilsen»-knappen (GreetingComposer origin).
- v450: Kopier som er fast plassert flyttes på plass hvis en forelder (glasskort med filter/transform) gjør at de havner feil (pinTo), som på redigeringssiden. Ved lukking står den ekte knappen synlig under hele tiden (ingen skjuling), kopien tones inn over, og knappen spretter allerede ved 62 % (ikke etter). Utfolding rulles ned fra knappen (clip-path ovenfra), sammenfolding rulles opp og knappen spretter. Luka svinger opp med overshoot og fjærer tilbake. Fargeskiftet første gang kommer etter 0,65 s, «Gi hilsen» spretter fra sin egen midte (transform med translateX(-50%)), og hilsenvinduet åpnes 0,75 s etter. Mørk modus: rammen rundt Personer/Hilsener tilbake har nøytral kant (ingen farget kant).
- v451: Utfolding tilbake til rolig høyde/opasitet/forskyvning (clip-utrullingen blinket). Knapper bredere/høyere enn vinduet: vinduet strekkes bare i den retningen (stretchFor), så det fyller hele knappen. Knappekopien nøytraliserer egen transform (translateX(-50%) på «Gi hilsen» flyttet den en halv bredde). Lukekopien har transform-style: flat (tallet viste seg bakfra når den svingte). Ingen lysblink (luke-glow fjernet) og dempet, temafarget innside. Mindre sprett (1,035). Hilsenvinduet åpnes 1,15 s etter fargeskiftet.
- v452: Vinduer: selve knappen (kopien) vokser opp til vinduet og tones over i det, og krymper fra vindusstørrelse ned i knappen ved lukking, mens vinduet klippes inn/ut og tones. Åpne: OPEN_EASE (rolig start, myk landing, liten overshoot). Lukke: CLOSE_EASE (rolig start, raskere og raskere inn), og sprett (1,07) i det den lander. Store utfoldinger (over 60 % av skjermhøyden, f.eks. Personer) animerer ikke høyde: tones inn, og forsvinner direkte ved sammenfolding. Lukeåpning: bakgrunnen forsvinner i det vinduet kommer (ikke dobbel bakgrunn som lyste opp), innsiden synes først når luka åpnes (ingen kant), mindre zoom. «En hilsen tilbake» åpnes ikke lenger automatisk etter en luke; man trykker «Gi hilsen».
- v453: Ingen treg start lenger: åpne bruker MORPH_EASE (rask start), lukke CLOSE_EASE (rask start, rolig nok slutt til å lande før spretten). Knappekopien strekkes bare litt (maks 1,25) og bare helt i starten ved åpning (tones ut på ca. 26 % av tiden), og kommer bare til syne de siste 30 % ved lukking.
- v454: Ved lukking er den ekte knappen eller luka skjult (opacity-animasjon som går tilbake av seg selv) til vinduet har landet; da fjernes kopien og den ekte vises i samme bilde.
- v455: Lukking er åpningen baklengs: vinduet trekker seg litt ut (1,03), går inn mot knappen og klippes til knappens form, tones ut de siste 22 %, mens knappekopien kommer fra 1,12 ned på plass den siste fjerdedelen (480 ms, speilet kurve). Knappekopien ved åpning vokser maks 1,12.
- v456: Luka er borte fra kalenderen (.recipient-door-cell.is-out, visibility: hidden) mens den åpnes og er åpen; når vinduet lukkes, holdes den skjult av lukkeanimasjonen til vinduet har landet.
- v457: Ved lukking er vinduskopien helt synlig til 92 % av tiden (ca. 80 % av veien med den akselererende kurven) og knappekopien tones inn de siste 16 % fra 1,06, så vinduet går helt inn i knappen eller luka før den tar over.
- v458: Vinduskopien og bakgrunnsfargen ved lukking legges rett i body i en display:contents-ramme med bare calendar-palette/theme-klassene (i forelderen ble bakgrunnen klippet til en avrundet boks rundt sideinnholdet). Ingen backdrop-filter på vinduet mens det åpnes eller på kopien (hakking). Kopien er helt synlig til 96 %, knappen tones inn fra 90 %.
- v459: fullClip er inset(-180px) (skyggen på .dialog rekker ca. 125 px; ved -40 px ble den kuttet til et synlig felt rundt vinduet). Vinduskopien er helt synlig til 98,5 % ved lukking, knappen tones inn fra 94 %.
- v460: Chrome klipper ::backdrop sammen med clip-path på vinduet (feltet rundt vinduet under åpning). Mens vinduet åpnes, har det klassen motion-opening (::backdrop gjennomsiktig) og en egen fullskjerms bakgrunn med samme farge og uskarphet (konstant uskarphet, fargen tones inn) står under; de byttes i samme bilde når animasjonen er ferdig. will-change på vinduet under åpningen.
- v461: Klippet går aldri utenfor vinduet (fullClip inset(0) med vinduets radius; vinduesklippet har innsett ≥ 0 og radius 1,25 × maks(16, knappens radius)), for et klipp bredere enn vinduet ga skarpe hjørner der rette kanter møttes. Skyggen er av på vinduet mens det åpnes og på kopien ved lukking.
- v462: Bakgrunnen bak vinduer kommer med en gang og er uendret under animasjonene (ingen fargeovergang). Lukeåpningen: luke-shade har nøyaktig samme farge og uskarphet som .dialog::backdrop, står fra start, og skjules i det bildet vinduet faktisk er åpent (rAF sjekker dialog[open]); først da tones resten av overgangen bort og onDone kalles. Ved lukking har bakgrunnskopien samme uskarphet og er uendret til 80 %, så tones den bort.
- v463: Ny metode for vinduer fra/til knapp: ingen clip-path eller strekk på vinduet. En enkel ramme (morphFrame: vinduets bakgrunn, kant og runde hjørner) animerer left/top/width/height/border-radius fra knappen til vinduet (overshoot 1,02) og tilbake. Ved åpning ligger den i øverste lag (popover) over vinduet, som tones fram fra 55 %; vinduets egen ::backdrop vises med en gang. Ved lukking tones innholdet bort på 30 %, rammen går inn til knappens plass og form og er synlig til 97 %, knappekopien tones inn fra 92 %. motion-opening-klassen og egen åpningsbakgrunn er fjernet.
- v464: Bakgrunnskopien ved lukking tones ut ved å animere bakgrunnsfarge og backdrop-filter til null (fra 75 %), ikke opacity på et lag med backdrop-filter (blinket av og til).
- v465: Åpning: rammens form/størrelse animeres med MORPH_EASE, men synligheten i egen lineær animasjon (inn 0–8 %, ut 86–100 %), og vinduet tones fram 50–82 % lineært, så noe er alltid dekkende (keyframe-offset gjelder etter easing; med samme kurve ble rammen tonet ut før vinduet var fram, og det ble gjennomsiktig).
- v466: Sammenfolding av store seksjoner (f.eks. Personer) animeres igjen som de små (høyde og opasitet inn i knappen), med contain: strict på kopien så innholdet ikke regnes ut på nytt i hvert bilde, og litt lengre tid.
- v467: Rammen har vinduets backdrop-filter (glass) og er tett hele veien; ingen opacity-animasjon på glass. Åpning: vinduet slås på (opacity-steg ved 55 %) mens rammen dekker det, og rammen toner til slutt ut farge, kant og uskarphet (80–100 %). Lukking: kopien viser bare innholdet (ingen bakgrunn/kant) og tones bort, rammen under er boksen helt inn i knappen, uten uttoning.
- v468: Store utfoldinger (over 60 % av skjermhøyden, f.eks. Personer) foldes sammen som en tom ramme (grunn kopi med samme klasse, form og høyde; collapseShell) i stedet for en full kopi av innholdet. Høyden måles i klikket på [aria-expanded] før React fjerner innholdet (heights-WeakMap).
- v469: Testet i egen Chrome-fane (claude-in-chrome). Sprett (bump) er omtrent 7 px uansett størrelse (7 % på brede knapper som Personer var 70–80 px). Utfolding og sammenfolding er tette (ingen gjennomsiktighet før de siste 15 %), og animerer bare den synlige delen av lange lister (visibleHeight); den tomme rammen (collapseShell) er fjernet. Vindu fra knapp: vinduet slås på ved 36 % og rammen toner ut 42–100 %, så innholdet synes tidligere.
- v470: Rammen (morphFrame) har tett farge (alfa minst 0,97) og ingen backdrop-filter: med uskarphet gjorde den innholdet i vinduet under uskarpt mot slutten av åpningen.
- v471: Vinduets utseende (farge, kant, radius) leses før vinduet fjernes (lookOf); ved lukking ble rammen gjennomsiktig fordi getComputedStyle på et fjernet element gir tomme verdier.
- v472: Rammen (morphFrame) er fjernet: den var en tom hvit boks til innholdet kom. Åpning: selve vinduet med innholdet klippes (inset ≥ 0, runde hjørner) til knappens form der knappen står og åpner seg ut (translate, overshoot 1,02, ingen strekk), med tett bakgrunnsfarge og uten skygge/backdrop-filter mens det beveger seg; ::backdrop skjules (motion-opening) og en lik fullskjermsbakgrunn står under til animasjonen er ferdig. Lukking: kopien av vinduet (tett farge) klippes inn til knappens form og glir dit, knappekopien tones inn de siste 18 %. CLOSE_EASE er en jevn ease-in-out.
- v473: Åpningsanimasjonene bruker de egne CSS-egenskapene translate og scale (place/baseShift), ikke transform med faste piksler, så vinduets translate(-50%, -50%) virker hele tiden; Oversikt hoppet ca. 45 px på slutten fordi den ble høyere mens innholdet lastet. transformTo er fjernet.
- v474: Ved lukking ligger en plate i vinduets farge under kopien og går fra vinduets til knappens størrelse og form (left/top/width/height/radius), så overgangen fyller hele knappen også når knappen er bredere enn vinduet (klippet kan ikke gå utenfor vinduet).
- v475: Ved lukking tones innholdet i vinduskopien bort 62–86 % (platen under har samme farge), og knappekopien tones inn 80–100 %.
- v476: Platen ved lukking tones bort 80–100 % mens knappekopien tones inn (glassknapper og luker er delvis gjennomsiktige; platen skinte gjennom og gjorde luka hvit et øyeblikk).
- v477: Ved lukking tones innholdet bort 22–50 %, og platen (vinduets farge) er synlig fra start til 80 %, så resten av veien er en tett, rolig plate som krymper inn i knappen.
- v478: Målt i Chrome: utfolding/sammenfolding av Personer ga 30 bilder/s fordi glass (backdrop-filter) på siden under måtte tegnes på nytt i hvert bilde; uten glass 60 bilder/s. Under expand/collapse får html klassen motion-busy (calmGlass), som slår av backdrop-filter på alt unntatt vinduer.
- v479: Fjernede elementer som skal glø bort (sammenfolding, rader i lister) bruker det fjernede elementet selv (ghostAt), ikke en kopi; React er ferdig med det. Gjøres stille: inert, aria-hidden, uten id-er, iframe/video/lyd tas ut. Kopien av lange lister kostet to bilder i starten.
- v480: motion-busy settes allerede ved pointerdown på [aria-expanded] (calmGlass 900 ms), så omtegningen når glasset slås av skjer før animasjonen starter; målt 60 bilder/s både ut og inn på Personer.
- v481: Ved lukking skjules den ekte knappen/luka nøyaktig like lenge som lukkingen (closeDuration), ikke EXIT_MS + 700; på mobil kom «ferdig» fra animasjonen sent, så luka var borte mens den skiftet farge.
- v482: Ved lukking tones platen bort 92–100 % og knappekopien inn 90–100 %, så vinduet går helt inn i knappen før det forsvinner.
- v483: Åpning er tregere: vindu fra knapp 720 ms (før 520), ENTER_MS 520 (før 440) for utfolding, lister og vinduer uten knapp. Lukking er uendret (Martin: «perfekt nå», ikke rør).
- v484: Vindu fra knapp åpnes med OPEN_EASE cubic-bezier(0.38, 0, 0.18, 1) (roligere start enn MORPH_EASE, som forlot knappen nesten med en gang så det så ut som vinduet kom fra midten). Lukking uendret.
- v485: Åpning fra knapp 560 ms med OPEN_EASE cubic-bezier(0.55, 0, 0.25, 1): rolig ved knappen i starten (knappen tones over i vinduet der), så raskt ut og kort landing (ingen lang treg hale). ENTER_MS tilbake til 440. Lukking uendret.
- v486: Ved åpning fra knapp vokser også innholdet (scale fra 0,82), og klippet er regnet om så vinduet starter nøyaktig som knappen. Når et vindu lukkes etter mus/finger (usedPointer), settes fokus tilbake på knappen uten fokusring (focusVisible: false).
- v487: Knappekopien (buttonCopy) setter ikke lenger font inline: computed font gir fast linjehøyde (21,7 px) som barna arvet i stedet for knappens relative linjehøyde, så innholdet i lukekopien i redigeringen sto ca. 9 px for lavt når den tok over.
- v488: Åpning fra knapp er lukkingen baklengs: en tett plate i vinduets farge (left/top/width/height/radius) vokser ut av knappen med CLOSE_EASE og overshoot 1,02 ved 80 %, knappekopien tones ut 0–12 %, vinduet (tett, uten glass, ::backdrop skjult med motion-opening og lik fullskjermsbakgrunn under) tones inn 50–78 % oppå platen. Ingen klipp/transform på vinduet ved åpning. Lukking: platen går inn til 92 % av knappen, og knappekopien spretter fra 0,92 til 1 de siste 10 %.
- v489: Innholdet tones inn 72–95 % (når platen er full), ikke 50–78 %.
- v490: Lukking er åpningen baklengs: kopien av innholdet står stille (uten bakgrunn) og tones bort 0–22 %, og bare platen går ut (1,02) og inn til 92 % av knappen (ingen klipp/forflytning av kopien, som ga en ekstra boks bak). Lukeåpningen: bakgrunnen leser fargen og uskarpheten fra et usynlig prøvevindu (Safari på iPhone gir ikke ::backdrop kalenderens farge), så byttet til vinduets bakgrunn ikke blinker.
- v491: Prøvevinduet i DoorTransition (showModal i layout-effekten) gjorde at React ikke fjernet .door-opening ved avmontering (testet: gamle overganger ble liggende, bakgrunnen glitchet). Fjernet; i stedet sjekker MotionRoot én gang om ::backdrop arver fargevariabler, og setter html.backdrop-no-vars (Safari på iPhone), som gir luke-shade standardfargen. DoorTransition fjerner også overlegget selv etter avmontering. Hvit innerkant på flygende luke fjernet. Lister som foldes ut, animerer alle radene (ikke bare 24). Lukking fyller hele knappen (100 %, ikke 92 %) og tar 540 ms.
- v492: Lukeovergangen er ikke lenger en React-komponent: playDoorOpening (door-transition.tsx) bygger overlegget i body, spiller animasjonene, bytter bakgrunn når dialog[open] finnes, kaller onReveal/onDone og fjerner seg selv (sikring etter 2,6 s, bare én om gangen). Testet i Chrome: React avmonterte DoorTransition uten å kjøre opprydding eller fjerne DOM-en, så gamle overganger ble liggende og deres watch-løkker avsluttet nye overganger for tidlig (blinking). RecipientView starter den i useLayoutEffect på transitionDay.
- v493: Rader som kommer én etter én: avstanden er min(38 ms, 420 ms / antall), så også lange lister (39 personer i Svar dag for dag) er på plass på under et halvt sekund, i rekkefølge.
- v494: Utfolding/sammenfolding av lange lister animerer høyden til 80 px forbi skjermkanten (bunnkanten synes ikke og hopper ikke på slutten). bump hopper over elementer i [data-no-bump]; luka som venter på fargeskiftet første gang har data-no-bump, så den spretter bare én gang (ved fargeskiftet), ikke også når vinduet lander.
- v495: Åpning fra knapp 420 ms (før 520). Vinduer som åpnes mens et annet vindu er åpent (f.eks. «Start oppgaven?» i en luke, bekreftelser), får ingen åpnings- eller lukkeanimasjon (data-motion-stacked); kopien med bakgrunn som krympet inn i startknappen ga flash når en konkurranse startet.
- v496: Rytme: lange gaver kan trykkes opptil 0,75 rad for sent (HOLD_LATE, vanlige 0,46) og slippes opptil en halv rad før slutten (HOLD_EARLY) og teller fortsatt som klart.
- v497: Neste/forrige luke i lukeredigeringen kaller swapNext(): det gamle vinduet forsvinner og det nye står uten animasjon. DoorEditor-vinduet har origin = .editor-door[data-day] (kommer ut av og lukkes inn i luka som redigeres, også etter bytte). Åpning 340 ms, lukking 460 ms.
- v498: Skjulingen av knappen/luka avsluttes også eksplisitt (cancel) etter åpning og ved landing (Safari på iPhone kunne la luke 1 i redigeringen bli usynlig). Avataren i «Kontoen din» fyller ruten på mobil igjen (.settings-card-heading .soft-icon svg { width: 18px } traff den).
- v499: Vindu fra knapp: åpning 250 ms (før 340), lukking 370 ms (før 460).
- v500: Rytme: banefeltene er fjernet; man trykker rett på gaven hvor som helst mens den er synlig (.rhythm-touch finner gaven under fingeren via noteSpan), lange gaver holdes inne til halen når linja (som før, HOLD_EARLY gjelder). Sprut kommer der gaven er, fontenen følger den holdte gaven ned til linja. Poeng, tid, tempo og bom (forbi linja + WINDOW/HOLD_LATE) er uendret. «Hemmelig bud» heter nå «Kjøp potten» i appen (blokknavnet bid er uendret).
- v501: Rytme: treffområdet er hele ruten gaven står i (hele banen, hele raden(e)). Lange gaver spises der fingeren holder (egen klippeflate per bane, fingerens y følges med pointermove) og er klare når hele gaven er spist; slipp innenfor en halv rad før det teller som klart. Fontenen spruter der fingeren er.
- v502: Rytme: setPointerCapture i try/catch, så et trykk aldri stopper der om nettleseren ikke godtar fingeren.
- v503: Rytme: sprutet etter en ferdigspist lang gave kommer der fingeren holdt, ikke nederst. Lange gaver er alltid tre ruter (også den første).
- v504: Rytme går litt fortere mot slutten: toppfart 6,3 rader/s (før 5,9). Migrasjon 202612070001 (luke_rhythm_possible) er kjørt i produksjon; app og tjener gir 132 mulige på 30 s.
- v505: Rytme-instruksen nevner ikke lenger «feltet»: trykk på gavene før de forsvinner nederst, hold inne de lange til hele gaven er spist (mottaker og redigering).
- v506: Lukking tilbake i en knapp/luke: knappen får eget tegnelag (will-change) fra lukkingen starter, og kopien fjernes først to bilder etter at den ekte er synlig. Hindrer at luka var borte et øyeblikk i mørk modus (ingen glass = laget ble laget først når spretten startet).
- v507: v506 tilbakestilt (will-change gjorde at luka ble borte for godt på iPhone i mørk modus). Nå spretter kopien i stedet for den ekte knappen, og kopien fjernes først etter spretten (520 ms), mens den ekte står synlig under.
- v508: «Svar dag for dag» (eier): under «Kjøp potten» og «Midten» vises hele gruppen til personen med bud/tall, og poengene når runden er avgjort. Ny RPC get_luke_group_for (bare eier/samarbeidspartner), migrasjon 202612080001 er kjørt i produksjon.
- v509: Følg koppen: gullklumpen starter neste runde der den sluttet (tjener og forhåndsvisning; migrasjon 202612080002 kjørt i produksjon). Koppene står helt i ro etter stokkingen: animasjonen blir stående på sluttplassen i stedet for å avbrytes, og løftet ved hover gjelder bare med mus (på mobil hang «hover» igjen fra forrige trykk).
- v510: Skrapelodd: lerretet måles med clientWidth/clientHeight (ikke getBoundingClientRect, som er skalert under åpningsanimasjonen), og fingeren regnes om til lerretets mål; penselen 30 (før 38). Kommentarlappen tegnes på nytt når bildet er lastet (Safari kunne kutte bildet pga. filter-skyggen).
- v511: Nye instrukser (Martins tekst) i «Kjøp potten» og «Midten».
- v512: Trykk: tallet i midten er antall treff, uten «p» bak.
- v513: «Spill igjen» fjernet fra åpningseffekter (trykk på effekten igjen). Lukking inn i en knapp: flytter knappen seg underveis (blaing/visningsbytte), tones alt bort i stedet for at kopien blir hengende; fra kalenderoversikten til en luke/premie (leaveQuietly) og når en luke åpnes samtidig, tones vinduet bare bort. Konkurransestart: rammen vokser fra startknappens høyde til spillets (ResizeObserver etter bekreftelsen), spillet tones inn mot slutten, og man dras dit når rammen er ferdig.
- v514: Startboksene viser bare et merke i midten når konkurransen har tid. «Kjøp potten» og «Midten» viste poengene der (står allerede i «Maks … p»), fjernet.
- v515: Luke-åpning uten knapp å fly fra (f.eks. fra konkurranse- eller kalenderoversikten): innsiden får lukas runding ganget med forstørrelsen (var 13 px på en stor luke, så hjørnene ble spisse når den åpnet seg).
- v516: Klokka i spill på tid starter først når rammen har vokst ferdig (startDelay, 500 ms), så nedtellingen alltid begynner på 3. Tidsquiz/setnings-/ordgåte: 3 sekunders nedtelling der spørsmålet vises, men ikke svaralternativene (QUIZ_LEAD; klokka står fram i tid, også ved fortsettelse = tjenerens start + 3 s). Tjeneren godtar telefonens tid (luke_fair_seconds, inntil 15 s under), så ingen migrasjon.
- v517: Konkurransestart: man dras til konkurransen samtidig som rammen vokser (place regner med sluttstørrelsen). Rammen vokser/krymper også for konkurranser uten .timed-quiz-ramme (f.eks. Del eller stjel) og når innholdet blir mindre enn startboksen.
- v518: Tjeneren regner en tidsquiz som ferdig 10 s (før 5 s) etter fristen, så svar helt på slutten etter nedtellingen alltid kommer innenfor. Migrasjon 202612080003 kjørt i produksjon (luke_score_rows patchet med replace, begge stedene).
- v519: Én felles nedtelling overalt (GameCountdown, også i tidsquizen med is-quiz uten slør): samme størrelse, farger og takt. Tallet regnes fra når spillet vises (game.countdown()), og ingenting vises mens rammen vokser, så «3» står like lenge som 2 og 1. Tårn venter også på rammen.
- v520: Ny «Legg til»-velger i lukeredigeringen, foreløpig bare for Martin (ADD_PICKER_USER i door-editor.tsx; alle andre har den gamle menyen). To handlingsknapper («Legg til ting», «Legg til konkurranse») over Lagkamp/Premie åpner add-picker.tsx: søk, sortering (navn A–Å / sist brukt, lagret på enheten), kort i to kolonner (én på mobil) med beskrivelse og forhåndsvisning. Forhåndsvisningene bruker DemoContext (demo-context.tsx): ingen lagring, spillene er i gang med en gang, ingen klokke/tidslinje/nedtelling, jevn fart (Trykk, Rytme), og de starter på nytt når de er ferdige. Valgkonkurransene er stillbilder (inert). center-competition ignorerer [data-demo]. Ikke sett i nettleser ennå.
- v521: «Legg til»-velgeren, etter test i Chrome: velgeren ligger utenfor lukeskjemaet (quizens «Send svar» sendte inn hele siden som GET – skjema i skjema), luft rundt innholdet (.add-picker), samme søk og sortering som personlisten (ListTools med recentLabel «Sist brukt»), forhåndsvisningen sentreres og regner med polstringen (Kjøp potten/Midten/Utfordring ble kuttet), store ikoner for bilde, video, lyd og lenke, puslespillet bruker en tilfeldig avatar, og Lagkamp/Premie har rammene sine igjen under de nye knappene.
- v522: Søkefeltet i «Legg til»-velgeren fyller bredden (list-tools flex: 1). Testet i Chrome (PC og 500 px): alle kort, quiz-svar uten omlasting, puslespill med avatar, Lagkamp/Premie-rammer.
- v523: «Legg til»-velgeren gjelder nå alle brukere. Den gamle menyen (knapperader og konkurransesøk) er fjernet fra door-editor.tsx.
- v524: Tallene i filterfanene (forsiden og valgt fane) har lilla sirkel i mørk modus (dark-tweaks.css). Bunnmenyen og topplinjene beholder uskarpheten mens noe foldes ut (motion-busy unntar dem i globals.css).
- v525: Knappen et vindu åpnes fra, er borte (data-motion-away, plassen beholdes) så lenge vinduet er åpent, og vinduet lukkes inn i den igjen (motion.ts). Vinduer oppå andre vinduer (f.eks. «Legg til ting» i lukeredigeringen) animeres nå også ut av knappen: rammen legges i øverste lag med popover. Tallsirklene i filterfanene er alltid runde (22 px).
- v526: «Hold for å se bildet» i forhåndsvisningen av puslespillet viser bildet oppå brettet (.puzzle-peek.is-inline), ikke over hele vinduet.
- v527: Reaksjonstid i «Legg til»-velgeren er et stillbilde (ReactionDemo i add-picker.tsx): figuren man skal trykke på øverst og et 3×3-brett med ni forskjellige figurer, inkludert den.
- v528: «Velg et tall» bruker like høye sifre (lining-nums; serifskriften hadde gammeldagse sifre som så ut til å synke). Forhåndsvisninger av ting som allerede er lagt til, dempes ikke lenger i «Legg til»-velgeren.
- v529: «Legg til»-velgeren: det tilfeldige i forhåndsvisningene (puslebilde, memory-stokking via Demo.seed, «Finn forskjellen», reaksjonsfigurer) velges én gang per åpning (session/once i add-picker.tsx). Forhåndsvisninger som ikke er i bevegelse, blir liggende lastet etter første visning (bare whack, tower, punch, ring og rhythm avmonteres utenfor skjermen), og lastes 400 px før de kommer inn, så det ikke lagger når man blar.
- v530: Tallene i de runde tellesirklene i filterfanene er større og fetere (11,5 px, vekt 650).
- v531: Kalenderkortene på «Mine kalendere» har ikke lenger nederste rad (Klar/Under arbeid og pilknappen). Hele kortet åpner kalenderen (tittellenken .calendar-card-link strekkes over kortet); menyen med tre prikker og merkene for hilsener/innsendinger ligger over og virker for seg.
- v532: Kalenderkortene: fremdriften (x av 24 luker og linja) er flyttet opp mot mottakeren (10 px), og kortet har 18 px luft under linja.
- v533: Vinduer åpnes og lukkes uten å gå litt for langt først (ingen 1,015/1,02-overshoot i motion.ts). Den ekte knappen er skjult mens kopien spretter etter lukking, så knappen ikke ser lysere ut en stund. Effektlag i øverste lag har ingen ::backdrop (ga uklar ramme når «Legg til»-velgeren lukket seg).
- v534: «Legg til»-velgeren har tre kort i bredden på PC (vinduet er opptil 1040 px) og to på mobil (under 760 px). Forhåndsvisningene tegnes i 340 px bredde og krympes som miniatyr (Fit). Ikonboksene er større (34 px). Kortene i «Legg til konkurranse» viser minste antall deltakere i en egen boks (minPlayers i add-picker.tsx: 1+ for spill mot klokka, 2+ for tall, poengsamling, del eller stjel, enten eller, stein saks papir og kjøp potten, 3+ for midten). Nytt ikon «users».
- v535: «Legg til»-velgeren: én kolonne på mobil igjen (tre på PC). Ikonboksen og deltakerboksen har samme farge som spillikonet og en tydelig ramme. Alle forhåndsvisninger lastes én og én i bakgrunnen etter åpning (useLoaded/budget) og blir liggende; kort utenfor skjermen tegnes ikke (content-visibility). Effektlag i øverste lag får ingen standardramme fra nettleseren (den hvite rammen ved lukking). Knapper som er borte, har gjennomsiktighet 0,001 i stedet for 0, så glasset ikke blinker lyst når de kommer tilbake.
- v536: Knappeblinket etter lukking: målt i Chrome at den ekte knappen kom tilbake ett bilde før kopien ble fjernet (to glasslag = lyst blink). Skjulingen har nå fill og avsluttes i samme øyeblikk som kopien fjernes. Sammenleggingsknappen i Lagkamp/Premie er glass som de andre (dark-tweaks.css: .teams-toggle > button:not(.section-collapse) er matt).
- v537: Personikonene er like overalt: «user» er tegnet om med samme mellomrom mellom hode og skuldre som hver figur i «pair» (hodet gikk ned i kroppen før). Deltakerboksen i «Legg til konkurranse» bruker «pair» for 2+ og 3+ (samme som Del eller stjel); ikonet «users» er fjernet.
- v538: Når en konkurranse startes, vokser rammen ferdig (380 ms) før spillet tones inn (200 ms). Innholdet skjules med data-growing (også deler spillet legger til underveis), og klokka venter 580 ms (startDelay). Før kom spillet halvveis i veksten og det hakket.
- v539: Kjøp potten: vinneren kjøper potten, så budet trekkes også fra vinneren (potten 100, bud 150 gir -50; delt pott gir hver sin del minus eget bud). Migrering `202612080004_bid_winner_pays.sql` (endrer `luke_score_rows`, tømmer `luke_score_cache`, så alle spilte dager regnes på nytt). Tekster i spillet, lukeredigeringen og «Legg til» oppdatert. Cachen `luke-shell-2026-12-08-bid-pays-v539`.
- v540: Fem nye konkurranser: Koble gavene (`connect`, dra mellom like gaver, brett 5x5–10x10 og 3–12 par, alltid løsbart; på tid), Gavestabling (`stack`, flytt øverste gave til stablene er ensfargede, 3–6 stabler + 2 tomme, stokkes med animasjon og er alltid løsbart; på tid), Nissesleden (`sleigh`, slange med nissens slede, dra/piltaster, litt raskere per gave; poeng som Tårn), Høyere eller lavere (`higher`, kort trekkes på tjeneren, første runde klares alltid, likt teller som riktig, 3–20 runder med like mye per runde, stikk av når som helst) og Terningkast (`dice`, gjett hva terningen IKKE lander på: tall, par, halvdeler; trappen fra Prøv lykken). Brettene lages fra et frø (kalender, luke, spill), så alle får samme brett. Logikk i `src/lib/more-games.ts`, spillene i `src/components/more-games.tsx`. Migrering `202612090001_more_games.sql` (tabellsjekker, `start_luke_game`, `submit_luke_entry`, `play_luke_gamble`, `luke_score_rows`, ny `luke_higher_rounds`, medier og rekkefølge; tømmer `luke_score_cache`). DB-test `supabase/tests/five_more_games.sql`. Cachen `luke-shell-2026-12-09-five-games-v540`.
- v541: Spill på tid nullstilles ikke lenger når luka eller appen lastes på nytt (f.eks. etter nettbrudd, Jacob 9. des.). Årsak: nystartede spill bruker telefonens klokke som starttid, men ved ny innlasting kom tjenerens starttid, som ikke var lik, så lagret fremgang ble forkastet og memory-kortene stokket om. Nå lagres tjenerens starttid i økten (`server` i `GameSession`), økten kjennes igjen på den (eldre økter: tidene innen 60 s), og stokkingen i memory, puslespill og Slå nissen bruker `game.seed` (tjenerens starttid), så rekkefølgen er lik også på en annen enhet. Cachen `luke-shell-2026-12-10-resume-v541`.
- v542: «Legg til ting» og «Legg til konkurranse» lukkes ikke lenger når man legger til noe; knappen viser «Lagt til» med hake en liten stund (`AddCard` i `add-picker.tsx`). Cachen `luke-shell-2026-12-10-picker-stays-v542`.
- v543: Konkurransestart uten svart boks: «Start oppgaven?» krympet tilbake inn i startknappen som en tett, mørk plate, mens knappen samtidig ble til spillet som vokser. Nå tones vinduet bare bort ved «Start»; ved «Gå tilbake» går det fortsatt inn i knappen (`start-confirm.tsx`, origin som funksjon). Cachen `luke-shell-2026-12-10-start-fade-v543`.
- v544: Rettelser i de nye spillene og mobiltilpasning. Gavestabling: dra den øverste gaven til en stabel (eller trykk stabel og så mål), gaven løftes, glir over og senkes; hyllene følger kalenderfargen. Høyere eller lavere: synlig kortbunke, kortet dras fra bunken og snus (lift/fly/flip/shown), «Stikk av»-knappen står alltid (før første runde «Du har 0 p», også i Terningkast), bildekort med avatarer (knekt alv, dame nissemor, konge julenissen); kortene skalerer med bredden. Terningkast: vippingen ligger i selve terningen, innvendig kjerne (ingen svarte kanter), lengre og høyere hopp (2 s), bordet skalerer med minstehøyde. Koble gavene: brettet velges blant 112 kandidater etter `connectForced` (summen av korteste vei per par, andre gaver som hinder), så nesten hele brettet må fylles og alltid kan løses; trykk på en strek fjerner hele streken; siste strek vises koblet 550 ms før resultatet (tiden regnes fra løst, `finish(..., at)`). Nissesleden: piltaster fanges i capture-fasen, svinger tidlig i et steg tas med en gang, gavene bak er ekte gaver med sløyfe og står samme vei som sleden. Finn forskjellen: ringen holdes inne i bildet og «popper» (grønn ved funnet, rød når tiden går ut). Mobil: `fitBoards` kjøres før rammen måler sluttstørrelsen (`grow`), så brettet ikke krymper en gang til etterpå (hoppet i Koble gavene); Høyere/lavere og Terningkast midtstilles med `useCenterOnStart` (startboksen ble byttet ut, så `centerCompetition` fikk en løs boks). Testet i 375×600 og 375×500. Cachen `luke-shell-2026-12-10-nye-spill-v544`.
- v545: Gavestabling: ferdig stabel (full, én farge) får grønn hake og er låst; ulovlige trekk forklares i hjelpelinjen («bare oppå samme farge – eller i en tom stabel», «full», «ferdig og låst»). Høyere/lavere og Terningkast: start- og resultatboksen kalles som funksjoner (`gambleStart`/`gambleSummary`), så det er samme `.competition-block` hele veien og rammen vokser ved start og krymper til poengene med «pop» ved slutt; spillet står (uten knapper) til resultatet kommer i stedet for «Laster …». Bildekort: alv med grønn lue og bjelle, nissemor med rødt skjerf, julenissen med rød nisselue (`AvatarArt` med `tint`); kortene litt høyere opp. Terning: seks innvendige, firkantede sider (`.die-inner`) fyller hjørnene, mindre vipping (-14°/17°). Nissesleden: gaven som henger seg på har fargen til gaven som ble plukket opp (`foodColor`); poengene var allerede som i Tårn. Ikoner: «connect» er to gaver med strek, kortet i «updown» er tomt. Cachen `luke-shell-2026-12-10-spill-pynt-v545`.
- v546: Gavestabling: gaven kan legges oppå hvilken farge som helst (bare full stabel stopper trekket; Martins ønske). `stackCanMove` er endret, og `stackSolvable` er nå en enkel sjekk (hver farge har nøyaktig én stabel med gaver, og ledig plass ≥ én stabel), fordi søket ble altfor stort med frie trekk. Regeltekstene er oppdatert. Ferdige stabler er fortsatt låst. Konkurransestart: rammen tones også inn når spillet er like høyt som startknappen (Enten eller vokste ikke): `armGrow` reagerer også på at startknappen forsvinner (MutationObserver), og `grow` toner inn ved under 12 px forskjell. Høyere eller lavere: likt teller fortsatt som riktig. Cachen `luke-shell-2026-12-10-fri-stabling-v546`.
- v547: Høyere eller lavere har poengstige øverst som Terningkast (`gamble-ladder`, ett trinn per runde ut fra avsenderens maks og antall runder via `gambleScore`; `is-many` gir mindre trinn over 6 runder), og kortene har litt luft under stigen. Terning: sidene har nesten skarpe hjørner (4 %) og myk kant med innvendig skygge i stedet for kantlinje, og de innvendige sidene ligger like innenfor (37 px, firkantede), så det verken er svarte hakk i hjørnene eller spisser som stikker ut. Cachen `luke-shell-2026-12-10-poengstige-v547`.
- v548: «Legg til ting» og «Legg til konkurranse» er slått sammen til én knapp, «+ Legg til», og ett vindu (tittel «Legg til»). Over søket står valgboksene fra Personer (`PersonFilters`): «Alle», «Ting» og «Konkurranser», hver med antall. `AddPicker` tar nå `content` og `competitions` (i stedet for `title`/`items`/`competition`); konkurransekortene viser fortsatt minste antall deltakere. Cachen `luke-shell-2026-12-10-legg-til-v548`.
- v549: Terningkast: første kast klares alltid (som Prøv lykken og Høyere eller lavere). Tjeneren: migreringen `202612100001_dice_first_round.sql` bytter kastet i `play_luke_gamble` (runde 1: `(valg + 0–4) % 6 + 1`, aldri det valgte tallet); lokalt det samme i `localCardsAndDice`. Startteksten nevner det. Databasetesten (`five_more_games.sql`) krever seier i første kast. Cachen `luke-shell-2026-12-10-terning-runde1-v549`.
- v550: Sorteringsvalgene huskes. Ny hook `useRememberedSort(sted, standard, lovlige)` i `list-tools.tsx` lagrer valget i nettleseren (`luke:sort:<sted>`), og det står der neste gang. Brukt i Mine kalendere (`calendars`), Personer (`people`), Poengoversikten (`scores`), Utfordringer (`challenge`) og «Legg til» (`add`, erstatter `luke:add-sort`). Ukjente lagrede verdier ignoreres. Cachen `luke-shell-2026-12-10-husk-sortering-v550`.
- v551: Kortere regeltekster for de fem nyeste spillene (Koble gavene, Gavestabling, Nissesleden, Høyere eller lavere, Terningkast), både på startskjermen (`GameStart`, `gambleStart`) og i lukeredigeringen. At første runde alltid klares (og at brettene alltid kan løses), er hemmelig og står ikke lenger i tekstene. Cachen `luke-shell-2026-12-10-korte-regler-v551`.
- v552: «Start oppgaven?» åpnes og lukkes som en vanlig dialog (`origin={null}` i `start-confirm.tsx`), ikke ut av og inn i startknappen. Cachen `luke-shell-2026-12-10-start-vanlig-v552`.
- v553: Høyere eller lavere: likt teller nå som feil (`higherWins` strengt; tjeneren i migreringen `202612100002_higher_equal_sleigh_size.sql`). Første runde klares fortsatt når et vinnende kort finnes. Tallkortene har ekte symbolmønster (`CARD_PIPS` i `more-games.tsx`, `.playing-card-pips`; nedre halvdel står på hodet). Nissesleden: avsenderen velger brettet (`sleigh.size` 9, 13 eller 17; standard 13), og tjeneren godtar opptil 288 gaver. Regeltekstene sier «likt teller som feil». Gavestabling: trekket gjelder med en gang og animasjonen går for seg selv, så man kan dra neste gave straks (ingen `busy`-sperre; `flying` er et sett). Cachen `luke-shell-2026-12-10-slede-kort-v553`.
- v554: «Slå på varsler?» som et vindu (`PushInvite` i `push-prompt.tsx`, montert i `shell.tsx`): første gang appen åpnes fra hjemskjermen (innlogget, varsler støttet og ikke spurt før). «Ikke nå» eller lukking lagrer `luke:push-invited`, så det kommer ikke igjen. I hjemskjerm-appen vises ikke lenger kortet på Mine kalendere; i nettleseren er kortet som før. Cachen `luke-shell-2026-12-10-varsel-vindu-v554`.
- v555: Profil og innstillinger er bygget om. Profilbildet øverst til høyre ruller ned en meny (`AccountMenu` i `topbar-menus.tsx`, `[data-expand]`) med Profil (`/settings`), Utseende (`/settings/utseende`), Kontakt (`/settings/kontakt`) og Innstillinger (`/settings/innstillinger`); sidene har fanene `SettingsNav`. Konto og Hjelp er fjernet nederst i sidemenyen. Ny bjelle mellom Hjelp og profilbildet (`NotificationsMenu`): varslene lagres i `luke_notifications` (migreringen `202612100003_notifications.sql`, `luke_add_notification` fra tjeneren i `api/push/owner` og `api/push/remind`, `get_luke_notifications`, `read_luke_notifications`), vises som på iPhone med overskrift, tid og tekst, og kan merkes som lest. Innstillinger: varsler av/på på enheten (`disablePush`, `luke:push-off`), kjøp og deling per kalender (åpner Del-vinduet), hjemskjerm, last ned kopi, tilbakestill visningsvalg og personvern. Kontakt: e-postknapp (adressen fra `NEXT_PUBLIC_LUKE_CONTACT_EMAIL`, ellers til personvernsiden) og ofte stilte spørsmål (`src/lib/faq.ts`). Hjelpen har sju steg (Inspirasjon viser fortsatt de fire med eksempelbilde, `screen`). Cachen `luke-shell-2026-12-10-profilmeny-v555`.
- v556: Søk i ofte stilte spørsmål (`FaqList` i `faq-list.tsx`, søket i `src/lib/faq-search.ts`: tåler bøyninger, skrivefeil og ord med lik betydning; test i `tests/faq-search.test.ts`). Kontakt viser alle spørsmålene og sorterer etter søket; Hjelp (spørsmålstegnet) har «Ofte stilte spørsmål» med søk øverst og viser høyst fire treff, deretter stegene. Tre nye spørsmål (premier, lag, påminnelser) og stikkord på alle. Inspirasjon er bygget om: ideer med valgbokser (`src/lib/inspiration.ts`, 25 ideer i seks kategorier), tre eksempelkalendere, «Alt du kan legge i en luke» med de levende forhåndsvisningene fra «Legg til» (`AddShowcase` i `add-picker.tsx`), og til slutt kom i gang. Ikonene for hver type ligger nå i `block-icons.ts`. Mobil: innstillingssidene og spørsmålene bryter linjen. E-postknappen bruker fortsatt `NEXT_PUBLIC_LUKE_CONTACT_EMAIL`. Cachen `luke-shell-2026-12-10-sok-inspirasjon-v556`.
- v557: Kontaktskjema på Kontakt (som e-postfeltene i «Del»): Til Luke, din e-post, melding og valgfritt vedlegg (JPG/PNG/GIF/PDF/TXT, høyst 3 MB). Sendes via `/api/contact` med Brevo/Resend (`src/lib/server/contact-email.ts`), svar-til er brukerens adresse, høyst fem meldinger per bruker per ti minutter. Til-adressen er `LUKE_CONTACT_EMAIL` i Vercel, ellers adressen fra personvernsiden (Martin godkjente at den ligger i koden 10. des. 2026). Innstillinger: Varsler, Kjøp og deling og Data og personvern starter lukket med en «Vis»/«Skjul»-knapp; hjemskjerm-kortet er fjernet, og «Ta Luke med deg» ligger nå nederst i profilmenyen (`useInstall` i `pwa.tsx`, skjult når appen kjører fra hjemskjermen). FAQ-søket leser småord bokstavelig mens man skriver («hvor» → «Hvor …», «Hvordan …»; «hvorf» → «Hvorfor …»), og spørsmål med alle ordene slik de er skrevet kommer først. To nye spørsmål om hvorfor en luke ikke åpner og hvorfor varsler ikke kommer. Cachen `luke-shell-2026-12-10-kontaktskjema-v557`.
- v558: Gavestabling: stablene (`.stack-column`) er tatt ut av trykk-spretten i `glass-motion.ts`. Spretten (scale-animasjon på knappen) gjorde at gavene i stabelen man tok fra ble borte i omtrent ett sekund. Gavene har `will-change` så de holder seg i eget lag. Cachen `luke-shell-2026-12-11-stabling-v558`.
- v559: Kontakt: kortet øverst har bare «Ta kontakt»-knappen; skjemaet (din e-post, melding, vedlegg) åpnes i et vindu («Skriv til Luke») og lukkes etter kvitteringen. Nissesleden er litt lysere i mørk modus (eget `.sleigh-board`-oppsett i `dark-tweaks.css`, lysere ruter og teller). Cachen `luke-shell-2026-12-11-kontaktvindu-v559`.
- v560: Fire nye spill mot en annen deltaker (samme oppskrift som Stein, saks, papir: motstander, pott, resultat når begge har valgt eller dagen er over; uten motstander halve potten). Snøballkrig (`snowball`, felt 3×3/4×4/5×5, like mange treskjold og snøballer, rett under halvparten av rutene; poeng = andel treff), Kortduell (`duel`, 3–6 like kort hver i valgt rekkefølge, høyere kort vinner stikket, likt er tap for begge), Nissens lager (`store`, ta en andel; over 100 % til sammen gir 0), Sledelasten (`load`, 3–5 kettlebells 1–10 kg; vekter begge valgte teller ikke, tyngst tar potten, likt deler). Regler i `src/lib/duels.ts` og `luke_duel_move`/`luke_duel_points` (migrering `202612110001_duels.sql`, kjørt i produksjon), visning i `src/components/duel-games.tsx` (dra eller trykk–trykk med `useDrag`). Testene `tests/duels.test.ts` og `supabase/tests/duels.sql`; den ustabile stopptesten i Høyere eller lavere bruker nå første spiller som klarte runde 1. Cachen `luke-shell-2026-12-11-motspill-v560`.
- v561: Motspillene: dra virker i lukevinduet (brikken tegnes inne i `<dialog>` med korrigert posisjon, og bevegelsen følges på hele vinduet med pekerhendelser, også touch). Kortduell: kortene spres fra 2 til ess (ess høyest, `duelValue`): verdiene 2–14 deles i like bolker og ett kort trekkes fra hver; tettere oppsett, og hånda skjules når alle kort ligger på bordet. Kort «utdeling» når spillene åpnes (kort deles ut, felt/lager/slede glir inn, vektene spretter inn). Nissens lager: regelteksten står over lageret. Sledelasten: alle vektene like store, hele håndtaket og rund bunn. Snøfeltene og vektstativet har maks bredde. Cachen `luke-shell-2026-12-11-motspill-dra-v561`.
- v562: Sledelasten: vekter begge valgte, krysses over med et skarpt SVG-kryss (hvitt med svak skygge) midt over vekten, i stedet for den kornete gradientstreken. Cachen `luke-shell-2026-12-11-sledekryss-v562`.
- v563: Snøballkrig: faste, kvadratiske ruter (`grid-template-rows`, brikkene absolutt plassert); skjoldene ligger under ditt felt og snøballene under motstanderens (`footer` i `SnowField`); feltet man legger på, markeres jevnt (ingen tykke rammer på ledige ruter); himmel med snødekt bakke; treff får samme stjerne som når man slår nissen, sentrert bak ballen; flytte mellom ruter ved å dra; raske trykk går ikke tapt. Antallet er to under halvparten av rutene (3/6/11; `snowballCount` og migrering `202612110002_snowball_count.sql`, kjørt i produksjon). Kortduell: egne ryddige kortflater (hjørne + ett stort fargetegn; bildekort beholder figuren), ingen tekstmarkering mens man drar. Forklarings- og ventetekster nevner aldri antall avsender velger. Cachen `luke-shell-2026-12-11-snoballfelt-v563`.
- v564: Sledelasten: vektene som falt av, listes med «og» før den siste («4 og 9 kg», «2, 4 og 9 kg»). Cachen `luke-shell-2026-12-11-og-v564`.
- v565: Kortduell: bildekortene har mindre ramme og figur (`.duel-card.is-face .playing-card-face`), så tall og fargetegn i hjørnene alltid synes. Cachen `luke-shell-2026-12-11-bildekort-v565`.
- v566: Spillekort: ett felles kort for alle konkurranser (`PlayingCard` i `more-games.tsx`, CSS-blokken «Spillekort (v566)» i `globals.css`). Alt skaleres etter kortets bredde (`cqw`), så kortet ser likt ut i Høyere eller lavere og Kortduell; prikkene er like store på alle kort og har avstand til hjørnene; bildekortene har mindre ramme. Kortduell bruker samme kort (prikker igjen, ikke eget stort fargetegn) og samme form (0,7). Nye kortspill skal bruke `PlayingCard` uten egne overstyringer. Cachen `luke-shell-2026-12-11-felleskort-v566`.
- v567: Motspill: instruksen står alltid på samme sted, rett under «Din motstander i dag» (ny `hint`-prop i `DuelFrame`, vises bare mens man velger). Nye motspill skal legge instruksen der, ikke i eget valg-oppsett. Cachen `luke-shell-2026-12-11-instruks-v567`.
- v568: Kortduell: kortet man drar, ser likt ut som i hånden (fjernet `display: block` på `.duel-ghost .playing-card`, som flyttet fargetegnet opp i hjørnet), og har samme bredde som kortet man tok (`--ghost-width` fra `useDrag`). Cachen `luke-shell-2026-12-11-drakort-v568`.
- v569: Motspill og Stjel eller del / Stein, saks, papir: når navnet er kjent, står alltid motstanderens fornavn (`firstNameOf` i `src/lib/duels.ts`) i instruksen, på brettet, i resultatet og i ventetekstene («Resultatet kommer så snart Kari har valgt …», «Kari tok 70 %»). «Motstanderen» brukes bare når ingen er trukket ennå. Boksen «Din motstander i dag» viser fortsatt hele navnet. Cachen `luke-shell-2026-12-11-fornavn-v569`.
- v570: Motspill på mobil: instruksen går like bredt som boksen «Din motstander i dag» (ingen smal maks-bredde, gjelder alle motspill); hånden i Kortduell krymper i stedet for å presse boksen ut av skjermen (`.duel-game > * { min-width: 0 }`, kortene `flex: 0 1 58px`); mindre lager, slede og vekter og mindre luft mellom tekst og ting under 520 px. Cachen `luke-shell-2026-12-11-mobil-v570`.
- v571: Snøballkrig tilbake til rett under halvparten av rutene i skjold og snøballer hver (3 × 3: 4, 4 × 4: 7, 5 × 5: 12) – 6 på 4 × 4 ble for lite. Migrering `202612110003_snowball_count_back.sql`, kjørt i produksjon og kontrollert (4/7/12). Kortduell lavere på mobil (kort maks 46 px på bordet og i hånden, tettere bord). Cachen `luke-shell-2026-12-11-snoball7-v571`.
- v572: Dra uten tekstmarkering på mobil: alt som kan dras (`[data-drag-item]`, `[data-drag]`, kopien som følger fingeren) har `user-select: none` og `-webkit-touch-callout: none` hele tiden, ikke bare under draget (iOS markerte tekst ved langt trykk). Under draget blokkeres `selectstart` i hele dokumentet og eksisterende markering fjernes (`useDragReorder` og `useDrag` i motspillene). Felt man skriver i, er unntatt. Cachen `luke-shell-2026-12-11-ingenmarkering-v572`.
- v573: Nissesleden: sikrere sveip. En retning tas bare når bevegelsen er tydelig (minst 20 px og 1,6 ganger så langt den ene veien som den andre); skrå bevegelser (kroken i en sving eller når fingeren slippes) ga før tilfeldige svinger. Fortsatt sveip samme vei følger bare fingeren, og rett tilbake samme sveip ignoreres. Nettverket påvirker ikke spillet: løkken tar maks 50 ms per bilde, og fremdriften lagres lokalt. Cachen `luke-shell-2026-12-11-sledestyring-v573`.
- v574: Motspill: instruksen bruker vanlig linjebryting (`text-wrap: wrap`) – Safari på iPhone gjorde alle linjene like korte med `pretty`, så teksten så smal ut. Kortduell sier ikke lenger om motstanderen har lagt ut kortene (bare navnet står over motstanderens rad i resultatet). Nissens lager: startteksten og ventetektsten begynner med «Tar dere til sammen 100 % eller mindre …». Cachen `luke-shell-2026-12-11-instruksbredde-v574`.
- v575: Sledelasten: resultatteksten nevner ikke lenger hvilke vekter som falt av (krysset på sleden viser det). Testen for Høyere eller lavere sjekker poengene til den som faktisk stoppet (feilet av og til når den første spilleren tapte første runde). Cachen `luke-shell-2026-12-11-vekttekst-v575`.
- v576: Snøballkrig: et snøslott bak rutene i begge feltene (`SnowCastle` i `duel-games.tsx`): hovedtårn, to tårn og mur av snøblokker med tinder og snø på kantene, port og vinduer. Slottet fyller det meste av feltet og er lyst blågrått, så skjold og snøballer synes. En snøfonn bak og to foran. Forhåndsvisningen i «Legg til» bruker samme komponent. Cachen `luke-shell-2026-12-12-snoslott-v576`.
- v577: Snøballkrig: slottet er høyere (bakken ligger lavere), og hovedtårnet har en spiss snøtopp. Overskriftene er «Forsvar ditt slott» og «Angrip Kari sitt slott» mens man velger, og «Ditt slott» / «Kari sitt slott» i resultatet. Instruksen, startteksten og beskrivelsen i «Legg til» sier forsvar/angrip og slott i stedet for felt. Cachen `luke-shell-2026-12-12-forsvar-v577`.
- v578: Snøballkrig: hovedtårnet har fire tinder som sidetårnene (ikke spiss topp), og hele slottet er hevet så det dekker mer av feltet oppover. Snøstreken på muren går bare mellom sidetårnene. Cachen `luke-shell-2026-12-12-tinder-v578`.
- v579: Motspill: feltet flytter seg ikke lenger når man velger skjold eller snøballer. Valgt knapp fikk 2 px kant og ble høyere; nå er kanten alltid 1 px og den ekstra tegnes innvendig (`.duel-game .rps-choice.is-picked`), og `.snow-field` ligger fast øverst (`align-content: start`). Cachen `luke-shell-2026-12-12-stilltfelt-v579`.
- v580: Nissesleden: under nedtellingen viser samme finger som på «Trykk for å starte» at man drar for å styre (glir høyre, ned, venstre og opp i en løkke, med «Dra for å styre» under; `.sleigh-swipe-hint`). Skjult i forhåndsvisningen i «Legg til». Cachen `luke-shell-2026-12-12-sledefinger-v580`.
- v581: Nissesleden: styringen tolker sveip ut fra kjøreretningen (`steer` i `SleighBlock`): bare bevegelsen på tvers av retningen teller (minst 14 px og minst halvparten så stor som bevegelsen langs), så raske og skrå sveip blir svinger også i høy fart. Måles mot siste sving i køen; køen tar tre svinger; siste bevegelse før fingeren slippes regnes også med. Nedtellingen står høyere og er litt mindre, så fingeren nederst står alene. Cachen `luke-shell-2026-12-12-sledesveip-v581`.
- v582: Nissesleden: trykk på brettet styrer også (`tapSteer`): et trykk uten å dra svinger mot den siden av sleden man trykket på (over/under når den kjører bortover, venstre/høyre når den kjører opp eller ned). Sikring etter at flere i hovedkalenderen 12. des. fikk 1 gave på 6–11 s (den første gaven ligger rett foran sleden, så de fikk ikke styrt i det hele tatt; trolig de strenge sveipene fra v573). Andreas og Henrik («Henki») er nullstilt for sleden i luke 12 (svaret og starten slettet, poengcachen tømt). Cachen `luke-shell-2026-12-12-sledetrykk-v582`.
- v583: Nissesleden: hele skjermen styrer mens sleden kjører, ikke bare brettet (pekerlyttere på `window` i `SleighBlock`; knapper og felt unntatt). På mobil sveipet tommelen ofte nedenfor det lille brettet, og det ble ikke registrert (Henrik fikk 2 gaver på 11 s også etter v582). Siden ruller ikke mens man spiller (`touchmove` stoppes på dokumentet). Henrik nullstilt for sleden i luke 12 igjen. Cachen `luke-shell-2026-12-12-helskjerm-v583`.
- v584: «Svar dag for dag» (eieren): Snøballkrig, Kortduell, Nissens lager og Sledelasten viser motstanderen, trekket og resultatet som Stein, saks, papir (migrering `202612120001_owner_live_duels.sql`: `get_luke_owner_live` tar med de fire blokkene via `luke_duel_pairs`/`luke_duel_points`; `DuelFrame` bruker `given.live[block]` i lesevisning, «Mot X, som ikke har valgt ennå» mens man venter). Jevn avstand mellom boksene i oversiktene (`.timed-quiz` sin egen margin nullet der). Nissesleden: etter en sving i samme sveip kreves en tydelig bevegelse på tvers (30 px og 1,5 × bevegelsen langs) før neste sving; før ga en liten bue med tommelen en ekstra, tilfeldig sving. Cachen `luke-shell-2026-12-12-motstander-v584`.
- v585: Nissesleden: trykk-styringen (`tapSteer`) gjelder bare ekte trykk på selve brettet (under 300 ms og 8 px). Før kunne et kort sveip, eller et trykk utenfor brettet (hele skjermen styrer siden v583), svinge sleden mot fingerens side, altså ofte feil vei. Mens sleden kjører, settes `touch-action: none` på `<html>`, så nettleseren ikke avbryter sveip utenfor brettet. Merk: tjeneren lagrer bare `count` for sleden, så enkeltrunder kan ikke spilles av. Cachen `luke-shell-2026-12-12-sledetrykk2-v585`.
- v586: Terningkast: resultatet ligger på toppen av terningen, og terningen sees ovenfra (`FACE_TURN` legger siden opp; vippingen `rotateX(-55deg) rotateY(17deg)`). Før ble resultatet vist forfra, mens toppen også synes og viste 5 ved 1, 3, 4 og 6. Stian (luke 13) valgte «Ikke 3–4». Tjeneren kastet 4 (riktig tap), men han leste 5 på toppen. Tjenerlogikken var riktig. Cachen `luke-shell-2026-12-13-terningtopp-v586`.
- v587: Terningkast: tilbake til at siden mot personen er resultatet (Martin: det er tallet mot personen som teller, ikke toppen). v586 er reversert. Vippingen er mindre (`rotateX(-8deg) rotateY(12deg)`, før −14/17), så toppen og siden bare så vidt synes og ikke kan leses som resultatet. Cachen `luke-shell-2026-12-13-terningfront-v587`.
- v588: Terningkast: terningen er helt tilbake slik den var før v586 (resultatet forfra, vippingen `rotateX(-14deg) rotateY(17deg)`). Martin vil ha den uendret. Cachen `luke-shell-2026-12-13-terningtilbake-v588`.
- 13. des. (database, ingen ny klientversjon): last. En full `luke_scores` for hovedkalenderen tar ca. 4,5 s. Eieren regnet alltid ferskt, og tom mellomlagring ga mange samtidige beregninger. Kall gikk da over 8 s-grensen, og deltakerne fikk «får ikke kontakt med serveren» (Henrik, Fabian og Mina). Migreringen `202612130001_score_cache_load.sql` (kjørt i prod): `luke_scores_cached` har 60 s levetid for deltakere, egen `luke_owner_score_cache` (15 s) for eier og medhjelpere, og bare ett kall regner om gangen (de andre får forrige svar, eller venter på det ene når ingenting er lagret). Tømmes `luke_score_cache`, tømmes eierens også (utløseren `luke_clear_owner_scores`). Neste steg: gjøre selve `luke_scores` raskere.
- v589: Terningkast: med «Reduser bevegelse» på telefonen slo den globale regelen (alle animasjoner og overganger 0,01 ms) av hoppet og trillingen, så terningen bare byttet tall (Mina). Terningen er nå unntatt (`.die-bounce`, `.die-shadow`, `.die-cube` får 2 s med `!important`). Cachen `luke-shell-2026-12-13-terninghopp-v589`.
- v590: Alle konkurranser er unntatt «Reduser bevegelse»: den globale regelen (animasjoner og overganger 0,01 ms) gjelder ikke i `.competition-block` og drag-spøkelser, og de spillspesifikke reduced-motion-reglene er fjernet (tårn, slå nissen, rytme, nedtelling, tid ute, kombo, motspill, snøball, sledefinger). Nissene i Slå nissen bare dukket opp uten animasjon hos Mina. Resten av appen (luke-åpning, scener, kort) følger fortsatt innstillingen. Det terningspesifikke unntaket fra v589 er erstattet av dette. Cachen `luke-shell-2026-12-13-spillbevegelse-v590`.
- v591: Nissens lager: avsenderen kan legge inn minuspoeng («Minuspoeng over 100 %», `store.minusScore`, 0–100). Tar de to til sammen mer enn 100 %, får begge minus så mange poeng; 0 gir som før ingen poeng. Migreringen `202612130002_store_minus.sql`: ny `luke_duel_points(...,p_minus)` med fem argumenter, brukt i `luke_score_rows` og `get_luke_owner_live`. Klienten: `storePoints`/`duelBlockPoints` tar `minus`, `hasMinus` gjelder nå `store`, merket viser «over 100 %». Forklaringene sier «dere får begge minuspoeng» uten tall. Cachen `luke-shell-2026-12-13-lagerminus-v591`.
- v592: Redigering på flere enheter samtidig. Før la appen bort utkastet i stillhet når en lagring kolliderte med en annen enhet (40001, eller et utdatert utkast ved oppstart): utkastet gikk til én `luke:draft-backup` på enheten, og skyversjonen ble vist. Kopien ble overskrevet ved neste kollisjon, og Martins endringer i «Paulas jul» (luke 17–24, redigert på mobil med Macen åpen) gikk tapt for godt. Nå slår `mergeConflict` (`src/lib/cloud/workspace.ts`) sammen tre versjoner (base, utkast, ny skyversjon), felt for felt og per luke felt for felt. Endringer fra begge enhetene beholdes. Er samme felt endret begge steder, vinner det som er redigert på enheten som lagrer (varsel). Blir den sammenslåtte kalenderen ugyldig, beholdes utkastet helt. `provider.tsx`: konflikt i `syncNow` henter nyeste versjon, slår sammen og lagrer på nytt (opptil 3 ganger, deretter nytt forsøk etter 4 s, aldri forkastet). Oppstart med utdatert utkast slår også sammen. Sikkerhetskopien skrives fortsatt. Test i `tests/cloud.test.ts`. Cachen `luke-shell-2026-12-14-sammenslaing-v592`.
- v593: Eieren ser motstanderen til alle i motspillene («Svar dag for dag»): ny `get_luke_owner_pairs` (migrasjon `202612150001_owner_pairs.sql`) gir partneren per deltaker i Del eller stjel, Stein, saks, papir, Snøballkrig, Kortduell, Nissens lager og Sledelasten, også for dem som ikke har valgt. Vises som et «Motstander»-kort (`OwnerOpponent`) øverst i blokken. «Gårsdagens resultater» og premier: deltakerlista og premiene forhåndslastes for alle mottatte kalendere når appen starter (`src/lib/cloud/warm.ts`), og vinduene vises aldri mens en luke er åpen (venter til luka lukkes), så de ikke dukker opp midt i en quiz. Sledelasten: sleden står midt i boksen, og vektene i sleden fyller plassen sin. Cachen `luke-shell-2026-12-15-motstandere-v593`.
- 6. des. (data): «Slå nissen» i luke 6 nullstilt for Henki, Sigurd og Fabian (flere fingre); Minas quizstart slettet (tregt nett).
