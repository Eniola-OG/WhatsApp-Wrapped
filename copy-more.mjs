// copy-more.mjs — the facts and built-in words for GROUP wraps and YOUR TOP 3 wraps.
// (One-to-one chats live in copy.mjs.) Same idea: numbers come from code, words can come from AI.
// Edit the lines freely! Anything in {curly brackets} gets filled in.

import { displayName, num, hourLabel, dayLabel, wordOfTheYear, friendly, rank } from "./themes/shared.mjs";
import { fill, pick } from "./copy.mjs";

// ---------- what kind of group is it? (helps the AI pick the right feelings; never printed) ----------
export const GROUP_TYPES = [
  { id: "family", option: "Family 🏡", ai: "a FAMILY group. FEEL: belonging, warmth, pride, family jokes, being looked after. MOMENTS: good morning broadcasts, birthday wishes, family news, everyone checking in." },
  { id: "friends", option: "Friends 👯", ai: "a FRIENDS group. FEEL: joy, loyalty, chaos, inside jokes, hype. MOMENTS: endless gist, plans that may or may not happen, voice notes, stickers." },
  { id: "school", option: "School or class 🎓", ai: "a SCHOOL or CLASS group. FEEL: nostalgia, team spirit, shared struggle and wins. MOMENTS: 'has anyone done the assignment?', exam season, reunions." },
  { id: "work", option: "Work 💼", ai: "a WORK group. FEEL: teamwork, appreciation, light humour that stays professional. MOMENTS: deadlines, 'noted', updates, celebrating wins. Keep it office-friendly." },
  { id: "other", option: "Something else 🌍", ai: "a community group. FEEL: warmth and belonging. Keep it neutral." },
];
export const groupTypeById = (id) => GROUP_TYPES.find((t) => t.id === id) || GROUP_TYPES.at(-1);

// Merge everyone's emojis and find the group's favourite
function topEmojiOf(cards) {
  const all = {};
  for (const c of cards) for (const [e, n] of c.topEmojis) all[e] = (all[e] || 0) + n;
  const best = Object.entries(all).sort((a, b) => b[1] - a[1])[0];
  return best ? { emoji: best[0], count: best[1] } : null;
}
const longMonth = (label) => new Date(`1 ${label}`).toLocaleDateString("en-GB", { month: "long" });

// Share the love: each slide gets a "spotlight" person. We walk through the slides and, for each one,
// pick from its top 3 the person who has been in the spotlight the LEAST so far.
// So if one person leads everything, the others still get their moment (honestly: rank 2 is called rank 2).
// order = [[slideId, ranking or null, describe(value)]]; ranking null = anyone can be celebrated.
function spotlights(order, everyone) {
  const times = Object.fromEntries(everyone.map((n) => [n, 0]));
  const out = {};
  for (const [id, ranking, describe] of order) {
    const pool = ranking ? ranking.filter((r) => r.value !== 0).slice(0, 3) : everyone.map((name) => ({ name, value: null }));
    if (!pool.length) continue;
    const pick = pool.reduce((a, b) => (times[b.name] < times[a.name] ? b : a));
    times[pick.name]++;
    out[id] = { spotlight: pick.name, spotlightRank: ranking ? ranking.indexOf(pick) + 1 : null,
                ...(ranking && describe ? { spotlightStat: describe(pick.value) } : {}) };
  }
  return out;
}

