// Benchmark: hand-written plain-English prompts with the task a person would expect.
// The SHORT set is quick chat-style requests. The VERBOSE set is wordy, polite requests
// with filler, like the ones PromptFit was made to clean up.
// Run with: bun run benchmark

import { optimize } from "../public/engine.js";

export const BENCHMARK = [
  // Writing
  { task: "writing", text: "help me write an email to my landlord about the broken heater" },
  { task: "writing", text: "write a short linkedin post about finishing my first hackathon" },
  { task: "writing", text: "write a happy birthday message for my best friend" },
  { task: "writing", text: "draft a leave letter to my manager for next monday" },
  { task: "writing", text: "write a blog post about why I started learning to code" },

  // Explanation
  { task: "explain", text: "explain how the internet works in simple words" },
  { task: "explain", text: "what is a credit score and why does it matter" },
  { task: "explain", text: "how does a fridge keep food cold" },
  { task: "explain", text: "teach me the difference between saving and investing" },
  { task: "explain", text: "why is the sky blue" },

  // Coding help
  { task: "code", text: "my python code keeps crashing with a keyerror, fix it" },
  { task: "code", text: "write a javascript function that reverses a string" },
  { task: "code", text: "why does my sql query return duplicate rows" },
  { task: "code", text: "help me fix this css so the button is centered" },
  { task: "code", text: "what is wrong with my react component? it does not update the state" },

  // Translation
  { task: "translate", text: "translate good morning to french" },
  { task: "translate", text: "translate this message to hindi: I will come tomorrow" },
  { task: "translate", text: "how do you say thank you in spanish" },
  { task: "translate", text: "translate my resume into german" },
  { task: "translate", text: "translate the attached note to arabic" },

  // Summary
  { task: "summary", text: "summarize this article for me in 3 points" },
  { task: "summary", text: "give me the key points of these meeting notes" },
  { task: "summary", text: "summarize my report in two lines" },
  { task: "summary", text: "condense this long email into a short summary" },
  { task: "summary", text: "what are the main points of this chapter" },

  // Ideas
  { task: "brainstorm", text: "give me ideas for a birthday gift for my dad" },
  { task: "brainstorm", text: "suggest names for my new coffee shop" },
  { task: "brainstorm", text: "brainstorm captions for my instagram photo" },
  { task: "brainstorm", text: "suggest some titles for my youtube video" },
  { task: "brainstorm", text: "ideas for a cheap weekend date" },

  // Plan
  { task: "plan", text: "make me a plan to learn english in 3 months" },
  { task: "plan", text: "plan a 5 day trip to kerala on a budget" },
  { task: "plan", text: "give me a daily routine to study for my exams" },
  { task: "plan", text: "how to start a small online business with no money" },
  { task: "plan", text: "make a checklist for moving to a new house" },

  // Analysis
  { task: "analyze", text: "compare iphone and android for a student" },
  { task: "analyze", text: "analyze my monthly spending and tell me where I can save" },
  { task: "analyze", text: "what are the pros and cons of working from home" },
  { task: "analyze", text: "evaluate this business idea for a small bakery" },
  { task: "analyze", text: "calculate the average of my marks" },
];

export const VERBOSE = [
  {
    task: "writing",
    text: "Hey, I was wondering if you could please help me out with something. I need to write an email to my manager because I would like to ask for two days off next week due to the fact that I have a fever and I need to rest. Please make it polite and short, and thank you so much in advance.",
  },
  {
    task: "explain",
    text: "Hi there, I was wondering if you could basically explain to me how a credit score works and why it is important, in a very simple way so that I can understand it properly, thanks a lot.",
  },
  {
    task: "code",
    text: "Hey, I really need some help with my python code. I keep getting a KeyError whenever I try to run it and I honestly do not understand why it happens. Could you please take a look and help me fix it as soon as possible?",
  },
  {
    task: "plan",
    text: "Hello, I need you to help me make a plan for a 5 day trip to Kerala with my friends. We are on a small budget and I want to know what things we should do each day, so could you please give me a nice list of things to do? Thanks in advance.",
  },
  {
    task: "summary",
    text: "Hi, I have a long article here and I would like you to basically summarize it for me in a few key points. I do not have a lot of time right now, so please keep it short and simple. Thank you so much.",
  },
  {
    task: "brainstorm",
    text: "Hey there, I want to start a small coffee shop and I was wondering if you could help me come up with some ideas for a good name. I would like something simple and friendly that people will remember, thanks.",
  },
  {
    task: "translate",
    text: "Hello, I need to send a message to a friend in Spain and I would like you to translate the following message into Spanish for me. Please keep it natural and simple: I will come tomorrow.",
  },
  {
    task: "analyze",
    text: "Hi, I would like you to compare the iPhone and an Android phone for a student who does not have a lot of money. Please tell me the pros and cons and give me a clear answer at the end, thank you in advance.",
  },
  {
    task: "writing",
    text: "hey can you please write something nice for my linkedin about my new project, i want it to be short and interesting and not too formal, and please make use of simple words that everyone can understand, thanks",
  },
  {
    task: "analyze",
    text: "Hi there, I need to analyze my monthly spending and figure out where I can save money. I have a lot of expenses and I am not sure which ones are important, so could you please give me a nice breakdown? Thanks.",
  },
  {
    task: "plan",
    text: "Hey, I want to learn English in 3 months but I honestly do not know how to start. Could you please make a simple daily routine for me so that I can make use of my free time in a better way? Thank you so much.",
  },
  {
    task: "explain",
    text: "Hello, can you please explain the difference between saving and investing in very simple words? I want to understand it properly because I am just starting to learn about money, thanks a lot.",
  },
];

