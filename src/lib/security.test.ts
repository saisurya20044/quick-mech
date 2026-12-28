import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("only one administrator row is allowed", () => {
  const sql = readFileSync(new URL("../../migrations/0007_one_admin.sql", import.meta.url), "utf8");
  assert.match(sql, /unique index/i);
  assert.match(sql, /role = 'ADMIN'/);
});
