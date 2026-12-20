import { optimize, countTokens, EXAMPLES } from "./engine.js";

const $ = (id) => document.getElementById(id);
const els = {
  app: $("app"),
  input: $("input"),
  inTokens: $("inTokens"),
  inChars: $("inChars"),
  examples: $("examples"),
  go: $("go"),
  empty: $("empty"),
  result: $("result"),
  prompt: $("prompt"),
  copy: $("copy"),
  taskBadge: $("taskBadge"),
  budgetNote: $("budgetNote"),
  sBefore: $("sBefore"),
  sAfter: $("sAfter"),
  sSaved: $("sSaved"),
  sSavedLabel: $("sSavedLabel"),
  scoreRing: $("scoreRing"),
  scoreNum: $("scoreNum"),
  scoreDelta: $("scoreDelta"),
  saveLine: $("saveLine"),
  barClarity: $("barClarity"),
  barSpecificity: $("barSpecificity"),
  barEconomy: $("barEconomy"),
  pctClarity: $("pctClarity"),
  pctSpecificity: $("pctSpecificity"),
  pctEconomy: $("pctEconomy"),
  removedList: $("removedList"),
  removedNone: $("removedNone"),
  swapsList: $("swapsList"),
  swapsNone: $("swapsNone"),
  vagueList: $("vagueList"),
  vagueNone: $("vagueNone"),
  explain: $("explain"),
  history: $("history"),
  clearHistory: $("clearHistory"),
  copyStatus: $("copyStatus"),
};

const HISTORY_KEY = "promptfit.history.v1";
const options = { tone: "", length: "", audience: "general", format: "", ask: false };
let budget = "auto";
let hasResult = false;
let typingTimer = null;

/* ---------- Helpers ---------- */
const make = (tag, className, text) => {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
};

const debounce = (fn, ms) => (...args) => {
  clearTimeout(typingTimer);
  typingTimer = setTimeout(() => fn(...args), ms);
};

/* ---------- Live counters ---------- */
function updateCounters() {
  const v = els.input.value;
  els.inTokens.textContent = `${countTokens(v)} tokens`;
  els.inChars.textContent = `${v.length} characters`;
}

/* ---------- Examples ---------- */
function renderExamples() {
  for (const ex of EXAMPLES) {
    const btn = make("button", "ex-chip", ex.label);
    btn.type = "button";
    btn.addEventListener("click", () => {
      els.input.value = ex.text;
      updateCounters();
      runOptimize(true);
    });
    els.examples.appendChild(btn);
  }
}

/* ---------- Option chips ---------- */
// aria-pressed tells screen readers which chip is selected.
function syncPressed(group) {
  document.querySelectorAll(`.chip[data-group="${group}"]`).forEach((c) => {
    c.setAttribute("aria-pressed", String(c.classList.contains("active")));
  });
}
document.querySelectorAll(".chip[data-group]").forEach((chip) => {
  chip.setAttribute("aria-pressed", String(chip.classList.contains("active")));
  chip.addEventListener("click", () => {
    const group = chip.dataset.group;
    const value = chip.dataset.value;

    if (group === "ask") {
      options.ask = !options.ask;
      chip.classList.toggle("active", options.ask);
    } else {
      const wasActive = chip.classList.contains("active");
      document.querySelectorAll(`.chip[data-group="${group}"]`).forEach((c) => c.classList.remove("active"));
      options[group] = !wasActive ? value : group === "audience" ? "general" : "";
      if (group === "audience" && options.audience === "general") {
        document.querySelector('.chip[data-group="audience"][data-value="general"]').classList.add("active");
      } else if (!wasActive) {
        chip.classList.add("active");
      }
    }
    syncPressed(group);
    if (hasResult) runOptimize(false);
  });
});

/* ---------- Budget selector ---------- */
document.querySelectorAll(".seg button").forEach((btn) => {
  btn.addEventListener("click", () => {
    budget = btn.dataset.budget;
    document.querySelectorAll(".seg button").forEach((b) => {
      const on = b === btn;
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", String(on));
    });
    if (hasResult) runOptimize(false);
  });
});

/* ---------- Optimize ---------- */
function runOptimize(save) {
  const raw = els.input.value;
  if (!raw.trim()) {
    els.input.classList.remove("shake");
    void els.input.offsetWidth;
    els.input.classList.add("shake");
    els.input.focus();
    return;
  }
  const res = optimize(raw, { ...options, budget: budget === "auto" ? "auto" : Number(budget) });
  hasResult = true;
  render(res);
  if (save) pushHistory(raw, res);
}

