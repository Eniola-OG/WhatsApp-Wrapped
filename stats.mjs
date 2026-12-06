// stats.mjs — the stats engine
// Give it the messages from parseChat(), get back ONE object with every
// number the slides need. Nothing is printed here.

// ---------- small helpers ----------
const SIX_HOURS = 6 * 60 * 60;
const THIRTY_MIN = 30 * 60;

function secondsBetween(a, b) {
  return (b.date - a.date) / 1000;
}

// Seconds between two messages, skipping sleeping hours (midnight to 7am)
function awakeSecondsBetween(a, b) {
  let total = 0;
  const t = new Date(a.date);
  while (t < b.date) {
    if (t.getHours() >= 7) total += 60;
    t.setMinutes(t.getMinutes() + 1);
  }
  return total;
}

export function friendly(seconds) {
  if (seconds < 60) return Math.round(seconds) + " sec";
  if (seconds < 3600) return Math.round(seconds / 60) + " min";
  if (seconds < 86400) return (seconds / 3600).toFixed(1) + " hr";
  return (seconds / 86400).toFixed(1) + " days";
}

function median(numbers) {
  if (numbers.length === 0) return 0;
  const sorted = [...numbers].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

function dayKey(date) {
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${mm}-${dd}`;
}

function countBy(list, makeKey) {
  const counts = {};
  for (const item of list) {
    const key = makeKey(item);
    counts[key] = (counts[key] || 0) + 1;
  }
  return counts;
}

function biggest(counts) {
  let bestKey = null;
  for (const key in counts) {
    if (bestKey === null || counts[key] > counts[bestKey]) bestKey = key;
  }
  return bestKey;
}

function top(counts, n) {
  return Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, n);
}

const segmenter = new Intl.Segmenter("en", { granularity: "grapheme" });
function emojisIn(text) {
  const found = [];
  for (const { segment } of segmenter.segment(text)) {
    if (/\p{Extended_Pictographic}/u.test(segment)) found.push(segment);
  }
  return found;
}

const boring = new Set(
  ("the a an and or but to of in on at for with is are was were be been am i you he she it we they " +
   "me my your his her its our their this that these those so if not no yes do did does have has had " +
   "will would can could just what when where who how why there here from by as up out then than " +
   "im i'm its it's dont don't u ur ok okay oh too also very really like get got going know want see say said " +
   "one all been more some any now about yeah yea lol lmao haha hmm hmmm ooo " +
   "good morning night afternoon evening send sent love miss thanks thank please pls well time today tomorrow " +
   "day back home coming call called ate eat let need think much way still sure "+
   // Pidgin / everyday fillers (not interesting enough to be a "word of the year")
   "dey na abi sha sef wey don make una wan go come fit even still wetin dem ehn ehen nah").split(" ")
);
function wordsIn(text) {
  return text.toLowerCase().replace(/https?:\/\/\S+/g, "")
    .split(/[^\p{L}\p{N}']+/u)
    .filter((w) => w.length >= 3 && !boring.has(w));
}

const phrases = {
  loveYou: /\b(i )?love (you|u)\b/i,
  missYou: /\b(i )?miss (you|u)\b/i,
  sorry: /\bsorry\b/i,
  goodMorning: /\bgood ?morning\b|\bgm\b/i,
  goodNight: /\bgood ?night\b|\bgn\b/i,
  laughing: /😂|🤣|\blo+l\b|\blmao+\b|\bha(ha)+\b/i,
};

const petNames = ["babe", "baby", "bby", "love", "dear", "darling", "sweetheart", "honey", "boo", "bae", "olowo ori mi", "oko mi", "iyawo", "my person"];

// =====================================================================
// THE MAIN RECIPE
// =====================================================================
// Which year to wrap: the year of the last message. In January we wrap the year that just ended.
// Long chats (2, 5, 10 years) only use that one year.
export function pickYear(messages) {
  const last = messages[messages.length - 1].date;
  const year = last.getMonth() === 0 ? last.getFullYear() - 1 : last.getFullYear();
  return { year, messages: messages.filter((m) => m.date.getFullYear() === year) };
}

export function computeStats(allMessages, nameHint = null) {
  const { year, messages } = pickYear(allMessages);
  // In a group export, system lines ("Tolu added Dami") come from the GROUP NAME. Find it, then leave it out.
  // (Search the WHOLE export: the line is dated the day the group began, often years ago.)
  const senders = new Set(allMessages.filter((m) => m.type !== "system").map((m) => m.sender));
  const groupLine = allMessages.find((m) => m.type === "system" && /end-to-end encrypted/.test(m.text));
  // Backup: the export's file name, e.g. "WhatsApp Chat - Petite 3.zip"
  // A group even if only 2 people talked this year: iPhone writes group events as messages FROM the group's name
  // (so there are 3+ senders); Android writes them as nameless lines like "Tolu added Dami" or "You created group".
  const groupEvents = /created group|added|joined using|changed the subject|changed this group|changed the group|left$|removed|changed to admin/;
  const isGroup = senders.size > 2 || allMessages.some((m) => m.type === "system" && groupEvents.test(m.text));
  const groupName = isGroup ? (senders.size > 2 ? groupLine?.sender : null) || nameHint || null : null;
  const real = messages.filter((m) => m.type !== "system" && m.type !== "disappearing" && m.sender !== groupName);
  const people = [...new Set(real.map((m) => m.sender))];
  const chat = real.filter((m) => m.type === "text" || m.type === "media" || m.type === "deleted");
  const texts = real.filter((m) => m.type === "text");
  const calls = real.filter((m) => m.type === "call");

  // ---------- one empty card per person ----------
  const person = {};
  for (const p of people) {
    person[p] = { started: 0, ended: 0, replyTimes: [], doubleTexts: 0, longestWait: 0 };
  }

  // ---------- conversations, replies, double texts ----------
  let conversations = 0;
  for (let i = 0; i < chat.length; i++) {
    const msg = chat[i];
    const prev = chat[i - 1];
    const next = chat[i + 1];
    const card = person[msg.sender];

    if (!prev || secondsBetween(prev, msg) > SIX_HOURS) { card.started++; conversations++; }
    if (!next || secondsBetween(msg, next) > SIX_HOURS) card.ended++;

    if (prev && prev.sender !== msg.sender) {
      const wait = awakeSecondsBetween(prev, msg);
      if (secondsBetween(prev, msg) <= SIX_HOURS) card.replyTimes.push(wait);
      if (wait > card.longestWait) card.longestWait = wait;
    }
    if (prev && prev.sender === msg.sender && secondsBetween(prev, msg) > THIRTY_MIN) card.doubleTexts++;
  }

  // ---------- everything else, per person ----------
  for (const p of people) {
    const mine = real.filter((m) => m.sender === p);
    const myTexts = texts.filter((m) => m.sender === p);
    const card = person[p];

    let words = 0;
    let longestMessage = 0;
    const emojiCounts = {};
    const wordCounts = {};
    const phraseCounts = {};
    const petCounts = {};
    for (const name in phrases) phraseCounts[name] = 0;

    for (const m of myTexts) {
      const n = m.text.split(/\s+/).filter((w) => w !== "").length;
      words += n;
      if (n > longestMessage) longestMessage = n;
      for (const e of emojisIn(m.text)) emojiCounts[e] = (emojiCounts[e] || 0) + 1;
      for (const w of wordsIn(m.text)) wordCounts[w] = (wordCounts[w] || 0) + 1;
      for (const name in phrases) if (phrases[name].test(m.text)) phraseCounts[name]++;
      const lower = " " + m.text.toLowerCase() + " ";
      for (const pet of petNames) {
        if (new RegExp(`[^\\p{L}]${pet}[^\\p{L}]`, "u").test(lower)) petCounts[pet] = (petCounts[pet] || 0) + 1;
      }
    }

    const night = mine.filter((m) => m.date.getHours() < 5).length;
    card.morningMessages = mine.filter((m) => m.date.getHours() >= 5 && m.date.getHours() < 9).length;
    card.weekendPct = Math.round((mine.filter((m) => [0, 6].includes(m.date.getDay())).length / Math.max(mine.length, 1)) * 100);

    card.messages = mine.length;
    card.sharePct = Math.round((mine.length / real.length) * 100);
    card.words = words;
    card.wordsPerMessage = Number((words / Math.max(myTexts.length, 1)).toFixed(1));
    card.longestMessage = longestMessage;
    card.stickers = mine.filter((m) => m.media === "sticker").length;
    card.voiceNotes = mine.filter((m) => m.media === "audio").length;
    card.photos = mine.filter((m) => m.media === "image").length;
    card.callsStarted = mine.filter((m) => m.type === "call").length;
    card.callsIgnored = calls.filter((m) => m.missed && m.sender !== p).length;
    card.deleted = mine.filter((m) => m.type === "deleted").length;
    card.edited = mine.filter((m) => m.edited).length;
    card.startedPct = Math.round((card.started / Math.max(conversations, 1)) * 100);
    card.typicalReply = median(card.replyTimes); // in seconds
    card.longestOnRead = card.longestWait;       // in seconds
    card.nightMessages = night;
    card.nightPct = Math.round((night / Math.max(mine.length, 1)) * 100);
    card.topEmojis = top(emojiCounts, 5);
    card.topWords = top(wordCounts, 8);
    card.petNames = top(petCounts, 3);
    card.phrases = phraseCounts;

    delete card.replyTimes; // working data, not needed any more
    delete card.longestWait;
  }

  // ---------- time patterns ----------
  const perHour = countBy(real, (m) => m.date.getHours());
  const perDay = countBy(real, (m) => dayKey(m.date));
  const perMonth = countBy(real, (m) => m.date.toLocaleString("en-GB", { month: "short", year: "numeric" }));
  const perWeekday = countBy(real, (m) => m.date.toLocaleString("en-GB", { weekday: "long" }));
  const busiestDay = biggest(perDay);
  const busiestHour = Number(biggest(perHour));

  let streak = 0, bestStreak = 0, daysTalked = 0, totalDays = 0;
  const first = new Date(dayKey(real[0].date));
  const last = new Date(dayKey(real[real.length - 1].date));
  for (let d = new Date(first); d <= last; d.setDate(d.getDate() + 1)) {
    totalDays++;
    if (perDay[dayKey(d)]) { streak++; daysTalked++; if (streak > bestStreak) bestStreak = streak; }
    else streak = 0;
  }

  // ---------- months: loudest and quietest ----------
  const months = Object.entries(perMonth); // in date order
  const middle = months.length > 2 ? months.slice(1, -1) : months; // first/last months are usually half-months
  const busiestMonth = months.reduce((a, b) => (b[1] > a[1] ? b : a))[0];
  const quietestMonth = middle.reduce((a, b) => (b[1] < a[1] ? b : a))[0];

  // ---------- calls & evidence ----------
  const callSeconds = calls.reduce((t, m) => t + m.seconds, 0);
  const longestCall = calls.reduce((most, m) => Math.max(most, m.seconds), 0);

  // ---------- the finished wrap data ----------
  return {
    year,
    groupName,
    isGroup,
    people,
    first: { sender: chat[0].sender, date: chat[0].date }, // who sent the very first message (never WHAT it said)
    range: { from: real[0].date, to: real[real.length - 1].date, totalDays, daysTalked, longestStreak: bestStreak },
    totals: { messages: real.length, conversations, words: people.reduce((t, p) => t + person[p].words, 0) },
    person,
    time: {
      busiestHour,
      busiestHourCount: perHour[busiestHour],
      busiestDay,
      busiestDayCount: perDay[busiestDay],
      busiestWeekday: biggest(perWeekday),
      perMonth,
      perDay,
      busiestMonth,
      quietestMonth,
    },
    calls: { total: calls.length, hours: Number((callSeconds / 3600).toFixed(1)), longestCall, missed: calls.filter((m) => m.missed).length },
    evidence: {
      disappearingSwitches: messages.filter((m) => m.type === "disappearing").length,
      deleted: real.filter((m) => m.type === "deleted").length,
      edited: real.filter((m) => m.edited).length,
    },
  };
}