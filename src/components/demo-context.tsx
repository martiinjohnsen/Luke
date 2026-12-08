"use client";
import { createContext, useContext } from "react";
/**
 * Forhåndsvisning i «Legg til»-velgeren: konkurransen kjører på denne enheten uten lagring, er startet med en gang,
 * har ingen synlig tid, og starter på nytt (restart) når den er ferdig, så den varer evig.
 */
/** seed: fast tilfeldig tall for denne runden (f.eks. stokkingen i memory), så den ikke endres når man blar forbi. */
export type Demo = { restart: () => void; seed?: number };
export const DemoContext = createContext<Demo | null>(null);
export const useDemo = () => useContext(DemoContext);
