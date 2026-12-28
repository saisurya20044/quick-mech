import assert from "node:assert/strict";
import test from "node:test";
import { canCancel, distanceKm, nextStatus } from "./dispatch-rules.ts";

test("a job only moves one legal step", () => {
  assert.equal(nextStatus("ACCEPTED"), "ON_THE_WAY");
  assert.equal(nextStatus("ON_THE_WAY"), "ARRIVED");
  assert.equal(nextStatus("ARRIVED"), "IN_PROGRESS");
  assert.equal(nextStatus("IN_PROGRESS"), "COMPLETED");
  assert.equal(nextStatus("PENDING"), null);
  assert.equal(nextStatus("COMPLETED"), null);
  assert.equal(nextStatus("CANCELLED"), null);
});

test("the rider can cancel only before the mechanic is travelling", () => {
  assert.equal(canCancel("PENDING"), true);
  assert.equal(canCancel("ACCEPTED"), true);
  assert.equal(canCancel("ON_THE_WAY"), false);
});

test("distance is short inside the same neighbourhood", () => {
  const km = distanceKm(19.076, 72.8777, 19.08, 72.88);
  assert.ok(km < 1);
  assert.ok(distanceKm(19.076, 72.8777, 28.6, 77.2) > 1000);
});
