// stats.mjs — Step 2a: the first wrap numbers, per person

import { readFileSync } from "node:fs";
import { parseChat } from "./reader.mjs"; // use the reader we built!

// Which chat? Use the one typed after the command, or main-chat by default
const file = process.argv[2] || "private-chats/main-chat.txt";
const messages = parseChat(readFileSync(file, "utf8"));

// WhatsApp's own notices (encryption, timers) aren't really "from" anyone
const real = messages.filter((m) => m.type !== "system" && m.type !== "disappearing");

// Everyone in the chat (a Set is a list that never repeats)
const people = [...new Set(real.map((m) => m.sender))];

const table = {};

for (const person of people) {
  const mine = real.filter((m) => m.sender === person);
  const myTexts = mine.filter((m) => m.type === "text");

  // Unanswered calls made by SOMEONE ELSE = calls THIS person ignored
  const ignored = real.filter(
    (m) => m.type === "call" && m.missed && m.sender !== person
  );

  // Count the words in every text message
  let words = 0;
  for (const m of myTexts) {
    words = words + m.text.split(/\s+/).filter((w) => w !== "").length;
  }

  table[person] = {
    messages: mine.length,
    "share %": Math.round((mine.length / real.length) * 100),
    words: words,
    "words/msg": Number((words / myTexts.length).toFixed(1)),
    stickers: mine.filter((m) => m.media === "sticker").length,
    "voice notes": mine.filter((m) => m.media === "audio").length,
    photos: mine.filter((m) => m.media === "image").length,
    "calls started": mine.filter((m) => m.type === "call").length,
    "calls ignored": ignored.length,
    deleted: mine.filter((m) => m.type === "deleted").length,
    edited: mine.filter((m) => m.edited).length,
  };
}

console.log("Chat from", real[0].date.toDateString(), "to", real[real.length - 1].date.toDateString());
console.table(table); // prints it as a neat table


// =====================================================================
// Step 2b: conversation stats — who texts first, reply speed, double texts
// =====================================================================

// Only real back-and-forth messages (calls are handled separately)
const chat = real.filter((m) => m.type === "text" || m.type === "media" || m.type === "deleted");

const SIX_HOURS = 6 * 60 * 60; // in seconds
const THIRTY_MIN = 30 * 60;

// How many seconds between two messages
function secondsBetween(a, b) {
  return (b.date - a.date) / 1000; // dates subtract in milliseconds
}

// Like secondsBetween, but skips sleeping hours (midnight to 7am).
// It walks forward one minute at a time and only counts awake minutes.
function awakeSecondsBetween(a, b) {
  let total = 0;
  const t = new Date(a.date); // a copy, so we don't change the real message
  while (t < b.date) {
    if (t.getHours() >= 7) total += 60;
    t.setMinutes(t.getMinutes() + 1);
  }
  return total;
}

// Turn seconds into friendly words: 45 sec / 12 min / 3.0 hr / 2.0 days
function friendly(seconds) {
  if (seconds < 60) return Math.round(seconds) + " sec";
  if (seconds < 3600) return Math.round(seconds / 60) + " min";
  if (seconds < 86400) return (seconds / 3600).toFixed(1) + " hr";
  return (seconds / 86400).toFixed(1) + " days";
}

