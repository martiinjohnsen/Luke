"use client";
import { createContext, useContext } from "react";
/**
 * Forhåndsvisning i «Legg til»-velgeren: konkurransen kjører på denne enheten uten lagring, er startet med en gang,
 * har ingen synlig tid, og starter på nytt (restart) når den er ferdig, så den varer evig.
 */
export type Demo = { restart: () => void };
export const DemoContext = createContext<Demo | null>(null);
export const useDemo = () => useContext(DemoContext);
