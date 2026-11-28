"use client";
import { useState } from "react";
import { isQuestionComplete, questionsForDoor, quizQuestionScore, type AdventCalendar, type QuizQuestion, type QuizResponse } from "@/lib/model";
import { questionKey } from "@/lib/quiz-progress";
import type { Participant } from "@/lib/participants";

function answerText(question: QuizQuestion, attempt: QuizResponse | undefined) {
  if (!attempt) return "Ikke besvart";
  if (attempt.text) return attempt.text;
  if (question.type === "order") {
    const sequence = attempt.result?.answerOrder ?? attempt.order ?? [];
    return sequence.map((index, place) => `${place + 1}. ${question.options[index] ?? "?"}`).join("  ");
  }
  const choices = attempt.answers ?? (attempt.answer === undefined ? [] : [attempt.answer]);
  return choices.map(index => question.options[index] ?? `Alternativ ${index + 1}`).join(", ");
}

export function GroupQuizOverview({calendar, people, available}:{calendar:AdventCalendar;people:readonly Participant[];available:number}) {
  const [selection,setSelection]=useState<{day:number;id:string}|null>(null);
  const days=calendar.doors.slice().sort((a,b)=>a.day-b.day).map(door=>({day:door.day,questions:questionsForDoor(door,calendar).filter(isQuestionComplete)})).filter(item=>item.questions.length);
  const total=people.reduce((sum,person)=>sum+person.summary.total,0);
  const answered=people.reduce((sum,person)=>sum+person.summary.answered,0);
  const selectedPerson=people.find(person=>person.id===selection?.id);
  const selectedDay=days.find(day=>day.day===selection?.day);
  return <div className="quiz-dashboard group-quiz-dashboard">
    <div className="group-quiz-progress"><div><strong>Felles fremdrift</strong><span>{available} av 24 dager åpnet · {answered} av {total} svar levert</span></div><strong>{total ? Math.round(answered/total*100) : 0} %</strong><progress max={Math.max(total,1)} value={answered} aria-label={`${answered} av ${total} svar levert av gruppen`}/></div>
    <h3>Svar dag for dag</h3>
    <div className="group-quiz-days">{days.map(({day,questions})=><section key={day} className="group-quiz-day"><header><span className="quiz-day-number">{day}</span><div><strong>{day}. desember</strong><small>{day>available ? `Åpner ${day}. desember` : `${questions.length} spørsmål · ${people.filter(p=>p.summary.days.find(d=>d.day===day)?.answered===questions.length).length} av ${people.length} ferdige`}</small></div></header>{day<=available && <div className="group-quiz-people">{people.map(person=>{const result=person.summary.days.find(d=>d.day===day);return <button key={person.id} type="button" aria-pressed={selection?.day===day && selection.id===person.id} onClick={()=>setSelection(selection?.day===day && selection.id===person.id ? null : {day,id:person.id})}><strong>{person.name}</strong><span>{result?.answered ? `${result.points ?? result.correct} poeng` : "Ikke besvart"}</span></button>;})}</div>}{selectedPerson && selectedDay?.day===day && <section className="group-quiz-answer-detail" aria-label={`Svar fra ${selectedPerson.name} ${day}. desember`}><h3>{selectedPerson.name} · {day}. desember</h3>{questions.map((question,index)=>{const attempt=selectedPerson.answers?.[questionKey(day,index,question)];return <article key={`${day}-${index}`}><strong>{question.title}</strong><p>Svar: {answerText(question,attempt)}</p><span>{attempt ? `${quizQuestionScore(question,attempt)} poeng` : "Ikke besvart"}</span></article>;})}</section>}</section>)}</div>
  </div>;
}
