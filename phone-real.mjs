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

async function send(to, payload) {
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

// Step 2: send an uploaded picture (one at a time, so they arrive in order)
export async function sendImage(to, id) {
  await send(to, { type: "image", image: { id } });
}

// Download the chat file the user sent into a temporary file
export async function getFile(document) {
  const info = await fetch(`${GRAPH}/${document.id}`, { headers: auth }).then((r) => r.json());
  const res = await fetch(info.url, { headers: auth });
  if (!res.ok) throw new Error(`Download failed ${res.status}`);
  const path = join(tmpdir(), `wrapped-${randomUUID()}-${basename(document.filename || "chat")}`);
  writeFileSync(path, Buffer.from(await res.arrayBuffer()));
  return { path, temporary: true };
}