function scoreSet(items) {
  const classes = {};
  const misses = [];
  let correct = 0;
  let tokensBefore = 0;
  let tokensAfter = 0;
  let improved = 0;
  let savedSum = 0;
  let at25Tokens = 0;
  let at25Fits = 0;

  for (const item of items) {
    const res = optimize(item.text);
    const fit = optimize(item.text, { budget: 25 });
    at25Tokens += fit.tokensAfter;
    if (!fit.overBudget) at25Fits += 1;
    if (!classes[item.task]) classes[item.task] = { total: 0, correct: 0 };
    classes[item.task].total += 1;

    if (res.task.id === item.task) {
      correct += 1;
      classes[item.task].correct += 1;
    } else {
      misses.push({ text: item.text, expected: item.task, got: res.task.id });
    }

    tokensBefore += res.tokensBefore;
    tokensAfter += res.tokensAfter;
    if (res.tokensAfter < res.tokensBefore) improved += 1;
    savedSum += res.savedPct;
  }

  return {
    total: items.length,
    correct,
    accuracy: correct / items.length,
    tokensBefore,
    tokensAfter,
    avgTokensBefore: tokensBefore / items.length,
    avgTokensAfter: tokensAfter / items.length,
    avgSavedPct: savedSum / items.length,
    improved,
    at25AvgTokens: at25Tokens / items.length,
    at25Fits,
    at25AvgSavedPct: ((tokensBefore - at25Tokens) / tokensBefore) * 100,
    classes,
    misses,
  };
}

export function runBenchmark() {
  const short = scoreSet(BENCHMARK);
  const verbose = scoreSet(VERBOSE);
  return {
    // Combined task-detection numbers across both sets.
    total: short.total + verbose.total,
    correct: short.correct + verbose.correct,
    accuracy: (short.correct + verbose.correct) / (short.total + verbose.total),
    short,
    verbose,
  };
}

function printSet(name, r) {
  console.log(`\n${name} (${r.total} prompts)`);
  console.log(`  Task detected correctly: ${r.correct}/${r.total} (${(r.accuracy * 100).toFixed(1)}%)`);
  console.log(`  Average tokens per prompt: ${r.avgTokensBefore.toFixed(1)} -> ${r.avgTokensAfter.toFixed(1)}`);
  console.log(`  Average token change: ${r.avgSavedPct >= 0 ? "-" : "+"}${Math.abs(r.avgSavedPct).toFixed(1)}%`);
  console.log(`  Prompts made shorter: ${r.improved}/${r.total}`);
  console.log(`  With a 25-token budget: ${r.at25Fits}/${r.total} fit, average ${r.at25AvgTokens.toFixed(1)} tokens (${r.at25AvgSavedPct.toFixed(1)}% fewer)`);
  const byTask = Object.entries(r.classes)
    .map(([task, c]) => `${task} ${c.correct}/${c.total}`)
    .join(", ");
  console.log(`  By task: ${byTask}`);
  if (r.misses.length) {
    console.log("  Misses:");
    for (const m of r.misses) console.log(`    expected ${m.expected}, got ${m.got}: "${m.text}"`);
  }
}

if (import.meta.main) {
  const r = runBenchmark();
  console.log(`Overall task detection: ${r.correct}/${r.total} (${(r.accuracy * 100).toFixed(1)}%)`);
  printSet("VERBOSE PROMPTS (wordy requests with filler)", r.verbose);
  printSet("SHORT PROMPTS (quick chat-style requests)", r.short);
}
