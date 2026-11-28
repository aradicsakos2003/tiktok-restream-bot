const test = require("node:test");
const assert = require("node:assert/strict");
const { evaluate } = require("./calculator.js");

test("alapműveletek és műveleti sorrend", () => {
  assert.equal(evaluate("2 + 3 * 4").value, 14);
  assert.equal(evaluate("(2 + 3) * 4").value, 20);
  assert.equal(evaluate("10 - 3 - 2").value, 5);
  assert.equal(evaluate("2 ^ 3 ^ 2").value, 512);
});

test("lebegőpontos pontosság és negatív számok", () => {
  assert.equal(evaluate("0.1 + 0.2").value, 0.3);
  assert.equal(evaluate("0,1 + 0,2").formatted, "0.3");
  assert.equal(evaluate("-5 + 8").value, 3);
  assert.equal(evaluate("--4").value, 4);
});

test("százalék és rejtett szorzás", () => {
  assert.equal(evaluate("50%").value, 0.5);
  assert.equal(evaluate("200 * 15%").value, 30);
  assert.equal(evaluate("2(3 + 4)").value, 14);
  assert.equal(evaluate("2sqrt(9)").value, 6);
});

test("tudományos függvények és konstansok", () => {
  assert.equal(evaluate("sqrt(81)").value, 9);
  assert.equal(evaluate("log(1000)").value, 3);
  assert.equal(evaluate("abs(-42)").value, 42);
  assert.equal(evaluate("sin(0)").value, 0);
  assert.equal(evaluate("cos(0)").value, 1);
  assert.ok(Math.abs(evaluate("π").value - Math.PI) < 1e-10);
});

test("hibakezelés", () => {
  const divZero = evaluate("10 / 0");
  assert.equal(divZero.ok, false);
  assert.match(divZero.error, /Nullával/);

  const negSqrt = evaluate("sqrt(-4)");
  assert.equal(negSqrt.ok, false);
  assert.match(negSqrt.error, /Negatív/);

  const badSyntax = evaluate("(2 + 3");
  assert.equal(badSyntax.ok, false);

  const empty = evaluate("   ");
  assert.equal(empty.ok, false);
});
