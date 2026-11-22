# Betaling for kalenderdeling

## Nå: live Checkout er publisert

Delingsvinduet er aktivert for enkeltperson og gruppe. Produksjon bruker
Stripe live-nøkler, live-webhook og `livemode=true` i Supabase. Koden for
standard Stripe Checkout er publisert, og testmerkingen er fjernet. Offentlig
Checkout åpnet 9. november 2026 med live-nøkkel og riktig pris for
Enkeltperson, 19 kr. Martin har 22. november 2026 meldt at en kunde har betalt
og klargjort en invitasjon. Agenten har ikke kontrollert dette direkte hos
Stripe eller Supabase. Mottakeren fikk ingen e-post fordi Luke bare åpnet et
e-postutkast. Eksisterende
kalendere, invitasjoner, lenker og mottakerfremdrift beholdes.

`src/lib/sharing-mode.ts` har `PAID_SHARING_ENABLED = true`. Stripe-nøklene og
databasens betalingsmodus avgjør om økten er test eller live.

Den tidligere gratisinvitasjonsfunksjonen må ikke være tilgjengelig for nye
invitasjoner i denne modusen. Eksisterende invitasjoner er fremdeles gyldige.

## Betalingsløsning

Enkeltperson koster 19 kr. Gruppe koster 29 kr og gjelder 2–50 mottakere.
Prisene er engangsbeløp for denne kalenderen. Serveren bestemmer beløpene.

Et betalt kjøp lagres i Supabase før mottakerne velges. Kjøpet kan åpnes igjen
fra «Dine delingskjøp». Når invitasjonen klargjøres, bindes kjøpet til de valgte
adressene. Når e-postutsending er konfigurert, sender Luke én separat e-post
til hver mottaker med kundens hilsen eller en standardtekst. Uten slik
konfigurasjon åpnes fortsatt et e-postutkast som kunden må sende selv.
Et klargjort kjøp kan åpnes igjen med samme lenke uten ny betaling.

## Automatisk invitasjonsmail

Serveren støtter Brevo og Resend. For Brevo: verifiser en avsenderadresse i
Brevo og sett `BREVO_API_KEY` og `LUKE_EMAIL_FROM` som serverside
miljøvariabler i Vercel Production. Eksempel: `Luke <din@adresse.no>`.
For Resend: verifiser et domene og bruk `RESEND_API_KEY` og samme
`LUKE_EMAIL_FROM`. Brevo brukes hvis begge tjenestenøkler er satt. Ingen
nøkkel skal ha `NEXT_PUBLIC_`. `LUKE_APP_URL` bestemmer adressen i lenken.

Knappen sender bare automatisk når tjenestenøkkel og avsender finnes.
E-postene sendes hver for seg så gruppemedlemmer ikke ser hverandres adresser.
Et vellykket API-svar betyr at utsendingen er godtatt, ikke at meldingen er
levert til innboksen. Kontroller faktisk levering og eventuelle avvisninger
i valgt e-posttjeneste før løsningen kalles verifisert. Ved feil kan samme betalte kjøp
prøves igjen. Ingen SQL-migrasjon trengs for denne endringen.

## Rabattkode for gratis deling

Delingsvinduet har et rabattkodefelt før Stripe åpnes. En gyldig kode gir
100 % rabatt på én enkeltperson- eller gruppepakke. Koden kontrolleres bare
på serveren mot `LUKE_FREE_SHARE_CODE`; verdien skal legges som Secret i
Vercel Production og aldri i `NEXT_PUBLIC_` eller kildekoden. Koden kan brukes
på nytt, også etter at en tidligere gratis deling er brukt. Den gir et eget
delingskjøp med fullt listebeløp og tilsvarende `discount_amount`, uten
Stripe-økt eller betaling. Mottakergrensene og invitasjonsrettighetene er de
samme som for et betalt kjøp.

Kjør `supabase/migrations/202611220001_share_codes.sql` i Supabase før appen
med kodefelt publiseres. Migrasjonen gjør en serverbegrenset funksjon
tilgjengelig, registrerer rabatt på ordren og viser rabattbeløpet til eieren.
Vanlige Stripe-kjøp har fortsatt `discount_amount=0`. Senere kan egne
rabattkoder med delvis rabatt legges til uten å endre delingsvinduet.

