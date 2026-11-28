"use client";
import { useId, useRef, useState } from "react";
import {
  correctChoices,
  correctOrder,
  isQuestionComplete,
  isQuizResponseCorrect,
  quizQuestionScore,
  questionsForDoor,
  type AdventCalendar,
  type Door,
  type QuizQuestion,
  type QuizResponse,
} from "@/lib/model";
import { questionKey, type QuizProgress } from "@/lib/quiz-progress";
import { Icon } from "./icons";
import { authMessage } from "@/lib/cloud/client";
import { MediaImage } from "./media";
export function DoorQuizPlayer({
  door,
  calendar,
  answers,
  onAnswer,
  offset=0,
  readOnly=false,
}: {
  door: Door;
  calendar: AdventCalendar;
  answers: QuizProgress;
  offset?:number;
  readOnly?: boolean;
  onAnswer: (
    index: number,
    question: QuizQuestion,
    response: QuizResponse,
  ) => void | Promise<void>;
}) {
  const questions = questionsForDoor(door, calendar).filter(isQuestionComplete);
  if (!questions.length) return null;
  return (
    <section className="door-quiz-player">
      <h3>{questions.length === 1 ? "Dagens spørsmål" : "Dagens quiz"}</h3>
      {questions.map((question, index) => (
        <QuestionPlayer
          key={questionKey(door.day, index+offset, question)}
          question={question}
          attempt={answers[questionKey(door.day, index+offset, question)]}
          sender={calendar.sender}
          readOnly={readOnly}
          onAnswer={(response) => onAnswer(index+offset, question, response)}
        />
      ))}
    </section>
  );
}
function QuestionPlayer({
  question,
  attempt,
  sender,
  onAnswer,
  readOnly = false,
}: {
  question: QuizQuestion;
  attempt?: QuizResponse;
  sender: string;
  onAnswer: (response: QuizResponse) => void | Promise<void>;
  readOnly?: boolean;
}) {
  const [selected, setSelected] = useState<number[]>([]),
    [text, setText] = useState("");
  const name = useId();
  const [sending, setSending] = useState(false),
    [error, setError] = useState("");
  if (question.type === "order")
    return <OrderQuestionPlayer question={question} attempt={attempt} sender={sender} onAnswer={onAnswer} readOnly={readOnly} />;
  const textQuestion = question.type === "text",
    correct = question.remote
      ? (attempt?.result?.correctAnswers ?? [])
      : correctChoices(question),
    multiple = question.remote ? question.remote.multiple : correct.length > 1;
  const explanation = question.remote
    ? attempt?.result?.explanation
    : question.explanation;
  const explanationImage = question.remote ? attempt?.result?.explanationImage : question.explanationImage;
  const choices =
    attempt?.answers ??
    (attempt?.answer !== undefined ? [attempt.answer] : selected);
  const right = !!attempt && isQuizResponseCorrect(question, attempt);
  const score = attempt ? quizQuestionScore(question, attempt) : 0;
  return (
    <form
      className="quiz-play-question"
      onSubmit={async (event) => {
        event.preventDefault();
        if (attempt || sending) return;
        setSending(true);
        setError("");
        try {
          if (textQuestion && text.trim())
            await onAnswer({ text: text.trim() });
          else if (!textQuestion && selected.length)
            await onAnswer({ answers: [...selected] });
        } catch (error) {
          setError(authMessage(error));
        } finally {
          setSending(false);
        }
      }}
    >
      <h4>{question.title}</h4>
      {textQuestion ? (
        <label className="written-answer-label">
          Ditt svar
          <input
            maxLength={300}
            autoComplete="off"
            spellCheck={false}
            value={attempt?.text ?? text}
            readOnly={!!attempt || readOnly}
            placeholder="Skriv svaret her"
            onChange={(event) => setText(event.target.value)}
            required
          />
        </label>
      ) : (
        <>
          <p className="quiz-instruction">
            {multiple
              ? "Velg alle svarene du mener er riktige."
              : "Velg ett svar."}
          </p>
          <div className="quiz-play-options">
            {question.options.map((option, index) => (
              <label
                key={index}
                className={`quiz-play-option ${attempt && correct.includes(index) ? "is-correct" : attempt && choices.includes(index) ? "is-incorrect" : ""} ${choices.includes(index) ? "is-selected" : ""}`}
              >
                <input
                  type={multiple ? "checkbox" : "radio"}
                  name={name}
                  checked={choices.includes(index)}
                  disabled={!!attempt || sending || readOnly}
                  onChange={(event) =>
                    setSelected((previous) =>
                      multiple
                        ? event.target.checked
                          ? [...previous, index]
                          : previous.filter((value) => value !== index)
                        : [index],
                    )
                  }
                />
                <span className="answer-letter">
                  {String.fromCharCode(65 + index)}
                </span>
                <span className="answer-text">{option}</span>
                {attempt && correct.includes(index) && (
                  <Icon name="check" size={18} />
                )}
              </label>
            ))}
          </div>
        </>
      )}
      {readOnly && !attempt && <p className="quiz-not-answered">Ikke besvart</p>}
      {!attempt && !readOnly && (
        <button
          className="button primary quiz-submit"
          type="submit"
          disabled={sending || (textQuestion ? !text.trim() : !selected.length)}
        >
          {sending ? "Sjekker svaret …" : "Send svar"}
          <Icon name="arrow" size={15} />
        </button>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {attempt && (
        <div
          className={`quiz-result-message ${right ? "is-right" : "is-wrong"}`}
          role="status"
        >
          <p className="quiz-result-status">
            {right ? "Riktig svar!" : "Ikke helt riktig"}
          </p>
          <p>{score > 0 ? `+${score}` : score} poeng</p>
          {textQuestion && !right && (
            <p className="quiz-correct-text">
              Et godkjent svar:{" "}
              <strong>
                {question.remote
                  ? attempt.result?.acceptedAnswer
                  : question.acceptedAnswers?.[0]}
              </strong>
            </p>
          )}
          {(explanation || explanationImage) && (
            <div className="quiz-author-comment">
              <strong>Kommentar fra {sender || "avsender"}</strong>
              {explanation && <p>{explanation}</p>}
              {explanationImage && <MediaImage src={explanationImage} alt="Bilde til kommentaren"/>}
            </div>
          )}
        </div>
      )}
    </form>
  );
}

/** Startrekkefølge: tjeneren har allerede stokket delte spørsmål; lokalt stokkes de her, aldri i riktig rekkefølge. */
function initialOrder(question: QuizQuestion): number[] {
  const indices = question.options.map((_, index) => index);
  if (question.remote) return indices;
  let seed = 2166136261;
  for (const char of question.title + question.options.join("|")) seed = Math.imul(seed ^ char.charCodeAt(0), 16777619) >>> 0;
  for (let i = indices.length - 1; i > 0; i--) {
    seed = Math.imul(seed ^ (seed >>> 13), 16777619) >>> 0;
    const j = seed % (i + 1);
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  if (indices.every((value, position) => value === position)) indices.push(indices.shift()!);
  return indices;
}
function OrderQuestionPlayer({
  question,
  attempt,
  sender,
  onAnswer,
  readOnly = false,
}: {
  question: QuizQuestion;
  attempt?: QuizResponse;
  sender: string;
  onAnswer: (response: QuizResponse) => void | Promise<void>;
  readOnly?: boolean;
}) {
  const [order, setOrder] = useState(() => initialOrder(question));
  const [sending, setSending] = useState(false), [error, setError] = useState("");
  const [dragging, setDragging] = useState<number | null>(null);
  const list = useRef<HTMLOListElement>(null);
  const shown = attempt?.order ?? order;
  const right = !!attempt && isQuizResponseCorrect(question, attempt);
  const score = attempt ? quizQuestionScore(question, attempt) : 0;
  const solution = attempt ? correctOrder(question, attempt) : [];
  const hits = attempt ? shown.filter((value, position) => solution[position] === value).length : 0;
  const explanation = question.remote ? attempt?.result?.explanation : question.explanation;
  const explanationImage = question.remote ? attempt?.result?.explanationImage : question.explanationImage;
  const locked = !!attempt || sending || readOnly;
  function move(from: number, to: number) {
    if (to < 0 || to >= order.length || from === to) return;
    setOrder((previous) => {
      const next = [...previous];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });
  }
  function startDrag(event: React.PointerEvent<HTMLElement>, position: number) {
    if (locked) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(position);
  }
  function dragMove(event: React.PointerEvent<HTMLElement>) {
    if (dragging === null || !list.current) return;
    const items = [...list.current.children] as HTMLElement[];
    let target = dragging;
    items.forEach((item, position) => {
      const box = item.getBoundingClientRect();
      if (position < dragging && event.clientY < box.top + box.height / 2) target = Math.min(target, position);
      if (position > dragging && event.clientY > box.top + box.height / 2) target = Math.max(target, position);
    });
    if (target !== dragging) {
      move(dragging, target);
      setDragging(target);
    }
  }
  return (
    <form
      className="quiz-play-question"
      onSubmit={async (event) => {
        event.preventDefault();
        if (attempt || sending) return;
        setSending(true);
        setError("");
        try {
          await onAnswer({ order: [...order] });
        } catch (error) {
          setError(authMessage(error));
        } finally {
          setSending(false);
        }
      }}
    >
      <h4>{question.title}</h4>
      <p className="quiz-instruction">{attempt ? "Din rekkefølge" : "Dra alternativene i riktig rekkefølge, fra første til siste."}</p>
      <ol ref={list} className={`quiz-order-list${dragging !== null ? " is-dragging" : ""}`}>
        {shown.map((option, position) => {
          const state = attempt ? (solution[position] === option ? "is-correct" : "is-incorrect") : "";
          return (
            <li key={option} className={`quiz-order-item ${state} ${dragging === position ? "is-lifted" : ""}`}>
              <span className="quiz-order-place">{position + 1}</span>
              <span
                className="quiz-order-text"
                onPointerDown={(event) => startDrag(event, position)}
                onPointerMove={dragMove}
                onPointerUp={() => setDragging(null)}
                onPointerCancel={() => setDragging(null)}
              >
                {question.options[option]}
              </span>
              {attempt ? (
                <Icon name={state === "is-correct" ? "check" : "close"} size={16} />
              ) : readOnly ? null : (
                <span className="quiz-order-controls">
                  <button type="button" className="icon-button" aria-label={`Flytt «${question.options[option]}» opp`} disabled={locked || position === 0} onClick={() => move(position, position - 1)}>
                    <Icon name="back" size={13} style={{ transform: "rotate(90deg)" }} />
                  </button>
                  <button type="button" className="icon-button" aria-label={`Flytt «${question.options[option]}» ned`} disabled={locked || position === shown.length - 1} onClick={() => move(position, position + 1)}>
                    <Icon name="back" size={13} style={{ transform: "rotate(-90deg)" }} />
                  </button>
                  <span
                    className="quiz-order-handle"
                    aria-hidden="true"
                    onPointerDown={(event) => startDrag(event, position)}
                    onPointerMove={dragMove}
                    onPointerUp={() => setDragging(null)}
                    onPointerCancel={() => setDragging(null)}
                  >
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg>
                  </span>
                </span>
              )}
            </li>
          );
        })}
      </ol>
      {readOnly && !attempt && <p className="quiz-not-answered">Ikke besvart</p>}
      {!attempt && !readOnly && (
        <button className="button primary quiz-submit" type="submit" disabled={sending}>
          {sending ? "Sjekker svaret …" : "Send svar"}
          <Icon name="arrow" size={15} />
        </button>
      )}
      {error && <p className="form-error" role="alert">{error}</p>}
      {attempt && (
        <div className={`quiz-result-message ${right ? "is-right" : "is-wrong"}`} role="status">
          <p className="quiz-result-status">{right ? "Helt riktig rekkefølge!" : `${hits} av ${shown.length} på riktig plass`}</p>
          <p>{score > 0 ? `+${score}` : score} poeng</p>
          {!right && solution.length === shown.length && (
            <div className="quiz-correct-text">
              Riktig rekkefølge:
              <ol className="quiz-order-solution">{solution.map((option) => <li key={option}>{question.options[option]}</li>)}</ol>
            </div>
          )}
          {(explanation || explanationImage) && (
            <div className="quiz-author-comment">
              <strong>Kommentar fra {sender || "avsender"}</strong>
              {explanation && <p>{explanation}</p>}
              {explanationImage && <MediaImage src={explanationImage} alt="Bilde til kommentaren"/>}
            </div>
          )}
        </div>
      )}
    </form>
  );
}
