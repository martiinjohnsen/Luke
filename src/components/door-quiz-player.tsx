"use client";
import { useEffect, useId, useRef, useState } from "react";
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
import { authMessage, rpcForUser } from "@/lib/cloud/client";
import { useAccount } from "./account-provider";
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
  // Del opp i vanlige spørsmål og tidsquizgrupper (spørsmål med samme timedGroup).
  const segments: { group?: string; seconds?: number; items: { index: number; question: QuizQuestion }[] }[] = [];
  questions.forEach((question, position) => {
    const group = question.timeLimit ? question.timedGroup ?? "quiz" : undefined;
    const last = segments[segments.length - 1];
    if (last && last.group === group) last.items.push({ index: position + offset, question });
    else segments.push({ group, seconds: question.timeLimit, items: [{ index: position + offset, question }] });
  });
  return (
    <section className="door-quiz-player">
      <h3>{questions.every((question) => question.sentence) ? "Dagens setningsgåte" : questions.length === 1 ? "Dagens spørsmål" : "Dagens quiz"}</h3>
      {segments.map((segment, part) => segment.group ? (
        <TimedSection
          key={`timed-${segment.group}`}
          calendar={calendar}
          day={door.day}
          group={segment.group}
          seconds={segment.seconds ?? 60}
          items={segment.items}
          answers={answers}
          onAnswer={onAnswer}
          readOnly={readOnly}
        />
      ) : segment.items.map(({ index, question }) => (
        <QuestionPlayer
          key={`${part}-${questionKey(door.day, index, question)}`}
          question={question}
          attempt={answers[questionKey(door.day, index, question)]}
          sender={calendar.sender}
          readOnly={readOnly}
          onAnswer={(response) => onAnswer(index, question, response)}
        />
      )))}
    </section>
  );
}
/** Hele minutter som m:ss (brukes for fristen). */
export function clock(seconds: number) {
  const whole = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}