## Oppsett

Historikk: Stripe-testwebhooken og fem hemmelige Production-variabler ble
satt opp i Vercel, og en testrefusjon nådde webhooken med HTTP 200. Den
simulerte refusjonen var ikke et Luke-kjøp og opprettet én refusjonsmarkør
uten ordre i databasen.
Lokal kode er derfor endret slik at refusjoner må ha Lukes merking på
PaymentIntent før de registreres. Rettelsen er publisert i commit `50c4d8d`.
Stripe Workbench viste senere at alle Checkout-forsøk ble avvist med HTTP 400:
kontoen aktiverte Managed Payments som standard, og produktene manglet
avgiftskode. Lokal kode sender nå `managed_payments.enabled=false` for standard
Checkout. Idempotensnøkkelen er endret fra `luke-share-…` til
`luke-share-v2-…`, slik at uferdige ordre kan prøve igjen uten å få det
tidligere 400-svaret. Rettelsen er publisert i `3658aac` og kontrollert ved
at live Checkout åpner. Standard Checkout brukes for Luke.

Betalingsmigreringen er kjørt i Supabase. Tilgangen til å opprette nye
gratisinvitasjoner er stengt, og
`luke_free_sharing_ready()` skal returnere `0`. Bare å legge inn Stripe-nøkler
aktiverer ikke betaling; kodeflagget styrer vinduet.

Live-oppsettet ble fullført samme kveld: en begrenset Stripe live-nøkkel for
engangsbetalinger, live-webhook til
`https://luke-kalender.vercel.app/api/stripe/webhook`, tre live Stripe-variabler
i Vercel Production og `configure_luke_billing(true)` i Supabase-prosjekt
`rybrqiicknqjmoimiegx`. Deployen for `77fcc7b` ble «Ready». Ingen
nøkkelverdier er lagret i kildekoden eller denne dokumentasjonen.

Servervariablene er `STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY`,
`STRIPE_WEBHOOK_SECRET`, `SUPABASE_SERVICE_ROLE_KEY` og `LUKE_APP_URL`.
Ingen hemmelig nøkkel har `NEXT_PUBLIC_`-prefiks eller legges i nettleseren.

Kort og tilgjengelige betalingsmåter vises av Stripe. Apple Pay krever et
registrert domene og en støttet enhet/nettleser. Andre betalingsmåter, som
Vipps, må være tilgjengelige og aktivert på Stripe-kontoen. Appen lover ikke
en betalingsmåte før Stripe tilbyr den.

## Kontroll etter live-oppsett

Live Checkout er kontrollert for Enkeltperson til 19 kr. Kontroller Gruppe
til 29 kr ved behov. Martin gjennomfører én faktisk betaling og kontrollerer
at den gir «Betalt» og åpner invitasjonsformen. Lukk vinduet før mottakerne
fylles inn, åpne deling igjen og kontroller at kjøpet fortsatt er betalt.
Klargjør en e-post og prøv «Send på nytt». Martin gjør selv den visuelle
gjennomgangen.

Stripe-webhooken er `/api/stripe/webhook` og mottar
`checkout.session.completed` og `checkout.session.async_payment_succeeded`.
Den registrerer også fulle refusjoner med `charge.refunded`.
Signaturen kontrolleres mot den urørte forespørselskroppen. Statusen i Stripe,
NOK-beløpet, kjøperen, kalenderen, pakken og test/live-modusen må stemme før
deling åpnes. Gjenåpning kontrollerer også uferdige kjøp direkte mot Stripe.

Testkjøp kan ikke brukes til ny deling i live-modus. Eventuelle testinvitasjoner
bør gjennomgås før offentlig lansering. Full refusjon sperrer kjøpet for ny
deling; eksisterende mottakertilgang trekkes tilbake i Luke om nødvendig.

Refusjoner gjennomføres i Stripe. En full refusjon sperrer kjøpet for ny
deling, også hvis betalingsvarslene kommer i motsatt rekkefølge. Trekk også
tilbake invitasjonen i Luke dersom en eksisterende mottaker skal miste
tilgangen. Kalender- og quizfremdrift slettes ikke ved tilbaketrekking.
