// bot.mjs — the Wrapped 🎁 bot. WhatsApp (real or pretend) sends every new message here.
// Run offline (pretend WhatsApp):  OFFLINE=1 node bot.mjs
// Run for real (Meta):             node --env-file=.env bot.mjs
import { createServer } from "node:http";
import { readFileSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { parseChat } from "./reader.mjs";
import { computeStats } from "./stats.mjs";
import { makePictures, inBatches } from "./pictures.mjs";
import { makeCopy } from "./ai.mjs";
import { RELATIONSHIPS } from "./copy.mjs";
import { displayName, num } from "./themes/shared.mjs";

const PORT = Number(process.env.PORT) || 3000;
const OFFLINE = process.env.OFFLINE === "1";
const phone = await import(OFFLINE ? "./phone-offline.mjs" : "./phone-real.mjs");
const { VERIFY_TOKEN } = process.env;

// ---------- the words the bot says (edit these freely!) ----------
const say = {
  welcome:
    "Hi! 👋 I'm Wrapped 🎁\n\nSend me a WhatsApp chat and I'll turn your year into Status slides.\n\n" +
    "How: open the chat → tap the name at the top → Export Chat → Without Media → share it here.",
  gotIt: (a, b, n, year) =>
    `Got it! 🎁 ${num(n)} messages between ${a} & ${b} in ${year}.\n\nWho are ${a} & ${b} to each other?\n` +
    RELATIONSHIPS.map((r, n) => `${n + 1}. ${r.option}`).join("\n") + "\n\nReply with a number.",
  pickRelation: `Reply with a number from 1 to ${RELATIONSHIPS.length} 🙂`,
  whoIs: (role, a, b) => `Which one is the ${role}?\n1. ${a}\n2. ${b}\n\nReply 1 or 2.`,
  style: "Lovely 💛 How should I wrap it?\n1️⃣ 💌 Postcards (sweet)\n2️⃣ 🕵🏾‍♀️ Evidence (cheeky)\n\nReply 1 or 2.",
  wrapping: "Wrapping your year… ⏳ this takes about a minute.",
  done: "That's your year, wrapped 🎁\n\nPost them on your Status 💚 Send me another chat anytime.\n\nYour chat has already been deleted.",
  pick: "Reply 1 for 💌 Postcards or 2 for 🕵🏾‍♀️ Evidence.",
  wrongFile: "Hmm, that doesn't look like a WhatsApp chat 🤔 Use Export Chat → Without Media, then share it here.",
  tooSmall: "That chat is a bit too short to wrap 😅 Try one with at least 50 messages.",
  group: "Group chats are coming soon 👀 For now, send me a chat between two people.",
  deleted: "Done ✅ I've forgotten everything about your chat.",
  oops: "Sorry, something went wrong on my side 😓 Please try again in a minute.",
};

// After the questions about the relationship: ask which style
function nextQuestion(from, w) {
  w.step = "style";
  return phone.sendText(from, say.style);
}

// ---------- what we remember while a wrap is in progress ----------
// Only the NUMBERS (the wrap), never the chat text. Forgotten after 30 minutes.
const waiting = new Map(); // phone number → { wrap, at }
const forgetOld = () => {
  for (const [who, w] of waiting) if (Date.now() - w.at > 30 * 60 * 1000) waiting.delete(who);
};

// Read the text out of a .txt or an iPhone .zip export
function readChatFile(path, filename = "") {
  if (/\.zip$/i.test(filename) || /\.zip$/i.test(path)) {
    return execFileSync("unzip", ["-p", path, "*.txt"], { maxBuffer: 200 * 1024 * 1024 }).toString("utf8");
  }
  return readFileSync(path, "utf8");
}

// ---------- the conversation ----------
async function handle(message) {
  const from = message.from;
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
      const wrap = computeStats(chat);
      if (wrap.people.length > 2) return phone.sendText(from, say.group);
      if (wrap.totals.messages < 50) return phone.sendText(from, say.tooSmall);
      waiting.set(from, { wrap, at: Date.now(), step: "relationship" });
      const [a, b] = wrap.people.map(displayName);
      return phone.sendText(from, say.gotIt(a, b, wrap.totals.messages, wrap.year));
    } catch (err) {
      console.log("❌ Could not read chat:", err.message);
      return phone.sendText(from, say.wrongFile);
    } finally {
      if (file?.temporary) rmSync(file.path, { force: true }); // delete the chat straight away
    }
  }

  const text = message.type === "text" ? message.text.body.trim().toLowerCase() : "";

  // 2. They asked us to forget them
  if (text === "delete") {
    waiting.delete(from);
    return phone.sendText(from, say.deleted);
  }

  // 3. They're telling us who the two people are
  if (waiting.get(from)?.step === "relationship") {
    const choice = RELATIONSHIPS[Number(text) - 1];
    if (!choice) return phone.sendText(from, say.pickRelation);
    const w = waiting.get(from);
    w.wrap.relationship = choice.id;
    if (choice.askWho) {
      w.step = "parent";
      w.role = choice.askWho;
      const [a, b] = w.wrap.people.map(displayName);
      return phone.sendText(from, say.whoIs(choice.askWho, a, b));
    }
    return nextQuestion(from, w);
  }

  // 3b. Mum/dad: which person is the parent?
  if (waiting.get(from)?.step === "parent") {
    const w = waiting.get(from);
    const names = w.wrap.people.map(displayName);
    const parent = names[Number(text) - 1];
    if (!parent) return phone.sendText(from, say.whoIs(w.role, ...names));
    w.wrap.parent = parent;
    return nextQuestion(from, w);
  }

  // 4. They're choosing a style
  if (waiting.has(from)) {
    const themeName = text === "1" ? "postcards" : text === "2" ? "evidence" : null;
    if (!themeName) return phone.sendText(from, say.pick);

    const { wrap } = waiting.get(from);
    waiting.delete(from);
    await phone.sendText(from, say.wrapping);
    const folder = `out/bot/${Date.now()}`;
    const { copy, source } = await makeCopy(wrap, themeName); // the words (AI, or built-in if AI is off)
    console.log(`🎨 Making ${themeName} pictures… words: ${source}`);
    const pictures = await makePictures(wrap, themeName, folder, copy);
    const uploaded = await inBatches(pictures, 4, (picture) => phone.uploadImage(picture)); // 4 uploads at a time
    for (const id of uploaded) await phone.sendImage(from, id); // then send them in order
    rmSync(folder, { recursive: true, force: true }); // pictures sent, delete them
    console.log(`✓ Sent ${pictures.length} pictures`);
    return phone.sendText(from, say.done);
  }

  // 5. Anything else: say hello and explain
  return phone.sendText(from, say.welcome);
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
    let body = "";
    for await (const chunk of req) body += chunk;
    res.writeHead(200).end();
    try {
      const messages = JSON.parse(body).entry?.[0]?.changes?.[0]?.value?.messages || [];
      for (const m of messages) {
        await handle(m).catch(async (err) => {
          console.log("❌ Something broke:", err.message);
          await phone.sendText(m.from, say.oops).catch(() => {});
        });
      }
    } catch {
      console.log("❌ Couldn't understand that delivery");
    }
    return;
  }

  res.writeHead(404).end();
}).listen(PORT, () => console.log(`🎁 Wrapped bot is listening on port ${PORT} (${phone.mode} mode)`));
