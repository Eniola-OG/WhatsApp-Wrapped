// copy.mjs — the WORDS on every slide (headline + fortune), in three voices.
//
// Each slide gets:
//   title   → a cheeky headline (big text near the top)
//   fortune → a closing line in that slide's voice (the box at the bottom)
//   voice   → which of the three voices is speaking
//
// The NUMBERS on the slides are always worked out by code (stats.mjs).
// Only these words can come from AI (ai.mjs). If AI is off or fails, we use the lines below.
// Edit these freely! Anything in {curly brackets} gets filled in with the real name or number.

import { displayName, num, hourLabel, dayLabel, versus, wordOfTheYear, topEmoji, friendly } from "./themes/shared.mjs";

// ---------- the three voices ----------
export const VOICES = {
  playful: "😜 Wrapped says",
  oracle: "🔮 Fortune teller",
  cookie: "🥠 Fortune cookie",
};

// Which voice speaks on which slide (mixed up so it never gets boring)
export const SLIDE_VOICE = {
  cover: "playful", first: "oracle", texts: "playful", starter: "cookie", replies: "playful", calls: "oracle",
  secrets: "playful", busiest: "cookie", words: "playful", love: "oracle", streak: "cookie", future: "oracle",
};
export const SLIDE_IDS = Object.keys(SLIDE_VOICE);

// Only these 3 slides (far apart: slide 3, 6 and 11) get a tiny hidden jab.
// Every other slide is pure warmth.
export const JAB_SLIDES = ["texts", "calls", "streak"];

// ---------- who the two people are to each other (the user picks one) ----------
// "words" is what we print on slides; "ai" tells the AI how to talk about them.
export const RELATIONSHIPS = [
  // askWho: for mum/dad we ask which person is the parent. Nothing here is printed on the slides:
  // "ai" only tells the AI what ANGLE to write from. {parent}/{child} become PERSON_A / PERSON_B.
  { id: "partners", option: "Partners 💕", ai: "romantic partners. FEEL: butterflies, longing, tenderness, comfort, devotion, being each other's safe place. MOMENTS: good morning and good night texts, 'I miss you', counting the days until you see each other, late-night talks that never want to end." },
  { id: "besties", option: "Best friends 👯", ai: "best friends. FEEL: loyalty, joy, being completely understood, hype, a little chaos. MOMENTS: 'you won't believe what just happened', being the first to know everything, laughing at things nobody else gets, showing up without being asked. No romance." },
  { id: "siblings", option: "Sisters or brothers 👭", ai: "siblings. FEEL: deep familiarity, protectiveness, nostalgia for growing up together, teasing love, quiet pride in each other. MOMENTS: childhood memories, covering for each other, borrowing things that never come back, being each other's forever person no matter what. No romance." },
  { id: "cousins", option: "Cousins 👨🏾‍👩🏾‍👧🏾", ai: "cousins. FEEL: belonging, fun, nostalgia for holidays and family parties, being family AND friends by choice. MOMENTS: long holiday visits as kids, gist about the whole family, finding each other first at every gathering. No romance." },
  { id: "mum", option: "Mum & child 👩🏾‍👧🏾", askWho: "mum", ai: "a mother ({parent}) and her child ({child}). FEEL: tenderness, compassion, gratitude, a mother's gentle worry and deep pride, the child's love and the comfort of home in a chat. MOMENTS: 'have you eaten?', 'text me when you get home', advice that turns out to be right, a good morning that feels like a hug, the reassurance of knowing someone always asks after you. Any gentle jab goes to {child}. No romance." },
  { id: "dad", option: "Dad & child 👨🏾‍👧🏾", askWho: "dad", ai: "a father ({parent}) and his child ({child}). FEEL: quiet pride, steady support, tenderness behind few words, gratitude, feeling safe. MOMENTS: 'how is work?', 'do you need anything?', short messages that mean a lot, advice given gently, always being there when it matters. Any gentle jab goes to {child}. No romance." },
  { id: "friends", option: "Friends 🤝", ai: "friends. FEEL: warmth, ease, fun, gratitude for good company. MOMENTS: catching up, checking in, sharing the small wins. No romance." },
  { id: "skip", option: "Skip", ai: "two people whose relationship we don't know. Keep it warm and neutral. No romance." },
];
export const relationshipById = (id) => RELATIONSHIPS.find((r) => r.id === id) || RELATIONSHIPS.at(-1);

