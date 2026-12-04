// pictures.mjs — turn a wrap into 1080×1920 PNG pictures, for the bot to send.
// (render.mjs does the same thing by hand from the Terminal; this one is for code to call.)
import { writeFileSync, mkdirSync, rmSync } from "node:fs";
import puppeteer from "puppeteer-core";
import { resolve } from "node:path";
import { fontLinks } from "./themes/shared.mjs";
import * as postcards from "./themes/postcards.mjs";
import * as evidence from "./themes/evidence.mjs";
import * as group from "./themes/group.mjs";
import * as top3 from "./themes/top3.mjs";

// Group and Top 3 wraps come in both styles: same facts, different clothes
const kits = {
  evidence: { file: evidence.caseFile, line: evidence.line, chip: evidence.chip },
  postcards: { file: postcards.pcFile, line: postcards.line, chip: postcards.chip },
};
import { builtInCopy, SLIDE_IDS } from "./copy.mjs";
import { GROUP, TOP3 } from "./copy-more.mjs";
import { isTopic, topicSlide } from "./topics.mjs";
const styleOf = { evidence, postcards };

// Every theme: its look (css), its slides by id, its style kit (for bonus topics) and its kind
const zip = (ids, slides) => Object.fromEntries(ids.map((id, n) => [id, slides[n]]));
const theme = (kind, style, ids, slides) => ({ css: styleOf[style].css, byId: zip(ids, slides), kit: kits[style], kind });
export const themes = {
  postcards: theme("pair", "postcards", SLIDE_IDS, postcards.slides),
  evidence: theme("pair", "evidence", SLIDE_IDS, evidence.slides),
  ...Object.fromEntries(Object.keys(kits).flatMap((style) => [
    [`group-${style}`, theme("group", style, GROUP.ids, group.build(kits[style]))],
    [`top3-${style}`, theme("top3", style, TOP3.ids, top3.build(kits[style]))],
  ])),
};

const CHROME = process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

// ONE Chrome stays open and draws every slide (starting Chrome for each slide was the slow part).
// If it ever crashes, the next wrap starts a fresh one.
let browser = null;
async function getBrowser() {
  if (browser?.connected) return browser;
  browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: true,
    args: ["--disable-gpu", "--hide-scrollbars", ...(process.env.CHROME_FLAGS || "").split(" ").filter(Boolean)],
  });
  return browser;
}

// If a slide has too much on it, shrink the text a little at a time until it fits (never runs into the footer)
const FIT = `<script>document.fonts.ready.then(() => { const p = document.querySelector(".paper, .card"); if (!p) return;
  for (let k = 0; k < 25 && p.scrollHeight > p.clientHeight + 1; k++) p.querySelectorAll("*").forEach((e) => { if (e.closest(".stamp")) return;
    const cs = getComputedStyle(e); e.style.fontSize = parseFloat(cs.fontSize) * 0.95 + "px";
    if (e.matches(".leg")) e.style.paddingTop = e.style.paddingBottom = parseFloat(cs.paddingTop) * 0.85 + "px";
    if (e.matches(".bars")) e.style.height = e.offsetHeight * 0.9 + "px";
    if (e.matches(".huge, .hero, .who, .hl")) e.style.marginTop = parseFloat(cs.marginTop) * 0.8 + "px"; }); }).finally(() => { window.FIT_DONE = true; });</script>`;

// Do a job for every item, a few at a time (much faster than one by one). Keeps the original order.
export async function inBatches(items, size, job) {
  const results = [];
  for (let start = 0; start < items.length; start += size) {
    const batch = items.slice(start, start + size);
    results.push(...(await Promise.all(batch.map((item, n) => job(item, start + n)))));
  }
  return results;
}

// Make every slide of one theme. Returns the list of picture files, in order.
// copy = the words for each slide (from ai.mjs). Leave it out to use the built-in lines.
export async function makePictures(wrap, themeName, folder, copy = builtInCopy(wrap)) {
  const theme = themes[themeName];
  rmSync(folder, { recursive: true, force: true });
  mkdirSync(folder, { recursive: true });

  // Every wrap gets its own colour palette and layout, so no two wraps look the same
  const look = `look-${Math.floor(Math.random() * 3)} pal-${Math.floor(Math.random() * 3)}`;

  // Draw 4 slides at the same time
  // The slides to draw = the slides the words were written for (this wrap's own mix of topics)
  const slides = Object.keys(copy).map((id) => (isTopic(id) ? topicSlide(theme.kit, theme.kind, id) : theme.byId[id]));
  // Mac: 4 at a time. The small free server: fewer at once (SLIDES_AT_ONCE), so it doesn't run out of memory
  const chrome = await getBrowser();
  return inBatches(slides, Number(process.env.SLIDES_AT_ONCE) || 4, async (makeSlide, i) => {
    const number = String(i + 1).padStart(2, "0");
    const htmlFile = resolve(folder, `${number}.html`);
    const pngFile = resolve(folder, `${number}.png`);
    writeFileSync(htmlFile, `<!DOCTYPE html><html><head><meta charset="utf-8">${fontLinks}
      <style>body{margin:0} ${theme.css}</style></head><body class="${look}">${makeSlide(wrap, i, copy)}${FIT}</body></html>`);
    const page = await chrome.newPage();
    try {
      await page.setViewport({ width: 1080, height: 1920 });
      await page.goto(`file://${htmlFile}`, { waitUntil: "load", timeout: 60000 });
      await page.waitForFunction(() => window.FIT_DONE, { timeout: 20000 }).catch(() => {}); // text has been shrunk to fit
      await page.screenshot({ path: pngFile });
    } finally {
      await page.close();
    }
    rmSync(htmlFile);
    return pngFile;
  });
}
