import assert from "node:assert/strict";
import test from "node:test";
import { canGoOnline, normalizeLicence, reviewBlockers } from "./mechanic-input.ts";

const ready = {
  name: "Imran Qureshi",
  workshop: "Independent",
  experience: 6,
  visitCharge: 200,
  radiusKm: 8,
  licence: "MH-MECH-123",
  serviceCount: 1,
};

test("a complete profile has nothing blocking review", () => {
  assert.deepEqual(reviewBlockers(ready), []);
});

test("review needs a licence", () => {
  const blockers = reviewBlockers({ ...ready, licence: "ab", serviceCount: 0 });
  assert.deepEqual(blockers, ["Enter the licence number."]);
});

test("only an approved mechanic can go online", () => {
  assert.equal(canGoOnline("APPROVED"), true);
  assert.equal(canGoOnline("PENDING"), false);
  assert.equal(canGoOnline("NOT_SUBMITTED"), false);
  assert.equal(canGoOnline("REJECTED"), false);
});

test("licence drops spaces", () => {
  assert.equal(normalizeLicence("mh mech 123"), "MHMECH123");
});
