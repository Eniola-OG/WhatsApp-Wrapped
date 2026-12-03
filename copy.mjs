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
  oracle: "🔮 The oracle sees",
  cookie: "🥠 Fortune cookie",
};

// Which voice speaks on which slide (mixed up so it never gets boring)
export const SLIDE_VOICE = {
  cover: "playful", first: "oracle", texts: "playful", starter: "cookie", replies: "playful", calls: "oracle",
  secrets: "playful", busiest: "cookie", words: "playful", love: "oracle", streak: "cookie", future: "oracle",
};
export const SLIDE_IDS = Object.keys(SLIDE_VOICE);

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
    cover: { a, b, year: wrap.range.to.getFullYear(), messages: num(wrap.totals.messages), days: num(wrap.range.daysTalked), nextYear },
    first: {
      who: firstWho, other: firstWho === a ? b : a, nextYear,
      when: wrap.first.date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" }),
      time: wrap.first.date.toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true }).replace(" ", ""),
    },
    texts: { top: tx.top, other: tx.other, pct: pct(tx.topValue, wrap.totals.messages), topCount: num(tx.topValue), otherCount: num(tx.otherValue), tie: tx.tie, words: num(wrap.totals.words), nextYear },
    starter: { top: st.top, other: st.other, pct: pct(st.topValue, wrap.totals.conversations), otherPct: pct(st.otherValue, wrap.totals.conversations), conversations: num(wrap.totals.conversations), lastWord: en.top, tie: st.tie, nextYear },
    replies: { fast: fast.top, slow: fast.other, fastTime: friendly(-fast.topValue), slowTime: friendly(-fast.otherValue), onRead: read.top, victim: read.other, onReadTime: friendly(read.topValue), sameSpeed: friendly(-fast.topValue) === friendly(-fast.otherValue) },
    calls: { total: num(wrap.calls.total), hours: wrap.calls.hours, longest: friendly(wrap.calls.longestCall), caller: caller.top, callerCount: num(caller.topValue), ignorer: ig.top, ignored: num(ig.topValue), nobodyIgnored: ig.topValue === 0, noCalls: wrap.calls.total === 0 },
    secrets: { deleted: num(wrap.evidence.deleted), edited: num(wrap.evidence.edited), deleter: del.top, editor: ed.top, switches: num(wrap.evidence.disappearingSwitches), clean: wrap.evidence.deleted + wrap.evidence.edited === 0 },
    busiest: { day: dayLabel(wrap.time.busiestDay), count: num(wrap.time.busiestDayCount), hour: hourLabel(wrap.time.busiestHour), weekday: wrap.time.busiestWeekday, owl: owl.top, owlCount: num(owl.topValue) },
    words: { word: word?.word || "", wordCount: num(word?.count || 0), a, b, aEmoji: ea?.emoji || "🙂", aEmojiCount: num(ea?.count || 0), bEmoji: eb?.emoji || "🙂", bEmojiCount: num(eb?.count || 0), nextYear },
    love: { loveYou: num(sum("loveYou")), missYou: num(sum("missYou")), sorry: num(sum("sorry")), goodMornings: num(sum("goodMorning")), lover: lv.top, sorryTop: sr.top, gmTop: gm.top, noLove: sum("loveYou") === 0 },
    streak: { streak: num(wrap.range.longestStreak), daysTalked: num(wrap.range.daysTalked), totalDays: num(wrap.range.totalDays), busiestMonth: longMonth(wrap.time.busiestMonth), quietMonth: longMonth(wrap.time.quietestMonth) },
    future: { nextYear, messages: num(wrap.totals.messages), owl: owl.top, doubleTexter: dbl.top, starter: st.top, slow: fast.other, caller: caller.top, lover: lv.top },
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
    [(c) => c.phrases.loveYou, (n) => `More "love you" from ${n}`, (v) => `said it ${num(v)} times`],
    [(c) => c.phrases.sorry, (n) => `${n} will say sorry first`, (v) => `${num(v)} sorries this year`],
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
    titles: ["{a} × {b}: the receipts are in 🧾", "{messages} messages later…", "Una year don land 🎁"],
    fortunes: ["Grab popcorn 🍿 Somebody is about to be exposed, and it might be you 👀",
               "{days} days of gist, wahala and love. Swipe if you're brave 😌"],
  },
  first: {
    titles: ["Na {who} start am", "It all started with {who}", "{who} made the first move"],
    fortunes: ["I see it clearly: {who} texted first, and {other} has been replying ever since.",
               "The spirits whisper: if {who} hadn't texted that {when}, none of this would exist."],
  },
  texts: {
    titles: ["{top} carried this chat 💪", "{top}, rest your thumbs abeg", "Omo, {top} can type!"],
    tieTitles: ["Perfectly balanced. Una be twins?"],
    fortunes: ["{other}, sending {otherCount} is not a crime… but it's not a defence either 😅",
               "{top} sent {topCount} messages. {other}, the group project is not fair o 😂"],
  },
  starter: {
    titles: ["Who dey text first? Na {top}", "{top} always says hi first", "{top}: the opening act"],
    tieTitles: ["Turns! Una dey share am equally"],
    fortunes: ["{other} texting first brings good luck. Try it one time, e no go kill you 🥠",
               "Whoever texts first, loves loudest. {top} started {pct}% of your chats."],
  },
  replies: {
    titles: ["{fast} replies before you finish typing", "{onRead} and the art of \"seen\" 👀", "Fast fingers, slow fingers"],
    fortunes: ["{onRead} once left {victim} on read for {onReadTime}. We hope it was network 🙃",
               "{fast} replies in {fastTime}. {slow}… in {slowTime}. We see you 😏"],
  },
  calls: {
    titles: ["Ring ring! Na {caller} again 📞", "{hours} hours of \"hello, can you hear me?\"", "{caller} no dey text. {caller} dey call."],
    noCallsTitles: ["Calls? Una no know am 😂"],
    fortunes: ["I see {ignorer}'s phone ringing… and ringing… {ignored} times. Pick up next year, abeg.",
               "I see long calls ahead. The longest this year: {longest}. Charge your phones."],
    nobodyFortunes: ["The spirits are shocked: nobody ignored a single call. Una too sweet!"],
  },
  secrets: {
    titles: ["{deleter}, wetin you delete? 👀", "We saw \"This message was deleted\"", "Delete, edit, repeat"],
    cleanTitles: ["Nothing to hide here 😇"],
    fortunes: ["{deleter} deleted {deleted} messages. We don't know what they said. We just know they said it 😏",
               "{editor} edited {edited} messages. Typo, or second thoughts? 🤔"],
    cleanFortunes: ["Zero deleted, zero edited. Una be saints 😇"],
  },
  busiest: {
    titles: ["{day}: the day una no rest", "{count} messages in ONE day?!", "The gist was HOT on {day} 🔥"],
    fortunes: ["Whatever happened on {day}… we're not asking. But we know 🥠",
               "The night belongs to {owl}: {owlCount} messages between midnight and 5am 🦉"],
  },
  words: {
    titles: ["Word of the year: “{word}”", "“{word}” ×{wordCount}. Choke!", "Una language na “{word}”"],
    noWordTitles: ["Una no dey use many words o"],
    fortunes: ["{a}'s keyboard is mostly {aEmoji} at this point. {b}'s? {bEmoji}. No surprises.",
               "We're predicting “{word}” trends in {nextYear}. It's your fault 😂"],
  },
  love: {
    titles: ["Soft life: {loveYou} \"love you\"s 🥹", "{lover} said \"love you\" the most", "Sweet talk department 💌"],
    noLoveTitles: ["Una love dey show for action, not text 😌"],
    fortunes: ["I see more \"I miss you\" coming. The spirits are blushing 🥹",
               "{sorryTop} said sorry the most. Peacemaker or troublemaker? The spirits won't say 😏"],
  },
  streak: {
    titles: ["{streak} days straight. No off day!", "Una no dey miss a day", "Attendance: {daysTalked}/{totalDays} days"],
    fortunes: ["Consistency is the secret. You showed up {daysTalked} days out of {totalDays} 🥠",
               "{busiestMonth} was your loudest month. {quietMonth} was quiet… we won't ask 🤐"],
  },
  future: {
    titles: ["Your {nextYear}, foretold 🔮", "Prophecy for {nextYear}", "What {nextYear} holds for una"],
    fortunes: ["The cowries have spoken: same chat, same drama, more love. Amen? 🙏🏾",
               "Screenshot this. We go check am next year 😌"],
  },
};

// Fill {name} spaces with real values
export function fill(text, facts) {
  return text.replace(/\{(\w+)\}/g, (_, key) => (facts[key] ?? `{${key}}`));
}

// The same two names always give the same pick
function pick(list, seed) {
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
    if (f.noCalls && L.noCallsTitles) titles = L.noCallsTitles;
    if (f.nobodyIgnored && L.nobodyFortunes) fortunes = L.nobodyFortunes;
    if (f.clean && L.cleanTitles) { titles = L.cleanTitles; fortunes = L.cleanFortunes; }
    if (f.sameSpeed) fortunes = [fortunes[0]];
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
