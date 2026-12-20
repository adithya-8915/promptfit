// Take clean README screenshots with headless Chrome and the DevTools protocol.
// Usage: start the app (bun start), then: bun scripts/screenshots.mjs
// Set CHROME_PATH if Chrome is installed in a different place.

import { spawn } from "bun";
import { writeFileSync, mkdtempSync, rmSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CHROME =
  process.env.CHROME_PATH ||
  "C:/Program Files/Google/Chrome/Application/chrome.exe";
const APP_URL = process.env.APP_URL || "http://127.0.0.1:3000/";
const PORT = 9333;
const OUT_DIR = "docs/screenshots";

const profile = mkdtempSync(join(tmpdir(), "promptfit-chrome-"));
const chrome = spawn(
  [
    CHROME,
    "--headless=new",
    "--disable-gpu",
    "--no-first-run",
    "--no-default-browser-check",
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${profile}`,
    "--window-size=1280,900",
    APP_URL,
  ],
  { stdout: "ignore", stderr: "ignore" }
);

const sleep = (ms) => Bun.sleep(ms);

async function findPage() {
  for (let i = 0; i < 60; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const page = list.find((t) => t.type === "page" && t.url.startsWith(APP_URL.replace(/\/$/, "")));
      if (page) return page;
    } catch {
      // Chrome is still starting.
    }
    await sleep(250);
  }
  throw new Error("Chrome did not start a page in time.");
}

const page = await findPage();
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  ws.onopen = resolve;
  ws.onerror = () => reject(new Error("Could not connect to Chrome."));
});

let seq = 0;
const pending = new Map();
ws.onmessage = (e) => {
  const msg = JSON.parse(e.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(JSON.stringify(msg.error)));
    else resolve(msg.result);
  }
};
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const id = ++seq;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });

await send("Page.enable");

async function capture(width, height, mobile, name, fullPage) {
  await send("Emulation.setDeviceMetricsOverride", {
    width,
    height,
    deviceScaleFactor: mobile ? 2 : 1,
    mobile,
  });
  await send("Page.navigate", { url: APP_URL });
  await sleep(800);
  // Click the first example so the result cards are visible.
  await send("Runtime.evaluate", {
    expression: "document.querySelectorAll('.ex-chip')[0].click(); true",
  });
  await sleep(700);
  await send("Runtime.evaluate", {
    expression: mobile
      ? "document.querySelector('.result-card').scrollIntoView({ block: 'start' }); true"
      : "window.scrollTo(0, 0); true",
  });
  await sleep(400);

  const out = join(OUT_DIR, name);
  if (fullPage) {
    const metrics = await send("Page.getLayoutMetrics");
    const w = Math.ceil(metrics.cssContentSize.width);
    const h = Math.ceil(metrics.cssContentSize.height);
    const shot = await send("Page.captureScreenshot", {
      format: "png",
      captureBeyondViewport: true,
      clip: { x: 0, y: 0, width: w, height: h, scale: 1 },
    });
    writeFileSync(out, Buffer.from(shot.data, "base64"));
    console.log(`Saved ${out} (${w}x${h} full page)`);
  } else {
    const shot = await send("Page.captureScreenshot", { format: "png" });
    writeFileSync(out, Buffer.from(shot.data, "base64"));
    console.log(`Saved ${out} (${width}x${height} viewport)`);
  }

  const overflow = await send("Runtime.evaluate", {
    expression: "document.documentElement.scrollWidth - document.documentElement.clientWidth",
    returnByValue: true,
  });
  console.log(`  horizontal overflow: ${overflow.result.value}px`);
}

mkdirSync(OUT_DIR, { recursive: true });
await capture(1280, 900, false, "desktop.png", true);
await capture(390, 844, true, "mobile.png", false);

ws.close();
chrome.kill();
await sleep(500);
try {
  rmSync(profile, { recursive: true, force: true });
} catch {
  // Temp profile cleanup is best effort.
}
process.exit(0);
