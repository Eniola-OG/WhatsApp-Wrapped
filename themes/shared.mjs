// themes/shared.mjs — helpers BOTH themes use
// Text formatting, safety, and the "who won?" logic behind every slide.

import { friendly } from "../stats.mjs";
export { friendly };

// Make text safe to put inside HTML. ALWAYS use this for anything from a chat.
export function esc(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

// "𝗞 𝗬 𝗠" → "K Y M"; "Ada Obi" → "Ada"
export function displayName(name) {
  const plain = name.normalize("NFKC").trim();
  const first = plain.split(" ")[0];
  return first.length > 1 ? first : plain;
}

// 5163 → "5,163"
export function num(n) {
  return Number(n).toLocaleString("en-GB");
}

// 0 → "12am", 13 → "1pm"
export function hourLabel(h) {
  const suffix = h < 12 ? "am" : "pm";
  const twelve = h % 12 === 0 ? 12 : h % 12;
  return twelve + suffix;
}

// "2026-11-19" → "Thu 19 Nov"
export function dayLabel(key) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
}

// Compare the two people on one number.
// Returns { top, other, topValue, otherValue, tie } with tidy names.
export function versus(wrap, getValue) {
  const [p1, p2] = wrap.people;
  const v1 = getValue(wrap.person[p1]);
  const v2 = getValue(wrap.person[p2]);
  const firstWins = v1 >= v2;
  return {
    top: displayName(firstWins ? p1 : p2),
    other: displayName(firstWins ? p2 : p1),
    topValue: firstWins ? v1 : v2,
    otherValue: firstWins ? v2 : v1,
    tie: v1 === v2,
  };
}

// The single most-used word across both people
export function wordOfTheYear(wrap) {
  const totals = {};
  for (const p of wrap.people) {
    for (const [word, count] of wrap.person[p].topWords) totals[word] = (totals[word] || 0) + count;
  }
  const best = Object.entries(totals).sort((a, b) => b[1] - a[1])[0];
  return best ? { word: best[0], count: best[1] } : null;
}

// Each person's favourite emoji (or null if they never used one)
export function topEmoji(card) {
  return card.topEmojis[0] ? { emoji: card.topEmojis[0][0], count: card.topEmojis[0][1] } : null;
}

// Three playful predictions for next year, worked out from this year's numbers
export function predictions(wrap) {
  const night = versus(wrap, (c) => c.nightMessages);
  const dbl = versus(wrap, (c) => c.doubleTexts);
  const ignore = versus(wrap, (c) => c.callsIgnored);
  return [
    { text: `${night.top} texts after midnight`, basis: `${num(night.topValue)} late-night messages`, sure: night.topValue > 20 },
    { text: `${dbl.top} double-texts again`, basis: `${num(dbl.topValue)} double texts this year`, sure: dbl.topValue > 10 },
    { text: `${ignore.top} picks up every call`, basis: `${num(ignore.topValue)} calls left ringing`, sure: ignore.topValue < 5 },
  ];
}

// Messages per month as [label, count, percentOfBusiest] for little bar charts
export function monthBars(wrap) {
  const entries = Object.entries(wrap.time.perMonth);
  const most = Math.max(...entries.map(([, c]) => c));
  return entries.map(([label, count]) => [label.split(" ")[0].slice(0, 3), count, Math.round((count / most) * 100)]);
}

// The font links both themes need
export const fontLinks = `<link href="https://fonts.googleapis.com/css2?family=Archivo:wght@500;600;800;900&family=Caveat:wght@600;700&family=Anton&family=IBM+Plex+Mono:wght@500;700&display=swap" rel="stylesheet">`;