// =====================================================================
// GROUP WRAP
// =====================================================================
export const GROUP = {
  ids: ["cover", "chatty", "quiet", "starter", "owl", "media", "secrets", "busiest", "words", "fast", "awards"],
  voices: { cover: "playful", chatty: "playful", quiet: "cookie", starter: "oracle", owl: "playful", media: "playful",
            secrets: "cookie", busiest: "oracle", words: "playful", fast: "cookie", awards: "oracle" },
  jabs: ["quiet", "secrets"], // only 2 tiny hidden jabs, far apart
  lines: {
    cover: { titles: ["{group}: the {year} files 🎁", "{messages} messages later…", "{group}, wrapped"],
             fortunes: ["{members} people, {messages} messages and a lot of love. Let's see who did what 👀", "Every group has its characters. Let's meet yours 🎭"] },
    chatty: { titles: ["{top} kept this group alive 💪", "Chief talker: {top}", "{top}, the heartbeat of the group"],
              fortunes: ["Without {top}, this group would be a very quiet place 💛", "Every group needs someone who always has something to say. Here, that's {top} 🫡"] },
    quiet: { titles: ["{quiet}, the wise observer 👀", "{quiet} reads every message", "Few words, big presence: {quiet}"],
             fortunes: ["{quiet} doesn't say much, but you can tell every message gets read 👀", "The ones who speak least often listen best. {quiet} is proof 🥠"] },
    starter: { titles: ["{top} always gets the gist going", "Conversation starter: {top}", "{top} breaks the silence"],
               fortunes: ["I see {top} saying the first hello in {nextYear} too, and everyone glad they did ✨", "I see more mornings that start with {top}'s message ✨"] },
    owl: { titles: ["{owl}, the night owl 🦉", "Up past midnight: {owl}"], noOwlTitles: ["Early to bed, this group 😴"],
           fortunes: ["When everyone else is asleep, {owl} is still typing 🦉"], noOwlFortunes: ["Not one message after midnight. A very well-rested group 😴"] },
    media: { titles: ["Sticker champion: {sticker} 🏆", "{voice} speaks in voice notes 🎙️", "The media department"],
             fortunes: ["Words are optional when you have the perfect sticker. {sticker} knows 😂", "{voice} would rather talk than type, and the group is better for it 🎙️"] },
    secrets: { titles: ["We saw \"This message was deleted\" 👀", "{deleter}, the careful editor", "Delete, edit, repeat"], cleanTitles: ["Nothing to hide here 😇"],
               fortunes: ["Some words deserve a second look. {deleter} gives every message that care 🥠", "What is deleted from the chat is never deleted from our hearts 🥠"],
               cleanFortunes: ["Zero deleted messages. This group has nothing to hide 😇"] },
    busiest: { titles: ["{day} was the big day 🔥", "{count} messages in one day!", "The group was buzzing on {day}"],
               fortunes: ["I see more days like {day} in {nextYear}: everyone online, everyone talking ✨"] },
    words: { titles: ["Group word of the year: “{word}”", "“{word}” ×{wordCount}", "This group's language: “{word}”"], noWordTitles: ["A group of few words"],
             fortunes: ["{emoji} is basically this group's official language 😂", "“{word}” came up so often, it deserves to be a member 😂"] },
    fast: { titles: ["{fast} replies in a flash ⚡", "Fastest fingers: {fast}"],
            fortunes: ["Ask the group a question and {fast} has answered before you lock your phone ⚡"] },
    awards: { titles: ["The {year} group awards 🏆", "And the awards go to…"],
              fortunes: ["I see the same group, the same characters and even more gist in {nextYear} ✨"] },
  },
};

