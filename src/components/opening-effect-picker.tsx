"use client";
import type { DoorEffect } from "@/lib/model";

const effects = [
  ["none", "Ingen"],
  ["snow", "Snøfall"],
  ["sparkles", "Stjerner"],
  ["confetti", "Konfetti"],
  ["hearts", "Hjerter"],
  ["fireworks", "Fyrverkeri"],
  ["glow", "Juleglød"],
] as const;

export function OpeningEffectPicker({
  value,
  onChange,
}: {
  value: DoorEffect;
  onChange: (effect: DoorEffect) => void;
}) {
  return (
    <section className="opening-effect-settings" aria-label="Åpningseffekt">
      <div className="effect-settings-heading">
        <h3>Legg til åpningseffekt</h3>
      </div>
      <div className="effect-options" aria-label="Velg åpningseffekt">
        {effects.map(([effect, label]) => (
          <button
            key={effect}
            type="button"
            className={value === effect ? "selected" : ""}
            aria-pressed={value === effect}
            onClick={() => onChange(effect)}
          >
            {label}
          </button>
        ))}
      </div>
      <p className="field-help">Velg en effekt for å se den over luka, slik mottakeren ser den. Trykk på den igjen for å se den på nytt.</p>
    </section>
  );
}
