import test from "node:test";
import assert from "node:assert/strict";
import { createCalendar, isCalendar, ringPossible, rhythmPossible } from "../src/lib/model.ts";
import { relativePoints } from "../src/lib/scoring.ts";

test("possible counts in Trykk and Rytme match the server", () => {
  // Same values as luke_ring_possible / luke_rhythm_possible in 202612050011_new_games.sql.
  assert.deepEqual([20, 30, 45, 60].map(ringPossible), [36, 64, 112, 159]);
  assert.deepEqual([20, 30, 45, 60].map(rhythmPossible), [81, 124, 190, 255]);
  assert.equal(relativePoints(100, 15, 30), 50);
  assert.equal(relativePoints(100, 40, 30), 100);
});

test("new games are valid door settings", () => {
  const calendar = createCalendar({ title: "Test", recipient: "", sender: "", year: 2026, theme: "berry" });
  calendar.doors[0] = { ...calendar.doors[0], contentOrder: ["tower", "punch", "ring", "rhythm", "bid"], tower: { speed: "high" }, punch: { timeLimit: 10 }, ring: { timeLimit: 30 }, rhythm: { timeLimit: 45 }, bid: { groupSize: 3, maxScore: 50 } };
  assert.equal(isCalendar(calendar), true);
  assert.equal(isCalendar({ ...calendar, doors: [{ ...calendar.doors[0], tower: { speed: "fast" } }, ...calendar.doors.slice(1)] }), false);
  assert.equal(isCalendar({ ...calendar, doors: [{ ...calendar.doors[0], bid: { groupSize: 1 } }, ...calendar.doors.slice(1)] }), false);
});
