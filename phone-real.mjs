// phone-real.mjs — the REAL WhatsApp connection (Meta's Cloud API).
// Not used while we test offline. Same four functions as phone-offline.mjs.
import { readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, basename } from "node:path";
import { randomUUID } from "node:crypto";

const { WHATSAPP_TOKEN, PHONE_NUMBER_ID } = process.env;
const GRAPH = "https://graph.facebook.com/v23.0";
const auth = { Authorization: `Bearer ${WHATSAPP_TOKEN}` };

export const mode = "real";

export function logIncoming() {} // real WhatsApp shows the chat on the phone already

// How many messages we've sent since our last check with Meta (see sentThisMonth)
let sentSinceCheck = 0;

async function send(to, payload) {
  sentSinceCheck++;
  const res = await fetch(`${GRAPH}/${PHONE_NUMBER_ID}/messages`, {
    method: "POST",
    headers: { ...auth, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", to, ...payload }),
  });
  if (!res.ok) throw new Error(`WhatsApp said ${res.status}: ${await res.text()}`);
}

export async function sendText(to, text) {
  await send(to, { type: "text", text: { body: text } });
}

// A message with up to 3 tap buttons. buttons = [{ id, title }] (title: 20 characters max)
export async function sendButtons(to, text, buttons) {
  await send(to, {
    type: "interactive",
    interactive: { type: "button", body: { text }, action: { buttons: buttons.map((b) => ({ type: "reply", reply: b })) } },
  });
}

// A tap-a-list message (up to 10 choices, still ONE message). rows = [{ id, title }] (title: 24 characters max)
export async function sendList(to, text, button, rows) {
  await send(to, {
    type: "interactive",
    interactive: { type: "list", body: { text }, action: { button, sections: [{ title: "Choose one", rows }] } },
  });
}

// Remove a picture/file from Meta's servers (they'd otherwise keep it for up to 30 days)
export async function deleteMedia(id) {
  const res = await fetch(`${GRAPH}/${id}?phone_number_id=${PHONE_NUMBER_ID}`, { method: "DELETE", headers: auth }).catch(() => null);
  if (!res?.ok) console.log("⚠️ Couldn't remove a file from Meta (it expires by itself within 30 days)");
}

// Step 1: upload a picture to WhatsApp. Gives back its id. (Can do several at once.)
export async function uploadImage(file) {
  const form = new FormData();
  form.append("messaging_product", "whatsapp");
  form.append("type", "image/png");
  form.append("file", new Blob([readFileSync(file)], { type: "image/png" }), basename(file));
  const res = await fetch(`${GRAPH}/${PHONE_NUMBER_ID}/media`, { method: "POST", headers: auth, body: form });
  if (!res.ok) throw new Error(`Upload failed ${res.status}: ${await res.text()}`);
  const { id } = await res.json();
  return id;
}

// Step 2: send an uploaded picture (one at a time, so they arrive in order). caption = optional words under it
export async function sendImage(to, id, caption) {
  await send(to, { type: "image", image: caption ? { id, caption } : { id } });
}

// Show "typing…" in their chat while we work (free: it isn't a message). Lasts about 25 seconds.
export async function showTyping(messageId) {
  await fetch(`${GRAPH}/${PHONE_NUMBER_ID}/messages`, {
    method: "POST",
    headers: { ...auth, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", status: "read", message_id: messageId, typing_indicator: { type: "text" } }),
  }).catch(() => {});
}

// How many messages the bot has sent this month. Meta gives 1,000 free a month; after that, with no card, sends fail.
// Asks Meta (survives restarts), at most every 10 minutes, and adds what we've sent since.
const WABA_ID = process.env.WABA_ID || "1132080812776760";
let lastCheck = { at: 0, sent: 0 };
export async function sentThisMonth() {
  if (Date.now() - lastCheck.at > 10 * 60 * 1000) {
    const now = new Date();
    const start = Math.floor(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1) / 1000);
    const end = Math.floor(Date.now() / 1000);
    try {
      const url = `${GRAPH}/${WABA_ID}?fields=analytics.start(${start}).end(${end}).granularity(DAY)`;
      const data = await fetch(url, { headers: auth }).then((r) => r.json());
      const sent = (data.analytics?.data_points || []).reduce((sum, d) => sum + (d.sent || 0), 0);
      lastCheck = { at: Date.now(), sent };
      sentSinceCheck = 0;
    } catch {
      // Meta didn't answer: keep counting from what we knew
    }
  }
  return lastCheck.sent + sentSinceCheck;
}

// Download the chat file the user sent into a temporary file
export async function getFile(document) {
  const info = await fetch(`${GRAPH}/${document.id}`, { headers: auth }).then((r) => r.json());
  const res = await fetch(info.url, { headers: auth });
  if (!res.ok) throw new Error(`Download failed ${res.status}`);
  const path = join(tmpdir(), `wrapped-${randomUUID()}-${basename(document.filename || "chat")}`);
  writeFileSync(path, Buffer.from(await res.arrayBuffer()));
  deleteMedia(document.id); // we have our copy: ask Meta to drop theirs too
  return { path, temporary: true };
}