export function groupFacts(wrap) {
  const R = (get, min = 1) => rank(wrap, get, min);
  const chatty = R((c) => c.messages);
  const quiet = chatty.at(-1);
  const starter = R((c) => c.started);
  const owl = R((c) => c.nightMessages);
  const sticker = R((c) => c.stickers);
  const voice = R((c) => c.voiceNotes);
  const del = R((c) => c.deleted);
  const edit = R((c) => c.edited);
  const media = R((c) => c.stickers + c.voiceNotes + c.photos);
  const tidy = R((c) => c.deleted + c.edited);
  const fast = R((c) => -c.typicalReply, 20); // only people with 20+ messages
  const word = wordOfTheYear(wrap);
  const emoji = topEmojiOf(Object.values(wrap.person));
  const year = wrap.range.to.getFullYear();
  const spot = spotlights([
    ["chatty", chatty, (v) => `${num(v)} messages`], ["quiet", [quiet], (v) => `${num(v)} messages`],
    ["starter", starter, (v) => `started ${num(v)} conversations`], ["owl", owl, (v) => `${num(v)} messages after midnight`],
    ["media", media, (v) => `${num(v)} stickers, voice notes and photos`], ["secrets", tidy, (v) => `${num(v)} messages deleted or edited`],
    ["busiest", null], ["words", null], ["fast", fast, (v) => `usually replies in ${friendly(-v)}`],
  ], wrap.people.map(displayName));
  const facts = {
    cover: { group: wrap.groupName || "Your group", members: num(wrap.people.length), messages: num(wrap.totals.messages), year, nextYear: year + 1 },
    chatty: { top: chatty[0].name, topCount: num(chatty[0].value), pct: Math.round((chatty[0].value / wrap.totals.messages) * 100), second: chatty[1]?.name, third: chatty[2]?.name },
    quiet: { quiet: quiet.name, quietCount: num(quiet.value), members: num(wrap.people.length) },
    starter: { top: starter[0].name, pct: Math.round((starter[0].value / Math.max(wrap.totals.conversations, 1)) * 100), nextYear: year + 1 },
    owl: { owl: owl[0].value ? owl[0].name : "nobody", owlCount: num(owl[0].value), noOwl: owl[0].value === 0 },
    media: { sticker: sticker[0].value ? sticker[0].name : "nobody", stickers: num(sticker[0].value), voice: voice[0].value ? voice[0].name : "nobody", voiceNotes: num(voice[0].value) },
    secrets: { mostDeletes: del[0].value ? `${del[0].name} (${num(del[0].value)})` : "nobody", mostEdits: edit[0].value ? `${edit[0].name} (${num(edit[0].value)})` : "nobody",
               deleter: (tidy[0].value ? tidy[0] : del[0]).name, deleted: num(wrap.evidence.deleted), edited: num(wrap.evidence.edited), clean: wrap.evidence.deleted + wrap.evidence.edited === 0 },
    busiest: { day: dayLabel(wrap.time.busiestDay), count: num(wrap.time.busiestDayCount), hour: hourLabel(wrap.time.busiestHour), nextYear: year + 1 },
    words: { word: word?.word || "", wordCount: num(word?.count || 0), emoji: emoji?.emoji || "😂", noWord: !word },
    fast: { fast: fast[0]?.name || chatty[0].name, fastTime: fast[0] ? friendly(-fast[0].value) : "" },
    awards: { year, nextYear: year + 1, everyone: wrap.people.map(displayName).join(", ") },
  };
  for (const [id, extra] of Object.entries(spot)) Object.assign(facts[id], extra);
  return facts;
}

// =====================================================================
// YOUR TOP 3
// =====================================================================
// Put several one-to-one wraps together. "You" = the one name that appears in every chat.
export function buildTop3(wraps) {
  const count = {};
  for (const w of wraps) for (const p of w.people) count[p] = (count[p] || 0) + 1;
  const you = Object.keys(count).find((p) => count[p] === wraps.length);
  if (!you) return null;
  const chats = wraps
    .map((wrap) => ({ wrap, other: wrap.people.find((p) => p !== you) }))
    .filter((c) => c.other)
    .sort((a, b) => b.wrap.totals.messages - a.wrap.totals.messages);
  return { you: displayName(you), youKey: you, others: chats.map((c) => displayName(c.other)), chats, year: Math.max(...wraps.map((w) => w.year)) };
}

export const TOP3 = {
  ids: ["cover", "podium", "starter", "replies", "calls", "you", "months", "future"],
  voices: { cover: "playful", podium: "playful", starter: "cookie", replies: "playful", calls: "oracle", you: "cookie", months: "playful", future: "oracle" },
  jabs: ["replies"],
  lines: {
    cover: { titles: ["{you}'s {year}, in 3 people 🎁", "Your {year} on WhatsApp", "{you}: the top 3 files"],
             fortunes: ["Out of everyone in your phone, these three had your heart (and your data) 💛", "{total} messages with just a few people. Let's see who made the list 👀"] },
    podium: { titles: ["Your #1: {first} 🥇", "{first} took the top spot", "And your #1 is… {first}"],
              fortunes: ["Your inner circle, in order. No arguments please, the numbers have spoken 😄", "Different chats, same love. These are your people 💛"] },
    starter: { titles: ["{top} reaches out first", "Always thinking of you: {top}"],
               fortunes: ["Someone is always thinking of you. This year, it was mostly {top} 💛"] },
    replies: { titles: ["{fast} replies to you in a flash ⚡", "Fastest to reply: {fast}"],
               fortunes: ["{fast} answers you like it's an emergency. You're clearly a priority ⚡"] },
    calls: { titles: ["{caller} is your phone person 📞", "{hours} hours on calls with {caller}"], noCallsTitles: ["Texts only, no calls 😄"],
             fortunes: ["I see long calls with {caller} all through {nextYear}. Charge your phone 📞"] },
    you: { titles: ["Your emoji of the year: {emoji}", "You, in one emoji: {emoji}"],
           fortunes: ["You said hello first {startedPct}% of the time. Your people are lucky to have you 🥠"] },
    months: { titles: ["{busiestMonth} was your loudest month", "Your year had seasons"],
              fortunes: ["{quietMonth} was calm, {busiestMonth} was loud. A full year, well lived 😄"] },
    future: { titles: ["Your {nextYear}, foretold 🔮", "A peek at {nextYear}"],
              fortunes: ["I see the same faces, more gist and even more love in {nextYear} ✨"] },
  },
};