// ---------- the facts behind each slide (names + numbers only, never chat text) ----------
export function factsFor(wrap) {
  const [a, b] = wrap.people.map(displayName);
  const P = wrap.person;
  const nextYear = wrap.range.to.getFullYear() + 1;
  const pct = (part, whole) => Math.round((part / Math.max(whole, 1)) * 100);

  const tx = versus(wrap, (c) => c.messages);
  const st = versus(wrap, (c) => c.started);
  const en = versus(wrap, (c) => c.ended);
  const fast = versus(wrap, (c) => -c.typicalReply);
  const read = versus(wrap, (c) => c.longestOnRead);
  const ig = versus(wrap, (c) => c.callsIgnored);
  const caller = versus(wrap, (c) => c.callsStarted);
  const del = versus(wrap, (c) => c.deleted);
  const ed = versus(wrap, (c) => c.edited);
  const owl = versus(wrap, (c) => c.nightMessages);
  const lv = versus(wrap, (c) => c.phrases.loveYou);
  const sr = versus(wrap, (c) => c.phrases.sorry);
  const gm = versus(wrap, (c) => c.phrases.goodMorning);
  const dbl = versus(wrap, (c) => c.doubleTexts);
  const word = wordOfTheYear(wrap);
  const [ea, eb] = wrap.people.map((p) => topEmoji(P[p]));
  const sum = (k) => wrap.people.reduce((t, p) => t + P[p].phrases[k], 0);
  const firstWho = displayName(wrap.first.sender);

  return {
    cover: { a, b, year: wrap.range.to.getFullYear(), messages: num(wrap.totals.messages), days: num(wrap.range.daysTalked), nextYear,
},
    first: {
      who: firstWho, other: firstWho === a ? b : a, year: wrap.year, nextYear,
      when: wrap.first.date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" }),
      time: wrap.first.date.toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true }).replace(" ", ""),
    },
    texts: { top: tx.top, other: tx.other, pct: pct(tx.topValue, wrap.totals.messages), topCount: num(tx.topValue), otherCount: num(tx.otherValue), tie: tx.tie, words: num(wrap.totals.words), nextYear },
    starter: { top: st.top, other: st.other, pct: pct(st.topValue, wrap.totals.conversations), otherPct: pct(st.otherValue, wrap.totals.conversations), conversations: num(wrap.totals.conversations), lastWord: en.top, tie: st.tie, nextYear },
    replies: { fast: fast.top, slow: fast.other, fastTime: friendly(-fast.topValue), slowTime: friendly(-fast.otherValue), onRead: read.top, victim: read.other, onReadTime: friendly(read.topValue), sameSpeed: friendly(-fast.topValue) === friendly(-fast.otherValue) },
    calls: { total: num(wrap.calls.total), hours: wrap.calls.hours, longest: friendly(wrap.calls.longestCall), caller: caller.top, callerCount: num(caller.topValue), ignorer: ig.top, ignored: num(ig.topValue), nobodyIgnored: ig.topValue === 0, noCalls: wrap.calls.total === 0 },
    secrets: { deleted: num(wrap.evidence.deleted), edited: num(wrap.evidence.edited), deleter: del.top, editor: ed.top, switches: num(wrap.evidence.disappearingSwitches), clean: wrap.evidence.deleted + wrap.evidence.edited === 0 },
    busiest: { day: dayLabel(wrap.time.busiestDay), count: num(wrap.time.busiestDayCount), hour: hourLabel(wrap.time.busiestHour), weekday: wrap.time.busiestWeekday, owl: owl.topValue ? owl.top : "nobody", owlCount: num(owl.topValue), noOwl: owl.topValue === 0 },
    words: { word: word?.word || "", wordCount: num(word?.count || 0), a, b, aEmoji: ea?.emoji || "🙂", aEmojiCount: num(ea?.count || 0), bEmoji: eb?.emoji || "🙂", bEmojiCount: num(eb?.count || 0), nextYear },
    love: { loveYou: num(sum("loveYou")), missYou: num(sum("missYou")), sorry: num(sum("sorry")), goodMornings: num(sum("goodMorning")), lover: lv.top, sorryTop: sr.top, gmTop: gm.top, noLove: sum("loveYou") === 0 },
    streak: { streak: num(wrap.range.longestStreak), daysTalked: num(wrap.range.daysTalked), totalDays: num(wrap.range.totalDays), busiestMonth: longMonth(wrap.time.busiestMonth), quietMonth: longMonth(wrap.time.quietestMonth) },
    future: { nextYear, messages: num(wrap.totals.messages), owl: owl.topValue ? owl.top : "nobody", doubleTexter: dbl.top, starter: st.top, slow: fast.other, caller: caller.top, lover: lv.top },
  };
}

