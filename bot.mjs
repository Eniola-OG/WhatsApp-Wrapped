// bot.mjs — the Wrapped 🎁 bot. WhatsApp (real or pretend) sends every new message here.
// Run offline (pretend WhatsApp):  OFFLINE=1 node bot.mjs
// Run for real (Meta):             node --env-file=.env bot.mjs
import { createServer } from "node:http";
import { readFileSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { createHmac, timingSafeEqual } from "node:crypto";
import { parseChat } from "./reader.mjs";
import { computeStats } from "./stats.mjs";
import { makePictures, inBatches } from "./pictures.mjs";
import { makeCopy, makeGroupCopy, makeTop3Copy } from "./ai.mjs";
import { RELATIONSHIPS } from "./copy.mjs";
import { GROUP_TYPES, buildTop3 } from "./copy-more.mjs";
import { displayName, num } from "./themes/shared.mjs";

const PORT = Number(process.env.PORT) || 3000;
const OFFLINE = process.env.OFFLINE === "1";
const phone = await import(OFFLINE ? "./phone-offline.mjs" : "./phone-real.mjs");
const { VERIFY_TOKEN, PRIVACY_URL, APP_SECRET } = process.env;
if (!OFFLINE && !APP_SECRET) console.log("⚠️ APP_SECRET is missing: every message will be refused until you add it");

// Is this delivery really from Meta? Meta signs every message with our App Secret
// (header "x-hub-signature-256: sha256=<code>"). A stranger doesn't know the secret, so they can't fake the code.
function fromMeta(req, rawBody) {
  if (OFFLINE) return true; // pretend WhatsApp (simulate.mjs) doesn't sign
  if (!APP_SECRET) return false;
  const theirs = Buffer.from(req.headers["x-hub-signature-256"] || "");
  const ours = Buffer.from("sha256=" + createHmac("sha256", APP_SECRET).update(rawBody).digest("hex"));
  return theirs.length === ours.length && timingSafeEqual(theirs, ours); // compare without leaking timing hints
}
const privacyLink = PRIVACY_URL ? `\nFull privacy policy: ${PRIVACY_URL}` : "";
const lagosTime = () => new Date().toLocaleTimeString("en-GB", { timeZone: "Africa/Lagos", hour: "numeric", minute: "2-digit", hour12: true });

// The privacy policy as a web page, made from privacy.md once at start-up (edit privacy.md, push, done)
const PRIVACY_PAGE = (() => {
  const inline = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/_(.+?)_/g, "<i>$1</i>")
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, (e) => `<a href="mailto:${e}">${e}</a>`);
  let html = "", list = null;
  const closeList = () => { if (list) { html += `</${list}>`; list = null; } };
  for (const line of readFileSync(new URL("./privacy.md", import.meta.url), "utf8").split("\n")) {
    const item = line.match(/^(-|\d+\.) (.*)/);
    if (item) {
      const kind = item[1] === "-" ? "ul" : "ol";
      if (list !== kind) { closeList(); html += `<${kind}>`; list = kind; }
      html += `<li>${inline(item[2])}</li>`;
      continue;
    }
    closeList();
    const heading = line.match(/^(#{1,3}) (.*)/);
    if (heading) html += `<h${heading[1].length}>${inline(heading[2])}</h${heading[1].length}>`;
    else if (line.trim()) html += `<p>${inline(line)}</p>`;
  }
  closeList();
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Wrapped 🎁 Privacy Policy</title><style>body{font:17px/1.6 system-ui,sans-serif;max-width:680px;margin:0 auto;padding:24px;color:#222}
h1{font-size:28px}h2{font-size:20px;margin-top:32px}a{color:#0a7c4a}</style></head><body>${html}</body></html>`;
})();

// The "what happens to your chat" note (shown with the export steps)
const SAFETY =
    "🔒 *What happens to your chat:*\n" +
    "• I only count things (who texts more, reply times, streaks). Nobody reads it.\n" +
    "• It's deleted within minutes, right after your slides are made. Nothing is saved.\n" +
    "• The AI never sees your messages, only numbers like \"54%\", with names hidden." + privacyLink;

// ---------- the words the bot says (edit these freely!) ----------
const say = {
  welcome:
    "Hi! 👋 I'm Wrapped 🎁 I turn your WhatsApp chats into Status slides about your year.\n\n" +
    "Here's what I can do:\n\n" +
    "💬 *A chat with one person*\nSee who texts more, who replies fastest, your longest streak and more.\n\n" +
    "👥 *A group chat*\nFind out who talks most, the night owl, the sticker champion and the group awards.\n\n" +
    "🏆 *Your Top 3*\nSend chats with your 3 favourite people to see YOUR year with them.\n\n" +
    "✨ Send the same chat again anytime for a brand new version.\n" +
    "🔒 Your chat is deleted straight after. The AI never sees your messages. Text *delete* anytime and I forget everything." + privacyLink + "\n\n" +
    "Which one do you want? Tap below 👇",
  welcomeButtons: [
    { id: "pair", title: "💬 One person" },
    { id: "group", title: "👥 Group chat" },
    { id: "top3", title: "🏆 Top 3" },
  ],
  howTo: (what) =>
    `Great choice! Send me ${what} 👇\n\n` +
    "📱 *iPhone:* open the chat → tap the name at the top → Export Chat → Without Media → choose WhatsApp → Wrapped 🎁 → Send\n\n" +
    "🤖 *Android:* open the chat → ⋮ (top right) → More → Export chat → Without media → choose WhatsApp → Wrapped 🎁 → Send\n\n" +
    SAFETY,
  gotIt: (a, b, n, year) => `Got it! 🎁 ${num(n)} messages between ${a} & ${b} in ${year}.\n\nWho are ${a} & ${b} to each other? Tap below 👇`,
  pickRelation: "Tap *Choose* below and pick one 🙂",
  relationRows: RELATIONSHIPS.map((r, n) => ({ id: `rel:${n + 1}`, title: r.option })),
  whoIs: (role) => `Which one is the ${role}? Tap below 👇`,
  whoButtons: (a, b) => [a, b].map((name, n) => ({ id: `par:${n + 1}`, title: [...name].slice(0, 20).join("") })),
  style: "Lovely 💛 How should I wrap it?\n\n💌 *Postcards*: sweet\n🕵🏾‍♀️ *Evidence*: cheeky\n\nTap one 👇 Then give me about a minute ⏳",
  styleButtons: [
    { id: "1", title: "💌 Postcards" },
    { id: "2", title: "🕵🏾‍♀️ Evidence" },
  ],
  done: () => `That's your year, wrapped 🎁 Post them on your Status 💚\n\n🗑️ Your chat was deleted by ${lagosTime()} (Lagos time). Nothing was saved, and these slides leave WhatsApp's servers within the hour.`,
  queue: (ahead) => `⏳ Lots of people are wrapping right now! You're number ${ahead + 1} in line. Your slides will come as soon as it's your turn.`,
  limit: () => {
    const next = new Date(); next.setUTCMonth(next.getUTCMonth() + 1, 1);
    return `This month's free wraps are finished 🥲 WhatsApp only gives me a limited number of free messages each month.\n\nCome back from *1 ${next.toLocaleString("en-GB", { month: "long", timeZone: "UTC" })}* and I'll wrap your chat 🎁`;
  },
  pick: "Tap 💌 Postcards or 🕵🏾‍♀️ Evidence 👇",
  wrongFile: "Hmm, that doesn't look like a WhatsApp chat 🤔\n\n📱 iPhone: tap the name at the top → Export Chat → Without Media\n🤖 Android: ⋮ → More → Export chat → Without media\n\nThen share it here.",
  tooSmall: "That chat is a bit too short to wrap 😅 Try one with at least 50 messages.",
  groupGot: (name, members, n, year) => `Got it! 🎁 ${num(n)} messages from ${members} people in "${name}" in ${year}.\n\nWhat kind of group is it? Tap below 👇`,
  pickGroupType: "Tap *Choose* below and pick one 🙂",
  groupRows: GROUP_TYPES.map((t, n) => ({ id: `grp:${n + 1}`, title: t.option })),
  top3Start: "🏆 Your Top 3!\n\nSend me your chats with your 3 favourite people, one after the other (one-to-one chats, not groups).\n\nSame steps as always:\n📱 iPhone: tap the name at the top → Export Chat → Without Media\n🤖 Android: ⋮ → More → Export chat → Without media\n\n" + SAFETY,
  top3Got: (n) => `Got chat ${n} of 3 ✅` + (n === 1 ? "\n\nSend the next one 👀" : n === 2 ? "\n\nSend the 3rd one, or reply DONE to wrap with 2." : ""),
  top3NeedMore: "Send me at least 2 chats first, then reply DONE 🙂",
  top3NoGroups: "For Top 3, send one-to-one chats only, not groups 🙂",
  top3NotYours: "Hmm, I couldn't find one person who is in all these chats 🤔 Make sure they're all YOUR chats, then text top 3 to start again.",
  deleted: "Done ✅ I've forgotten everything about your chat.",
  oops: "Sorry, something went wrong on my side 😓 Please try again in a minute.",
};

// After the questions about the relationship: ask which style
function nextQuestion(from, w) {
  w.step = "style";
  return phone.sendButtons(from, say.style, say.styleButtons);
}

// Groups and Top 3: ask Postcards or Evidence next
function askStyle(from, job) {
  waiting.set(from, { ...job, step: "style", at: Date.now() });
  return phone.sendButtons(from, say.style, say.styleButtons);
}

// ONE wrap is drawn at a time for everyone (the free server has little memory). Others wait their turn.
let wrapLine = Promise.resolve();
let wrapsInLine = 0; // being drawn + waiting
const cancelledAt = new Map(); // phone number → when they texted "delete" (stops a wrap that's waiting or being drawn)

// Write the words, draw the slides, send them in order, then delete them
async function sendWrap(from, writeWords, data, themeName, messageId) {
  const startedAt = Date.now();
  const stopped = () => (cancelledAt.get(from) || 0) >= startedAt;
  // No "wrapping…" message (every message counts against the free 1,000 a month): show "typing…" instead, every 20s
  const typing = setInterval(() => phone.showTyping(messageId), 20000);
  phone.showTyping(messageId);
  const ahead = wrapsInLine++;
  if (ahead > 0) await phone.sendText(from, say.queue(ahead)).catch(() => {});
  const myTurn = wrapLine;
  let done;
  wrapLine = new Promise((r) => (done = r)); // the next person waits for this
  const folder = `out/bot/${Date.now()}-${Math.random().toString(36).slice(2)}`;
  try {
    await myTurn;
    if (stopped()) return console.log("🛑 Wrap cancelled (they texted delete)");
    const { copy, source } = await writeWords(); // the words (AI, or built-in if AI is off)
    console.log(`🎨 Making ${themeName} pictures… words: ${source}`);
    const pictures = await makePictures(data, themeName, folder, copy);
    if (stopped()) return console.log("🛑 Wrap cancelled (they texted delete)");
    const uploaded = await inBatches(pictures, 4, (picture) => phone.uploadImage(picture)); // 4 uploads at a time
    rmSync(folder, { recursive: true, force: true }); // uploaded, so delete our copies now
    done(); // the slides are made: let the next person's wrap start while we send these
    clearInterval(typing);
    // Send them in order. The "done" words ride on the last slide as its caption (saves a message)
    for (const [n, id] of uploaded.entries()) {
      if (stopped()) break;
      await phone.sendImage(from, id, n === uploaded.length - 1 ? say.done() : undefined);
    }
    // After an hour (time to reach their phone), remove the slides from Meta's servers too
    setTimeout(() => uploaded.forEach((id) => phone.deleteMedia(id)), 60 * 60 * 1000);
    console.log(`✓ Sent ${pictures.length} pictures`);
  } finally {
    clearInterval(typing);
    rmSync(folder, { recursive: true, force: true }); // clean up even if something failed
    wrapsInLine--;
    done();
  }
}

// ---------- what we remember while a wrap is in progress ----------
// Only the NUMBERS (the wrap), never the chat text. Forgotten after 30 minutes.
const waiting = new Map(); // phone number → { wrap, at }
const forgetOld = () => {
  for (const [who, w] of waiting) if (Date.now() - w.at > 30 * 60 * 1000) waiting.delete(who);
  for (const [who, at] of cancelledAt) if (Date.now() - at > 60 * 60 * 1000) cancelledAt.delete(who);
};
setInterval(forgetOld, 60 * 1000); // check every minute, even when nobody is messaging

// Read the text out of a .txt or an iPhone .zip export
function readChatFile(path, filename = "") {
  if (/\.zip$/i.test(filename) || /\.zip$/i.test(path)) {
    return execFileSync("unzip", ["-p", path, "*.txt"], { maxBuffer: 200 * 1024 * 1024 }).toString("utf8");
  }
  return readFileSync(path, "utf8");
}

// ---------- the conversation ----------
// Meta gives 1,000 free messages a month (no card = sends fail after that). Stop starting wraps with ROOM to spare
// for the "limit reached" notes. A wrap is about 16 messages.
const FREE_MESSAGES = 1000;
const ROOM = 40;
const toldLimit = new Set();

// Meta sometimes delivers the same message twice (e.g. while the server wakes up). Only handle each one once.
const seen = new Set();

// One thing at a time per person: if someone sends 20 chats at once, they queue up behind each other
// instead of all drawing slides together and slowing the bot for everyone. More than 3 waiting = extras are ignored.
const lines = new Map(); // phone number → { last: the job at the back of their line, count: how many are waiting }
function inLine(from, job) {
  const line = lines.get(from) || { last: Promise.resolve(), count: 0 };
  if (line.count >= 3) { console.log("⏸️ Ignored a message: that person already has 3 waiting"); return Promise.resolve(); }
  line.count++;
  const run = line.last.catch(() => {}).then(job); // wait for their previous job (even if it failed), then do this one
  line.last = run;
  lines.set(from, line);
  return run.finally(() => { if (--line.count === 0 && lines.get(from) === line) lines.delete(from); });
}

async function handle(message) {
  const from = message.from;
  if (seen.has(message.id)) return;
  seen.add(message.id);
  if (seen.size > 1000) seen.delete(seen.values().next().value);

  // Monthly free limit: stop starting new wraps near 1,000 messages, and tell each person once (instead of going silent)
  if ((await phone.sentThisMonth()) >= FREE_MESSAGES - ROOM) {
    if (!toldLimit.has(from)) { toldLimit.add(from); await phone.sendText(from, say.limit()); }
    return;
  }
  toldLimit.clear(); // under the limit again (a new month): forget who we told
  console.log(`📩 New ${message.type} message`); // only the TYPE, never the content
  phone.logIncoming(message);
  forgetOld();

  // 1. They sent a chat file
  if (message.type === "document") {
    let file;
    try {
      file = await phone.getFile(message.document);
      const chat = parseChat(readChatFile(file.path, message.document.filename));
      if (chat.length === 0) return phone.sendText(from, say.wrongFile);
      // iPhone names the export "WhatsApp Chat - <name>.zip": a backup way to find a group's name
      const nameHint = (message.document.filename || "").match(/WhatsApp Chat (?:-|with) (.+?)\.(?:zip|txt)$/i)?.[1] || null;
      const wrap = computeStats(chat, nameHint);
      if (wrap.totals.messages < 50) return phone.sendText(from, say.tooSmall);

      // Collecting chats for Your Top 3
      const w = waiting.get(from);
      if (w?.step === "top3") {
        if (wrap.isGroup) return phone.sendText(from, say.top3NoGroups);
        w.wraps.push(wrap);
        w.at = Date.now();
        const top = buildTop3(w.wraps);
        if (!top) { waiting.delete(from); return phone.sendText(from, say.top3NotYours); }
        if (w.wraps.length < 3) return phone.sendText(from, say.top3Got(w.wraps.length));
        await phone.sendText(from, say.top3Got(3));
        return askStyle(from, { kind: "top3", data: top });
      }

      // A group chat
      if (wrap.isGroup) {
        waiting.set(from, { wrap, at: Date.now(), step: "grouptype" });
        return phone.sendList(from, say.groupGot(wrap.groupName || "your group", wrap.people.length, wrap.totals.messages, wrap.year), "Choose", say.groupRows);
      }

      waiting.set(from, { wrap, at: Date.now(), step: "relationship" });
      const [a, b] = wrap.people.map(displayName);
      return phone.sendList(from, say.gotIt(a, b, wrap.totals.messages, wrap.year), "Choose", say.relationRows);
    } catch (err) {
      console.log("❌ Could not read chat:", err.message);
      return phone.sendText(from, say.wrongFile);
    } finally {
      if (file?.temporary) rmSync(file.path, { force: true }); // delete the chat straight away
    }
  }

  // A tapped button counts as typing its id ("1", "2", "pair", "group", "top3")
  const tapped = message.interactive?.button_reply?.id || message.interactive?.list_reply?.id || "";
  const text = message.type === "text" ? message.text.body.trim().toLowerCase()
    : message.type === "interactive" ? tapped : "";
  const choice = text.replace(/^(rel|grp|par):/, ""); // "rel:3" → "3" (typing 3 still works too)


  // 2b. Your Top 3
  if (text === "top 3" || text === "top3" || text === "top three") {
    waiting.set(from, { step: "top3", wraps: [], at: Date.now() });
    return phone.sendText(from, say.top3Start);
  }
  if (waiting.get(from)?.step === "top3") {
    const w = waiting.get(from);
    if (text !== "done") return phone.sendText(from, w.wraps.length ? say.top3Got(w.wraps.length) : say.top3Start);
    if (w.wraps.length < 2) return phone.sendText(from, say.top3NeedMore);
    const top = buildTop3(w.wraps);
    if (!top) { waiting.delete(from); return phone.sendText(from, say.top3NotYours); }
    return askStyle(from, { kind: "top3", data: top });
  }

  // 2d. They tapped "One person" or "Group chat" on the welcome message
  if (!waiting.has(from) && text === "pair") return phone.sendText(from, say.howTo("your chat with that person"));
  if (!waiting.has(from) && text === "group") return phone.sendText(from, say.howTo("the group chat"));

  // 2c. Group chat: what kind of group?
  if (waiting.get(from)?.step === "grouptype") {
    const type = GROUP_TYPES[Number(choice) - 1];
    if (!type) return phone.sendList(from, say.pickGroupType, "Choose", say.groupRows);
    const { wrap } = waiting.get(from);
    wrap.groupType = type.id;
    return askStyle(from, { kind: "group", data: wrap });
  }

  // 3. They're telling us who the two people are
  if (waiting.get(from)?.step === "relationship") {
    const rel = RELATIONSHIPS[Number(choice) - 1];
    if (!rel) return phone.sendList(from, say.pickRelation, "Choose", say.relationRows);
    const w = waiting.get(from);
    w.wrap.relationship = rel.id;
    if (rel.askWho) {
      w.step = "parent";
      w.role = rel.askWho;
      const [a, b] = w.wrap.people.map(displayName);
      return phone.sendButtons(from, say.whoIs(rel.askWho), say.whoButtons(a, b));
    }
    return nextQuestion(from, w);
  }

  // 3b. Mum/dad: which person is the parent?
  if (waiting.get(from)?.step === "parent") {
    const w = waiting.get(from);
    const names = w.wrap.people.map(displayName);
    const parent = names[Number(choice) - 1];
    if (!parent) return phone.sendButtons(from, say.whoIs(w.role), say.whoButtons(...names));
    w.wrap.parent = parent;
    return nextQuestion(from, w);
  }

  // 4. They're choosing a style
  if (waiting.has(from)) {
    const themeName = text === "1" ? "postcards" : text === "2" ? "evidence" : null;
    if (!themeName) return phone.sendButtons(from, say.pick, say.styleButtons);

    const w = waiting.get(from);
    waiting.delete(from);
    if (w.kind === "group") return sendWrap(from, () => makeGroupCopy(w.data, themeName), w.data, `group-${themeName}`, message.id);
    if (w.kind === "top3") return sendWrap(from, () => makeTop3Copy(w.data, themeName), w.data, `top3-${themeName}`, message.id);
    return sendWrap(from, () => makeCopy(w.wrap, themeName), w.wrap, themeName, message.id);
  }

  // 5. Anything else: say hello and explain
  return phone.sendButtons(from, say.welcome, say.welcomeButtons);
}

// ---------- the front door ----------
createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);

  // Meta checks the door is really ours (only happens in real mode)
  if (req.method === "GET" && url.pathname === "/webhook") {
    const ok = url.searchParams.get("hub.mode") === "subscribe" && url.searchParams.get("hub.verify_token") === VERIFY_TOKEN;
    console.log(ok ? "✓ Meta verified the webhook" : "❌ Wrong verify token");
    res.writeHead(ok ? 200 : 403).end(ok ? url.searchParams.get("hub.challenge") : "");
    return;
  }

  // A message arrives: say "got it" straight away, then handle it
  if (req.method === "POST" && url.pathname === "/webhook") {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const rawBody = Buffer.concat(chunks); // the exact bytes Meta signed
    if (!fromMeta(req, rawBody)) {
      console.log("🚫 Refused a delivery that wasn't signed by Meta");
      res.writeHead(401).end();
      return;
    }
    res.writeHead(200).end();
    try {
      // Meta can bundle several messages (even from different people) into one delivery: read them all
      const body = JSON.parse(rawBody);
      const messages = (body.entry || []).flatMap((e) => (e.changes || []).flatMap((c) => c.value?.messages || []));
      for (const m of messages) {
        // "delete" jumps the queue: forget them now and stop any wrap of theirs that's waiting or being drawn
        if (m.type === "text" && m.text?.body?.trim().toLowerCase() === "delete") {
          if (seen.has(m.id)) continue;
          seen.add(m.id);
          waiting.delete(m.from);
          cancelledAt.set(m.from, Date.now());
          phone.sendText(m.from, say.deleted).catch(() => {});
          continue;
        }
        inLine(m.from, () => handle(m)).catch(async (err) => {
          console.log("❌ Something broke:", err.message);
          await phone.sendText(m.from, say.oops).catch(() => {});
        });
      }
    } catch {
      console.log("❌ Couldn't understand that delivery");
    }
    return;
  }

  // The privacy policy page (PRIVACY_URL on Render points here)
  if (req.method === "GET" && url.pathname === "/privacy") {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }).end(PRIVACY_PAGE);
    return;
  }

  // Anyone opening the address in a browser: show it's alive
  if (req.method === "GET" && url.pathname === "/") {
    res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" }).end("🎁 Wrapped bot is running");
    return;
  }

  res.writeHead(404).end();
}).listen(PORT, () => console.log(`🎁 Wrapped bot is listening on port ${PORT} (${phone.mode} mode)`));