export function top3Facts(top) {
  const { chats, you, youKey, year } = top;
  const other = (c) => c.wrap.person[c.other];
  const mine = (c) => c.wrap.person[youKey];
  const by = (get) => [...chats].sort((a, b) => get(b) - get(a))[0];
  const starter = by((c) => other(c).started / Math.max(c.wrap.totals.conversations, 1));
  const fast = by((c) => -other(c).typicalReply);
  const caller = by((c) => c.wrap.calls.hours);
  const emoji = topEmojiOf(chats.map(mine));
  const started = chats.reduce((t, c) => t + mine(c).started, 0);
  const convs = chats.reduce((t, c) => t + c.wrap.totals.conversations, 0);
  const months = {};
  for (const c of chats) for (const [m, n] of Object.entries(c.wrap.time.perMonth)) months[m] = (months[m] || 0) + n;
  const monthList = Object.entries(months).filter(([m]) => m.endsWith(String(year)));
  const loud = monthList.reduce((a, b) => (b[1] > a[1] ? b : a));
  const calm = monthList.reduce((a, b) => (b[1] < a[1] ? b : a));
  const names = chats.map((c) => displayName(c.other));
  const ranked = (get) => chats.map((c) => ({ name: displayName(c.other), value: get(c) })).sort((a, b) => b.value - a.value);
  const spot = spotlights([
    ["starter", ranked((c) => Math.round((other(c).started / Math.max(c.wrap.totals.conversations, 1)) * 100)), (v) => `starts ${v}% of your chats`],
    ["replies", ranked((c) => -other(c).typicalReply), (v) => `usually replies in ${friendly(-v)}`],
    ["calls", ranked((c) => c.wrap.calls.hours), (v) => `${v} hours on calls`],
    ["months", null], ["future", null],
  ], names);
  const facts = {
    cover: { you, year, total: num(chats.reduce((t, c) => t + c.wrap.totals.messages, 0)), people: names.join(", ") },
    podium: { first: names[0], second: names[1] || "", third: names[2] || "", firstCount: num(chats[0].wrap.totals.messages) },
    starter: { top: displayName(starter.other), pct: Math.round((other(starter).started / Math.max(starter.wrap.totals.conversations, 1)) * 100) },
    replies: { fast: displayName(fast.other), fastTime: friendly(other(fast).typicalReply) },
    calls: { caller: displayName(caller.other), hours: caller.wrap.calls.hours, noCalls: caller.wrap.calls.total === 0, nextYear: year + 1 },
    you: { emoji: emoji?.emoji || "💛", emojiCount: num(emoji?.count || 0), startedPct: Math.round((started / Math.max(convs, 1)) * 100) },
    months: { busiestMonth: longMonth(loud[0]), quietMonth: longMonth(calm[0]) },
    future: { first: names[0], nextYear: year + 1, everyone: names.join(", ") },
  };
  for (const [id, extra] of Object.entries(spot)) Object.assign(facts[id], extra);
  return facts;
}

// ---------- built-in words for either kind ----------
export function builtInFor(kind, facts, seed) {
  const copy = {};
  for (const id of kind.ids) {
    const L = kind.lines[id];
    const f = facts[id];
    let titles = L.titles;
    let fortunes = L.fortunes;
    if (f.noOwl) { titles = L.noOwlTitles; fortunes = L.noOwlFortunes; }
    if (f.clean && L.cleanTitles) { titles = L.cleanTitles; fortunes = L.cleanFortunes; }
    if (f.noWord && L.noWordTitles) { titles = L.noWordTitles; fortunes = [fortunes[0]]; }
    if (f.noCalls && L.noCallsTitles) titles = L.noCallsTitles;
    copy[id] = { voice: kind.voices[id], title: fill(pick(titles, seed + id), f), fortune: fill(pick(fortunes, seed + id + "f"), f) };
  }
  return copy;
}