function render(res) {
  els.empty.hidden = true;
  els.result.hidden = false;
  els.app.classList.add("has-result");

  els.prompt.textContent = res.optimized;
  els.taskBadge.textContent = `Detected: ${res.task.label}`;
  els.taskBadge.hidden = false;

  // Stats
  const diff = res.tokensBefore - res.tokensAfter;
  els.sBefore.textContent = res.tokensBefore;
  els.sAfter.textContent = res.tokensAfter;
  els.sSaved.textContent = res.savedPct > 0 ? `-${res.savedPct}%` : res.savedPct < 0 ? `+${res.tokensAfter - res.tokensBefore}` : "0%";
  els.sSaved.className = "stat-val " + (res.savedPct > 0 ? "good" : res.savedPct < 0 ? "warn" : "");
  els.sSavedLabel.textContent = res.savedPct < 0 ? "Tokens added" : "Tokens saved";

  els.scoreRing.style.setProperty("--p", res.scoreAfter);
  els.scoreNum.textContent = res.scoreAfter;
  const delta = res.scoreAfter - res.scoreBefore;
  els.scoreDelta.textContent = delta > 0 ? `+${delta} pts` : "";

  // Savings line
  els.saveLine.textContent = "";
  if (diff > 0) {
    els.saveLine.append("Saves ", make("b", "", String(diff)), " tokens per prompt — that is ", make("b", "", (diff * 1000).toLocaleString()), " tokens per 1,000 prompts.");
  } else if (diff === 0) {
    els.saveLine.textContent = "Same token count, but a much clearer prompt.";
  } else {
    const n = -diff;
    els.saveLine.append("Adds ", make("b", "", String(n)), ` token${n === 1 ? "" : "s"} of clear structure so the AI gets it right the first time.`);
  }

  // Budget note
  if (res.overBudget) {
    els.budgetNote.hidden = false;
    els.budgetNote.textContent = `This task needs more than ${res.budget} tokens. Raise the budget or make the task text shorter.`;
  } else if (res.dropped.length) {
    els.budgetNote.hidden = false;
    els.budgetNote.textContent = `Kept inside ${res.budget} tokens by dropping: ${res.dropped.join(", ")}.`;
  } else {
    els.budgetNote.hidden = true;
  }

  // Score bars
  setBar("Clarity", res.scores.clarity);
  setBar("Specificity", res.scores.specificity);
  setBar("Economy", res.scores.economy);

  // Changes
  els.removedList.textContent = "";
  if (res.removed.length) {
    els.removedNone.hidden = true;
    for (const r of res.removed) {
      const chip = make("span", "removed-chip", r.phrase);
      if (r.count > 1) chip.append(make("span", "count", `×${r.count}`));
      els.removedList.appendChild(chip);
    }
  } else {
    els.removedNone.hidden = false;
  }

  els.swapsList.textContent = "";
  if (res.swaps.length) {
    els.swapsNone.hidden = true;
    for (const s of res.swaps) {
      const chip = make("span", "swap-chip");
      chip.append(make("span", "old", s.from), make("span", "arrow", "→"), s.to);
      els.swapsList.appendChild(chip);
    }
  } else {
    els.swapsNone.hidden = false;
  }

  els.vagueList.textContent = "";
  if (res.vague.length) {
    els.vagueNone.hidden = true;
    for (const v of res.vague) {
      const item = make("div", "vague-item");
      item.append(make("b", "", `“${v.word}”`), ` — ${v.hint}`);
      els.vagueList.appendChild(item);
    }
  } else {
    els.vagueNone.hidden = false;
  }

  // Plain-English preview
  els.explain.textContent = res.explanation;
}

function setBar(name, value) {
  els[`bar${name}`].style.width = `${value}%`;
  els[`pct${name}`].textContent = `${value}%`;
}

/* ---------- Copy ---------- */
async function copyPrompt() {
  const text = els.prompt.textContent;
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
  }
  els.copy.textContent = "Copied!";
  els.copy.classList.add("done");
  if (els.copyStatus) els.copyStatus.textContent = "Prompt copied to clipboard.";
  setTimeout(() => {
    els.copy.textContent = "Copy";
    els.copy.classList.remove("done");
    if (els.copyStatus) els.copyStatus.textContent = "";
  }, 1500);
}
els.copy.addEventListener("click", copyPrompt);

/* ---------- History ---------- */
function readHistory() {
  try {
    const list = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function writeHistory(list) {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(list));
  } catch {
    /* storage can be blocked; the app still works */
  }
}

function pushHistory(raw, res) {
  const list = readHistory().filter((h) => h.raw !== raw);
  list.unshift({ raw, after: res.tokensAfter, before: res.tokensBefore });
  writeHistory(list.slice(0, 8));
  renderHistory();
}

function renderHistory() {
  const list = readHistory();
  els.history.textContent = "";
  if (!list.length) {
    els.history.appendChild(make("p", "history-empty", "No prompts yet. Optimize one and it will show up here."));
    return;
  }
  for (const h of list) {
    const btn = make("button", "history-item");
    btn.type = "button";
    btn.title = h.raw;
    btn.append(make("span", "h-text", h.raw), make("span", "h-meta", `${h.before}→${h.after} tok`));
    btn.addEventListener("click", () => {
      els.input.value = h.raw;
      updateCounters();
      runOptimize(false);
      els.input.scrollIntoView({ behavior: "smooth", block: "center" });
    });
    els.history.appendChild(btn);
  }
}

els.clearHistory.addEventListener("click", () => {
  writeHistory([]);
  renderHistory();
});

/* ---------- Input + keyboard ---------- */
const liveOptimize = debounce(() => {
  if (hasResult && els.input.value.trim()) runOptimize(false);
}, 320);

els.input.addEventListener("input", () => {
  updateCounters();
  liveOptimize();
});

els.input.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
    e.preventDefault();
    runOptimize(true);
  }
});

els.go.addEventListener("click", () => runOptimize(true));

/* ---------- Start ---------- */
renderExamples();
updateCounters();
renderHistory();
