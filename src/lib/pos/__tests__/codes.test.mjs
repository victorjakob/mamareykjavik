import { test } from "node:test";
import assert from "node:assert/strict";
import { parseCode } from "../codes.js";

const T = "3f2b8c1e-9a4d-4c7e-8b1a-2d3e4f5a6b7c";

test("a link to a card page says its kind and token", () => {
  assert.deepEqual(parseCode(`https://mama.is/gift-card/${T}`), { kind: "gift", token: T });
  assert.deepEqual(parseCode(`https://mama.is/custom-card/${T.toUpperCase()}?x=1`), { kind: "company", token: T });
  assert.deepEqual(parseCode(`mama.is/tribe-card/${T}`), { kind: "tribe", token: T });
});

test("a bare token is a token of no known kind yet", () => {
  assert.deepEqual(parseCode(` ${T} `), { token: T });
});

test("a printed code is cleaned up and upper-cased", () => {
  assert.deepEqual(parseCode("ab12-cd34"), { code: "AB12CD34" });
  assert.deepEqual(parseCode(" xk7p 2qz9 "), { code: "XK7P2QZ9" });
});

test("nothing, or nonsense, is not a code", () => {
  assert.equal(parseCode(""), null);
  assert.equal(parseCode("   "), null);
  assert.equal(parseCode("hello world!"), null);
  assert.equal(parseCode("ab"), null);
});
