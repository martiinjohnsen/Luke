"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";

// Viser en liten utgave av forhåndsvisningen øverst i redigeringen når den
// store forhåndsvisningen er rullet ut av syne, og skjuler den igjen når man
// ruller tilbake. Brukes i avatarredigeringen og kalenderens utseende.
export function StickyPreview({ children, mini, label }: { children: ReactNode; mini: ReactNode; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [show, setShow] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => setShow(entry.intersectionRatio < 0.3 && entry.boundingClientRect.top < 200),
      { threshold: [0, 0.3, 0.6, 1] },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return <>
    <div className="sticky-preview-anchor">
      <button
        type="button"
        className={`sticky-preview-mini${show ? " is-visible" : ""}`}
        tabIndex={show ? 0 : -1}
        aria-hidden={!show}
        aria-label={`${label}. Vis stor forhåndsvisning`}
        onClick={() => ref.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
      >
        {mini}
      </button>
    </div>
    <div ref={ref} className="sticky-preview-source">{children}</div>
  </>;
}
