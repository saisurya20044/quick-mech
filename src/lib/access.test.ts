import assert from "node:assert/strict";
import test from "node:test";
import { canOpenDesk } from "./access.ts";

test("customers only open the customer desk", () => {
  assert.equal(canOpenDesk("CUSTOMER", "customer"), true);
  assert.equal(canOpenDesk("CUSTOMER", "mechanic"), false);
  assert.equal(canOpenDesk("CUSTOMER", "admin"), false);
});

test("mechanics only open the mechanic desk", () => {
  assert.equal(canOpenDesk("MECHANIC", "mechanic"), true);
  assert.equal(canOpenDesk("MECHANIC", "customer"), false);
  assert.equal(canOpenDesk("MECHANIC", "admin"), false);
});

test("administrators only open the admin desk", () => {
  assert.equal(canOpenDesk("ADMIN", "admin"), true);
  assert.equal(canOpenDesk("ADMIN", "customer"), false);
});

test("a signed-out visitor opens nothing", () => {
  assert.equal(canOpenDesk(null, "customer"), false);
});
