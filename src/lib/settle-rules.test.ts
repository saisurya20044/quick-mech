import assert from "node:assert/strict";
import test from "node:test";
import { canReview, canStartPayment, cleanBill, cleanStars, cleanUpi } from "./settle-rules.ts";

test("a bill is a whole rupee amount inside the cap", () => {
  assert.equal(cleanBill(250), 250);
  assert.throws(() => cleanBill(0), /bill/i);
  assert.throws(() => cleanBill(20001), /bill/i);
});

test("stars are 1 to 5", () => {
  assert.equal(cleanStars(5), 5);
  assert.throws(() => cleanStars(6), /stars/i);
});

test("a UPI reference is trimmed to letters and digits", () => {
  assert.equal(cleanUpi("ab12 99xx"), "AB1299XX");
  assert.throws(() => cleanUpi("abc"), /UPI/);
});

test("pay only after the job is done, and review only after a confirmed payment", () => {
  assert.equal(canStartPayment("COMPLETED", "NONE"), true);
  assert.equal(canStartPayment("COMPLETED", "PENDING"), false);
  assert.equal(canStartPayment("ON_THE_WAY", "NONE"), false);
  assert.equal(canReview("SUCCESS", false), true);
  assert.equal(canReview("PENDING", false), false);
  assert.equal(canReview("SUCCESS", true), false);
});
