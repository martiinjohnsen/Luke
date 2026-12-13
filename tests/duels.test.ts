import test from "node:test";
import assert from "node:assert/strict";
import { createCalendar, isCalendar } from "../src/lib/model.ts";
import {
  decodeSnowball, duelBlockPoints, duelCards, duelValue, encodeLoad, encodeSnowball, loadTotal, snowballCount, validDuel, validLoad, validSnowball,
} from "../src/lib/duels.ts";

// Same cases as supabase/tests/duels.sql (luke_duel_points), so the preview and the server agree.
test("snowball fight: shields and snowballs, points by share of hits", () => {
  assert.deepEqual([3, 4, 5].map(snowballCount), [4, 7, 12]);
  const a = "0.1.2.3;4.5.6.7", b = encodeSnowball({ shields: [8, 0, 5, 4], balls: [8, 7, 1, 0] });
  assert.equal(b, "0.4.5.8;0.1.7.8");
  assert.equal(duelBlockPoints("snowball", 100, a, b), 50);
  assert.equal(duelBlockPoints("snowball", 100, b, a), 50);
  assert.equal(duelBlockPoints("snowball", 100, a, "4.5.6.7;0.1.2.3"), 0);
  assert.equal(duelBlockPoints("snowball", 100, a, null), 50);
  assert.ok(validSnowball(decodeSnowball(a)!, 3));
  assert.ok(!validSnowball(decodeSnowball("0.1.2;4.5.6.7")!, 3));
  assert.ok(!validSnowball(decodeSnowball("0.1.2.9;4.5.6.7")!, 3));
});

test("card duel: same cards, higher wins, ties lose for both", () => {
  assert.equal(duelBlockPoints("duel", 100, "3.2.1.0", "2.1.3.0"), 50);
  assert.equal(duelBlockPoints("duel", 100, "2.1.3.0", "3.2.1.0"), 25);
  assert.equal(duelBlockPoints("duel", 100, "0.1.2", "0.1.2"), 0);
  assert.ok(validDuel([2, 0, 1], 3) && !validDuel([1, 1, 2], 3) && !validDuel([0, 1], 3));
  // Everyone in the calendar gets the same, different cards (2 to king), lowest first.
  const cards = duelCards("cal", 4, 6);
  assert.deepEqual(cards, duelCards("cal", 4, 6));
  // Spredt fra 2 til ess (14): ett kort fra hver bolk, stigende, og ess finnes i bunken.
  for (const count of [3, 4, 5, 6]) for (const id of ["a", "b", "c", "d", "e", "f"]) {
    const values = duelCards(id, 7, count).map(duelValue);
    assert.equal(values.length, count);
    assert.ok(values.every((value, index) => value >= 2 && value <= 14 && (index === 0 || value > values[index - 1])), String(values));
    assert.ok(values[0] <= 2 + Math.ceil(13 / count) && values[count - 1] >= 14 - Math.ceil(13 / count), String(values));
  }
  assert.ok(Array.from({ length: 40 }, (_, day) => duelCards("x", day, 5)).some((list) => list.some((card) => duelValue(card) === 14)));
});

test("Santa's storehouse: over 100 % together gives nothing", () => {
  assert.equal(duelBlockPoints("store", 80, "40", "60"), 32);
  assert.equal(duelBlockPoints("store", 80, "60", "40"), 48);
  assert.equal(duelBlockPoints("store", 100, "70", "31"), 0);
  assert.equal(duelBlockPoints("store", 100, "80", null), 50);
  assert.equal(duelBlockPoints("store", 100, "30", null), 30);
  assert.equal(duelBlockPoints("store", 100, "60", "50", 20), -20);
});

test("sled load: shared weights fall off, heaviest takes the pot", () => {
  assert.equal(encodeLoad([10, 9, 1]), "1.9.10");
  assert.equal(loadTotal([1, 9, 10], [2, 8, 10]), 10);
  assert.equal(duelBlockPoints("load", 60, "1.9.10", "2.8.10"), 30);
  assert.equal(duelBlockPoints("load", 60, "1.9.10", "2.8.9"), 60);
  assert.equal(duelBlockPoints("load", 60, "2.8.9", "1.9.10"), 0);
  assert.equal(duelBlockPoints("load", 100, "7.8.9.10", "1.2.3.10"), 100);
  assert.ok(validLoad([1, 5, 10], 3) && !validLoad([1, 1, 2], 3) && !validLoad([0, 1, 2], 3) && !validLoad([9, 10, 11], 3));
});

test("the four games are valid calendar content with their settings", () => {
  const calendar = createCalendar({ title: "Test", recipient: "", sender: "", year: 2026, theme: "berry" });
  calendar.doors[0] = { ...calendar.doors[0], contentOrder: ["snowball", "duel", "store", "load"], snowball: { size: 5 }, duel: { cards: 6, maxScore: 50 }, store: {}, load: { weights: 3 } };
  assert.ok(isCalendar(calendar));
  assert.ok(!isCalendar({ ...calendar, doors: [{ ...calendar.doors[0], snowball: { size: 6 } }, ...calendar.doors.slice(1)] }));
  assert.ok(!isCalendar({ ...calendar, doors: [{ ...calendar.doors[0], duel: { cards: 7 } }, ...calendar.doors.slice(1)] }));
  assert.ok(!isCalendar({ ...calendar, doors: [{ ...calendar.doors[0], load: { weights: 6 } }, ...calendar.doors.slice(1)] }));
});