// The middle value of a list (the "typical" one, not thrown off by extremes)
function median(numbers) {
  if (numbers.length === 0) return 0;
  const sorted = [...numbers].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

// An empty scorecard for each person
const convo = {};
for (const person of people) {
  convo[person] = { started: 0, ended: 0, replyTimes: [], doubleTexts: 0, longestWait: 0 };
}

let conversations = 0;

for (let i = 0; i < chat.length; i++) {
  const msg = chat[i];
  const prev = chat[i - 1]; // the message before (none for the very first)
  const next = chat[i + 1]; // the message after (none for the very last)

  // STARTS a conversation: the first message, or the first after 6+ hours of silence
  if (!prev || secondsBetween(prev, msg) > SIX_HOURS) {
    convo[msg.sender].started++;
    conversations++;
  }

  // ENDS a conversation: the last message before 6+ hours of silence
  if (!next || secondsBetween(msg, next) > SIX_HOURS) {
    convo[msg.sender].ended++;
  }

   // A REPLY: someone different from the last sender
  if (prev && prev.sender !== msg.sender) {
    const wait = awakeSecondsBetween(prev, msg); // sleeping hours don't count
    if (secondsBetween(prev, msg) <= SIX_HOURS) convo[msg.sender].replyTimes.push(wait);
    if (wait > convo[msg.sender].longestWait) convo[msg.sender].longestWait = wait;
  }


  // A DOUBLE TEXT: same person again, after 30+ min with no reply
  if (prev && prev.sender === msg.sender && secondsBetween(prev, msg) > THIRTY_MIN) {
    convo[msg.sender].doubleTexts++;
  }
}

const table2 = {};
for (const person of people) {
  const c = convo[person];
  table2[person] = {
    "started convo": c.started,
    "started %": Math.round((c.started / conversations) * 100),
    "ended convo": c.ended,
    "typical reply": friendly(median(c.replyTimes)),
    "longest on read": friendly(c.longestWait),
    "double texts": c.doubleTexts,
  };
}

console.log("Conversations (6+ hr gaps split them):", conversations);
console.table(table2);

// =====================================================================
// Step 2c: time patterns — busiest hour/day/month, night owls, streaks
// =====================================================================

// A date's "day key", e.g. "2026-11-14" (so all messages that day group together)
function dayKey(date) {
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${mm}-${dd}`;
}

// Count messages by something, e.g. by hour or by month
function countBy(list, makeKey) {
  const counts = {};
  for (const item of list) {
    const key = makeKey(item);
    counts[key] = (counts[key] || 0) + 1;
  }
  return counts;
}

// The key with the biggest count, e.g. the busiest hour
function biggest(counts) {
  let bestKey = null;
  for (const key in counts) {
    if (bestKey === null || counts[key] > counts[bestKey]) bestKey = key;
  }
  return bestKey;
}

const perHour = countBy(real, (m) => m.date.getHours());
const perDay = countBy(real, (m) => dayKey(m.date));
const perMonth = countBy(real, (m) => m.date.toLocaleString("en-GB", { month: "short", year: "numeric" }));
const perWeekday = countBy(real, (m) => m.date.toLocaleString("en-GB", { weekday: "long" }));

const busiestHour = Number(biggest(perHour));
const busiestDay = biggest(perDay);

console.log("\nBusiest hour:", `${busiestHour}:00–${busiestHour + 1}:00`, `(${perHour[busiestHour]} messages)`);
console.log("Busiest day ever:", new Date(busiestDay).toDateString(), `(${perDay[busiestDay]} messages)`);
console.log("Busiest weekday:", biggest(perWeekday));

// Night owls: messages sent between midnight and 5am
const nightOwl = {};
for (const person of people) {
  const mine = real.filter((m) => m.sender === person);
  const night = mine.filter((m) => m.date.getHours() < 5);
  nightOwl[person] = `${night.length} messages (${Math.round((night.length / mine.length) * 100)}%)`;
}
console.log("After-midnight texting:", nightOwl);

// Streaks: the longest run of days in a row where you talked
const first = new Date(dayKey(real[0].date));
const last = new Date(dayKey(real[real.length - 1].date));
let streak = 0;
let bestStreak = 0;
let daysTalked = 0;
let totalDays = 0;
for (let d = new Date(first); d <= last; d.setDate(d.getDate() + 1)) {
  totalDays++;
  if (perDay[dayKey(d)]) {
    streak++;
    daysTalked++;
    if (streak > bestStreak) bestStreak = streak;
  } else {
    streak = 0; // a silent day breaks the streak
  }
}
console.log("Days you talked:", daysTalked, "out of", totalDays);
console.log("Longest streak:", bestStreak, "days in a row");

// A little bar chart of each month, drawn with blocks
console.log("\nMessages per month:");
const most = Math.max(...Object.values(perMonth));
for (const month in perMonth) {
  const bar = "█".repeat(Math.round((perMonth[month] / most) * 30));
  console.log(month.padEnd(9), bar, perMonth[month]);
}

// =====================================================================
// Step 2d: words & emojis — top emojis, top words, love words, laughs
// =====================================================================

const texts = real.filter((m) => m.type === "text");

// ---- Emojis ----
// Intl.Segmenter splits text into the characters you SEE, so 👍🏾 (thumb + skin
// tone) or 👩‍❤️‍👨 (several emojis joined) count as ONE emoji, not 2–5 pieces
const segmenter = new Intl.Segmenter("en", { granularity: "grapheme" });

function emojisIn(text) {
  const found = [];
  for (const { segment } of segmenter.segment(text)) {
    if (/\p{Extended_Pictographic}/u.test(segment)) found.push(segment);
  }
  return found;
}

// Turn a counts object into a sorted top-N list, e.g. [["😂", 900], ["🥹", 120]]
function top(counts, n) {
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, n);
}

// ---- Words ----
// Very common words that tell us nothing about you
const boring = new Set(
  ("the a an and or but to of in on at for with is are was were be been am i you he she it we they " +
   "me my your his her its our their this that these those so if not no yes do did does have has had " +
   "will would can could just what when where who how why there here from by as up out then than " +
   "im i'm its it's dont don't u ur ok okay oh").split(" ")
);

function wordsIn(text) {
  return text
    .toLowerCase()
    .replace(/https?:\/\/\S+/g, "") // drop links
    .split(/[^\p{L}\p{N}']+/u)     // split on anything that isn't a letter, number or '
    .filter((w) => w.length >= 3 && !boring.has(w));
}

// ---- Phrases we care about (each one is a pattern) ----
const phrases = {
  "I love you": /\b(i )?love (you|u)\b/i,
  "I miss you": /\b(i )?miss (you|u)\b/i,
  "sorry": /\bsorry\b/i,
  "good morning": /\bgood ?morning\b|\bgm\b/i,
  "good night": /\bgood ?night\b|\bgn\b/i,
  "laughing": /😂|🤣|\blo+l\b|\blmao+\b|\bha(ha)+\b/i,
};

// What you call each other (add your own!)
const petNames = ["babe", "baby", "bby", "love", "dear", "darling", "sweetheart", "honey", "boo", "bae", "olowo ori mi", "oko mi", "iyawo", "my person"];

const words2d = {};
for (const person of people) {
  const mine = texts.filter((m) => m.sender === person);

  const emojiCounts = {};
  const wordCounts = {};
  const phraseCounts = {};
  const petCounts = {};
  let longest = 0;

  for (const m of mine) {
    for (const e of emojisIn(m.text)) emojiCounts[e] = (emojiCounts[e] || 0) + 1;

    for (const w of wordsIn(m.text)) wordCounts[w] = (wordCounts[w] || 0) + 1;

    const allWords = m.text.split(/\s+/).length;
    if (allWords > longest) longest = allWords;

    for (const name in phrases) {
      if (phrases[name].test(m.text)) phraseCounts[name] = (phraseCounts[name] || 0) + 1;
    }

    const lower = " " + m.text.toLowerCase() + " ";
    for (const pet of petNames) {
      if (new RegExp(`[^\\p{L}]${pet}[^\\p{L}]`, "u").test(lower)) petCounts[pet] = (petCounts[pet] || 0) + 1;
    }
  }

  words2d[person] = {
    "top emojis": top(emojiCounts, 5).map(([e, c]) => `${e} ${c}`).join("  "),
    "top words": top(wordCounts, 8).map(([w, c]) => `${w} ${c}`).join(", "),
    "pet names": top(petCounts, 3).map(([w, c]) => `${w} ${c}`).join(", ") || "none 👀",
    "longest message": longest + " words",
    ...phraseCounts,
  };
}

console.log("\nWords & emojis:");
for (const person of people) {
  console.log("\n" + person);
  console.table(words2d[person]);
}