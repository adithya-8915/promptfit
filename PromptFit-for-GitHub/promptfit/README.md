# PromptFit

**Type it simply. Get a prompt that saves tokens.**

PromptFit turns everyday English into short, clear, structured AI prompts. It runs fully in the browser, needs no account, and has no backend.

**Live demo:** https://promptfit-xk3hk1.freebuff.site/

![PromptFit desktop screenshot](docs/screenshots/desktop.png)

<p>
  <img src="docs/screenshots/mobile.png" alt="PromptFit on a phone" width="260" />
</p>

## What it does

Most people write prompts the way they talk: polite, wordy, and a little vague. That costs tokens and often gives a weak answer on the first try. PromptFit cleans the request and adds a small, useful structure:

```text
Before (23 tokens):
Hey can you please write a good email to my boss asking for 2 days off because I have a fever, thanks

After (31 tokens, in Auto mode):
Role: skilled writer
Task: write a good email to my boss asking for 2 days off because I have a fever
Rules: concise, no fluff
```

Short prompts can get a few tokens longer, because PromptFit adds the Role and Rules lines. Wordy prompts get shorter, because it removes filler. The **token budget** control lets the user cap the prompt when tokens matter (25, 40, 60 or 80 tokens).

## Features

- **Plain-English input** with live counters for estimated tokens and characters.
- **Auto task detection** for 8 task types: Writing, Explanation, Coding help, Translation, Summary, Ideas, Plan, Analysis.
- **Cleanup rules**: removes polite filler, shortens wordy phrases, and flags vague words with hints.
- **Token budget** (Auto, 25, 40, 60, 80). When the prompt does not fit, PromptFit drops the least important optional lines first and shows what it dropped.
- **Token stats**: tokens before, tokens after, tokens saved or added, and the saving per 1,000 prompts.
- **Prompt score**: a score out of 100 plus Clarity, Specificity and Token efficiency bars.
- **What changed**: the fluff removed, the phrases shortened, and the vague words to sharpen.
- **What your AI will do**: a plain-English preview of the prompt, so the user can check it before sending.
- **Fine-tune chips**: tone, length, audience, output format, and "Ask if unclear".
- **Recent prompts** saved in `localStorage` on the user's device. No prompt leaves the browser.
- **Privacy first**: no API keys, no sign-in, no tracking script of its own.

## Benchmark

The benchmark has 52 hand-written prompts with an expected task label, written in everyday style. Run it with `bun run benchmark`.

| Set | Prompts | Task detected correctly | Avg tokens (Auto) | Auto token change | Shorter in Auto | Avg tokens with a 25-token budget |
| --- | --- | --- | --- | --- | --- | --- |
| Short chat-style requests | 40 | 38/40 (95.0%) | 8.9 → 23.3 | +14.4 tokens (+168.6%) | 0/40 | 22.7 (all 40 fit) |
| Verbose polite requests | 12 | 11/12 (91.7%) | 49.3 → 45.4 | −3.9 tokens (−6.8%) | 7/12 | 33.1 (−32.9%, none fit under 25) |
| **Overall task detection** | **52** | **49/52 (94.2%)** | | | | |

### What the numbers mean

- **Task detection** is keyword-based and correctly labels 49 of 52 prompts (94.2%).
  - Known misses: "pros and cons" is labeled Explanation instead of Analysis; "evaluate this business idea" is labeled Ideas instead of Analysis; a verbose translation request that says "message" twice is labeled Writing instead of Translation.
- **Short prompts grow in Auto mode.** PromptFit adds a Role line, a Rules line and the `Role:` / `Task:` / `Rules:` labels. That is about 14 tokens of structure for a 9-token request. The score rises, but the token count does not fall. This is an honest limit of the Auto mode.
- **Verbose prompts shrink slightly in Auto mode** (−6.8% on average, 7 of 12 shorter), because the filler removal pays for the added structure.
- **The 25-token budget is where big savings appear** on verbose prompts: −32.9% on average. Long task text cannot always fit in 25 tokens; the app then says the task needs more than the budget instead of cutting the task itself.
- **Token counts are estimates**, not a real tokenizer: a word of up to 8 letters counts as 1 token, 9–12 letters as 2, longer words as length ÷ 4, and each punctuation mark or newline as 1. Real tokenizers give different numbers.

