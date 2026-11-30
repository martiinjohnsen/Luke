"use client";
import { correctChoices, type AuthorNote, type QuizQuestion } from "@/lib/model";
import type { DoorIssues } from "@/lib/door-validation";
import { FieldError, validationAttributes } from "./field-validation";
import { Icon } from "./icons";
import { MediaImage } from "./media";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useDragReorder } from "./drag-reorder";
import { validOrder } from "@/lib/model";

/** Maks poeng og minuspoeng for en konkurranse (0–100 hver). */
export function ScoreFields({ max, minus, onChange, withMinus = true }: { max: number; minus: number; onChange: (value: { max: number; minus: number }) => void; withMinus?: boolean }) {
  return (
    <div className="quiz-scoring-fields score-fields">
      <label className="score-field"><span className="score-field-label">Maks poeng<small>0–100</small></span><ScoreInput label="Maks poeng" value={max} onChange={(value) => onChange({ max: value, minus })} /></label>
      {withMinus && <label className="score-field"><span className="score-field-label">Minuspoeng ved feil<small>0–100</small></span><ScoreInput label="Minuspoeng ved feil" value={minus} onChange={(value) => onChange({ max, minus: value })} /></label>}
    </div>
  );
}
/**
 * Poengfelt: skriv inn tallet, eller bla med musehjulet/to fingre på styreflaten mens pekeren er over
 * feltet (PC). «p» står rett bak tallet så det er tydelig at det er poeng.
 */
