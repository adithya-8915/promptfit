// PromptFit engine: turns everyday language into short, structured prompts.
// Pure functions, no dependencies. Works in the browser and in Bun.

export const EXAMPLES = [
  {
    label: "Email to boss",
    text: "Hey can you please write a good email to my boss asking for 2 days off because I have a fever, thanks",
  },
  {
    label: "Explain simply",
    text: "i want you to basically explain how photosynthesis works in a very simple way for my 10 year old sister",
  },
  {
    label: "Fix my code",
    text: "my python code keeps crashing with a KeyError, can you help me fix it please",
  },
  {
    label: "Trip plan",
    text: "i need a plan for a 3 day trip to Goa with my friends on a small budget, give me a nice list of things to do",
  },
  {
    label: "LinkedIn post",
    text: "write something good for linkedin about my new project, make it short and interesting",
  },
];

const TASKS = [
  {
    id: "code",
    label: "Coding help",
    role: "senior software engineer",
    kw: ["code", "coding", "bug", "debug", "error", "function", "javascript", "python", "java", "react", "api", "script", "css", "html", "sql", "compile", "exception", "regex", "algorithm", "refactor", "program", "typescript", "git", "keyerror", "traceback"],
  },
  {
    id: "translate",
    label: "Translation",
    role: "fluent translator",
    kw: ["translate", "translation", "in french", "in spanish", "in hindi", "in german", "in japanese", "in arabic", "in tamil", "in chinese"],
  },
  {
    id: "summary",
    label: "Summary",
    role: "concise analyst",
    kw: ["summarize", "summarise", "summary", "tl;dr", "key points", "shorten", "condense", "main points"],
  },
  {
    id: "explain",
    label: "Explanation",
    role: "patient teacher",
    kw: ["explain", "what is", "what are", "how does", "how do", "why does", "why is", "teach me", "meaning of", "difference between", "eli5", "understand", "definition", "works"],
  },
  {
    id: "brainstorm",
    label: "Ideas",
    role: "creative strategist",
    kw: ["ideas", "idea", "brainstorm", "names", "name ideas", "suggest", "titles", "slogans", "captions", "options for"],
  },
  {
    id: "plan",
    label: "Plan",
    role: "practical planner",
    kw: ["plan", "schedule", "steps", "roadmap", "routine", "checklist", "trip", "organize", "strategy", "how to start", "timeline", "budget", "meal"],
  },
  {
    id: "analyze",
    label: "Analysis",
    role: "sharp analyst",
    kw: ["analyze", "analyse", "compare", "pros and cons", "data", "calculate", "solve", "math", "statistics", "trend", "report", "evaluate", "review"],
  },
  {
    id: "writing",
    label: "Writing",
    role: "skilled writer",
    kw: ["write", "email", "essay", "blog", "post", "letter", "story", "caption", "rewrite", "draft", "article", "message", "tweet", "linkedin", "resume", "cover letter", "speech", "poem", "reply", "paragraph"],
  },
  { id: "general", label: "General", role: "helpful expert", kw: [] },
];

// Polite filler and hedging words that do not change the task.
const FILLERS = [
  "i was wondering if you could", "i was wondering if you can", "i was wondering if you would", "i want to know",
  "would you be able to", "thank you so much in advance", "thank you very much in advance", "thanks so much in advance",
  "thanks in advance", "thank you in advance", "thank you so much", "thank you very much", "thanks a lot", "thanks so much",
  "thanks a ton", "would you mind",
  "help me out with something", "i would appreciate it if you could", "would you be able to help",
  "could you please", "can you please", "would you please", "i would like it to be", "i want it to be", "i would like you to",
  "i want you to", "i would like to", "i need you to", "i need to", "i want to", "help me out", "help me to", "help me",
  "i need", "i want", "would you",
  "thank you", "thanks", "please", "kindly", "hello there", "hi there", "hey there", "hello", "hey", "hi",
  "if you could", "if you can", "if possible", "to be honest", "as you know", "stuff like that", "and stuff",
  "and things like that", "or something", "at the end of the day", "a little bit", "you know", "i think", "i guess",
  "basically", "actually", "literally", "honestly", "obviously", "really", "simply", "very", "just", "maybe",
  "can you", "could you", "will you", "for me", "in advance", "a bit", "kind of", "sort of", "right now", "asap", "okay", "ok",
];

