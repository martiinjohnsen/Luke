"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "./icons";

// Viser en liten utgave av forhåndsvisningen øverst i redigeringen når den
// store forhåndsvisningen er rullet ut av syne, og skjuler den igjen når man
// ruller tilbake. Den kan krysses ut; da holder den seg borte til den store
// forhåndsvisningen har vært synlig igjen. Brukes i avatarredigeringen og
// kalenderens utseende.
export function StickyPreview({ children, mini, label }: { children: ReactNode; mini: ReactNode; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [away, setAway] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        const hidden = entry.intersectionRatio < 0.3 && entry.boundingClientRect.top < 200;
        setAway(hidden);
        if (!hidden) setDismissed(false);
      },
      { threshold: [0, 0.3, 0.6, 1] },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const show = away && !dismissed;
  return <>
    <div className="sticky-preview-anchor">
      <div className={`sticky-preview-mini${show ? " is-visible" : ""}`} aria-hidden={!show}>
        <button
          type="button"
          className="sticky-preview-open"
          tabIndex={show ? 0 : -1}
          aria-label={`${label}. Vis stor forhåndsvisning`}
          onClick={() => ref.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
        >
          {mini}
        </button>
        <button
          type="button"
          className="sticky-preview-close"
          tabIndex={show ? 0 : -1}
          aria-label="Skjul den lille forhåndsvisningen"
          onClick={() => setDismissed(true)}
        >
          <Icon name="close" size={14} />
        </button>
      </div>
    </div>
    <div ref={ref} className="sticky-preview-source">{children}</div>
  </>;
}
