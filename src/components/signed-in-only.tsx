"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import { useAccount } from "./account-provider";

/** Sidene under profilmenyen krever innlogging; ellers en lenke til innloggingen. */
export function SignedInOnly({ children }: { children: ReactNode }) {
  const { user, ready } = useAccount();
  if (!ready) return <p role="status">Åpner …</p>;
  if (!user) return <section className="settings-card"><p>Logg inn for å se dette.</p><Link className="button primary" href="/settings">Logg inn</Link></section>;
  return <>{children}</>;
}