// Long phrases → short forms. Same meaning, fewer tokens.
const SWAPS = [
  ["in order to", "to"], ["due to the fact that", "because"], ["owing to the fact that", "because"],
  ["for the purpose of", "for"], ["with the goal of", "to"], ["with the aim of", "to"], ["in the event that", "if"],
  ["at this point in time", "now"], ["at the present time", "now"], ["a large number of", "many"],
  ["is able to", "can"], ["are able to", "can"],
  ["has the ability to", "can"], ["have the ability to", "can"], ["make use of", "use"], ["get rid of", "remove"],
  ["with regard to", "about"], ["with respect to", "about"], ["in regard to", "about"], ["when it comes to", "for"],
  ["prior to", "before"], ["subsequent to", "after"], ["as soon as possible", "soon"], ["on a daily basis", "daily"],
  ["on a regular basis", "regularly"], ["first and foremost", "first"], ["each and every", "every"],
  ["as well as", "and"], ["in addition to", "and"], ["a number of", "several"], ["in the near future", "soon"],
  ["utilize", "use"], ["utilise", "use"], ["leverage", "use"], ["i need some help with", "help with"],
];

// Vague words: flagged with a hint on how to sharpen them.
const VAGUE = {
  good: 'say what "good" means (e.g. clear, short, factual)',
  nice: 'say what "nice" means (e.g. polite, simple)',
  better: "state the target (e.g. shorter, simpler, more formal)",
  great: "say the exact quality you want",
  awesome: "say the exact quality you want",
  cool: "say the exact style you want",
  amazing: "say the exact quality you want",
  best: 'say the criteria for "best"',
  stuff: "name the exact items",
  things: "name the exact items",
  something: "name what you need",
  anything: "name what you need",
  etc: "list the remaining items",
  some: "give a number or a list",
  fast: "give a time limit",
  quick: "give a time limit",
  soon: "give a date or time",
  properly: 'say what "properly" means',
  appropriately: 'say what "appropriate" means',
  interesting: "say the style or angle you like",
};

export const FORMATS = { text: "plain text", bullets: "bullet list", steps: "numbered steps", table: "table", code: "code + short notes" };
export const FORMAT_HUMAN = { text: "plain text", bullets: "a bullet list", steps: "numbered steps", table: "a table", code: "code with short notes" };
export const LENGTHS = { short: "<=80 words", medium: "<=200 words", detailed: "thorough" };
export const LENGTH_HUMAN = { short: "under 80 words", medium: "under 200 words", detailed: "thorough and complete" };
export const AUDIENCE = { general: "general readers", beginner: "beginners", expert: "experts", student: "students", customer: "customers" };

const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const lowerFirst = (s) => (s ? s.charAt(0).toLowerCase() + s.slice(1) : s);

// Rough token estimate (about 4 characters per token for English).
export function countTokens(text) {
  if (!text) return 0;
  const t = String(text).trim();
  if (!t) return 0;
  const parts = t.match(/[A-Za-z]+|[0-9]+|[^\sA-Za-z0-9]/g) || [];
  let n = 0;
  for (const p of parts) {
    if (/^[A-Za-z]+$/.test(p)) n += p.length <= 8 ? 1 : p.length <= 12 ? 2 : Math.ceil(p.length / 4);
    else if (/^[0-9]+$/.test(p)) n += p.length <= 3 ? 1 : Math.ceil(p.length / 3);
    else n += 1;
  }
  n += (t.match(/\n/g) || []).length;
  return Math.max(1, n);
}

export function detectTask(raw) {
  const text = raw.toLowerCase();
  let best = TASKS[TASKS.length - 1];
  let bestScore = 0;
  for (const task of TASKS) {
    let score = 0;
    for (const kw of task.kw) {
      const re = new RegExp(`\\b${escRe(kw)}\\b`, "g");
      const m = text.match(re);
      if (m) score += m.length;
    }
    if (score > bestScore) {
      best = task;
      bestScore = score;
    }
  }
  return best;
}

const sortedFillers = [...FILLERS].sort((a, b) => b.length - a.length);
const sortedSwaps = [...SWAPS].sort((a, b) => b[0].length - a[0].length);

function findVague(text) {
  const out = [];
  for (const word of Object.keys(VAGUE)) {
    if (new RegExp(`\\b${escRe(word)}\\b`, "i").test(text)) out.push({ word, hint: VAGUE[word] });
  }
  return out;
}