## Tests

```bash
bun test          # 27 tests (engine + benchmark limits)
bun run benchmark # prints the table above
```

The tests cover token counting, task detection, filler removal, phrase shortening, cleanup of leftover punctuation, fine-tune options, token budgets, over-budget warnings, the plain-English preview, determinism, and benchmark limits. A GitHub Actions workflow (`.github/workflows/test.yml`) runs `bun test` and `bun run benchmark` on every push and pull request.

## Accessibility, mobile and quality

- Lighthouse (headless Chrome, local build, mobile emulation): **Performance 100, Accessibility 100, Best Practices 100, SEO 100**.
- Every control has a visible keyboard focus ring. The textarea has an accessible label, and output-format chips expose their selected state with `aria-pressed`.
- The copy button and task badge announce changes to screen readers with live regions.
- Text and background colors meet WCAG AA contrast (the light gray labels and placeholder text were darkened to pass).
- On small screens, touch targets are at least 40 px high, the Fine-tune labels stack cleanly above their chips, and there is no horizontal overflow at 390 px wide.
- Animation stops for users with `prefers-reduced-motion`.
- The page has a favicon, a meta description and Open Graph title and description for link previews.

## How it works

`public/engine.js` is a pure function library with no dependencies. `optimize(rawInput, options)` does this:

1. Shorten wordy phrases with a swap list (`in order to` → `to`, `due to the fact that` → `because`, …).
2. Remove filler phrases, longest first, so `"i was wondering if you could"` is removed before `"i could"`.
3. Clean up leftover punctuation and trailing conjunctions.
4. Detect the task type by keyword count and add a role, the task, rules and an output line.
5. Apply the token budget: drop optional lines from lowest priority until the prompt fits.
6. Score the prompt (clarity, specificity, token efficiency) and build the plain-English preview from the lines that were kept.

The UI (`public/app.js`) calls the same engine, so behavior is identical in the browser and in Bun. History stays in `localStorage`.

## Run locally

Needs [Bun](https://bun.sh). There are no dependencies to install.

```bash
bun start
# open http://127.0.0.1:3000
```

Other scripts:

```bash
bun test                # tests
bun run benchmark       # benchmark
bun run screenshots     # rebuild README screenshots (needs Chrome; start the app first)
```

## Hosting

The live demo is a static site on Cloudflare Workers (Freebuff Sites):

- `site/worker.js` serves the `public/` files through the assets binding.
- `sites.manifest.json` is the deploy manifest.
- `site/site.json` keeps the site ID for redeploys.

## Project structure

```text
public/
  index.html      single page
  styles.css      styling and responsive rules
  app.js          UI logic, state, history
  engine.js       prompt optimizer (pure functions, no dependencies)
  favicon.svg     app icon
site/
  worker.js       Worker entry for static hosting
  site.json       saved site ID
sites.manifest.json  deploy manifest
tests/
  engine.test.js  unit and benchmark tests (bun:test)
  benchmark.js    52 labeled prompts + benchmark runner
scripts/
  screenshots.mjs headless Chrome screenshot tool
docs/screenshots/ README images
.github/workflows/test.yml  CI: tests + benchmark on push and PR
server.ts         tiny local static server for Bun
```

## Limitations and next steps

- Task detection is keyword-based. Rare phrasing or mixed requests can be labeled wrong (see the three known misses above).
- Filler removal is greedy. Common polite phrases were tested, but unusual sentences can still lose a word they need.
- Token counts are estimates, not a real tokenizer.
- Auto mode can add tokens to short prompts. A future version could skip the Role line when the input is already short, or let the user choose "shortest possible" mode.
- There is no LLM polish mode yet; the app is fully rule-based and private by design.
- The layout was checked on a 1280 px desktop viewport and a 390 px phone viewport in Chromium. Firefox and Safari were not tested.
