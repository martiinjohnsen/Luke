/** Hjelpen (spørsmålstegnet) viser alle stegene; Inspirasjon viser stegene som har et eksempelbilde (screen). */
export const gettingStarted = {
  title: "Slik bruker du Luke",
  description: "Lag en julekalender, fyll lukene med hilsener og konkurranser, og del den med noen du er glad i.",
  steps: [
    {
      icon: "user",
      title: "Logg inn",
      screen: 0,
      body: "Fortsett med Google. Kontoen opprettes første gang, og kalenderne følger deg på både mobil og PC.",
    },
    {
      icon: "calendar",
      title: "Lag en kalender",
      screen: 1,
      body: "Trykk «Ny kalender», gi den et navn og velg hvem den er til. Velg farger, vintermotiv og hvordan lukene åpnes.",
    },
    {
      icon: "gift",
      title: "Fyll lukene",
      screen: 2,
      body: "Trykk på en luke og «+ Legg til». Velg ting som meldinger, bilder, video og skrapelodd, eller konkurranser som quiz, memory og spill.",
    },
    {
      icon: "trophy",
      title: "Konkurranser og poeng",
      screen: null,
      body: "Du bestemmer hvor mange poeng hver konkurranse er verdt. Resultatene vises dag for dag og samlet, og du kan legge til premier.",
    },
    {
      icon: "eye",
      title: "Forhåndsvis",
      screen: null,
      body: "Åpne lukene og prøv konkurransene slik mottakeren ser dem, uten at noe teller.",
    },
    {
      icon: "share",
      title: "Del og samarbeid",
      screen: 3,
      body: "Trykk «Del» for å sende kalenderen til én person eller en gruppe. Inviter en samarbeidspartner hvis dere vil lage den sammen.",
    },
    {
      icon: "bell",
      title: "Følg med",
      screen: null,
      body: "Hilsener og innsendte utfordringer kommer i bjella øverst. Legg Luke på hjemskjermen og slå på varsler for å få beskjed med en gang.",
    },
  ],
} as const;
