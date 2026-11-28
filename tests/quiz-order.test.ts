import test from "node:test";
import assert from "node:assert/strict";
import { createCalendar, isCalendar, isQuizResponseCorrect, quizQuestionScore, validQuizResponse, type QuizQuestion } from "../src/lib/model.ts";
import { parseQuizProgress, questionKey } from "../src/lib/quiz-progress.ts";

const order: QuizQuestion = { type: "order", title: "Hva liker jeg best?", options: ["Pepperkaker", "Gløgg", "Ribbe", "Marsipan"], answerIndex: 0, explanation: "", points: 4, penalty: 1 };

test("order questions are valid calendar content and check positions", () => {
  const calendar = createCalendar({ title: "Jul", recipient: "Deg", sender: "Meg", year: 2026, theme: "advent" });
  calendar.doors[0].questions = [order];
  calendar.doors[0].contentOrder = ["quiz"];
  assert.equal(isCalendar(calendar), true);
  assert.equal(validQuizResponse(order, { order: [0, 1, 2, 3] }), true);
  assert.equal(validQuizResponse(order, { order: [0, 1, 2] }), false);
  assert.equal(validQuizResponse(order, { order: [0, 0, 1, 2] }), false);
  assert.equal(validQuizResponse(order, { answers: [0] }), false);
  assert.equal(isQuizResponseCorrect(order, { order: [0, 1, 2, 3] }), true);
  // 4 points per correct position, the penalty once for a wrong order
  assert.equal(quizQuestionScore(order, { order: [0, 1, 2, 3] }), 16);
  assert.equal(quizQuestionScore(order, { order: [0, 1, 3, 2] }), 7);
  assert.equal(quizQuestionScore(order, { order: [1, 0, 3, 2] }), -1);
  const exact = { ...order, exactOrder: true };
  assert.equal(quizQuestionScore(exact, { order: [0, 1, 2, 3] }), 4);
  assert.equal(quizQuestionScore(exact, { order: [0, 1, 3, 2] }), -1);
});

test("server results decide order scores for shared calendars and owner overviews", () => {
  const attempt = { order: [2, 0, 1, 3], result: { correct: false, score: 1.5, correctOrder: [1, 2, 0, 3], answerOrder: [1, 0, 2, 3] } };
  assert.equal(quizQuestionScore(order, attempt), 1.5);
  assert.equal(isQuizResponseCorrect(order, attempt), false);
  const remote = { ...order, remote: { key: "1-0-abc", multiple: false } };
  assert.equal(quizQuestionScore(remote, attempt), 1.5);
});

test("order answers survive local progress storage and keep existing keys stable", () => {
  const stored = parseQuizProgress(JSON.stringify({ "1-0-abc": { order: [2, 0, 1] }, "1-1-abc": { order: [1, 1] } }));
  assert.deepEqual(stored["1-0-abc"], { order: [2, 0, 1] });
  assert.equal(stored["1-1-abc"], undefined);
  const choice: QuizQuestion = { title: "Q", options: ["A", "B"], answerIndex: 0, explanation: "" };
  assert.equal(questionKey(1, 0, choice), questionKey(1, 0, { ...choice }));
  assert.notEqual(questionKey(1, 0, { ...choice, type: "order" }), questionKey(1, 0, choice));
});

test("timed quiz blocks keep one limit and group per block, and masked server questions are valid", async () => {
  const { syncTimedQuestions, blockTimeLimit, emptyDoor, addDoorBlock } = await import("../src/lib/model.ts");
  let door = emptyDoor(1);
  door = addDoorBlock(door, "quiz", { questions: [{ title: "Vanlig", options: ["A", "B"], answerIndex: 0, explanation: "" }] })!.door;
  door = addDoorBlock(door, "quiz", { questions: [{ title: "Rask", options: ["A", "B"], answerIndex: 0, explanation: "", timeLimit: 60 }, { title: "Rask 2", options: ["A", "B"], answerIndex: 0, explanation: "" }] })!.door;
  door = syncTimedQuestions(door);
  assert.equal(blockTimeLimit(door, "quiz"), undefined);
  assert.equal(blockTimeLimit(door, "quiz:2"), 60);
  assert.deepEqual(door.extra!["quiz:2"]!.questions!.map((q) => [q.timeLimit, q.timedGroup]), [[60, "quiz:2"], [60, "quiz:2"]]);
  const calendar = createCalendar({ title: "Jul", recipient: "Deg", sender: "Meg", year: 2026, theme: "advent" });
  calendar.doors[0] = door;
  assert.equal(isCalendar(calendar), true);
  const masked: QuizQuestion = { type: "text", title: "Tidsquiz", options: [], answerIndex: 0, acceptedAnswers: [], explanation: "", masked: true, timeLimit: 60, timedGroup: "quiz:2", remote: { key: "1-1-abc", multiple: false } };
  calendar.doors[0] = { ...emptyDoor(1), questions: [masked], contentOrder: ["quiz"] };
  assert.equal(isCalendar(calendar), true);
});
