// topics.mjs — changing slide topics, so the same chat gives a different SET of slides each time.
//
// Every wrap keeps its opening and closing slides. In the middle, a few regular slides drop out at random
// and bonus topics come in (good morning champion, laugh count, double texts…).
// A bonus topic only appears if the chat really has numbers for it.
// Works for all three kinds: "pair" (one-to-one), "group" and "top3".

import { esc, num, displayName } from "./themes/shared.mjs";
import { shuffle } from "./variety.mjs";

// id, how to read it from a person's card, the slide's little header, stamp, emoji, how to say the number,
// the fact for the AI, and a built-in title + fortune (used only if the AI is off)
export const TOPICS = [
  { id: "goodmorning", get: (c) => c.phrases.goodMorning, note: "GOOD MORNINGS", stamp: "RISE", emoji: "🌅", unit: "messages with \"good morning\"",
    title: "{top}, the good morning champion 🌅", fortune: "Some people check the weather first thing. {top} checks on their people." },
  { id: "goodnight", get: (c) => c.phrases.goodNight, note: "GOOD NIGHTS", stamp: "TUCKED", emoji: "🌙", unit: "messages with \"good night\"",
    title: "{top} never forgets to say good night 🌙", fortune: "Nobody goes to bed without a good night from {top}. That's love." },
  { id: "laughs", get: (c) => c.phrases.laughing, note: "LAUGH COUNT", stamp: "HAHA", emoji: "😂", unit: "messages with a laugh",
    title: "{top} laughed the most 😂", fortune: "A chat with {top} in it is never short of laughter." },
  { id: "sorry", get: (c) => c.phrases.sorry, note: "APOLOGIES", stamp: "SORRY", emoji: "🙏", unit: "messages with \"sorry\" in them",
    title: "{top} has the softest heart 🙏", fortune: "Sorry for your day, sorry I'm late, sorry about that exam: {top} always cares how you feel." },
  { id: "missyou", get: (c) => c.phrases.missYou, note: "MISSING YOU", stamp: "MISSED", emoji: "🥺", unit: "messages with \"miss you\"",
    title: "{top} missed everyone the most 🥺", fortune: "Being missed by {top} is a special kind of lucky." },
  { id: "doubletext", get: (c) => c.doubleTexts, note: "DOUBLE TEXTS", stamp: "AGAIN", emoji: "✌️", unit: "double texts",
    title: "{top}, the double texter ✌️", fortune: "When {top} has something to say, one message is never enough." },
  { id: "longmsg", get: (c) => c.longestMessage, note: "LONGEST MESSAGE", stamp: "ESSAY", emoji: "📜", unit: "words in one message",
    title: "{top} wrote an essay 📜", fortune: "Some messages are texts. {top}'s are chapters." },
  { id: "lastword", get: (c) => c.ended, note: "THE LAST WORD", stamp: "FINAL", emoji: "🎤", unit: "conversations ended",
    title: "{top} always has the last word 🎤", fortune: "Conversations don't end with {top}. They pause until tomorrow." },
  { id: "voicenotes", get: (c) => c.voiceNotes, note: "VOICE NOTES", stamp: "PLAY", emoji: "🎙️", unit: "voice notes",
    title: "{top} would rather talk than type 🎙️", fortune: "Why type when your voice says it better? {top} gets it." },
  { id: "stickers", get: (c) => c.stickers, note: "STICKERS", stamp: "STUCK", emoji: "🧸", unit: "stickers",
    title: "{top}, the sticker collector 🧸", fortune: "For every feeling, {top} has the perfect sticker." },
  { id: "photos", get: (c) => c.photos, note: "PHOTOS", stamp: "SNAP", emoji: "📸", unit: "photos",
    title: "{top} keeps everyone in the picture 📸", fortune: "Thanks to {top}, nobody misses a moment." },
  { id: "earlybird", get: (c) => c.morningMessages || 0, note: "BEFORE 9AM", stamp: "EARLY", emoji: "🐓", unit: "messages before 9am",
    title: "{top}, the early bird 🐓", fortune: "The day hasn't started until {top} has said something." },
  { id: "weekend", get: (c) => c.weekendPct || 0, note: "WEEKENDS", stamp: "SAT-SUN", emoji: "🛋️", unit: "% of messages at weekends", pct: true,
    title: "{top} saves the best for the weekend 🛋️", fortune: "Weekdays are for work. Weekends are for {top}'s gist." },
  { id: "caller", get: (c) => c.callsStarted, note: "WHO CALLS", stamp: "RING", emoji: "📞", unit: "calls started",
    title: "{top} picks up the phone first 📞", fortune: "Texting is nice, but {top} likes to hear your voice." },
];
const topicById = (id) => TOPICS.find((t) => `t_${t.id}` === id);
export const isTopic = (id) => id.startsWith("t_");

