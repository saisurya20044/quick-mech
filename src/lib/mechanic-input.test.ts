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

test("a mechanic can go online without an administrator", () => {
  assert.equal(canGoOnline("APPROVED"), true);
  assert.equal(canGoOnline("PENDING"), true);
  assert.equal(canGoOnline("NOT_SUBMITTED"), true);
  assert.equal(canGoOnline("REJECTED"), true);
});

test("licence drops spaces", () => {
  assert.equal(normalizeLicence("mh mech 123"), "MHMECH123");
});
