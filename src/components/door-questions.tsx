"use client";
import { correctChoices, type QuizQuestion } from "@/lib/model";
import type { DoorIssues } from "@/lib/door-validation";
import { FieldError, validationAttributes } from "./field-validation";
import { Icon } from "./icons";
import { MediaImage } from "./media";
import { useRef, useState } from "react";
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
}: {
  value: QuizQuestion[];
  issues?: DoorIssues;
  onChange: (value: QuizQuestion[]) => void;
  onImage?: (index: number, file?: File) => void;
  uploading?: boolean;
}) {
  function change(index: number, patch: Partial<QuizQuestion>) {
    onChange(
      value.map((question, i) =>
        i === index ? { ...question, ...patch } : question,
      ),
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
                            points: q.points,
                            penalty: q.penalty,
                            partialCredit: type === "choice" ? q.partialCredit : undefined,
                            exactOrder: type === "order" ? q.exactOrder : undefined,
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
            <div className="quiz-scoring-fields">
              <label>{kind === "order" ? (question.exactOrder ? "Poeng for helt riktig rekkefølge" : "Poeng per riktig plassering") : "Poeng for riktig svar"}
                <select value={question.points ?? 1} onChange={event=>change(index,{points:Number(event.target.value)})}>
                  {[0,1,2,3,4,5].map(points=><option key={points} value={points}>{points} poeng</option>)}
                </select>
              </label>
              <label>{kind === "order" ? "Minuspoeng ved feil rekkefølge" : "Minuspoeng for feil svar"}
                <select value={question.penalty === true ? 1 : question.penalty || 0} onChange={event=>change(index,{penalty:Number(event.target.value)})}>
                  {[0,1,2,3,4,5].map(points=><option key={points} value={points}>{points} minuspoeng</option>)}
                </select>
              </label>
              {kind === "order" && <label className="quiz-scoring-check quiz-scoring-toggle"><span className="switch-label"><input type="checkbox" checked={!!question.exactOrder} onChange={event=>change(index,{exactOrder:event.target.checked || undefined})}/><span className="switch"/></span><span>Mottakeren må ha helt riktig rekkefølge for å få poeng</span></label>}
              {kind === "choice" && <label className="quiz-scoring-check quiz-scoring-toggle"><span className="switch-label"><input type="checkbox" checked={!!question.partialCredit} onChange={event=>change(index,{partialCredit:event.target.checked})}/><span className="switch"/></span><span>Gi delpoeng for hvert riktig valgt alternativ</span></label>}
            </div>
            <label>
              Kommentar etter svaret<span className="optional">Valgfritt</span>
              <textarea
                maxLength={1000}
                rows={2}
                placeholder="Vises som en kommentar fra deg etter at mottakeren har svart."
                value={question.explanation}
                onChange={(event) =>
                  change(index, { explanation: event.target.value })
                }
              />
            </label>
            {question.explanationImage && <div className="quiz-comment-image"><MediaImage src={question.explanationImage} alt="Bilde til kommentar etter svaret"/><button type="button" className="button secondary small-button" onClick={()=>change(index,{explanationImage:undefined})}>Fjern bilde</button></div>}
            {onImage && <label className="button secondary small-button quiz-comment-upload">{uploading ? "Laster opp …" : question.explanationImage ? "Bytt kommentarbilde" : "Legg til bilde til kommentaren"}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading} onChange={event=>{onImage(index,event.target.files?.[0]);event.target.value="";}}/></label>}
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
  const [dragging, setDragging] = useState<number | null>(null);
  const list = useRef<HTMLDivElement>(null);
  function move(from: number, to: number) {
    if (to < 0 || to >= options.length || from === to) return;
    const next = [...options];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    onChange(next);
  }
  function dragMove(event: React.PointerEvent<HTMLElement>) {
    if (dragging === null || !list.current) return;
    const boxes = [...list.current.querySelectorAll<HTMLElement>(".order-edit-box")];
    let target = dragging;
    boxes.forEach((box, position) => {
      const rect = box.getBoundingClientRect();
      if (position < dragging && event.clientY < rect.top + rect.height / 2) target = Math.min(target, position);
      if (position > dragging && event.clientY > rect.top + rect.height / 2) target = Math.max(target, position);
    });
    if (target !== dragging) { move(dragging, target); setDragging(target); }
  }
  return (
    <div ref={list} className={`order-edit-list${dragging !== null ? " is-dragging" : ""}`}>
      {options.map((option, i) => (
        <div key={i} className="order-edit-row">
          <span className="order-edit-number" aria-hidden="true">{i + 1}</span>
          <div className={`order-edit-box${dragging === i ? " is-lifted" : ""}`}>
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
              onPointerDown={(event) => { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); setDragging(i); }}
              onPointerMove={dragMove}
              onPointerUp={() => setDragging(null)}
              onPointerCancel={() => setDragging(null)}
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
    </div>
  );
}
