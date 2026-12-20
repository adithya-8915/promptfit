import { describe, expect, test } from "bun:test";
import { countTokens, detectTask, optimize, EXAMPLES } from "../public/engine.js";
import { BENCHMARK, VERBOSE, runBenchmark } from "./benchmark.js";

describe("countTokens", () => {
  test("returns 0 for empty text", () => {
    expect(countTokens("")).toBe(0);
    expect(countTokens("   ")).toBe(0);
  });

  test("counts short words as one token each", () => {
    expect(countTokens("write a short email")).toBe(4);
  });

  test("counts long words as more than one token", () => {
    expect(countTokens("internationalization")).toBeGreaterThan(1);
    expect(countTokens("hi internationalization")).toBe(countTokens("hi") + countTokens("internationalization"));
  });

  test("counts newlines and is never 0 for real text", () => {
    expect(countTokens("one\ntwo")).toBe(3);
    expect(countTokens("?")).toBe(1);
  });
});

describe("detectTask", () => {
  test("detects the task for each built-in example", () => {
    const expected = ["writing", "explain", "code", "plan", "writing"];
    EXAMPLES.forEach((ex, i) => {
      expect(detectTask(ex.text).id).toBe(expected[i]);
    });
  });

  test("falls back to general when there are no clues", () => {
    expect(detectTask("hmm hmm hmm").id).toBe("general");
  });
});

describe("optimize", () => {
  test("returns an empty result for blank input", () => {
    const res = optimize("   ");
    expect(res.empty).toBe(true);
    expect(res.optimized).toBe("");
    expect(res.tokensBefore).toBe(0);
    expect(res.tokensAfter).toBe(0);
  });

  test("removes filler words and adds a clear structure", () => {
    const res = optimize("Hey can you please write a good email to my boss asking for 2 days off, thanks");
    expect(res.optimized).toContain("Role: skilled writer");
    expect(res.optimized).toContain("Task: ");
    expect(res.optimized).toContain("Rules: concise, no fluff");
    expect(res.optimized.toLowerCase()).not.toContain("please");
    expect(res.optimized.toLowerCase()).not.toContain("thanks");
    expect(res.removed.map((r) => r.phrase)).toContain("can you please");
    expect(res.removed.map((r) => r.phrase)).toContain("thanks");
    expect(res.vague.map((v) => v.word)).toContain("good");
  });

  test("shortens long phrases", () => {
    const res = optimize("In order to finish the report, make use of the new template");
    const swaps = res.swaps.map((s) => `${s.from}->${s.to}`);
    expect(swaps).toContain("in order to->to");
    expect(swaps).toContain("make use of->use");
    expect(res.optimized).toContain("Task: to finish the report, use the new template");
  });

  test("cuts tokens for a wordy, polite prompt", () => {
    const res = optimize(VERBOSE[0].text);
    expect(res.tokensAfter).toBeLessThan(res.tokensBefore);
    expect(res.savedPct).toBeGreaterThan(25);
  });

  test("can add structure tokens to a short prompt in auto mode", () => {
    // Short prompts gain Role and Rules lines, so the prompt can grow a few tokens.
    const res = optimize(EXAMPLES[0].text);
    expect(res.tokensBefore).toBeGreaterThan(0);
    expect(res.optimized).toContain("Task: ");
    expect(res.overBudget).toBe(false);
    expect(res.savedPct).not.toBe(0);
  });

  test("does not leave a trailing comma or double punctuation after cleanup", () => {
    for (const ex of EXAMPLES) {
      const res = optimize(ex.text);
      expect(res.optimized).not.toMatch(/[,\s]$/);
      expect(res.optimized).not.toMatch(/,\s*[,.]/);
    }
  });

  test("adds fine-tune rules and an output line", () => {
    const res = optimize(EXAMPLES[0].text, {
      tone: "formal",
      length: "short",
      audience: "beginner",
      format: "bullets",
      ask: true,
    });
    expect(res.optimized).toContain("tone: formal");
    expect(res.optimized).toContain("for beginners");
    expect(res.optimized).toContain("if unclear, ask 1 question");
    expect(res.optimized).toContain("Output: bullet list; <=80 words");
    expect(res.explanation).toContain("formal tone");
    expect(res.explanation).toContain("a bullet list");
    expect(res.explanation).toContain("under 80 words");
    expect(res.explanation).toContain("beginners");
    expect(res.explanation).toContain("one short question");
  });

  test("keeps the prompt inside the token budget by dropping optional lines", () => {
    const res = optimize(EXAMPLES[0].text, {
      tone: "formal",
      length: "short",
      audience: "beginner",
      format: "bullets",
      ask: true,
      budget: 40,
    });
    expect(res.overBudget).toBe(false);
    expect(res.tokensAfter).toBeLessThanOrEqual(40);
    expect(res.dropped.length).toBeGreaterThan(0);
  });

  test("reports overBudget when even the task line does not fit", () => {
    const res = optimize(EXAMPLES[0].text, { budget: 5 });
    expect(res.overBudget).toBe(true);
    expect(res.budget).toBe(5);
    expect(res.tokensAfter).toBeGreaterThan(5);
  });

  test("plain-English preview only mentions lines that were kept", () => {
    const res = optimize(EXAMPLES[0].text, {
      tone: "formal",
      audience: "beginner",
      ask: true,
      budget: 26,
    });
    const droppedLabels = res.dropped;
    if (droppedLabels.includes("audience rule")) expect(res.explanation).not.toContain("beginners");
    if (droppedLabels.includes("tone rule")) expect(res.explanation).not.toContain("formal tone");
    if (droppedLabels.includes("ask rule")) expect(res.explanation).not.toContain("short question");
    if (droppedLabels.includes("role line")) expect(res.explanation).not.toContain("Your AI will act as");
  });

  test("auto budget keeps every line", () => {
    const res = optimize(EXAMPLES[3].text, { format: "bullets", length: "short", tone: "friendly" });
    expect(res.budget).toBeNull();
    expect(res.dropped).toEqual([]);
    expect(res.overBudget).toBe(false);
  });

  test("does not leave broken fragments after removing long polite phrases", () => {
    const res = optimize(
      "Hey there, I was wondering if you could please help me out with something. I need to write an email because I would like to ask for two days off, thanks a lot in advance."
    );
    expect(res.optimized).toContain("Task: write an email");
    expect(res.optimized).not.toContain("out with something");
    expect(res.optimized).not.toContain("in advance");
    expect(res.optimized).not.toContain("a lot");
    expect(res.optimized).not.toMatch(/Task: (there|to )/);
    expect(res.optimized).not.toMatch(/,\s*(and|or|but|so)$/i);
    expect(res.optimized).not.toMatch(/\b(and|or|but|so)\s*$/i);
  });

  test("strips a trailing conjunction left by a removed closing phrase", () => {
    const res = optimize("Please make the email polite and short, and thank you so much in advance.");
    expect(res.optimized).toContain("Task: make the email polite and short");
    expect(res.optimized).not.toMatch(/,\s*and\s*$/);
  });

  test("keeps 'a lot of' before uncountable nouns", () => {
    const res = optimize("I do not have a lot of time, summarize this article in 3 points");
    expect(res.optimized).toContain("a lot of time");
    expect(res.optimized).not.toContain("many time");
  });

  test("is deterministic", () => {
    const a = optimize(EXAMPLES[2].text, { budget: 30 });
    const b = optimize(EXAMPLES[2].text, { budget: 30 });
    expect(a).toEqual(b);
  });
});