export function ScoreInput({ value, onChange, label, max = 100 }: { value: number; onChange: (value: number) => void; label: string; max?: number }) {
  const [text, setText] = useState(String(value));
  const [focused, setFocused] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  const latest = useRef({ value, onChange, max });
  latest.current = { value, onChange, max };
  useEffect(() => {
    const element = box.current;
    if (!element) return;
    let rest = 0;
    const wheel = (event: WheelEvent) => {
      // Bare med mus/styreflate: siden skal ikke rulle mens man justerer poengene.
      event.preventDefault();
      rest += event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY;
      const steps = Math.trunc(rest / 24);
      if (!steps) return;
      rest -= steps * 24;
      const { value: current, onChange: update, max: top } = latest.current;
      const next = Math.max(0, Math.min(top, current - steps));
      if (next !== current) { update(next); setText(String(next)); }
    };
    element.addEventListener("wheel", wheel, { passive: false });
    return () => element.removeEventListener("wheel", wheel);
  }, []);
  const shown = focused ? text : String(value);
  return (
    <span ref={box} className="score-input" style={{ ["--digits" as string]: Math.max(1, shown.length) }}>
      <input
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        maxLength={3}
        aria-label={`${label} (poeng)`}
        value={shown}
        onFocus={(event) => { setText(String(value)); setFocused(true); const input = event.currentTarget; requestAnimationFrame(() => input.select()); }}
        onBlur={() => setFocused(false)}
        onKeyDown={(event) => {
          if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
          event.preventDefault();
          const next = Math.max(0, Math.min(max, value + (event.key === "ArrowUp" ? 1 : -1)));
          onChange(next); setText(String(next));
        }}
        onChange={(event) => {
          // Ingen ledende nuller («020» blir «20»).
          const digits = event.target.value.replace(/[^0-9]/g, "").replace(/^0+(?=\d)/, "").slice(0, 3);
          setText(digits);
          if (digits !== "") onChange(Math.min(max, Number(digits)));
        }}
      />
      <span className="score-input-unit" aria-hidden="true">p</span>
    </span>
  );
}
export type AudioInputRender = (value: string | undefined, onChange: (source: string | undefined) => void) => ReactNode;
export function blankQuestion(
  type: "choice" | "text" | "order" = "choice",
): QuizQuestion {
  if (type === "order")
    return { type, title: "", options: ["", "", ""], answerIndex: 0, explanation: "" };
  return type === "text"
    ? {
      type,
      title: "",
      options: [],
      answerIndex: 0,
      acceptedAnswers: [""],
      explanation: "",
    }
    : {
      type,
      title: "",
      options: ["", "", ""],
      answerIndex: 0,
      correctAnswers: [],
      explanation: "",
    };
}
export function DoorQuestionsEditor({
  value,
  onChange,
  issues = {},
  onImage,
  uploading = false,
  audioInput,
}: {
  value: QuizQuestion[];
  issues?: DoorIssues;
  onChange: (value: QuizQuestion[]) => void;
  onImage?: (index: number, file?: File) => void;
  uploading?: boolean;
  audioInput?: AudioInputRender;
}) {
  function change(index: number, patch: Partial<QuizQuestion>) {
    onChange(
      value.map((question, i) => {
        if (i !== index) return question;
        const next = { ...question, ...patch };
        // En valgt rekkefølge gjelder bare så lenge antallet alternativer er det samme.
        if (next.shuffle && (next.type !== "order" || !validOrder(next.shuffle, next.options.length))) delete next.shuffle;
        return next;
      }),
    );
  }
  function move(index: number, direction: number) {
    const next = [...value];
    [next[index], next[index + direction]] = [
      next[index + direction],
      next[index],
    ];
    onChange(next);
  }
  return (
    <div className="door-questions-form">
      {value.map((question, index) => {
        const correct = correctChoices(question),
          kind = question.type ?? "choice",
          text = kind === "text";
        return (
          <section key={index} className="question-edit-card">
            <header>
              <h4>Spørsmål {index + 1}</h4>
              <div className="question-actions">
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`Flytt spørsmål ${index + 1} opp`}
                  disabled={index === 0}
                  onClick={() => move(index, -1)}
                >
                  <Icon
                    name="back"
                    size={14}
                    style={{ transform: "rotate(90deg)" }}
                  />
                </button>
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`Flytt spørsmål ${index + 1} ned`}
                  disabled={index === value.length - 1}
                  onClick={() => move(index, 1)}
                >
                  <Icon
                    name="back"
                    size={14}
                    style={{ transform: "rotate(-90deg)" }}
                  />
                </button>
                <button
                  type="button"
                  className="block-remove"
                  aria-label={`Fjern spørsmål ${index + 1}`}
                  onClick={() => onChange(value.filter((_, i) => i !== index))}
                >
                  <Icon name="trash" size={15} />
                </button>
              </div>
            </header>
            <div
              className="question-type-switch"
              aria-label={`Spørsmålstype for spørsmål ${index + 1}`}
            >
              {(
                [
                  ["choice", "Alternativer"],
                  ["text", "Skriv riktig"],
                  ["order", "Riktig rekkefølge"],
                ] as const
              ).map(([type, label]) => (
                <button
                  key={type}
                  type="button"
                  aria-pressed={kind === type}
                  className={kind === type ? "selected" : ""}
                  onClick={() => {
                    if (kind === type) return;
                    const next = blankQuestion(type);
                    const keepOptions = type !== "text" && kind !== "text" && question.options.length >= 2;
                    onChange(
                      value.map((q, i) =>
                        i === index
                          ? {
                            ...next,
                            ...(keepOptions ? { options: q.options } : {}),
                            title: q.title,
                            explanation: q.explanation,
                            explanationImage: q.explanationImage,
                            maxScore: q.maxScore,
                            minusScore: q.minusScore,
                          }
                          : q,
                      ),
                    );
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
            <label>
              Spørsmål
              <input
                {...validationAttributes(issues, `quiz-${index}-title`)}
                maxLength={200}
                placeholder="Hva vil du spørre om?"
                value={question.title}
                onChange={(event) =>
                  change(index, { title: event.target.value })
                }
              />
              <FieldError issues={issues} field={`quiz-${index}-title`} />
            </label>
            {text ? (
              <>
                <label>
                  Godkjente svar
                  <textarea
                    {...validationAttributes(issues, `quiz-${index}-answers`)}
                    rows={3}
                    maxLength={6020}
                    placeholder={"For eksempel:\nJulenissen\nNissen"}
                    value={(question.acceptedAnswers ?? [""]).join("\n")}
                    onChange={(event) =>
                      change(index, {
                        acceptedAnswers: event.target.value
                          .split("\n")
                          .slice(0, 20)
                          .map((answer) => answer.slice(0, 300)),
                      })
                    }
                  />
                  <FieldError issues={issues} field={`quiz-${index}-answers`} />
                </label>
                <p className="field-help">
                  Ett svar eller en svarvariant per linje. Store og små
                  bokstaver teller likt.
                </p>
              </>
            ) : kind === "order" ? (
              <>
                <p className="field-help">
                  Skriv alternativene i riktig rekkefølge, fra første til siste. Dra dem for å endre
                  rekkefølgen. Mottakeren får dem stokket og må dra dem på plass.
                </p>
                <OrderOptionsEditor
                  options={question.options}
                  questionNumber={index + 1}
                  issues={issues}
                  issuePrefix={`quiz-${index}`}
                  onChange={(options) => change(index, { options })}
                />
                <FieldError issues={issues} field={`quiz-${index}-correct`} />
                {question.options.length < 12 && (
                  <button
                    type="button"
                    className="text-link add-option"
                    onClick={() => change(index, { options: [...question.options, ""] })}
                  >
                    <Icon name="plus" size={14} />
                    Legg til alternativ
                  </button>
                )}
              </>
            ) : (
              <>
                <p className="field-help">
                  Merk alle riktige svar. Du kan legge til opptil 12
                  alternativer.
                </p>
                <div className="answer-options-editor" {...validationAttributes(issues, `quiz-${index}-correct`)}>
                  {question.options.map((option, i) => (
                    <div key={i} className="answer-option-row">
                      <input
                        type="checkbox"
                        checked={correct.includes(i)}
                        aria-label={`Spørsmål ${index + 1}: Alternativ ${i + 1} er riktig`}
                        onChange={(event) => {
                          const selected = event.target.checked
                            ? [...correct, i]
                            : correct.filter((answer) => answer !== i);
                          change(index, {
                            correctAnswers: selected,
                            answerIndex: selected[0] ?? 0,
                          });
                        }}
                      />
                      <input
                        {...validationAttributes(issues, `quiz-${index}-option-${i}`)}
                        aria-label={`Spørsmål ${index + 1}, svaralternativ ${i + 1}`}
                        maxLength={180}
                        placeholder={`Svaralternativ ${i + 1}`}
                        value={option}
                        onChange={(event) =>
                          change(index, {
                            options: question.options.map((text, position) =>
                              position === i ? event.target.value : text,
                            ),
                          })
                        }
                      />

                      <button
                        type="button"
                        className="icon-button"
                        aria-label={`Fjern svaralternativ ${i + 1}`}
                        disabled={question.options.length <= 2}
                        onClick={() => {
                          const selected = correct
                            .filter((answer) => answer !== i)
                            .map((answer) =>
                              answer > i ? answer - 1 : answer,
                            );
                          change(index, {
                            options: question.options.filter(
                              (_, position) => position !== i,
                            ),
                            correctAnswers: selected,
                            answerIndex: selected[0] ?? 0,
                          });
                        }}
                      >
                        <Icon name="close" size={15} />
                      </button>
                      <FieldError issues={issues} field={`quiz-${index}-option-${i}`} />
                    </div>
                  ))}
                </div>
                <FieldError issues={issues} field={`quiz-${index}-correct`} />
                {question.options.length < 12 && (
                  <button
                    type="button"
                    className="text-link add-option"
                    onClick={() =>
                      change(index, { options: [...question.options, ""] })
                    }
                  >
                    <Icon name="plus" size={14} />
                    Legg til svaralternativ
                  </button>
                )}
              </>
            )}
            {kind !== "order" && !text && (
              <label className={`quiz-scoring-check quiz-scoring-toggle any-correct-toggle${correct.length < 2 ? " is-off" : ""}`}>
                <span className="switch-label"><input type="checkbox" disabled={correct.length < 2} checked={correct.length >= 2 && !!question.anyCorrect} onChange={(event) => change(index, { anyCorrect: event.target.checked || undefined })} /><span className="switch" /></span>
                <span>{correct.length >= 2 && question.anyCorrect ? "Holder å velge ett av de riktige svarene" : "Må velge alle de riktige svarene"}</span>
              </label>
            )}
            {kind === "order" && <ShuffleEditor question={question} onChange={(shuffle) => change(index, { shuffle })} />}
            <CommentEditor
              question={question}
              onChange={(patch) => change(index, patch)}
              onImage={onImage ? (file) => onImage(index, file) : undefined}
              uploading={uploading}
              audioInput={audioInput}
            />
          </section>
        );
      })}
      <button
        type="button"
        className="button secondary small-button"
        disabled={value.length >= 32}
        onClick={() => onChange([...value, blankQuestion()])}
      >
        <Icon name="plus" size={15} />
        Legg til spørsmål
      </button>
    </div>
  );
}

/** Alternativene i «Riktig rekkefølge»: samme bokser som mottakeren ser, men med skrivefelt. */
function OrderOptionsEditor({ options, questionNumber, issues, issuePrefix, onChange }: {
  options: string[];
  questionNumber: number;
  issues: DoorIssues;
  issuePrefix: string;
  onChange: (options: string[]) => void;
}) {
  // Latest options, so a drag can move several steps before React re-renders.
  const latest = useRef(options);
  latest.current = options;
  function move(from: number, to: number) {
    const current = latest.current;
    if (to < 0 || to >= current.length || from === to) return;
    const next = [...current];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    latest.current = next;
    onChange(next);
  }
  const drag = useDragReorder({ onMove: move });
  return (
    <div ref={(element) => { drag.container.current = element; }} className={`order-edit-list${drag.dragging ? " is-dragging" : ""}`}>
      {options.map((option, i) => (
        <div key={i} data-drag-item className="order-edit-row">
          <span className="order-edit-number" aria-hidden="true">{i + 1}</span>
          <div data-drag-box className={`order-edit-box${drag.lifted === i ? " is-placeholder" : ""}`}>
            <input
              {...validationAttributes(issues, `${issuePrefix}-option-${i}`)}
              aria-label={`Spørsmål ${questionNumber}, plass ${i + 1}`}
              maxLength={180}
              placeholder={`Plass ${i + 1}`}
              value={option}
              onChange={(event) => onChange(options.map((text, position) => position === i ? event.target.value : text))}
            />
            <button
              type="button"
              className="icon-button order-edit-arrow"
              aria-label={`Flytt plass ${i + 1} opp`}
              disabled={i === 0}
              onClick={() => move(i, i - 1)}
            >
              <Icon name="back" size={13} style={{ transform: "rotate(90deg)" }} />
            </button>
            <button
              type="button"
              className="icon-button order-edit-arrow"
              aria-label={`Flytt plass ${i + 1} ned`}
              disabled={i === options.length - 1}
              onClick={() => move(i, i + 1)}
            >
              <Icon name="back" size={13} style={{ transform: "rotate(-90deg)" }} />
            </button>
            <button
              type="button"
              className="icon-button order-edit-remove"
              aria-label={`Fjern plass ${i + 1}`}
              disabled={options.length <= 2}
              onClick={() => onChange(options.filter((_, position) => position !== i))}
            >
              <Icon name="close" size={14} />
            </button>
            <button
              type="button"
              className="order-edit-grip"
              aria-label={`Flytt plass ${i + 1}. Dra, eller bruk pil opp og ned.`}
              {...drag.handlers(i)}
              onKeyDown={(event) => {
                const next = event.key === "ArrowUp" ? i - 1 : event.key === "ArrowDown" ? i + 1 : -1;
                if (next < 0 || next >= options.length) return;
                event.preventDefault();
                move(i, next);
              }}
            >
              <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg>
            </button>
          </div>
          <FieldError issues={issues} field={`${issuePrefix}-option-${i}`} />
        </div>
      ))}
      {drag.lifted !== null && drag.ghost(<div className="order-edit-box is-ghost"><span className="order-edit-ghost-text">{options[drag.lifted] || `Plass ${drag.lifted + 1}`}</span></div>)}
    </div>
  );
}

/** Kommentar til besvarelsen: tekst, et lite bilde og/eller en lydhilsen. Vises etter at mottakeren har svart. */
export function CommentEditor({ question, onChange, onImage, uploading = false, audioInput }: {
  question: AuthorNote;
  onChange: (patch: Partial<AuthorNote>) => void;
  onImage?: (file?: File) => void;
  uploading?: boolean;
  audioInput?: AudioInputRender;
}) {
  return (
    <div className="answer-comment-editor">
      <label>
        Kommentar til besvarelsen<span className="optional">Valgfritt</span>
        <textarea
          maxLength={1000}
          rows={2}
          placeholder="Vises som en kommentar fra deg etter at mottakeren har svart."
          value={question.explanation ?? ""}
          onChange={(event) => onChange({ explanation: event.target.value })}
        />
      </label>
      {question.explanationImage && <div className="quiz-comment-image"><MediaImage src={question.explanationImage} alt="Bilde til kommentaren"/><button type="button" className="button secondary small-button" onClick={() => onChange({ explanationImage: undefined })}>Fjern bilde</button></div>}
      <div className="answer-comment-media">
        {onImage && <label className="button secondary small-button quiz-comment-upload"><Icon name="image" size={15} />{uploading ? "Laster opp …" : question.explanationImage ? "Bytt bilde" : "Legg til bilde"}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading} onChange={event=>{onImage(event.target.files?.[0]);event.target.value="";}}/></label>}
      </div>
      {audioInput && <div className="answer-comment-audio">{audioInput(question.explanationAudio, (source) => onChange({ explanationAudio: source || undefined }))}</div>}
    </div>
  );
}

/** Stabil «tilfeldig» rekkefølge (aldri riktig rekkefølge) som utgangspunkt når eieren vil velge selv. */
export function suggestedShuffle(count: number, seedText: string): number[] {
  const indices = Array.from({ length: count }, (_, index) => index);
  let seed = 2166136261;
  for (const char of seedText) seed = Math.imul(seed ^ char.charCodeAt(0), 16777619) >>> 0;
  for (let i = indices.length - 1; i > 0; i--) {
    seed = Math.imul(seed ^ (seed >>> 13), 16777619) >>> 0;
    const j = seed % (i + 1);
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  if (count > 1 && indices.every((value, position) => value === position)) indices.push(indices.shift()!);
  return indices;
}

/** Eieren velger rekkefølgen mottakeren ser alternativene/ordene i (ellers tilfeldig). */
export function ShuffleEditor({ question, onChange, words = false }: { question: QuizQuestion; onChange: (shuffle: number[] | undefined) => void; words?: boolean }) {
  const count = question.options.length;
  const chosen = question.shuffle && validOrder(question.shuffle, count) ? question.shuffle : undefined;
  const latest = useRef(chosen);
  latest.current = chosen;
  const drag = useDragReorder({
    disabled: !chosen,
    onMove: (from, to) => {
      if (!latest.current) return;
      const next = [...latest.current];
      latest.current = next;
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      onChange(next);
    },
  });
  if (count < 2) return null;
  const solved = !!chosen && chosen.every((value, position) => value === position || question.options[value]?.trim().toLowerCase() === question.options[position]?.trim().toLowerCase());
  return (
    <div className="shuffle-editor">
      <label className="quiz-scoring-check quiz-scoring-toggle">
        <span className="switch-label"><input type="checkbox" checked={!!chosen} onChange={(event) => onChange(event.target.checked ? suggestedShuffle(count, question.title + question.options.join("|")) : undefined)} /><span className="switch" /></span>
        <span>Velg selv rekkefølgen mottakeren ser {words ? "ordene" : "alternativene"} i</span>
      </label>
      {chosen ? (
        <>
          <p className="field-help">Dra {words ? "ordene" : "boksene"} slik mottakeren skal se dem før de begynner.</p>
          <ol ref={(element) => { drag.container.current = element; }} className={`sentence-words shuffle-words${drag.dragging ? " is-dragging" : ""}`}>
            {chosen.map((option, position) => (
              <li key={option} data-drag-item className={`sentence-word${drag.lifted === position ? " is-placeholder" : ""}`} {...drag.handlers(position)}>
                {question.options[option] || `Alternativ ${option + 1}`}
              </li>
            ))}
          </ol>
          {drag.lifted !== null && drag.ghost(<span className="sentence-word is-ghost">{question.options[chosen[drag.lifted]] || `Alternativ ${chosen[drag.lifted] + 1}`}</span>)}
          {solved && <p className="field-help shuffle-warning">Nå står de i riktig rekkefølge – mottakeren får gåten ferdig løst.</p>}
        </>
      ) : (
        <p className="field-help">Mottakeren får {words ? "ordene" : "alternativene"} i en tilfeldig rekkefølge.</p>
      )}
    </div>
  );
}
