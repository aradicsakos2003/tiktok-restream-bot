/**
 * Biztonságos matematikai kifejezés-értékelő motor (eval nélkül).
 * Támogatja az alapműveleteket (+, -, *, /, ^, %), zárójeleket,
 * előjeleket és alapvető tudományos függvényeket.
 */
(function (root) {
  "use strict";

  const FUNCTIONS = {
    sin: (x) => Math.sin(x),
    cos: (x) => Math.cos(x),
    tan: (x) => {
      const cosVal = Math.cos(x);
      if (Math.abs(cosVal) < 1e-15) {
        throw new Error("Érvénytelen bemenet a tangens függvényhez");
      }
      return Math.tan(x);
    },
    sqrt: (x) => {
      if (x < 0) {
        throw new Error("Negatív számból nem vonható négyzetgyök");
      }
      return Math.sqrt(x);
    },
    log: (x) => {
      if (x <= 0) {
        throw new Error("A logaritmus csak pozitív számra értelmezett");
      }
      return Math.log10(x);
    },
    ln: (x) => {
      if (x <= 0) {
        throw new Error("A természetes logaritmus csak pozitív számra értelmezett");
      }
      return Math.log(x);
    },
    abs: (x) => Math.abs(x),
  };

  const CONSTANTS = {
    pi: Math.PI,
    "π": Math.PI,
    e: Math.E,
  };

  /**
   * Kifejezés tokenizálása számokra, azonosítókra, operátorokra és zárójelekre.
   * @param {string} input
   * @returns {Array<{type: string, value: string|number}>}
   */
  function tokenize(input) {
    if (typeof input !== "string") {
      throw new Error("Érvénytelen kifejezés");
    }

    const normalized = input
      .replace(/,/g, ".")
      .replace(/×/g, "*")
      .replace(/÷/g, "/")
      .replace(/−/g, "-")
      .replace(/√/g, "sqrt")
      .trim();

    if (!normalized) {
      throw new Error("Üres kifejezés");
    }

    const tokens = [];
    let i = 0;

    while (i < normalized.length) {
      const ch = normalized[i];

      if (/\s/.test(ch)) {
        i++;
        continue;
      }

      if (/\d/.test(ch) || ch === ".") {
        let numStr = "";
        let hasDot = false;
        while (i < normalized.length && (/\d/.test(normalized[i]) || normalized[i] === ".")) {
          if (normalized[i] === ".") {
            if (hasDot) {
              throw new Error("Hibás tizedesszám formátum");
            }
            hasDot = true;
          }
          numStr += normalized[i];
          i++;
        }
        if (numStr === ".") {
          throw new Error("Hibás tizedesszám formátum");
        }
        tokens.push({ type: "number", value: parseFloat(numStr) });
        continue;
      }

      if (/[a-zA-Zπ]/.test(ch)) {
        let ident = "";
        while (i < normalized.length && /[a-zA-Zπ]/.test(normalized[i])) {
          ident += normalized[i];
          i++;
        }
        const lower = ident.toLowerCase();
        if (Object.prototype.hasOwnProperty.call(CONSTANTS, lower)) {
          tokens.push({ type: "number", value: CONSTANTS[lower] });
        } else if (Object.prototype.hasOwnProperty.call(FUNCTIONS, lower)) {
          tokens.push({ type: "func", value: lower });
        } else {
          throw new Error("Ismeretlen függvény vagy konstans: " + ident);
        }
        continue;
      }

      if ("+-*/^%".includes(ch)) {
        tokens.push({ type: "op", value: ch });
        i++;
        continue;
      }

      if (ch === "(" || ch === ")") {
        tokens.push({ type: "paren", value: ch });
        i++;
        continue;
      }

      throw new Error("Ismeretlen karakter: " + ch);
    }

    return insertImplicitMultiplication(tokens);
  }

  /**
   * Rejtett szorzások pótlása (pl. 2(3+4), 2π, (1+2)(3+4), 2sqrt(9)).
   * @param {Array<{type: string, value: string|number}>} tokens
   * @returns {Array<{type: string, value: string|number}>}
   */
  function insertImplicitMultiplication(tokens) {
    const result = [];
    for (let i = 0; i < tokens.length; i++) {
      const curr = tokens[i];
      if (i > 0) {
        const prev = tokens[i - 1];
        const prevIsValueEnd =
          prev.type === "number" ||
          (prev.type === "paren" && prev.value === ")") ||
          (prev.type === "op" && prev.value === "%");
        const currIsValueStart =
          curr.type === "number" ||
          curr.type === "func" ||
          (curr.type === "paren" && curr.value === "(");

        if (prevIsValueEnd && currIsValueStart) {
          result.push({ type: "op", value: "*" });
        }
      }
      result.push(curr);
    }
    return result;
  }

  /**
   * Rekurzív leszálló elemző (precedencia: +,- < *,/ < unary < ^ < postfix % < atom).
   * @param {Array<{type: string, value: string|number}>} tokens
   * @returns {number}
   */
  function parseTokens(tokens) {
    let pos = 0;

    function peek() {
      return tokens[pos];
    }

    function consume() {
      return tokens[pos++];
    }

    function parseExpression() {
      let left = parseTerm();
      while (peek() && peek().type === "op" && (peek().value === "+" || peek().value === "-")) {
        const op = consume().value;
        const right = parseTerm();
        left = op === "+" ? left + right : left - right;
      }
      return left;
    }

    function parseTerm() {
      let left = parseUnary();
      while (peek() && peek().type === "op" && (peek().value === "*" || peek().value === "/")) {
        const op = consume().value;
        const right = parseUnary();
        if (op === "/") {
          if (right === 0) {
            throw new Error("Nullával nem lehet osztani");
          }
          left = left / right;
        } else {
          left = left * right;
        }
      }
      return left;
    }

    function parseUnary() {
      if (peek() && peek().type === "op" && (peek().value === "+" || peek().value === "-")) {
        const op = consume().value;
        const val = parseUnary();
        return op === "-" ? -val : val;
      }
      return parsePower();
    }

    function parsePower() {
      const base = parsePostfix();
      if (peek() && peek().type === "op" && peek().value === "^") {
        consume();
        const exponent = parseUnary();
        const result = Math.pow(base, exponent);
        if (!Number.isFinite(result)) {
          throw new Error("Matematikai hiba a hatványozásnál");
        }
        return result;
      }
      return base;
    }

    function parsePostfix() {
      let value = parsePrimary();
      while (peek() && peek().type === "op" && peek().value === "%") {
        consume();
        value = value / 100;
      }
      return value;
    }

    function parsePrimary() {
      const token = peek();
      if (!token) {
        throw new Error("Hiányzó operandus");
      }

      if (token.type === "number") {
        consume();
        return token.value;
      }

      if (token.type === "func") {
        const fnName = consume().value;
        if (!peek() || peek().type !== "paren" || peek().value !== "(") {
          throw new Error("Hiányzó nyitó zárójel a(z) " + fnName + " függvény után");
        }
        consume(); // '('
        const arg = parseExpression();
        if (!peek() || peek().type !== "paren" || peek().value !== ")") {
          throw new Error("Hiányzó záró zárójel");
        }
        consume(); // ')'
        return FUNCTIONS[fnName](arg);
      }

      if (token.type === "paren" && token.value === "(") {
        consume();
        const value = parseExpression();
        if (!peek() || peek().type !== "paren" || peek().value !== ")") {
          throw new Error("Hiányzó záró zárójel");
        }
        consume();
        return value;
      }

      throw new Error("Váratlan elem a kifejezésben");
    }

    const result = parseExpression();
    if (pos < tokens.length) {
      throw new Error("Hibás kifejezés a végén");
    }
    return result;
  }

  /**
   * Lebegőpontos pontatlanságok tisztítása (pl. 0.1 + 0.2 -> 0.3).
   * @param {number} num
   * @returns {number}
   */
  function normalizeResult(num) {
    if (!Number.isFinite(num)) {
      throw new Error("Az eredmény túl nagy vagy nem értelmezhető");
    }
    const rounded = Number(num.toPrecision(12));
    return Object.is(rounded, -0) ? 0 : rounded;
  }

  /**
   * Szám formázása megjelenítéshez.
   * @param {number} num
   * @returns {string}
   */
  function formatNumber(num) {
    const clean = normalizeResult(num);
    if (Math.abs(clean) >= 1e12 || (clean !== 0 && Math.abs(clean) < 1e-9)) {
      return clean.toExponential(6).replace(/\.?0+e/, "e");
    }
    return String(clean);
  }

  /**
   * Kifejezés kiértékelése.
   * @param {string} expression
   * @returns {{ok: boolean, value?: number, formatted?: string, error?: string}}
   */
  function evaluate(expression) {
    try {
      const tokens = tokenize(expression);
      const raw = parseTokens(tokens);
      const value = normalizeResult(raw);
      return {
        ok: true,
        value,
        formatted: formatNumber(value),
      };
    } catch (err) {
      return {
        ok: false,
        error: err && err.message ? err.message : "Ismeretlen hiba",
      };
    }
  }

  const CalculatorEngine = {
    evaluate,
    formatNumber,
    tokenize,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = CalculatorEngine;
  } else {
    root.CalculatorEngine = CalculatorEngine;
  }
})(typeof window !== "undefined" ? window : globalThis);
