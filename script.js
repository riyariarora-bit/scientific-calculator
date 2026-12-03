const expressionEl = document.getElementById("expression");
const resultEl = document.getElementById("result");
const modePill = document.getElementById("modePill");
const historyPanel = document.getElementById("historyPanel");
const historyList = document.getElementById("historyList");

let expression = "";
let isDegrees = true;
let history = [];

function displayExpression(value) {
  return value
    .replaceAll("*", "×")
    .replaceAll("/", "÷")
    .replaceAll("-", "−")
    .replaceAll("pi", "π")
    .replaceAll("sqrt", "√")
    .replaceAll("^", "^");
}

function updateDisplay(preview = true) {
  expressionEl.textContent = displayExpression(expression);
  if (!preview || !expression) return;

  try {
    const value = evaluate(expression);
    if (Number.isFinite(value)) resultEl.textContent = formatResult(value);
  } catch {
    // Keep the current result while an expression is incomplete.
  }
}

function formatResult(value) {
  if (Object.is(value, -0)) value = 0;
  const abs = Math.abs(value);
  if (abs !== 0 && (abs >= 1e12 || abs < 1e-9)) return value.toExponential(8).replace(/\.?0+e/, "e");
  return Number(value.toPrecision(12)).toString();
}

function evaluate(input) {
  let safe = input
    .replace(/π/g, "pi")
    .replace(/×/g, "*")
    .replace(/÷/g, "/")
    .replace(/−/g, "-");

  safe = safe
    .replace(/\bpi\b/g, `(${Math.PI})`)
    .replace(/\be\b/g, `(${Math.E})`)
    .replace(/\^/g, "**");

  safe = safe.replace(/\bsin\(([^()]*)\)/g, (_, n) => {
    const value = Number(evaluate(n));
    return String(isDegrees ? Math.sin(value * Math.PI / 180) : Math.sin(value));
  });
  safe = safe.replace(/\bcos\(([^()]*)\)/g, (_, n) => {
    const value = Number(evaluate(n));
    return String(isDegrees ? Math.cos(value * Math.PI / 180) : Math.cos(value));
  });
  safe = safe.replace(/\btan\(([^()]*)\)/g, (_, n) => {
    const value = Number(evaluate(n));
    return String(isDegrees ? Math.tan(value * Math.PI / 180) : Math.tan(value));
  });
  safe = safe.replace(/\bln\(([^()]*)\)/g, (_, n) => String(Math.log(Number(evaluate(n)))));
  safe = safe.replace(/\blog\(([^()]*)\)/g, (_, n) => String(Math.log10(Number(evaluate(n)))));
  safe = safe.replace(/\bsqrt\(([^()]*)\)/g, (_, n) => String(Math.sqrt(Number(evaluate(n)))));

  if (!/^[0-9+\-*/().\s]+(?:e\d+\.\d*|\d*\.\d*)?$/.test(safe) &&
      !/^[0-9+\-*/().\s]+$/.test(safe)) {
    throw new Error("Invalid expression");
  }

  const result = Function(`"use strict"; return (${safe})`)();
  if (typeof result !== "number" || !Number.isFinite(result)) throw new Error("Invalid result");
  return result;
}

function insertValue(value) {
  if (value === "pi") expression += "pi";
  else if (value === "e") expression += "e";
  else expression += value;
  updateDisplay();
}

function wrapFunction(name) {
  expression += `${name}(`;
  updateDisplay();
}

function clear() {
  expression = "";
  expressionEl.textContent = "";
  resultEl.textContent = "0";
}

function equals() {
  if (!expression) return;
  try {
    const value = evaluate(expression);
    const formatted = formatResult(value);
    history.unshift({ expression: displayExpression(expression), result: formatted });
    history = history.slice(0, 20);
    renderHistory();
    expressionEl.textContent = displayExpression(expression) + " =";
    resultEl.textContent = formatted;
    expression = formatted;
  } catch {
    resultEl.textContent = "Error";
  }
}

function handleAction(action) {
  if (action === "clear") clear();
  if (action === "backspace") {
    expression = expression.slice(0, -1);
    updateDisplay();
  }
  if (action === "equals") equals();
  if (action === "paren") {
    const opens = (expression.match(/\(/g) || []).length;
    const closes = (expression.match(/\)/g) || []).length;
    insertValue(opens > closes ? ")" : "(");
  }
  if (action === "sqrt") wrapFunction("sqrt");
  if (action === "square") expression += "^2";
  if (action === "toggle-angle") {
    isDegrees = !isDegrees;
    modePill.textContent = isDegrees ? "DEG" : "RAD";
  }
  if (action !== "backspace" && action !== "paren" && action !== "equals" &&
      action !== "clear" && action !== "toggle-angle") updateDisplay();
}

document.getElementById("keys").addEventListener("click", (event) => {
  const key = event.target.closest(".key");
  if (!key) return;
  if (key.dataset.value) insertValue(key.dataset.value);
  if (key.dataset.function) wrapFunction(key.dataset.function);
  if (key.dataset.action) handleAction(key.dataset.action);
});

document.getElementById("historyButton").addEventListener("click", () => {
  historyPanel.classList.toggle("open");
});

document.getElementById("clearHistory").addEventListener("click", () => {
  history = [];
  renderHistory();
});

function renderHistory() {
  historyList.innerHTML = "";
  history.forEach((item) => {
    const button = document.createElement("button");
    button.className = "history-item";
    button.innerHTML = `<span>${item.expression}</span><strong>${item.result}</strong>`;
    button.addEventListener("click", () => {
      expression = item.result;
      updateDisplay();
      historyPanel.classList.remove("open");
    });
    historyList.appendChild(button);
  });
}

document.addEventListener("keydown", (event) => {
  if (/^[0-9.+\-*/()]$/.test(event.key)) insertValue(event.key);
  else if (event.key === "Enter" || event.key === "=") equals();
  else if (event.key === "Backspace") {
    expression = expression.slice(0, -1);
    updateDisplay();
  } else if (event.key === "Escape") clear();
});
