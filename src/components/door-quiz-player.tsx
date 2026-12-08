"use client";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import {
  anyCorrectApplies,
  correctChoices,
  correctOrder,
  orderHits,
  validOrder,
  isQuestionComplete,
  isQuizResponseCorrect,
  questionsForDoor,
  type AdventCalendar,
  type Door,
  type QuizQuestion,
  type QuizResponse,
} from "@/lib/model";
import { questionKey, type QuizProgress } from "@/lib/quiz-progress";
import { Icon } from "./icons";
import { centerCompetition, confirmStart, startDelay } from "@/lib/center-competition";
import { useDragReorder } from "./drag-reorder";
import { authMessage, rpcForUser, rpcWithRetry } from "@/lib/cloud/client";
import { useAccount } from "./account-provider";
import { AudioPlayer, MediaImage } from "./media";
import { VideoBlock } from "./door-content";
import { youtubeId } from "@/lib/model";
import { localQuizScore, quizScoring, type BlockScore, type DayScores } from "@/lib/scoring";
import { ScoreBadge, ScoreLine, useServerDayScores } from "./score-parts";
export function DoorQuizPlayer({
  door,
  calendar,
  answers,
  onAnswer,
  offset=0,
  readOnly=false,
  blockId="quiz",
  scores,
}: {
  door: Door;
  calendar: AdventCalendar;
  answers: QuizProgress;
  offset?:number;
  readOnly?: boolean;
  /** Quizblokken («quiz», «quiz:2», «quiz:3») poengene hører til. */
  blockId?: string;
  /** Poeng fra tjeneren (oversikten); ellers hentes eller regnes de ut. */
  scores?: DayScores;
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
  const scoring = quizScoring(questions);
  // Poengboksen står alltid ved overskriften, også mens man spiller og etterpå (som i de andre konkurransene).
  return (
    <section className="door-quiz-player">
      {!readOnly && <h3 className="competition-heading">
        <CompetitionMarks questions={questions} />
        <span>{questions.every((question) => question.sentence) ? (questions.some((question) => question.letters) ? "Ordgåte" : "Setningsgåte") : "Quiz"}</span>
        <ScoreBadge scoring={scoring} />
      </h3>}
      {segments.map((segment, part) => segment.group ? (
        <TimedSection
          key={`timed-${segment.group}`}
          calendar={calendar}
          day={door.day}
          group={segment.group}
          blockId={blockId}
          scores={scores}
          seconds={segment.seconds ?? 60}
          items={segment.items}
          answers={answers}
          onAnswer={onAnswer}
          readOnly={readOnly}
        />
      ) : (
        <PlainSection key={`plain-${part}`} calendar={calendar} day={door.day} blockId={blockId} scores={scores} items={segment.items} answers={answers} onAnswer={onAnswer} readOnly={readOnly} />
      ))}
    </section>
  );
}
type Items = { index: number; question: QuizQuestion }[];
/** Poengene for én quizblokk når den er ferdig: fra oversikten, fra tjeneren (mottakere) eller regnet ut lokalt. */
function useQuizBlockScore(calendar: AdventCalendar, day: number, blockId: string, items: Items, answers: QuizProgress, finished: boolean, readOnly: boolean, given?: DayScores): BlockScore | null {
  const remote = items.some(({ question }) => question.remote);
  const answered = items.filter(({ index, question }) => answers[questionKey(day, index, question)]).length;
  const server = useServerDayScores(calendar, day, `${answered}:${finished}`, remote && !readOnly && !given && finished);
  if (given) return given[blockId] ?? null;
  if (!finished && !readOnly) return null;
  if (remote) return server?.[blockId] ?? null;
  const group = items.find(({ question }) => question.timeLimit)?.question.timedGroup ?? "quiz";
  let started: number | null = null;
  try { const saved = localStorage.getItem(`luke:timed-start:v2:${calendar.id}:${day}:${group}`); if (saved) started = Number(saved) || Date.parse(saved) || null; } catch {}
  const score = localQuizScore(day, items, answers, started);
  return score.done ? score : null;
}
function PlainSection({ calendar, day, blockId, scores, items, answers, onAnswer, readOnly }: {
  calendar: AdventCalendar; day: number; blockId: string; scores?: DayScores; items: Items; answers: QuizProgress;
  onAnswer: (index: number, question: QuizQuestion, response: QuizResponse) => void | Promise<void>; readOnly: boolean;
}) {
  const finished = items.every(({ index, question }) => answers[questionKey(day, index, question)]);
  const score = useQuizBlockScore(calendar, day, blockId, items, answers, finished, readOnly, scores);
  const footer = items.length > 0 && (readOnly ? !!score : finished) ? (
    <div className="quiz-block-score" role="status">
      <strong>{readOnly ? "Poeng" : items.length > 1 ? "Quizen er ferdig" : "Ferdig"}</strong>
      {score ? <ScoreLine score={score} /> : <p className="score-points">Regner ut poeng …</p>}
    </div>
  ) : null;
  // Poengene står inne i det siste spørsmålskortet, så det er tydelig at de hører til quizen.
  const questions = items.map(({ index, question }, position) => (
    <QuestionPlayer key={questionKey(day, index, question)} question={question} attempt={answers[questionKey(day, index, question)]} sender={calendar.sender} readOnly={readOnly} onAnswer={(response) => onAnswer(index, question, response)} footer={position === items.length - 1 ? footer : undefined} />
  ));
  if (readOnly) return (
    <div className="timed-quiz">
      <header className="timed-quiz-header">
        <strong><Icon name="quiz" size={16} />Quiz</strong>
        {!score && <span className="timed-quiz-used">Ikke ferdig</span>}
      </header>
      {questions}
    </div>
  );
  return <>{questions}</>;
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
  const times = items.map(({ index, question }) => { const attempt = answers[questionKey(day, index, question)]; return attempt?.result?.seconds ?? attempt?.seconds; });
  return times.length && times.every((value) => typeof value === "number") ? Math.max(...(times as number[])) : null;
}
function TimedSection({ calendar, day, group, blockId, scores, seconds, items, answers, onAnswer, readOnly }: {
  calendar: AdventCalendar;
  day: number;
  group: string;
  blockId: string;
  scores?: DayScores;
  seconds: number;
  items: { index: number; question: QuizQuestion }[];
  answers: QuizProgress;
  onAnswer: (index: number, question: QuizQuestion, response: QuizResponse) => void | Promise<void>;
  readOnly: boolean;
}) {
  const { user } = useAccount();
  const masked = items.some(({ question }) => question.masked);
  const sentence = items.every(({ question }) => question.sentence);
  const word = sentence && items.some(({ question }) => question.letters);
  const label = word ? "Ordgåte" : sentence ? "Setningsgåte" : "Quiz";
  const puzzleIcon = word ? "letters" : "words";
  const answeredAny = items.some(({ index, question }) => answers[questionKey(day, index, question)]);
  const [revealed, setRevealed] = useState<{ index: number; question: QuizQuestion }[] | null>(masked ? null : items);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [skew, setSkew] = useState(0), [now, setNow] = useState(() => Date.now());
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  const [localTimes, setLocalTimes] = useState<Record<number, number>>(() => (masked ? {} : localTimedTimes(calendar.id, day, group)));
  const shown = revealed ?? [];
  // Mens et svar sendes, står klokka stille (et tregt nett skal aldri få tiden til å gå ut).
  const [frozen, setFrozen] = useState<number | null>(null);
  // Nedtelling før tidsquizen: spørsmålet vises, men ikke svaralternativene, i QUIZ_LEAD sekunder (8. des. 2026).
  // Klokka (startedAt) står så langt fram i tid; før det er tiden negativ.
  const clockNow = startedAt === null ? 0 : (now + skew - startedAt) / 1000;
  const preparing = startedAt !== null && frozen === null && clockNow < 0;
  const elapsed = frozen ?? Math.max(0, clockNow);
  const remaining = Math.max(0, seconds - elapsed);
  const allAnswered = shown.length > 0 && shown.every(({ index, question }) => answers[questionKey(day, index, question)]);
  const serverUsed = timedSeconds(shown.length ? shown : items, answers, day);
  const localValues = (shown.length ? shown : items).map(({ index }) => localTimes[index]);
  // Lokal tid gjelder bare egne, lokalt rettede svar (aldri andres svar i eierens oversikt).
  const ownLocal = (shown.length ? shown : items).every(({ index, question }) => { const attempt = answers[questionKey(day, index, question)]; return !!attempt && !attempt.result; });
  const used = serverUsed ?? (ownLocal && localValues.length && localValues.every((value) => typeof value === "number") ? Math.max(...(localValues as number[])) : null);
  const running = startedAt !== null && remaining > 0 && !allAnswered && !readOnly;
  const finished = allAnswered || (startedAt !== null && remaining <= 0);
  const score = useQuizBlockScore(calendar, day, blockId, shown.length ? shown : items, answers, finished, readOnly, scores);
  const scoring = quizScoring(items.map(({ question }) => question));
  // v2: starter lagret før nullstillingen 1. desember gjelder ikke (ellers startet klokka av seg selv).
  const startKey = `luke:timed-start:v2:${calendar.id}:${day}:${group}`;
  // Tiden gikk ut før alt var besvart: avsenderens kommentar vises likevel (hentes fra tjeneren for ekte mottakere).
  const timedOut = !readOnly && startedAt !== null && remaining <= 0 && !allAnswered;
  const [missed, setMissed] = useState<Record<string, Note>>({});
  useEffect(() => {
    if (!timedOut || !masked || !user) return;
    let live = true;
    void rpcForUser(user.id, "get_luke_missed_comments", { p_calendar_id: calendar.id, p_day: day, p_group: group }).then(({ data }) => {
      if (live && data && typeof data === "object") setMissed(data as Record<string, Note>);
    });
    return () => { live = false; };
  }, [timedOut, masked, user?.id]);
  async function start() {
    if (busy) return;
    setBusy(true); setError("");
    try {
      if (masked) {
        const tapped = Date.now();
        const { data, error } = await rpcWithRetry(user?.id ?? null, "start_luke_timed_quiz", { p_calendar_id: calendar.id, p_day: day, p_group: group });
        if (error) throw error;
        const result = data as { startedAt: string; now: string; questions: { index: number; question: QuizQuestion }[] };
        // Nystartet: klokka starter når spørsmålene vises på skjermen (ventetid på nettet teller ikke).
        // Fortsatt etter at luka ble lukket: tjenerens starttid gjelder.
        // Nystartet = tjeneren registrerte starten etter dette trykket. Før ble det målt mot tjenerens svar, så et tregt nett
        // med nye forsøk (starten lagret på første forsøk) ga «Tiden er ute» før spørsmålene kom (Mina, 6. des. 2026).
        const fresh = Date.parse(result.startedAt) - (Date.parse(result.now) - Date.now()) >= tapped - 1500;
        if (fresh) { setSkew(0); setStartedAt(Date.now() + startDelay() + QUIZ_LEAD * 1000); }
        else { setSkew(Date.parse(result.now) - Date.now()); setStartedAt(Date.parse(result.startedAt) + QUIZ_LEAD * 1000); }
        setRevealed(result.questions);
        try { localStorage.setItem(startKey, result.startedAt); } catch {}
      } else {
        // Forhåndsvisning: samme starttid om luka lukkes og åpnes igjen.
        let begun = Date.now() + startDelay() + QUIZ_LEAD * 1000;
        try { const saved = Number(localStorage.getItem(startKey)); if (saved > 0) begun = saved; else localStorage.setItem(startKey, String(begun)); } catch {}
        setStartedAt(begun);
      }
    } catch (error) { setError(authMessage(error)); }
    finally { setBusy(false); }
  }
  // Mottakere: fortsett en tidsquiz bare hvis tjeneren bekrefter at den er startet (aldri en ny start når luka åpnes).
  async function resume() {
    if (!user) return;
    const { data, error } = await rpcWithRetry(user.id, "get_luke_timed_quiz", { p_calendar_id: calendar.id, p_day: day, p_group: group });
    if (error || !data) { try { localStorage.removeItem(startKey); } catch {} return; }
    const result = data as { startedAt: string; now: string; questions: { index: number; question: QuizQuestion }[] };
    setSkew(Date.parse(result.now) - Date.now());
    // Tjeneren lagrer når man trykket; klokka startet etter nedtellingen.
    setStartedAt(Date.parse(result.startedAt) + QUIZ_LEAD * 1000);
    setRevealed(result.questions);
  }
  useEffect(() => {
    if (startedAt !== null) return;
    // resume() starter aldri noe, så den er trygg også i oversikten (viser besvarte spørsmål).
    if (masked) { if (!revealed) void resume(); return; }
    // Forhåndsvisning (lokalt): fortsett en påbegynt quiz på denne enheten.
    if (readOnly || answeredAny) return;
    let begun = false;
    try { begun = !!localStorage.getItem(startKey); } catch {}
    if (begun) void start();
  }, [masked, user?.id]);
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setNow(Date.now()), 50);
    return () => clearInterval(timer);
  }, [running]);
  const ownerView = readOnly && !masked;
  if (!ownerView && startedAt === null && !answeredAny) {
    if (readOnly) return score?.done
      ? <div className="timed-quiz"><header className="timed-quiz-header"><strong><Icon name={sentence ? puzzleIcon : "hourglass"} size={16} />{label}</strong><span className="timed-quiz-used is-over">Tiden gikk ut</span></header><div className="quiz-result-message is-wrong"><ScoreLine score={score} /></div></div>
      : <div className="timed-quiz timed-quiz-idle"><strong>{label}</strong><p>Ikke startet.</p></div>;
    return (
      <div className="timed-quiz timed-quiz-start">
        <button type="button" className="timed-quiz-tap" disabled={busy} onClick={async (event) => { const block = event.currentTarget.closest(".door-quiz-player"); if (!(await confirmStart())) return; void start().then(() => centerCompetition(block)); }}>
          <Icon name="tap" size={34} />
          <strong>{busy ? "Starter …" : word ? "Trykk for å starte ordgåten" : sentence ? "Trykk for å starte setningsgåten" : "Trykk for å starte quizen"}</strong>
          <span className="timed-quiz-limit"><Icon name="hourglass" size={15} />Du har {seconds < 60 ? `${seconds} sekunder` : clock(seconds)}</span>
          <span className="timed-quiz-warning">{word ? "Du får 3 sekunder til å lese oppgaven før bokstavene kommer og tiden starter. Dra bokstavene til riktig rekkefølge – jo raskere du finner ordet, jo flere poeng får du." : sentence ? "Du får 3 sekunder til å lese oppgaven før ordene kommer og tiden starter. Dra ordene til riktig rekkefølge – jo raskere du får setningen riktig, jo flere poeng får du." : "Du får 3 sekunder til å lese spørsmålet før svaralternativene kommer og tiden starter. Jo raskere du svarer riktig, jo flere poeng får du. Når tiden er ute, kan du ikke svare mer."}</span>
        </button>
        {error && <p className="form-error" role="alert">{error}</p>}
      </div>
    );
  }
  if (!shown.length) return <div className="timed-quiz"><p role="status">{error || (word ? "Henter ordgåten …" : sentence ? "Henter setningsgåten …" : "Henter quizen …")}</p></div>;
  const locked = readOnly || remaining <= 0 || allAnswered;
  // Ord-/setningsgåte med ett spørsmål som er besvart: én poengboks («Helt riktig ord!» + poeng), kommentaren under.
  const merged = sentence && shown.length === 1 && !!answers[questionKey(day, shown[0].index, shown[0].question)];
  return (
    <div className={`timed-quiz${running ? " is-running" : ""}`}>
      <header className="timed-quiz-header">
        <strong><Icon name={sentence ? puzzleIcon : "hourglass"} size={16} />{label}</strong>
        {running ? <span className={`timed-quiz-clock${remaining <= 10 ? " is-urgent" : ""}`} role="timer" aria-live="off">{stopwatch(remaining)}</span>
          : used !== null ? <span className="timed-quiz-used">{ownerView ? "Brukte" : "Du brukte:"} {stopwatch(used)}</span>
          : allAnswered || (ownerView && shown.every(({ index, question }) => answers[questionKey(day, index, question)])) ? <span className="timed-quiz-used">Fullført</span>
          : startedAt !== null && remaining <= 0 && !readOnly ? <span className="timed-quiz-used is-over">Tiden er ute</span>
          : <span className="timed-quiz-used">Frist {seconds < 60 ? `${seconds} s` : clock(seconds)}</span>}
      </header>
      {running && <progress className="timed-quiz-progress" max={seconds} value={remaining} aria-hidden="true" />}
      <div className={`timed-quiz-questions${preparing ? " is-preparing" : ""}`} inert={preparing || undefined}>
      {preparing && <span className="quiz-countdown" aria-live="polite"><span key={Math.ceil(-clockNow)}>{Math.ceil(-clockNow)}</span></span>}
      {shown.map(({ index, question }) => (
        <QuestionPlayer
          key={questionKey(day, index, question)}
          question={question}
          attempt={answers[questionKey(day, index, question)]}
          sender={calendar.sender}
          readOnly={locked && !answers[questionKey(day, index, question)]}
          timeUp={timedOut}
          scoreBox={merged ? { score } : undefined}
          instant
          missed={timedOut ? (question.remote ? missed[String(index)] : question) : undefined}
          onAnswer={async (response) => {
            const at = startedAt === null ? null : (Date.now() + skew - startedAt) / 1000;
            if (at !== null) setFrozen(Math.min(seconds, at));
            // Lokalt rettede svar (forhåndsvisning) tar med brukt tid; tjeneren måler selv for ekte mottakere.
            // Mottakere: telefonens tid sendes med (tjeneren godtar den innenfor rimelige grenser), så ventetid på nettet ikke teller.
            try {
              await onAnswer(index, question, at === null ? response : masked ? { ...response, clientSeconds: Math.round(Math.max(0, at) * 1000) / 1000 } : { ...response, seconds: Math.round(Math.min(seconds, at) * 1000) / 1000 });
            } finally { setFrozen(null); }
            if (at !== null && !masked) setLocalTimes((previous) => {
              const next = { ...previous, [index]: Math.round(Math.min(seconds, at) * 1000) / 1000 };
              saveLocalTimedTimes(calendar.id, day, group, next);
              return next;
            });
          }}
        />
      ))}
      </div>
      {!merged && (finished || (readOnly && score)) && (
        <div className="quiz-block-score" role="status">
          <strong>{readOnly ? "Poeng" : allAnswered ? (word ? "Ordgåten er ferdig" : sentence ? "Setningsgåten er ferdig" : "Quizen er ferdig") : "Tiden er ute"}</strong>
          {score ? <ScoreLine score={score} /> : <p className="score-points">Regner ut poeng …</p>}
        </div>
      )}
    </div>
  );
}
function QuestionPlayer({
  question,
  attempt,
  sender,
  onAnswer,
  footer: baseFooter,
  readOnly = false,
  timeUp = false,
  instant = false,
  missed,
  scoreBox,
}: {
  question: QuizQuestion;
  attempt?: QuizResponse;
  sender: string;
  onAnswer: (response: QuizResponse) => void | Promise<void>;
  footer?: ReactNode;
  readOnly?: boolean;
  /** Kommentaren når tiden gikk ut før spørsmålet ble besvart. */
  missed?: Note;
  /** Tidsquiz: tiden gikk ut. Det som er skrevet eller valgt, sendes da inn og rettes som vanlig. */
  timeUp?: boolean;
  /** Tidsquiz: når bare ett svar kan velges, sendes svaret inn med en gang man trykker (ingen «Send svar»). */
  instant?: boolean;
  /** Ord-/setningsgåte alene: poengene står i samme boks som «Helt riktig». */
  scoreBox?: { score: BlockScore | null };
}) {
  const footer = readOnly && !attempt && missed ? <><AuthorComment sender={sender} text={missed.explanation?.trim() || undefined} image={missed.explanationImage || undefined} audio={missed.explanationAudio || undefined} video={missed.explanationVideo || undefined} />{baseFooter}</> : baseFooter;
  const [selected, setSelected] = useState<number[]>([]),
    [text, setText] = useState("");
  const name = useId();
  const [sending, setSending] = useState(false),
    [error, setError] = useState("");
  const sentOnTimeUp = useRef(false);
  async function send(picked = selected) {
    if (attempt || sending) return;
    setSending(true);
    setError("");
    try {
      if (question.type === "text" && text.trim())
        await onAnswer({ text: text.trim() });
      else if (question.type !== "text" && picked.length)
        await onAnswer({ answers: [...picked] });
    } catch (error) {
      setError(authMessage(error));
    } finally {
      setSending(false);
    }
  }
  useEffect(() => {
    if (!timeUp || sentOnTimeUp.current || attempt || sending || question.type === "order") return;
    if (question.type === "text" ? !text.trim() : !selected.length) return;
    sentOnTimeUp.current = true;
    void send();
  }, [timeUp]);
  if (question.type === "order" && question.sentence)
    return <SentencePlayer question={question} attempt={attempt} sender={sender} onAnswer={onAnswer} readOnly={readOnly} footer={footer} timeUp={timeUp} scoreBox={scoreBox} />;
  if (question.type === "order")
    return <OrderQuestionPlayer question={question} attempt={attempt} sender={sender} onAnswer={onAnswer} readOnly={readOnly} footer={footer} timeUp={timeUp} />;
  const textQuestion = question.type === "text",
    correct = question.remote
      ? (attempt?.result?.correctAnswers ?? [])
      : correctChoices(question),
    multiple = question.remote ? question.remote.multiple : correct.length > 1 && !anyCorrectApplies(question),
    oneTap = instant && !textQuestion && !multiple;
  const explanation = question.remote
    ? attempt?.result?.explanation
    : question.explanation;
  const explanationImage = question.remote ? attempt?.result?.explanationImage : question.explanationImage;
  const choices =
    attempt?.answers ??
    (attempt?.answer !== undefined ? [attempt.answer] : selected);
  const right = !!attempt && isQuizResponseCorrect(question, attempt);
  return (
    <form
      className="quiz-play-question"
      onSubmit={(event) => {
        event.preventDefault();
        void send();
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
                  onChange={(event) => {
                    if (oneTap) { setSelected([index]); void send([index]); return; }
                    setSelected((previous) =>
                      multiple
                        ? event.target.checked
                          ? [...previous, index]
                          : previous.filter((value) => value !== index)
                        : [index],
                    );
                  }}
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
      {oneTap && sending && !attempt && <p className="quiz-instruction" role="status">Sjekker svaret …</p>}
      {!attempt && !readOnly && !oneTap && (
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
          <AuthorComment sender={sender} text={explanation} image={explanationImage} audio={question.remote ? attempt?.result?.explanationAudio : question.explanationAudio} video={question.remote ? attempt?.result?.explanationVideo : question.explanationVideo} />
        </div>
      )}
      {footer}
    </form>
  );
}

/** Startrekkefølge: tjeneren har allerede stokket delte spørsmål; lokalt stokkes de her, aldri i riktig rekkefølge. */
function initialOrder(question: QuizQuestion): number[] {
  const indices = question.options.map((_, index) => index);
  if (question.remote) return indices;
  if (question.shuffle && validOrder(question.shuffle, indices.length)) return [...question.shuffle];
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
  footer,
  readOnly = false,
  timeUp = false,
}: {
  question: QuizQuestion;
  attempt?: QuizResponse;
  sender: string;
  onAnswer: (response: QuizResponse) => void | Promise<void>;
  footer?: ReactNode;
  readOnly?: boolean;
  timeUp?: boolean;
}) {
  const [order, setOrder] = useState(() => initialOrder(question));
  const [sending, setSending] = useState(false), [error, setError] = useState("");
  const shown = attempt?.order ?? order;
  const right = !!attempt && isQuizResponseCorrect(question, attempt);
  const solution = attempt ? correctOrder(question, attempt) : [];
  const hits = attempt ? orderHits(question, attempt) : 0;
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
  const drag = useDragReorder({ onMove: move, disabled: locked });
  // Tiden gikk ut: rekkefølgen sendes inn som den står (teller som feil om den ikke er riktig), så fasiten kommer fram.
  const sentOnTimeUp = useRef(false);
  useEffect(() => {
    if (!timeUp || attempt || sentOnTimeUp.current) return;
    sentOnTimeUp.current = true;
    void Promise.resolve(onAnswer({ order: [...order] })).catch(() => {});
  }, [timeUp]);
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
      <ol ref={(element) => { drag.container.current = element; }} className={`quiz-order-list${drag.dragging ? " is-dragging" : ""}`}>
        {shown.map((option, position) => {
          const state = attempt ? (solution[position] === option || sameWord(question.options[option], question.options[solution[position]]) ? "is-correct" : "is-incorrect") : "";
          return (
            <li key={option} data-drag-item className={`quiz-order-item ${state} ${drag.lifted === position ? "is-placeholder" : ""}`}>
              <span className="quiz-order-place">{position + 1}</span>
              <span
                className="quiz-order-text"
                {...drag.handlers(position)}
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
                    {...drag.handlers(position)}
                  >
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg>
                  </span>
                </span>
              )}
            </li>
          );
        })}
      </ol>
      {drag.lifted !== null && drag.ghost(
        <div className="quiz-order-item is-ghost">
          <span className="quiz-order-place">{drag.lifted + 1}</span>
          <span className="quiz-order-text">{question.options[shown[drag.lifted]]}</span>
        </div>,
      )}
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
          {!right && solution.length === shown.length && (
            <div className="quiz-correct-text">
              Riktig rekkefølge:
              <ol className="quiz-order-solution">{solution.map((option) => <li key={option}>{question.options[option]}</li>)}</ol>
            </div>
          )}
          <AuthorComment sender={sender} text={explanation} image={explanationImage} audio={question.remote ? attempt?.result?.explanationAudio : question.explanationAudio} video={question.remote ? attempt?.result?.explanationVideo : question.explanationVideo} />
        </div>
      )}
      {footer}
    </form>
  );
}