// "Oct 2026" → "October"
function longMonth(label) {
  return new Date(`1 ${label}`).toLocaleDateString("en-GB", { month: "long" });
}

// ---------- three predictions for next year, from the strongest patterns ----------
// Never shows a prediction built on zero. "certain" when one person clearly leads.
export function predictions(wrap) {
  const options = [
    [(c) => c.nightMessages, (n) => `${n} will still be online at 2am`, (v) => `${num(v)} messages after midnight`],
    [(c) => c.doubleTexts, (n) => `${n} will double-text. Twice.`, (v) => `${num(v)} double texts this year`],
    [(c) => c.started, (n) => `${n} will text first, again`, (v) => `started ${num(v)} conversations`],
    [(c) => c.longestOnRead, (n) => `${n} will leave you on "seen"`, (v) => `longest wait: ${friendly(v)}`],
    [(c) => c.callsStarted, (n) => `${n} will call instead of texting`, (v) => `${num(v)} calls started`],
    [(c) => c.phrases.loveYou, (n) => `More "love you" from ${n}`, (v) => `${num(v)} messages with "love you"`],
    [(c) => c.phrases.sorry, (n) => `${n} will keep checking on everyone's feelings`, (v) => `${num(v)} messages with "sorry" in them`],
  ];
  return options
    .map(([get, text, basis]) => {
      const v = versus(wrap, get);
      const lead = v.topValue / Math.max(v.otherValue, 1);
      return { text: text(v.top), basis: basis(v.topValue), sure: lead >= 1.5, lead, ok: v.topValue > 0 && !v.tie };
    })
    .filter((p) => p.ok)
    .sort((x, y) => y.lead - x.lead)
    .slice(0, 3);
}

