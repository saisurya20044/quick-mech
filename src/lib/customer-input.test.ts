import assert from "node:assert/strict";
import test from "node:test";
import { assertCoords, cleanPhoto, normalizeRegistration } from "./customer-input.ts";

test("registration drops spaces and punctuation", () => {
  assert.equal(normalizeRegistration("mh 12 ab 1234"), "MH12AB1234");
});

test("registration rejects a short plate", () => {
  assert.throws(() => normalizeRegistration("MH12"), /registration/i);
});

test("coordinates reject a latitude past the pole", () => {
  assert.throws(() => assertCoords(91, 77), /Latitude/);
  assert.doesNotThrow(() => assertCoords(19.07, 72.87));
});

test("photos must be small image data", () => {
  assert.equal(cleanPhoto(null), null);
  assert.throws(() => cleanPhoto("https://example.com/a.jpg"), /photo/i);
  assert.throws(() => cleanPhoto(`data:image/png;base64,${"a".repeat(120_000)}`), /too large/);
});
