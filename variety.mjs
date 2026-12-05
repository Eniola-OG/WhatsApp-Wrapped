// variety.mjs — so no two wraps ever read the same.
//
// Three tricks:
// 1. BONUS FACTS: lots of small observations (who says good morning most, who double-texts, who sends the
//    longest messages…). Each wrap gets a random handful, so each wrap notices different things.
// 2. ANGLES (SET ASIDE 6 Dec 2026, not used: the costumes made lines sound templated): each slide written through a lens,
//    shuffled fresh for every wrap.
// 3. MEMORY: we keep the bot's own last 80 lines (names already swapped for codes, nothing from any chat)
//    and tell the AI never to repeat those ideas.
// PRIVACY: bonus facts are NUMBERS about people, never words from the chat.

import { readFileSync, writeFileSync } from "node:fs";
import { displayName, num, friendly, hourLabel } from "./themes/shared.mjs";

export const shuffle = (list) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

export const ANGLES = [
  "a breaking-news headline", "a football commentator", "a weather forecast", "a movie trailer", "a recipe",
  "a school report card", "a job reference letter", "a museum label", "a nature documentary narrator",
  "a wedding toast", "a radio dedication", "a product review", "a travel guide", "a love letter (warm, not romantic unless they are partners)",
  "a sports scoreboard", "an awards-night host", "a cooking show judge", "a gossip column (kind)", "a bank statement",
  "a lost-and-found notice", "a horoscope", "a tour guide", "a superhero origin story", "a court verdict (kind)",
  "a restaurant review", "a podcast intro", "a birthday card", "a diary entry", "a stadium announcer", "a postcard from abroad",
];

// The bonus observations: for each measure, who leads it (and by how much)
const MEASURES = [
  ["goodMorning", (c) => c.phrases.goodMorning, (n, v) => `${n} sent ${num(v)} messages containing "good morning"`],
  ["goodNight", (c) => c.phrases.goodNight, (n, v) => `${n} sent ${num(v)} messages containing "good night"`],
  ["laughing", (c) => c.phrases.laughing, (n, v) => `${n} sent ${num(v)} messages with a laugh in them (a 😂 or 🤣, "lol", "lmao" or "haha"). This counts MESSAGES, not emojis: never say they sent 😂 that many times`],
  ["sorry", (c) => c.phrases.sorry, (n, v) => `${n} sent ${num(v)} messages containing the word "sorry" (any kind: apologies, sympathy, "sorry I'm late")`],
  ["missYou", (c) => c.phrases.missYou, (n, v) => `${n} sent ${num(v)} messages containing "miss you"`],
  ["loveYou", (c) => c.phrases.loveYou, (n, v) => `${n} sent ${num(v)} messages containing "love you"`],
  ["doubleTexts", (c) => c.doubleTexts, (n, v) => `${n} double-texted ${num(v)} times (sent another message before getting a reply)`],
  ["longestMessage", (c) => c.longestMessage, (n, v) => `${n} sent the longest single message: ${num(v)} words`],
  ["wordsPerMessage", (c) => c.wordsPerMessage, (n, v) => `${n} writes the longest messages on average: ${v} words each`],
  ["ended", (c) => c.ended, (n, v) => `${n} had the last word in ${num(v)} conversations`],
  ["voiceNotes", (c) => c.voiceNotes, (n, v) => `${n} sent ${num(v)} voice notes`],
  ["stickers", (c) => c.stickers, (n, v) => `${n} sent ${num(v)} stickers`],
  ["photos", (c) => c.photos, (n, v) => `${n} sent ${num(v)} photos`],
  ["callsStarted", (c) => c.callsStarted, (n, v) => `${n} started ${num(v)} calls`],
  ["morning", (c) => c.morningMessages || 0, (n, v) => `${n} sent ${num(v)} messages before 9am`],
  ["night", (c) => c.nightMessages, (n, v) => `${n} sent ${num(v)} messages between midnight and 5am`],
  ["weekend", (c) => c.weekendPct || 0, (n, v) => `${v}% of ${n}'s messages were sent at the weekend`],
];

export function bonusFacts(wrap, count = 9) {
  const names = Object.fromEntries(wrap.people.map((p) => [p, displayName(p)]));
  const found = [];
  for (const [, get, say] of MEASURES) {
    const ranked = wrap.people.map((p) => [p, get(wrap.person[p]) || 0]).sort((a, b) => b[1] - a[1]);
    // Sometimes celebrate the leader, sometimes the runner-up (so the spotlight is shared)
    const pickAt = ranked.length > 1 && ranked[1][1] > 0 && Math.random() < 0.4 ? 1 : 0;
    const [p, v] = ranked[pickAt];
    if (v > 0) found.push(say(names[p], v) + (pickAt ? " (second most in the chat)" : ""));
  }
  const t = wrap.time;
  const months = Object.entries(t.perMonth);
  let jump = null;
  for (let k = 1; k < months.length; k++) {
    const grow = months[k][1] - months[k - 1][1];
    if (!jump || grow > jump.grow) jump = { grow, from: months[k - 1][0], to: months[k][0] };
  }
  found.push(
    `the chat was busiest on ${t.busiestWeekday}s`,
    `the busiest hour of the day was ${hourLabel(t.busiestHour)}`,
    `they talked on ${num(wrap.range.daysTalked)} of ${num(wrap.range.totalDays)} days`,
    ...(jump && jump.grow > 0 ? [`messages jumped by ${num(jump.grow)} from ${jump.from} to ${jump.to}`] : []),
    ...(wrap.calls.longestCall > 0 ? [`the longest call lasted ${friendly(wrap.calls.longestCall)}`] : []),
  );
  return shuffle(found).slice(0, count);
}

// ---------- memory of the bot's own recent lines (masked, no chat content) ----------
const MEMORY_FILE = new URL("./recent-lines.json", import.meta.url);
export function recentLines() {
  try { return JSON.parse(readFileSync(MEMORY_FILE, "utf8")); } catch { return []; }
}
export function rememberLines(lines) {
  try { writeFileSync(MEMORY_FILE, JSON.stringify([...lines, ...recentLines()].slice(0, 80))); } catch {}
}