/** Sekunder med hundredeler, f.eks. «2.45 s». */
export function stopwatch(seconds: number) {
  return `${(Math.floor(Math.max(0, seconds) * 100) / 100).toFixed(2)} s`;
}
/** Brukt tid lagret på denne enheten (forhåndsvisning/lokale kalendere, der tjeneren ikke måler). */
export function localTimedTimes(calendarId: string, day: number, group: string): Record<number, number> {
  try { return JSON.parse(localStorage.getItem(`luke:timed-used:${calendarId}:${day}:${group}`) ?? "{}") as Record<number, number>; } catch { return {}; }
}
function saveLocalTimedTimes(calendarId: string, day: number, group: string, times: Record<number, number>) {
  try { localStorage.setItem(`luke:timed-used:${calendarId}:${day}:${group}`, JSON.stringify(times)); } catch {}
}
/** Brukt tid på en tidsquiz (sekunder), når alle spørsmålene er besvart og tiden er registrert. */
export function timedSeconds(items: { index: number; question: QuizQuestion }[], answers: QuizProgress, day: number): number | null {
  const times = items.map(({ index, question }) => answers[questionKey(day, index, question)]?.result?.seconds);
  return times.length && times.every((value) => typeof value === "number") ? Math.max(...(times as number[])) : null;
}
function TimedSection({ calendar, day, group, seconds, items, answers, onAnswer, readOnly }: {
  calendar: AdventCalendar;
  day: number;
  group: string;
  seconds: number;
  items: { index: number; question: QuizQuestion }[];
  answers: QuizProgress;
  onAnswer: (index: number, question: QuizQuestion, response: QuizResponse) => void | Promise<void>;
  readOnly: boolean;
}) {
  const { user } = useAccount();
  const masked = items.some(({ question }) => question.masked);
  const sentence = items.every(({ question }) => question.sentence);
  const label = sentence ? "Setningsgåte" : "Tidsquiz";
  const answeredAny = items.some(({ index, question }) => answers[questionKey(day, index, question)]);
  const [revealed, setRevealed] = useState<{ index: number; question: QuizQuestion }[] | null>(masked ? null : items);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [skew, setSkew] = useState(0), [now, setNow] = useState(() => Date.now());
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  const [localTimes, setLocalTimes] = useState<Record<number, number>>(() => (masked ? {} : localTimedTimes(calendar.id, day, group)));
  const shown = revealed ?? [];
  const elapsed = startedAt === null ? 0 : (now + skew - startedAt) / 1000;
  const remaining = Math.max(0, seconds - elapsed);
  const allAnswered = shown.length > 0 && shown.every(({ index, question }) => answers[questionKey(day, index, question)]);
  const serverUsed = timedSeconds(shown.length ? shown : items, answers, day);
  const localValues = (shown.length ? shown : items).map(({ index }) => localTimes[index]);
  // Lokal tid gjelder bare egne, lokalt rettede svar (aldri andres svar i eierens oversikt).
  const ownLocal = (shown.length ? shown : items).every(({ index, question }) => { const attempt = answers[questionKey(day, index, question)]; return !!attempt && !attempt.result; });
  const used = serverUsed ?? (ownLocal && localValues.length && localValues.every((value) => typeof value === "number") ? Math.max(...(localValues as number[])) : null);
  const running = startedAt !== null && remaining > 0 && !allAnswered && !readOnly;
  async function start() {
    if (busy) return;
    setBusy(true); setError("");
    try {
      if (masked) {
        const { data, error } = await rpcForUser(user?.id ?? null, "start_luke_timed_quiz", { p_calendar_id: calendar.id, p_day: day, p_group: group });
        if (error) throw error;
        const result = data as { startedAt: string; now: string; questions: { index: number; question: QuizQuestion }[] };
        setSkew(Date.parse(result.now) - Date.now());
        setStartedAt(Date.parse(result.startedAt));
        setRevealed(result.questions);
      } else {
        setStartedAt(Date.now());
      }
    } catch (error) { setError(authMessage(error)); }
    finally { setBusy(false); }
  }
  // Allerede startet (svar finnes): hent spørsmålene uten å starte en ny klokke.
  useEffect(() => { if (masked && answeredAny && !revealed) void start(); }, [masked, answeredAny]);
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setNow(Date.now()), 50);
    return () => clearInterval(timer);
  }, [running]);
  const ownerView = readOnly && !masked;
  if (!ownerView && startedAt === null && !answeredAny) {
    if (readOnly) return <div className="timed-quiz timed-quiz-idle"><strong>{label}</strong><p>Ikke startet.</p></div>;
    return (
      <div className="timed-quiz timed-quiz-start">
        <button type="button" className="timed-quiz-tap" disabled={busy} onClick={() => void start()}>
          <Icon name="tap" size={34} />
          <strong>{busy ? "Starter …" : sentence ? "Trykk for å starte setningsgåten" : "Trykk for å starte tidsquizen"}</strong>
          <span className="timed-quiz-limit"><Icon name="hourglass" size={15} />Du har {seconds < 60 ? `${seconds} sekunder` : clock(seconds)}</span>
          <span className="timed-quiz-warning">{sentence ? "Tiden starter når du trykker. Dra ordene til riktig rekkefølge – jo raskere du får setningen riktig, jo flere poeng får du." : "Tiden starter når du trykker. Jo raskere du svarer riktig, jo flere poeng får du. Når tiden er ute, kan du ikke svare mer."}</span>
        </button>
        {error && <p className="form-error" role="alert">{error}</p>}
      </div>
    );
  }
  if (!shown.length) return <div className="timed-quiz"><p role="status">{error || (sentence ? "Henter setningsgåten …" : "Henter tidsquizen …")}</p></div>;
  const locked = readOnly || remaining <= 0 || allAnswered;
  return (
    <div className={`timed-quiz${running ? " is-running" : ""}`}>
      <header className="timed-quiz-header">
        <strong><Icon name="hourglass" size={16} />{label}</strong>
        {running ? <span className={`timed-quiz-clock${remaining <= 10 ? " is-urgent" : ""}`} role="timer" aria-live="off">{stopwatch(remaining)}</span>
          : used !== null ? <span className="timed-quiz-used">{ownerView ? "Brukte" : "Du brukte:"} {stopwatch(used)}</span>
          : allAnswered || (ownerView && shown.every(({ index, question }) => answers[questionKey(day, index, question)])) ? <span className="timed-quiz-used">Fullført</span>
          : startedAt !== null && remaining <= 0 && !readOnly ? <span className="timed-quiz-used is-over">Tiden er ute</span>
          : <span className="timed-quiz-used">Frist {seconds < 60 ? `${seconds} s` : clock(seconds)}</span>}
      </header>
      {running && <progress className="timed-quiz-progress" max={seconds} value={remaining} aria-hidden="true" />}
      {shown.map(({ index, question }) => (
        <QuestionPlayer
          key={questionKey(day, index, question)}
          question={question}
          attempt={answers[questionKey(day, index, question)]}
          sender={calendar.sender}
          readOnly={locked && !answers[questionKey(day, index, question)]}
          onAnswer={async (response) => {
            const at = startedAt === null ? null : (Date.now() + skew - startedAt) / 1000;
            await onAnswer(index, question, response);
            if (at !== null && !masked) setLocalTimes((previous) => {
              const next = { ...previous, [index]: Math.round(Math.min(seconds, at) * 1000) / 1000 };
              saveLocalTimedTimes(calendar.id, day, group, next);
              return next;
            });
          }}
        />
      ))}
    </div>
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
  if (question.type === "order" && question.sentence)
    return <SentencePlayer question={question} attempt={attempt} sender={sender} onAnswer={onAnswer} readOnly={readOnly} />;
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

const sameWord = (a?: string, b?: string) => a !== undefined && b !== undefined && a.trim().toLowerCase() === b.trim().toLowerCase();
/** Setningsgåte: ordene står som brikker på rad og dras (eller trykkes) til riktig plass. */
function SentencePlayer({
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
  const [picked, setPicked] = useState<number | null>(null);
  const moved = useRef(false);
  const row = useRef<HTMLOListElement>(null);
  const shown = attempt?.order ?? order;
  const right = !!attempt && isQuizResponseCorrect(question, attempt);
  const score = attempt ? quizQuestionScore(question, attempt) : 0;
  const solution = attempt ? correctOrder(question, attempt) : [];
  const word = (index: number) => question.options[index];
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
  function down(event: React.PointerEvent<HTMLElement>, position: number) {
    if (locked) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    moved.current = false;
    setDragging(position);
  }
  function drag(event: React.PointerEvent<HTMLElement>) {
    if (dragging === null || !row.current) return;
    const chips = [...row.current.children] as HTMLElement[];
    let target = dragging, best = Infinity;
    chips.forEach((chip, position) => {
      const box = chip.getBoundingClientRect();
      const distance = Math.hypot(event.clientX - (box.left + box.width / 2), (event.clientY - (box.top + box.height / 2)) * 2);
      if (distance < best) { best = distance; target = position; }
    });
    if (target !== dragging) {
      moved.current = true;
      setPicked(null);
      move(dragging, target);
      setDragging(target);
    }
  }
  function up(position: number) {
    setDragging(null);
    if (moved.current || locked) return;
    // Trykk på to ord etter hverandre for å flytte det første dit det andre står.
    if (picked === null) setPicked(position);
    else { move(picked, position); setPicked(null); }
  }
  return (
    <form
      className="quiz-play-question sentence-question"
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
      <p className="quiz-instruction">{attempt ? "Din setning" : "Dra ordene til riktig plass – eller trykk på et ord og så der det skal stå."}</p>
      <ol ref={row} className={`sentence-words${dragging !== null ? " is-dragging" : ""}`} aria-label="Ordene i setningen">
        {shown.map((option, position) => {
          const state = attempt ? (solution[position] === option || sameWord(word(option), word(solution[position])) ? "is-correct" : "is-incorrect") : "";
          return (
            <li
              key={option}
              className={`sentence-word ${state}${dragging === position ? " is-lifted" : ""}${picked === position ? " is-picked" : ""}`}
              onPointerDown={(event) => down(event, position)}
              onPointerMove={drag}
              onPointerUp={() => up(position)}
              onPointerCancel={() => setDragging(null)}
            >
              {word(option)}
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
          <p className="quiz-result-status">{right ? "Helt riktig setning!" : "Ikke helt riktig"}</p>
          <p>{score > 0 ? `+${score}` : score} poeng</p>
          {!right && solution.length === shown.length && (
            <p className="quiz-correct-text">Riktig setning: <strong>{solution.map(word).join(" ")}</strong></p>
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
