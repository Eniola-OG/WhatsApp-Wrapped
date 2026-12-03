// render.mjs — turn every slide into a real 1080×1920 picture (PNG)
// Run:  node render.mjs                                   (your main chat)
//       node render.mjs sample-chats/tolu-and-dami.txt    (the fake test chat)
import { readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { parseChat } from "./reader.mjs";
import { computeStats } from "./stats.mjs";
import { fontLinks } from "./themes/shared.mjs";
import * as postcards from "./themes/postcards.mjs";
import * as evidence from "./themes/evidence.mjs";

const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const file = process.argv[2] || "private-chats/main-chat.txt";
const wrap = computeStats(parseChat(readFileSync(file, "utf8")));
const themes = { postcards, evidence };

for (const [name, theme] of Object.entries(themes)) {
  const folder = `out/slides/${name}`;
  rmSync(folder, { recursive: true, force: true }); // clear old pictures
  mkdirSync(folder, { recursive: true });

  theme.slides.forEach((makeSlide, i) => {
    const number = String(i + 1).padStart(2, "0");
    // A tiny web page holding just ONE slide, full size
    const page = `<!DOCTYPE html><html><head><meta charset="utf-8">${fontLinks}
      <style>body{margin:0} ${theme.css}</style></head>
      <body>${makeSlide(wrap, i)}</body></html>`;
    const htmlFile = resolve(`${folder}/${number}.html`);
    writeFileSync(htmlFile, page);

    // Ask Chrome (hidden, no window) to take a 1080×1920 photo of it
    execFileSync(CHROME, [
      "--headless", "--disable-gpu", "--hide-scrollbars",
      "--window-size=1080,1920", "--virtual-time-budget=4000",
      `--screenshot=${resolve(`${folder}/${number}.png`)}`,
      `file://${htmlFile}`,
    ], { stdio: "ignore" });

    rmSync(htmlFile); // keep only the picture
    console.log(`✓ ${name} ${number}.png`);
  });
}
console.log("Done → out/slides/");
