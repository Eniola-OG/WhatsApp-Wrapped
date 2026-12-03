// bot.mjs — the bot's "front door". WhatsApp sends every new message here.
// Run:  node --env-file=.env bot.mjs
import { createServer } from "node:http";

const PORT = 3000;
const { WHATSAPP_TOKEN, PHONE_NUMBER_ID, VERIFY_TOKEN } = process.env;
const GRAPH = "https://graph.facebook.com/v23.0";

// Send a plain text WhatsApp message to someone
async function sendText(to, text) {
  const res = await fetch(`${GRAPH}/${PHONE_NUMBER_ID}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${WHATSAPP_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", to, type: "text", text: { body: text } }),
  });
  if (!res.ok) console.log("❌ Could not send:", res.status, await res.text());
  else console.log("✓ Replied");
}

// What the bot does when a message arrives
async function handle(message) {
  console.log(`📩 New ${message.type} message`); // only the TYPE, never the content
  if (message.type === "document") {
    await sendText(message.from, "Got your chat 🎁 Wrapping it now… (coming in the next step!)");
  } else {
    await sendText(message.from,
      "Hi! 👋 I'm Wrapped 🎁\n\nSend me a WhatsApp chat and I'll turn your year into Status slides.\n\n" +
      "On your chat: tap the name at the top → Export Chat → Without Media → share it here.");
  }
}

createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);

  // 1. Meta checks the door is really ours (happens once, when we click "Verify and save")
  if (req.method === "GET" && url.pathname === "/webhook") {
    const ok = url.searchParams.get("hub.mode") === "subscribe" && url.searchParams.get("hub.verify_token") === VERIFY_TOKEN;
    console.log(ok ? "✓ Meta verified the webhook" : "❌ Wrong verify token");
    res.writeHead(ok ? 200 : 403).end(ok ? url.searchParams.get("hub.challenge") : "");
    return;
  }

  // 2. A message arrives: say "got it" to Meta straight away, then handle it
  if (req.method === "POST" && url.pathname === "/webhook") {
    let body = "";
    for await (const chunk of req) body += chunk;
    res.writeHead(200).end();
    const messages = JSON.parse(body).entry?.[0]?.changes?.[0]?.value?.messages || [];
    for (const m of messages) await handle(m);
    return;
  }

  res.writeHead(404).end();
}).listen(PORT, () => console.log(`🎁 Wrapped bot is listening on port ${PORT}`));