// ---------- the built-in lines ----------
// Each slide: a few headline options, and fortunes for its voice. We pick one per chat
// (always the same pick for the same two people, so re-running gives the same slides).
const LINES = {
  cover: {
    titles: ["{a} & {b}: what a year 🎁", "{messages} messages later…", "Your year, wrapped 🎁"],
    fortunes: ["{days} days of gist, laughs and everything in between. Let's relive it 💛",
               "Grab your popcorn 🍿 It's been quite a year."],
  },
  first: {
    titles: ["{who} kicked off {year} 👋", "First text of {year}: {who}", "Na {who} start am"],
    fortunes: ["I see {who} saying the first hello of {nextYear} too, and {other} smiling at the screen ✨",
               "I see a year that began with {who}'s hello, and {other} very glad it did."],
  },
  texts: {
    titles: ["{top} carried this chat 💪", "{top} had a lot to say", "{top}, the chatterbox"],
    tieTitles: ["Perfectly balanced, like true besties"],
    fortunes: ["{top} brought the words, {other} brought the vibes. Fair trade.",
               "{top} never runs out of things to say, and {other} never runs out of patience 💛"],
  },
  starter: {
    titles: ["{top} always says hi first", "{top}: the opening act", "Who texts first? {top}"],
    tieTitles: ["You take turns saying hi 👋", "Hellos, split right down the middle"],
    tieFortunes: ["Equal hellos, equal heart 💛", "Neither of you waits for the other to say hi. That's a good sign 🥠"],
    fortunes: ["Whoever texts first, cares loudly. {top} cares a lot 💛",
               "Every great chat starts with one brave \"hey\". This one had {conversations} of them 🥠"],
  },
  replies: {
    titles: ["{fast} replies at lightning speed ⚡", "Fast fingers award: {fast}", "Always one tap away"],
    fortunes: ["Some chats are worth dropping everything for. This is one of them ⚡",
               "Quick replies, long conversations. That's the sign of a good chat 💛"],
  },
  calls: {
    titles: ["{hours} hours of talking 📞", "{caller} loves a phone call", "Texting wasn't enough, so you called"],
    noCallsTitles: ["Strictly texts, no calls 😄"],
    fortunes: ["I see {caller} calling all through next year, and {ignorer} getting to know that ringtone very well.",
               "I see more long calls in your future. {ignorer}'s phone will always know who it is."],
    nobodyFortunes: ["I see a year where every single call was answered. That's rare and beautiful 💛"],
  },
  secrets: {
    titles: ["Some things were better unsaid 🤫", "We saw \"This message was deleted\" 👀", "Edited for perfection ✨"],
    cleanTitles: ["Nothing to hide here 😇"],
    fortunes: ["Some words deserve a second look. Every message here got the care it needed ✨",
               "{editor} edits like a perfectionist. Every word had to be just right ✨"],
    cleanFortunes: ["Zero deleted, zero edited. What you see is what you get 😇"],
  },
  busiest: {
    titles: ["{day} was the big day 🔥", "{count} messages in one day!", "The chat was buzzing on {day}"],
    fortunes: ["Whatever happened on {day}, it was worth {count} messages 🥠",
               "Your best conversations happen around {hour}. Keep that time for each other."],
  },
  words: {
    titles: ["Word of the year: “{word}”", "You two said “{word}” a lot", "“{word}”, your word of the year"],
    noWordTitles: ["Short and sweet texters"],
    fortunes: ["{a} speaks fluent {aEmoji}. {b} answers in {bEmoji}. A perfect language 😄",
               "“{word}” came up {wordCount} times. It's basically part of the family now 😂"],
  },
  love: {
    titles: ["{loveYou} \"love you\"s this year 🥹", "{lover} said \"love you\" the most", "The soft side 💌"],
    noLoveTitles: ["Love shown in actions, not words 💛"],
    fortunes: ["I see even more \"I miss you\"s next year, and every one of them meant 💛",
               "I see {sorryTop} with the softest heart in the chat, always asking how your day went."],
  },
  streak: {
    titles: ["{streak} days in a row!", "You showed up for each other", "{daysTalked} days of talking"],
    fortunes: ["{quietMonth} took a little breather. {busiestMonth} more than made up for it 🥠",
               "{quietMonth} was quiet, {busiestMonth} was loud. Every chat has its seasons 🥠"],
  },
  future: {
    titles: ["Your {nextYear}, foretold 🔮", "What {nextYear} holds for you two", "A peek at {nextYear}"],
    fortunes: ["I see more gist, more laughs and the same two people. {nextYear} looks good on you ✨",
               "Screenshot this. Let's check next year how right I was ✨"],
  },
};

// Fill {name} spaces with real values
export function fill(text, facts) {
  return text.replace(/\{(\w+)\}/g, (_, key) => (facts[key] ?? `{${key}}`));
}

// The same two names always give the same pick
export function pick(list, seed) {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  return list[h % list.length];
}

// Build the words for every slide WITHOUT AI
export function builtInCopy(wrap) {
  const facts = factsFor(wrap);
  const seed = wrap.people.join("|");
  const copy = {};
  for (const id of SLIDE_IDS) {
    const L = LINES[id];
    const f = facts[id];
    let titles = L.titles;
    let fortunes = L.fortunes;
    if (f.tie && L.tieTitles) titles = L.tieTitles;
    if (f.tie && L.tieFortunes) fortunes = L.tieFortunes;
    if (f.noCalls && L.noCallsTitles) titles = L.noCallsTitles;
    if (f.nobodyIgnored && L.nobodyFortunes) fortunes = L.nobodyFortunes;
    if (f.clean && L.cleanTitles) { titles = L.cleanTitles; fortunes = L.cleanFortunes; }
    if (f.sameSpeed || f.noOwl) fortunes = [fortunes[0]];
    if (id === "words" && !f.word) { titles = L.noWordTitles; fortunes = [fortunes[0]]; }
    if (f.noLove && L.noLoveTitles) titles = L.noLoveTitles;
    copy[id] = {
      voice: SLIDE_VOICE[id],
      title: fill(pick(titles, seed + id), f),
      fortune: fill(pick(fortunes, seed + id + "f"), f),
    };
  }
  return copy;
}