// Slides that always stay, and how many regular slides to swap out each time
const FIXED = { pair: ["cover", "future"], group: ["cover", "awards"], top3: ["cover", "podium", "you", "future"] };
const SWAP = { pair: 3, group: 3, top3: 2 };

// Everyone's number for a topic, biggest first
export function rowsFor(kind, data, topic) {
  const rows = kind === "top3"
    ? data.chats.map((c) => ({ name: displayName(c.other), value: topic.get(c.wrap.person[c.other]) || 0 }))
    : data.people.map((p) => ({ name: displayName(p), value: topic.get(data.person[p]) || 0 }));
  return rows.sort((a, b) => b.value - a.value);
}
const say = (topic, v) => (topic.pct ? `${v}%` : num(v));

// Choose this wrap's slides: keep the fixed ones, drop a few others, bring in bonus topics
export function planIds(kind, baseIds, data, extra = 0) {
  // Skip topics a regular slide already covers (the group "media" slide already shows stickers, voice notes and photos)
  const covered = kind === "group" && baseIds.includes("media") ? ["stickers", "voicenotes", "photos"] : [];
  const usable = shuffle(TOPICS.filter((t) => !covered.includes(t.id) && (rowsFor(kind, data, t)[0]?.value || 0) >= (t.pct ? 1 : 3)));
  const swaps = Math.min(SWAP[kind], usable.length);
  const droppable = shuffle(baseIds.filter((id) => !FIXED[kind].includes(id))).slice(0, swaps);
  const ids = baseIds.filter((id) => !droppable.includes(id));
  // "extra" = slides removed for having no data: fill those gaps with more topics if we can
  for (const t of usable.slice(0, Math.min(swaps + extra, usable.length))) {
    const start = kind === "top3" ? 2 : 1; // never before the cover (or the Top 3 podium), never after the last slide
    const at = start + Math.floor(Math.random() * (ids.length - start));
    ids.splice(at, 0, `t_${t.id}`);
  }
  return ids;
}

// Facts for the AI about each bonus topic (numbers only). The spotlight sometimes goes to the runner-up.
export function topicFacts(kind, data, ids) {
  const facts = {};
  for (const id of ids.filter(isTopic)) {
    const t = topicById(id);
    const rows = rowsFor(kind, data, t).filter((r) => r.value > 0);
    const spot = rows.length > 1 && Math.random() < 0.4 ? 1 : 0;
    facts[id] = { topic: `${t.note.toLowerCase()} (${t.unit})`, top: rows[0].name, topValue: say(t, rows[0].value),
      everyone: rows.map((r) => `${r.name}: ${say(t, r.value)}`).join(", "),
      spotlight: rows[spot].name, spotlightRank: spot + 1, tie: rows.length > 1 && rows[1].value >= rows[0].value * 0.96 };
  }
  return facts;
}

// Built-in words for bonus topics (only used if the AI is off or fails)
export function topicBuiltIn(kind, data, ids, voice = "playful") {
  const copy = {};
  for (const id of ids.filter(isTopic)) {
    const t = topicById(id);
    const top = rowsFor(kind, data, t)[0].name;
    copy[id] = { voice, title: t.title.replaceAll("{top}", top), fortune: t.fortune.replaceAll("{top}", top) };
  }
  return copy;
}

// The slide for a bonus topic, in whichever style (kit = that style's page maker, line and chip)
export function topicSlide(kit, kind, id) {
  const t = topicById(id);
  return (data, i, copy) => {
    const rows = rowsFor(kind, data, t).slice(0, 4);
    return kit.file(i, copy[id], {
      title: "EXHIBIT", note: t.note, hero: say(t, rows[0].value), stamp: t.stamp, emoji: t.emoji,
      body: `<p class="txt">${esc(t.unit)} from <span class="mk">${esc(rows[0].name)}</span>.</p>` +
        rows.map((r, k) => kit.line(`${k + 1}. ${esc(r.name)}`, `<b>${say(t, r.value)}</b>`)).join(""),
    });
  };
}
