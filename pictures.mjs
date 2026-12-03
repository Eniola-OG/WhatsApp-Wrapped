// pictures.mjs — turn a wrap into 1080×1920 PNG pictures, for the bot to send.
// (render.mjs does the same thing by hand from the Terminal; this one is for code to call.)
import { writeFileSync, mkdirSync, rmSync } from "node:fs";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { resolve } from "node:path";
import { fontLinks } from "./themes/shared.mjs";
import * as postcards from "./themes/postcards.mjs";
import * as evidence from "./themes/evidence.mjs";
import * as group from "./themes/group.mjs";
import * as top3 from "./themes/top3.mjs";
import { builtInCopy } from "./copy.mjs";

const run = promisify(execFile);
const CHROME = process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
export const themes = { postcards, evidence, group, top3 };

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

  // Draw 4 slides at the same time
  return inBatches(theme.slides, 4, async (makeSlide, i) => {
    const number = String(i + 1).padStart(2, "0");
    const htmlFile = resolve(folder, `${number}.html`);
    const pngFile = resolve(folder, `${number}.png`);
    writeFileSync(htmlFile, `<!DOCTYPE html><html><head><meta charset="utf-8">${fontLinks}
      <style>body{margin:0} ${theme.css}</style></head><body>${makeSlide(wrap, i, copy)}</body></html>`);
    await run(CHROME, [
      "--headless", "--disable-gpu", "--hide-scrollbars",
      "--window-size=1080,1920", "--virtual-time-budget=4000",
      `--screenshot=${pngFile}`, `file://${htmlFile}`,
    ]);
    rmSync(htmlFile);
    return pngFile;
  });
}