function compose(items) {
  const role = items.find((i) => i.type === "role");
  const task = items.find((i) => i.type === "task");
  const rules = items.filter((i) => i.type === "rule").map((i) => i.text);
  const output = items.find((i) => i.type === "output");
  const lines = [];
  if (role) lines.push(role.text);
  if (task) lines.push(task.text);
  if (rules.length) lines.push(`Rules: ${rules.join("; ")}`);
  if (output) lines.push(output.text);
  return lines.join("\n");
}

function scoreRaw(raw, vague, fillerCount) {
  let s = 38;
  const words = raw.trim().split(/\s+/).filter(Boolean).length;
  if (words >= 5) s += 8;
  if (words >= 10) s += 6;
  if (/\b(short|brief|concise|long|detailed|words?|sentences?|paragraphs?|bullet|bullets|list|table|steps?|lines?)\b/i.test(raw)) s += 14;
  if (/\b(formal|casual|friendly|professional|simple|easy|beginner|beginners|expert|kids?|students?|tone)\b/i.test(raw)) s += 9;
  if (/\b(act as|you are|as a|role)\b/i.test(raw)) s += 9;
  s -= Math.min(24, vague.length * 5);
  s -= Math.min(15, fillerCount * 2);
  return clamp(Math.round(s), 5, 92);
}