describe("benchmark", () => {
  test("has at least 40 short prompts and 12 verbose prompts across all 8 task types", () => {
    expect(BENCHMARK.length).toBeGreaterThanOrEqual(40);
    expect(VERBOSE.length).toBeGreaterThanOrEqual(12);
    expect(new Set(BENCHMARK.map((b) => b.task)).size).toBe(8);
    expect(new Set(VERBOSE.map((b) => b.task)).size).toBe(8);
  });

  test("detects the task correctly on at least 90% of prompts", () => {
    const r = runBenchmark();
    expect(r.accuracy).toBeGreaterThanOrEqual(0.9);
  });

  test("saves tokens on verbose prompts and shortens at least 7 of 12", () => {
    // Measured baseline: 6.4% average saving, 7 of 12 shorter in Auto mode.
    // Auto mode adds Role and Rules lines, so small savings are expected.
    const r = runBenchmark();
    expect(r.verbose.avgSavedPct).toBeGreaterThanOrEqual(5);
    expect(r.verbose.improved).toBeGreaterThanOrEqual(7);
  });

  test("the 25-token budget cuts verbose prompts by about a third and fits all short prompts", () => {
    const r = runBenchmark();
    expect(r.short.at25Fits).toBe(r.short.total);
    expect(r.verbose.at25AvgSavedPct).toBeGreaterThanOrEqual(30);
  });

  test("gives every short prompt a clear Role, Task and Rules structure", () => {
    for (const item of BENCHMARK) {
      const out = optimize(item.text).optimized;
      expect(out).toContain("Role: ");
      expect(out).toContain("Task: ");
      expect(out).toContain("Rules: ");
    }
  });

  test("never returns an empty prompt for a non-empty input", () => {
    for (const item of [...BENCHMARK, ...VERBOSE]) {
      expect(optimize(item.text).optimized.length).toBeGreaterThan(0);
    }
  });
});
