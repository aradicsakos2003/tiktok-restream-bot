(function () {
  "use strict";

  const engine = window.CalculatorEngine;

  const expressionEl = document.getElementById("expression");
  const resultEl = document.getElementById("result");
  const statusEl = document.getElementById("status-message");
  const sciPadEl = document.getElementById("scientific-pad");
  const modeBasicBtn = document.getElementById("mode-basic");
  const modeSciBtn = document.getElementById("mode-sci");
  const themeToggleBtn = document.getElementById("theme-toggle");
  const historyListEl = document.getElementById("history-list");
  const clearHistoryBtn = document.getElementById("clear-history");

  const MAX_HISTORY = 25;
  let currentExpr = "";
  let lastResult = null;
  let justEvaluated = false;
  let history = loadHistory();

  function loadHistory() {
    try {
      const raw = localStorage.getItem("szamologep_history");
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function saveHistory() {
    try {
      localStorage.setItem("szamologep_history", JSON.stringify(history));
    } catch {
      // Helyi tároló nem elérhető
    }
  }

  function setStatus(message, isError) {
    statusEl.textContent = message || "";
    statusEl.classList.toggle("error", Boolean(isError));
  }

  function renderDisplay() {
    expressionEl.textContent = currentExpr || "0";

    if (!currentExpr) {
      resultEl.textContent = "0";
      setStatus("", false);
      return;
    }

    const preview = engine.evaluate(currentExpr);
    if (preview.ok) {
      resultEl.textContent = preview.formatted;
      setStatus("", false);
    } else if (justEvaluated) {
      resultEl.textContent = "Hiba";
      setStatus(preview.error, true);
    } else {
      resultEl.textContent = lastResult !== null ? engine.formatNumber(lastResult) : "...";
      setStatus("", false);
    }
  }

  function renderHistory() {
    historyListEl.innerHTML = "";

    if (history.length === 0) {
      const empty = document.createElement("li");
      empty.className = "history-empty";
      empty.textContent = "Még nincsenek számítások.";
      historyListEl.appendChild(empty);
      return;
    }

    history.forEach((item) => {
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "history-item";
      btn.title = "Kattints az érték betöltéséhez";

      const exprSpan = document.createElement("span");
      exprSpan.className = "history-expr";
      exprSpan.textContent = item.expr;

      const resSpan = document.createElement("span");
      resSpan.className = "history-res";
      resSpan.textContent = "= " + item.result;

      btn.appendChild(exprSpan);
      btn.appendChild(resSpan);
      btn.addEventListener("click", () => {
        currentExpr = item.result;
        justEvaluated = false;
        renderDisplay();
      });

      li.appendChild(btn);
      historyListEl.appendChild(li);
    });
  }

  function appendValue(val) {
    const isOperator = ["+", "-", "*", "/", "^"].includes(val);

    if (justEvaluated) {
      if (isOperator || val === "%") {
        currentExpr = lastResult !== null ? engine.formatNumber(lastResult) + val : val;
      } else {
        currentExpr = val;
      }
      justEvaluated = false;
    } else {
      currentExpr += val;
    }

    renderDisplay();
  }

  function handleBackspace() {
    if (justEvaluated) {
      justEvaluated = false;
    }
    const funcSuffixes = ["sqrt(", "sin(", "cos(", "tan(", "log(", "ln("];
    const matched = funcSuffixes.find((fn) => currentExpr.endsWith(fn));
    if (matched) {
      currentExpr = currentExpr.slice(0, -matched.length);
    } else {
      currentExpr = currentExpr.slice(0, -1);
    }
    renderDisplay();
  }

  function handleClear() {
    currentExpr = "";
    lastResult = null;
    justEvaluated = false;
    setStatus("", false);
    renderDisplay();
  }

  function handleNegate() {
    if (!currentExpr) {
      currentExpr = "-";
      renderDisplay();
      return;
    }

    const res = engine.evaluate(currentExpr);
    if (res.ok) {
      const negated = engine.formatNumber(-res.value);
      currentExpr = negated;
      lastResult = -res.value;
      justEvaluated = false;
      renderDisplay();
      return;
    }

    if (currentExpr.startsWith("-(") && currentExpr.endsWith(")")) {
      currentExpr = currentExpr.slice(2, -1);
    } else {
      currentExpr = "-(" + currentExpr + ")";
    }
    renderDisplay();
  }

  function handleSquare() {
    if (!currentExpr) return;
    currentExpr = "(" + currentExpr + ")^2";
    justEvaluated = false;
    renderDisplay();
  }

  function handleReciprocal() {
    if (!currentExpr) return;
    currentExpr = "1/(" + currentExpr + ")";
    justEvaluated = false;
    renderDisplay();
  }

  function handleEquals() {
    if (!currentExpr) return;

    const evaluated = engine.evaluate(currentExpr);
    justEvaluated = true;

    if (evaluated.ok) {
      history.unshift({
        expr: currentExpr,
        result: evaluated.formatted,
      });
      if (history.length > MAX_HISTORY) {
        history = history.slice(0, MAX_HISTORY);
      }
      saveHistory();
      renderHistory();

      lastResult = evaluated.value;
      currentExpr = evaluated.formatted;
      resultEl.textContent = evaluated.formatted;
      expressionEl.textContent = history[0].expr + " =";
      setStatus("", false);
    } else {
      resultEl.textContent = "Hiba";
      setStatus(evaluated.error, true);
    }
  }

  function handleAction(action, value) {
    if (value !== undefined) {
      appendValue(value);
      return;
    }
    switch (action) {
      case "clear":
        handleClear();
        break;
      case "backspace":
        handleBackspace();
        break;
      case "negate":
        handleNegate();
        break;
      case "square":
        handleSquare();
        break;
      case "reciprocal":
        handleReciprocal();
        break;
      case "equals":
        handleEquals();
        break;
      default:
        break;
    }
  }

  function bindEvents() {
    document.querySelectorAll(".key").forEach((btn) => {
      btn.addEventListener("click", () => {
        handleAction(btn.dataset.action, btn.dataset.value);
      });
    });

    modeBasicBtn.addEventListener("click", () => {
      sciPadEl.classList.add("hidden");
      modeBasicBtn.classList.add("active");
      modeSciBtn.classList.remove("active");
    });

    modeSciBtn.addEventListener("click", () => {
      sciPadEl.classList.remove("hidden");
      modeSciBtn.classList.add("active");
      modeBasicBtn.classList.remove("active");
    });

    themeToggleBtn.addEventListener("click", () => {
      const isLight = document.body.classList.toggle("light-theme");
      themeToggleBtn.textContent = isLight ? "Sötét téma" : "Világos téma";
      try {
        localStorage.setItem("szamologep_theme", isLight ? "light" : "dark");
      } catch {
        // Ignorálva
      }
    });

    clearHistoryBtn.addEventListener("click", () => {
      history = [];
      saveHistory();
      renderHistory();
    });

    document.addEventListener("keydown", (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;

      const key = event.key;
      if (/^[0-9]$/.test(key)) {
        appendValue(key);
      } else if (key === "." || key === ",") {
        appendValue(".");
      } else if (["+", "-", "*", "/", "^", "%", "(", ")"].includes(key)) {
        appendValue(key);
      } else if (key === "Enter" || key === "=") {
        event.preventDefault();
        handleEquals();
      } else if (key === "Backspace") {
        event.preventDefault();
        handleBackspace();
      } else if (key === "Escape" || key.toLowerCase() === "c") {
        handleClear();
      }
    });
  }

  function initTheme() {
    try {
      if (localStorage.getItem("szamologep_theme") === "light") {
        document.body.classList.add("light-theme");
        themeToggleBtn.textContent = "Sötét téma";
      }
    } catch {
      // Ignorálva
    }
  }

  initTheme();
  bindEvents();
  renderDisplay();
  renderHistory();
})();