export function optimize(rawInput, options = {}) {
  const raw = String(rawInput || "").trim();
  const opts = {
    tone: options.tone || "",
    length: options.length || "",
    audience: options.audience || "general",
    format: options.format || "",
    ask: Boolean(options.ask),
    budget: options.budget === undefined ? "auto" : options.budget,
  };
  const task = detectTask(raw);
  const tokensBefore = countTokens(raw);

  if (!raw) {
    return {
      empty: true, optimized: "", task, tokensBefore: 0, tokensAfter: 0, savedPct: 0,
      removed: [], swaps: [], vague: [], dropped: [], overBudget: false,
      scoreBefore: 0, scoreAfter: 0, scores: { clarity: 0, specificity: 0, economy: 0 }, explanation: "",
    };
  }

  // 1) Shorten wordy phrases.
  let work = " " + raw.replace(/\s+/g, " ").trim() + " ";
  const swaps = [];
  for (const [from, to] of sortedSwaps) {
    const re = new RegExp(`\\b${escRe(from)}\\b`, "gi");
    const m = work.match(re);
    if (m) {
      swaps.push({ from, to, count: m.length });
      work = work.replace(re, to);
    }
  }

  // 2) Remove filler words.
  const removedMap = new Map();
  work = work.replace(/^\s*so\b[\s,]*/i, " ");
  if (/\bso\b/i.test(raw) && /^\s*so\b/i.test(raw)) removedMap.set("so", 1);
  for (const f of sortedFillers) {
    const re = new RegExp(`\\b${escRe(f)}\\b[\\s,]*`, "gi");
    const m = work.match(re);
    if (m) {
      removedMap.set(f, (removedMap.get(f) || 0) + m.length);
      work = work.replace(re, " ");
    }
  }
  const removed = [...removedMap.entries()].map(([phrase, count]) => ({ phrase, count }));
  const fillerCount = removed.reduce((a, r) => a + r.count, 0);

  // 3) Clean up leftovers from removal.
  work = work
    .replace(/\s+([,.!?;:])/g, "$1")
    .replace(/([,;:])\s*(?=[,.!?;:])/g, "")
    .replace(/^[\s,;:.!?-]+/, "")
    .replace(/\s{2,}/g, " ")
    .trim()
    .replace(/[\s,;:]+$/, "")
    .replace(/[.!?]+$/, "")
    // Drop a conjunction left behind after removing a closing phrase (e.g. "short, and").
    .replace(/(?:[,\s]+(?:and|or|but|so))+$/i, "")
    .replace(/[\s,;:.!?]+$/, "");
  if (/^(a|an|some)\s/i.test(work)) work = "give " + work;
  if (!work) work = raw.replace(/\s+/g, " ").trim().replace(/[.!?]+$/, "");

  // 4) Build compact, structured lines.
  const items = [];
  items.push({ type: "role", text: `Role: ${task.role}`, prio: 3, label: "role line" });
  items.push({ type: "task", text: `Task: ${work}`, prio: 9, label: "task line" });
  items.push({ type: "rule", key: "base", text: "concise, no fluff", prio: 6, label: "base rules" });
  if (opts.tone) items.push({ type: "rule", key: "tone", text: `tone: ${opts.tone}`, prio: 4, label: "tone rule" });
  const aud = AUDIENCE[opts.audience];
  if (aud && opts.audience !== "general") items.push({ type: "rule", key: "audience", text: `for ${aud}`, prio: 4, label: "audience rule" });
  if (opts.ask) items.push({ type: "rule", key: "ask", text: "if unclear, ask 1 question", prio: 5, label: "ask rule" });
  const fmt = FORMATS[opts.format] || "";
  const len = LENGTHS[opts.length] || "";
  if (fmt || len) {
    items.push({ type: "output", text: `Output: ${[fmt, len].filter(Boolean).join("; ")}`, prio: 5, label: "output rule" });
  }

  // 5) Token budget: drop the least important optional lines until it fits.
  const kept = items.slice();
  const dropped = [];
  let optimized = compose(kept);
  const budget = opts.budget === "auto" || !opts.budget ? null : Number(opts.budget);
  if (budget) {
    while (countTokens(optimized) > budget) {
      let idx = -1;
      let minPrio = Infinity;
      kept.forEach((it, i) => {
        if (it.prio < 9 && it.prio <= minPrio) {
          minPrio = it.prio;
          idx = i;
        }
      });
      if (idx === -1) break;
      dropped.push(kept[idx]);
      kept.splice(idx, 1);
      optimized = compose(kept);
    }
  }
  const tokensAfter = countTokens(optimized);
  const overBudget = Boolean(budget && tokensAfter > budget);

  const vague = findVague(work);
  const taskWords = work.split(/\s+/).filter(Boolean).length;
  const keptRules = kept.filter((i) => i.type === "rule");
  const hasRule = (key) => keptRules.some((r) => r.key === key);
  const hasRole = kept.some((i) => i.type === "role");
  const hasOutput = kept.some((i) => i.type === "output");

  // 6) Scores.
  const scoreBefore = scoreRaw(raw, vague, fillerCount);
  let score = 48;
  if (hasRole) score += 10;
  if (hasOutput) score += 10;
  score += Math.min(18, keptRules.length * 7);
  score += taskWords >= 5 ? 8 : taskWords >= 3 ? 5 : 0;
  if (hasRule("tone")) score += 3;
  if (hasRule("audience")) score += 3;
  if (hasOutput && opts.format) score += 3;
  score -= Math.min(24, vague.length * 6);
  const scoreAfter = clamp(Math.round(score), 10, 98);

  const clarity = clamp(100 - vague.length * 14, 25, 100);
  let spec = 18;
  if (hasRole) spec += 18;
  spec += taskWords >= 5 ? 22 : taskWords >= 3 ? 14 : 8;
  spec += Math.min(16, keptRules.length * 8);
  if (hasOutput) spec += 16;
  if (hasOutput && opts.length) spec += 5;
  if (hasRule("audience")) spec += 5;
  if (hasOutput && opts.format) spec += 5;
  const specificity = clamp(spec, 10, 100);
  // 50 = same size as the original, higher = tighter, lower = structure added tokens.
  const economy = clamp(Math.round(50 + (50 * (tokensBefore - tokensAfter)) / Math.max(tokensBefore, 1)), 10, 100);

  // 7) Plain-English preview of what the AI will do (only lines kept in the prompt).
  const parts = [];
  if (hasRole) parts.push(`Your AI will act as a ${task.role}.`);
  parts.push(`Your request: ${lowerFirst(work)}.`);
  if (hasOutput && opts.length) parts.push(`It will keep the answer ${LENGTH_HUMAN[opts.length]}.`);
  if (hasOutput && opts.format) parts.push(`It will answer as ${FORMAT_HUMAN[opts.format]}.`);
  if (hasRule("tone")) parts.push(`It will use a ${opts.tone} tone.`);
  if (hasRule("audience")) parts.push(`It will write for ${AUDIENCE[opts.audience]}.`);
  if (hasRule("ask")) parts.push("If something is unclear, it will ask one short question first.");
  if (hasRule("base")) parts.push("It will stay concise and skip fluff.");

  const savedPct = tokensBefore > 0 ? Math.round(((tokensBefore - tokensAfter) / tokensBefore) * 100) : 0;

  return {
    empty: false,
    optimized,
    task: { id: task.id, label: task.label, role: task.role },
    tokensBefore,
    tokensAfter,
    savedPct,
    removed,
    swaps,
    vague,
    dropped: dropped.map((d) => d.label),
    overBudget,
    budget,
    scoreBefore,
    scoreAfter,
    scores: { clarity, specificity, economy },
    explanation: parts.join(" "),
  };
}
