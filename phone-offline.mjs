// phone-offline.mjs — a PRETEND WhatsApp, so we can test the bot without messaging anyone.
// Instead of sending real messages, it writes them into a chat page: out/chat.html
// Open that page in your browser to watch the conversation (it refreshes itself).
import { writeFileSync, mkdirSync, copyFileSync, existsSync } from "node:fs";
import { basename } from "node:path";
import { esc } from "./themes/shared.mjs";

const OUTBOX = "out/outbox";
const thread = []; // the conversation so far, oldest first
let pictureCount = 0;

export const mode = "offline";

function save() {
  mkdirSync(OUTBOX, { recursive: true });
  const bubbles = thread.map((m) => {
    const side = m.fromBot ? "bot" : "me";
    const body = m.image ? `<img src="outbox/${m.image}">` : esc(m.text).replaceAll("\n", "<br>");
    return `<div class="b ${side}">${body}<small>${m.time}</small></div>`;
  }).join("\n");
  writeFileSync("out/chat.html", `<!DOCTYPE html><html><head><meta charset="utf-8">
<meta http-equiv="refresh" content="2"><title>Wrapped 🎁 (offline test)</title>
<style>
  body { margin: 0; background: #efeae2; font: 15px/1.35 -apple-system, sans-serif; }
  header { position: sticky; top: 0; background: #075e54; color: #fff; padding: 14px 18px; font-weight: 700; }
  header small { display: block; font-weight: 400; opacity: .8; }
  main { max-width: 520px; margin: 0 auto; padding: 16px; display: flex; flex-direction: column; gap: 8px; }
  .b { max-width: 78%; padding: 8px 10px 6px; border-radius: 10px; box-shadow: 0 1px 1px #0002; }
  .b small { display: block; text-align: right; font-size: 11px; color: #667; margin-top: 3px; }
  .bot { background: #fff; align-self: flex-start; }
  .me { background: #d9fdd3; align-self: flex-end; }
  .b img { width: 220px; border-radius: 6px; display: block; }
</style></head><body>
<header>Wrapped 🎁<small>offline test — nothing here is sent to WhatsApp</small></header>
<main>${bubbles}</main>
<script>scrollTo(0, document.body.scrollHeight)</script>
</body></html>`);
}

const now = () => new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

// The user's side: show what they sent
export function logIncoming(message) {
  const text = message.type === "text" ? message.text.body : message.type === "interactive" ? `👆 ${(message.interactive.button_reply || message.interactive.list_reply).title}` : `📄 ${message.document?.filename || message.type}`;
  thread.push({ fromBot: false, text, time: now() });
  save();
}

// The bot's side: "send" a text
export async function sendText(to, text) {
  sent++;
  thread.push({ fromBot: true, text, time: now() });
  save();
}

// Pretend list message: shown as numbered [choices]
export async function sendList(to, text, button, rows) {
  return sendText(to, text + "\n\n" + rows.map((r) => `[ ${r.title} ]`).join("\n"));
}
export async function deleteMedia() {}

// Pretend counter + typing (offline): count what we "send"
let sent = 0;
export async function sentThisMonth() { return sent + Number(process.env.PRETEND_SENT || 0); }
export async function showTyping() {}

// The bot's side: "send" a message with tap buttons (shown as [button] lines)
export async function sendButtons(to, text, buttons) {
  return sendText(to, text + "\n\n" + buttons.map((b) => `[ ${b.title} ]`).join("  "));
}

// The bot's side: "send" a picture (we copy it so it stays visible in the chat page)
export async function uploadImage(file) {
  mkdirSync(OUTBOX, { recursive: true });
  pictureCount++;
  const name = `${pictureCount}-${basename(file)}`;
  copyFileSync(file, `${OUTBOX}/${name}`);
  return name;
}

export async function sendImage(to, name, caption) {
  sent++;
  thread.push({ fromBot: true, image: name, time: now() });
  if (caption) thread.push({ fromBot: true, text: `(caption) ${caption}`, time: now() });
  save();
}

// Get the chat file the user sent. Offline, the "id" is simply the file's path on your laptop.
export async function getFile(document) {
  if (!existsSync(document.id)) throw new Error("file not found: " + document.id);
  return { path: document.id, temporary: false };
}
