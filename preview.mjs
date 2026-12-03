// preview.mjs — build the slides in BOTH styles and open them in your browser
// Run:  node preview.mjs                      (your main chat)
//       node preview.mjs sample-chats/tolu-and-dami.txt   (the fake test chat)
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { parseChat } from "./reader.mjs";
import { computeStats } from "./stats.mjs";
import { fontLinks } from "./themes/shared.mjs";
import * as postcards from "./themes/postcards.mjs";
import * as evidence from "./themes/evidence.mjs";
import { builtInCopy } from "./copy.mjs";

const file = process.argv[2] || "private-chats/main-chat.txt";
const wrap = computeStats(parseChat(readFileSync(file, "utf8")));
const copy = builtInCopy(wrap);

// The styles a user can choose from (the bot will ask "Reply 1 or 2")
const themes = [
  { id: "postcards", label: "💌 Postcards", theme: postcards },
  { id: "evidence", label: "🕵🏾‍♀️ Evidence", theme: evidence },
];

// Build every slide for every style
const groups = themes.map(({ id, theme }) => {
  const slides = theme.slides.map((makeSlide, i) => makeSlide(wrap, i, copy));
  return `<div class="group" id="${id}">${slides.map((s) => `<div class="frame">${s}</div>`).join("\n")}</div>`;
});

// One web page: style buttons at the top, slides underneath
const page = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>Wrapped preview</title>
${fontLinks}
<style>
  body { margin: 0; background: #2b2420; font-family: Archivo, sans-serif; }
  .bar { position: sticky; top: 0; z-index: 9; display: flex; gap: 14px; padding: 18px 30px; background: #1b1311; }
  .bar button { font: 800 18px Archivo, sans-serif; padding: 12px 22px; border-radius: 999px; border: 2px solid #fff4e6;
                background: transparent; color: #fff4e6; cursor: pointer; }
  .bar button.on { background: #fff4e6; color: #1b1311; }
  .group { display: none; flex-wrap: wrap; gap: 30px; padding: 30px; }
  .group.on { display: flex; }
  .frame { width: 360px; height: 640px; overflow: hidden; border-radius: 24px; flex: none; }
  .frame > section { transform: scale(0.3333); transform-origin: top left; }
  ${postcards.css}
  ${evidence.css}
</style></head>
<body>
  <div class="bar">
    ${themes.map((t, n) => `<button data-show="${t.id}" class="${n === 0 ? "on" : ""}">${t.label}</button>`).join("")}
  </div>
  ${groups.join("\n").replace('class="group"', 'class="group on"')}
  <script>
    for (const b of document.querySelectorAll(".bar button")) {
      b.onclick = () => {
        document.querySelectorAll(".bar button, .group").forEach((el) => el.classList.remove("on"));
        b.classList.add("on");
        document.getElementById(b.dataset.show).classList.add("on");
      };
    }
  </script>
</body></html>`;

mkdirSync("out", { recursive: true });
writeFileSync("out/preview.html", page);
console.log(`Made ${themes.length} styles × ${postcards.slides.length} slides → out/preview.html`);