export const sameWord = (a?: string, b?: string) => a !== undefined && b !== undefined && a.trim().toLowerCase() === b.trim().toLowerCase();
/** Setningsgåte: ordene står som brikker på rad og dras (eller trykkes) til riktig plass. */
function SentencePlayer({
  question,
  attempt,
  sender,
  onAnswer,
  footer,
  readOnly = false,
  timeUp = false,
  scoreBox,
}: {
  question: QuizQuestion;
  attempt?: QuizResponse;
  sender: string;
  onAnswer: (response: QuizResponse) => void | Promise<void>;
  footer?: ReactNode;
  readOnly?: boolean;
  timeUp?: boolean;
  /** Ord-/setningsgåte alene: «Helt riktig ord!» og poengene i én poengboks, kommentaren under (som i de andre konkurransene). */
  scoreBox?: { score: BlockScore | null };
}) {
  const [order, setOrder] = useState(() => initialOrder(question));
  const [sending, setSending] = useState(false), [error, setError] = useState("");
  const [picked, setPicked] = useState<number | null>(null);
  const shown = attempt?.order ?? order;
  const right = !!attempt && isQuizResponseCorrect(question, attempt);
  const solution = attempt ? correctOrder(question, attempt) : [];
  const word = (index: number) => question.options[index];
  const letters = !!question.letters;
  const unit = letters ? { whole: "ord", join: "" } : { whole: "setning", join: " " };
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
  async function send(response: QuizResponse) {
    if (attempt || sending) return;
    setSending(true);
    setError("");
    try {
      await onAnswer(response);
    } catch (error) {
      setError(authMessage(error));
    } finally {
      setSending(false);
    }
  }
  const drag = useDragReorder({
    disabled: locked,
    onMove: (from, to) => { setPicked(null); move(from, to); },
    // Trykk på to ord etter hverandre for å flytte det første dit det andre står.
    onTap: (position) => { if (picked === null) setPicked(position); else { move(picked, position); setPicked(null); } },
  });
  // Godkjennes automatisk når ordene står riktig og brikken er sluppet (ikke mens man drar over plassen): lokalt mot fasiten, hos mottakere mot fingeravtrykket fra tjeneren.
  const auto = useRef(false);
  useEffect(() => {
    if (attempt || readOnly || auto.current || drag.dragging) return;
    let alive = true;
    void (async () => {
      let right = false;
      if (question.remote) {
        const check = (question as QuizQuestion & { check?: string }).check;
        if (!check || typeof crypto === "undefined" || !crypto.subtle) return;
        const text = `${question.remote.key}:${order.map((index) => question.options[index]).join(" ")}`;
        const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
        right = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("") === check;
      } else right = isQuizResponseCorrect(question, { order: [...order] });
      if (alive && right && !auto.current) { auto.current = true; void send({ order: [...order] }); }
    })();
    return () => { alive = false; };
  }, [order.join(","), attempt, readOnly, drag.dragging]);
  // Tiden gikk ut: rekkefølgen sendes inn som den står (teller som feil om den ikke er riktig), så fasiten kommer fram.
  const sentOnTimeUp = useRef(false);
  useEffect(() => {
    if (!timeUp || attempt || sentOnTimeUp.current || auto.current) return;
    sentOnTimeUp.current = true;
    void Promise.resolve(onAnswer({ order: [...order] })).catch(() => {});
  }, [timeUp]);
  // Uten fingeravtrykk fra tjeneren kan svaret ikke godkjennes automatisk; da trengs «Send svar».
  // Feilet innsendingen (f.eks. nett), vises knappen så man kan prøve igjen.
  const manual = (!!question.remote && !(question as QuizQuestion & { check?: string }).check) || !!error;
  const merged = !!scoreBox && !!attempt;
  const comment = attempt ? <AuthorComment sender={sender} text={explanation} image={explanationImage} audio={question.remote ? attempt?.result?.explanationAudio : question.explanationAudio} video={question.remote ? attempt?.result?.explanationVideo : question.explanationVideo} /> : null;
  const status = right ? (letters ? "Helt riktig ord!" : "Helt riktig setning!") : "Ikke helt riktig";
  const solutionView = attempt && !right && solution.length === shown.length ? (
    <div className="quiz-correct-text">Riktig {unit.whole}:
      <ol className={`sentence-words is-solution${letters ? " is-letters" : ""}`} aria-label={`Riktig ${unit.whole}: ${solution.map(word).join(unit.join)}`}>
        {solution.map((option) => <li key={option} className="sentence-word is-incorrect is-solution">{word(option)}</li>)}
      </ol>
    </div>
  ) : null;
  return (
    <>
    <form
      className="quiz-play-question sentence-question"
      onSubmit={(event) => {
        event.preventDefault();
        void send({ order: [...order] });
      }}
    >
      <h4>{question.title}</h4>
      <p className="quiz-instruction">{attempt ? (letters ? "Ditt ord" : "Din setning") : letters ? "Dra bokstavene til riktig plass – eller trykk på en bokstav og så der den skal stå." : "Dra ordene til riktig plass – eller trykk på et ord og så der det skal stå."}</p>
      <ol ref={(element) => { drag.container.current = element; }} className={`sentence-words${letters ? " is-letters" : ""}${drag.dragging ? " is-dragging" : ""}`} aria-label={letters ? "Bokstavene i ordet" : "Ordene i setningen"}>
        {shown.map((option, position) => {
          const state = attempt ? (solution[position] === option || sameWord(word(option), word(solution[position])) ? "is-correct" : "is-incorrect") : "";
          return (
            <li
              key={option}
              data-drag-item
              className={`sentence-word ${state}${drag.lifted === position ? " is-placeholder" : ""}${picked === position ? " is-picked" : ""}`}
              {...(attempt || readOnly ? {} : drag.handlers(position))}
            >
              {word(option)}
            </li>
          );
        })}
      </ol>
      {drag.lifted !== null && drag.ghost(<span className={`sentence-word is-ghost${letters ? " is-letter" : ""}`}>{word(shown[drag.lifted])}</span>)}
      {readOnly && !attempt && <p className="quiz-not-answered">Ikke besvart</p>}
      {!attempt && !readOnly && manual && (
        <button className="button primary quiz-submit" type="submit" disabled={sending}>
          {sending ? "Sjekker svaret …" : "Send svar"}
          <Icon name="arrow" size={15} />
        </button>
      )}
      {!attempt && !readOnly && !manual && sending && <p className="quiz-instruction" role="status">Sjekker svaret …</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
      {merged ? solutionView : attempt && (
        <div className={`quiz-result-message ${right ? "is-right" : "is-wrong"}`} role="status">
          <p className="quiz-result-status">{status}</p>
          {solutionView}
          {comment}
        </div>
      )}
      {footer}
    </form>
    {merged && <>
      <div className={`quiz-result-message ${right ? "is-right" : "is-wrong"}`} role="status">
        <p className="quiz-result-status">{status}</p>
        {scoreBox.score ? <ScoreLine score={scoreBox.score} /> : <p className="score-points">Regner ut poeng …</p>}
      </div>
      {comment}
    </>}
    </>
  );
}

type Note = { explanation?: string; explanationImage?: string; explanationAudio?: string; explanationVideo?: string };
/** Avsenderens kommentar til besvarelsen: tekst, et lite bilde og/eller en lydhilsen. */
/** Nedtelling før tidsquizen (sekunder), som i spillene på tid. */
const QUIZ_LEAD = 3;
export function AuthorComment({ sender, text, image, audio, video }: { sender: string; text?: string; image?: string; audio?: string; video?: string }) {
  // Lappen har skygge (filter). Safari kunne beholde den gamle størrelsen på skyggelaget når bildet kom etterpå,
  // så bildet ble kuttet. Når bildet er lastet, tegnes lappen på nytt.
  const note = useRef<HTMLDivElement>(null);
  const redraw = () => {
    const element = note.current;
    if (!element) return;
    element.style.filter = "none";
    void element.offsetHeight;
    requestAnimationFrame(() => { element.style.filter = ""; });
  };
  if (!text && !image && !audio && !video) return null;
  return (
    <div className="quiz-author-comment" ref={note}>
      <strong>Kommentar fra {sender || "avsender"}:</strong>
      {text && <p>{text}</p>}
      {image && <MediaImage className="quiz-author-image" src={image} alt="Bilde til kommentaren" onLoad={redraw}/>}
      {audio && <AudioPlayer src={audio} label="Lydkommentar" compact />}
      {video && youtubeId(video) && <VideoBlock url={video} title="Video fra avsenderen" />}
    </div>
  );
}

/** Konkurransetypen(e) som små tegn i hjørnet, så man ser typen uten å lese. */
export function competitionKinds(questions: readonly QuizQuestion[]): ("quiz" | "timed" | "sentence" | "word")[] {
  const kinds = questions.map((question) => question.letters ? "word" as const : question.sentence ? "sentence" as const : question.timeLimit ? "timed" as const : "quiz" as const);
  return (["quiz", "timed", "sentence", "word"] as const).filter((kind) => kinds.includes(kind));
}
export const competitionNames = { quiz: "Quiz", timed: "Quiz på tid", sentence: "Setningsgåte", word: "Ordgåte" } as const;
export const competitionIcons = { quiz: "quiz", timed: "hourglass", sentence: "words", word: "letters" } as const;
function CompetitionMarks({ questions }: { questions: readonly QuizQuestion[] }) {
  return (
    <span className="competition-marks">
      {competitionKinds(questions).map((kind) => (
        <span key={kind} className={`competition-mark is-${kind}`} title={competitionNames[kind]}>
          <Icon name={competitionIcons[kind]} size={20} />
          <span className="sr-only">{competitionNames[kind]}</span>
        </span>
      ))}
    </span>
  );
}
