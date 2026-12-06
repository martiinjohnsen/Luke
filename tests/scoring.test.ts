import test from "node:test";
import assert from "node:assert/strict";
import { competitionPoints, localQuizScore, numberShare, quizScoring, speedShare, timedPerformance, withScoring } from "../src/lib/scoring.ts";
import { isCalendar, createCalendar, emptyDoor, type QuizQuestion } from "../src/lib/model.ts";
import { questionKey } from "../src/lib/quiz-progress.ts";

const full = { max: 100, minus: 0 };

test("time curve: fast is near max, slow never below the floor when completed", () => {
  assert.equal(speedShare(0, 60), 1);
  assert.equal(Math.round(speedShare(60, 60) * 1000), 0);
  assert.equal(competitionPoints(full, timedPerformance(5, 20), 0), 96);
  assert.equal(competitionPoints(full, timedPerformance(1, 10), 0), 100);
  assert.equal(competitionPoints(full, timedPerformance(30, 60), 0), 73);
  assert.equal(competitionPoints(full, timedPerformance(30, 60), 0, 0), 66);
  assert.equal(competitionPoints(full, timedPerformance(18, 20), 0), 28);
  assert.equal(competitionPoints(full, timedPerformance(20, 20), 0), 25);
});

test("max points scale the score, and minus points apply to failures", () => {
  assert.equal(competitionPoints({ max: 40, minus: 0 }, timedPerformance(30, 60), 0), 29);
  assert.equal(competitionPoints({ max: 100, minus: 30 }, 0, 1), -30);
  assert.equal(competitionPoints({ max: 50, minus: 10 }, 0.5, 0.5), 20);
});

test("rank blending lifts the best and lowers the worst, but keeps the floor", () => {
  const slow = timedPerformance(35, 60), fast = timedPerformance(25, 60);
  assert.ok(competitionPoints(full, fast, 0, 1) > competitionPoints(full, fast, 0));
  assert.ok(competitionPoints(full, slow, 0, 0) < competitionPoints(full, slow, 0));
  assert.ok(competitionPoints(full, timedPerformance(60, 60), 0, 0) >= 25);
});

test("number pick share: alone 100, split when everyone picks the same, otherwise inverse share", () => {
  assert.equal(numberShare({ 3: 1 }, 3), 100);
  assert.equal(numberShare({ 3: 2 }, 3), 50);
  assert.equal(Math.round(numberShare({ 3: 2, 4: 1 }, 4)), 67);
});

test("quiz blocks: settings sit on every question and replace the old per-question points", () => {
  const questions: QuizQuestion[] = [
    { title: "A", options: ["x", "y"], answerIndex: 0, explanation: "", points: 3, penalty: 1, partialCredit: true },
    { title: "B", options: ["x", "y"], answerIndex: 1, explanation: "", exactOrder: false },
  ];
  const next = withScoring(questions, { max: 60, minus: 20 });
  assert.deepEqual(quizScoring(next), { max: 60, minus: 20 });
  assert.ok(next.every((question) => question.maxScore === 60 && question.minusScore === 20 && question.points === undefined && question.partialCredit === undefined));
  assert.deepEqual(quizScoring(questions), { max: 100, minus: 0 });
  const calendar = createCalendar({ title: "T", recipient: "", sender: "", year: 2026, theme: "advent" } as never);
  calendar.doors[0] = { ...emptyDoor(1), questions: next };
  assert.equal(isCalendar(calendar), true);
  calendar.doors[0] = { ...emptyDoor(1), questions: withScoring(questions, { max: 101 }) };
  assert.equal(isCalendar(calendar), false);
});

test("local quiz score: all-or-nothing per question, shared over the block", () => {
  const questions = withScoring([
    { title: "A", options: ["x", "y"], answerIndex: 0, explanation: "" },
    { title: "B", options: ["x", "y"], answerIndex: 1, explanation: "" },
  ], { max: 50, minus: 10 });
  const items = questions.map((question, index) => ({ index, question }));
  const half = { [questionKey(1, 0, questions[0])]: { answers: [0] } };
  assert.equal(localQuizScore(1, items, half, null).done, false);
  const both = { ...half, [questionKey(1, 1, questions[1])]: { answers: [0] } };
  assert.deepEqual(localQuizScore(1, items, both, null).points, 20);
});

test("timed quiz that ran out counts unanswered questions as wrong", () => {
  const questions = withScoring([{ title: "A", options: ["x", "y"], answerIndex: 0, explanation: "", timeLimit: 30, timedGroup: "quiz" }], { max: 100, minus: 25 });
  const items = questions.map((question, index) => ({ index, question }));
  const score = localQuizScore(1, items, {}, 0, 60_000);
  assert.equal(score.done, true);
  assert.equal(score.points, -25);
});

test("daily trends: today's points and places climbed since yesterday", async () => {
  const { dailyTrends } = await import("../src/lib/participants.ts");
  const person = (id: string, points: number, today: number) => ({ id, name: id, self: false, joinedAt: "", openedCount: 0, opened: [], summary: { total: 0, answered: 0, correct: 0, points, unlocked: 0, days: [] }, scores: [{ day: 2, block: "quiz", points: today, done: true }] });
  const trends = dailyTrends([person("a", 100, 10), person("b", 120, 90), person("c", 60, -10)] as never, 2);
  assert.deepEqual(trends.get("b"), { today: 90, climb: 2 });
  assert.deepEqual(trends.get("a"), { today: 10, climb: -1 });
  assert.deepEqual(trends.get("c"), { today: -10, climb: -1 });
});

test("reaction speed and collect boxes", async () => {
  const { reactionPerformance, collectPoints } = await import("../src/lib/scoring.ts");
  assert.equal(reactionPerformance(170), 1);
  assert.equal(Math.round(reactionPerformance(250) * 100), 90);
  assert.equal(Math.round(reactionPerformance(400) * 100), 70);
  assert.equal(reactionPerformance(750), 0.25);
  assert.equal(reactionPerformance(450, 16), 1);
  assert.equal(reactionPerformance(1500, 16), 0.25);
  assert.equal(Math.round(reactionPerformance(560, 16) * 100), 92);
  assert.equal(collectPoints({ max: 100, minus: 0 }, { 80: 1, 90: 2 }, 80), 80);
  assert.equal(collectPoints({ max: 100, minus: 0 }, { 80: 1, 90: 2 }, 90), 0);
  assert.equal(collectPoints({ max: 50, minus: 0 }, { 80: 1 }, 80), 40);
});
