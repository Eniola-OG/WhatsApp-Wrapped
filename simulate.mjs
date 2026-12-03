// simulate.mjs — pretend to be someone's phone texting the bot (offline testing).
// Start the bot first:  OFFLINE=1 node bot.mjs
// Then, in another Terminal:
//   node simulate.mjs hi                                   (send a text)
//   node simulate.mjs file sample-chats/tolu-and-dami.txt  (send a chat file)
//   node simulate.mjs 2                                    (reply with a choice)
import { resolve, basename } from "node:path";

const [what, ...rest] = process.argv.slice(2);
if (!what) {
  console.log('Tell me what to send, e.g.  node simulate.mjs hi   or   node simulate.mjs file sample-chats/tolu-and-dami.txt');
  process.exit(1);
}

const PRETEND_PHONE = "2340000000000"; // a made-up phone number
const message = { from: PRETEND_PHONE, id: "test-" + Date.now(), timestamp: String(Math.floor(Date.now() / 1000)) };

if (what === "file") {
  const path = resolve(rest.join(" "));
  Object.assign(message, { type: "document", document: { id: path, filename: basename(path), mime_type: "text/plain" } });
} else {
  Object.assign(message, { type: "text", text: { body: [what, ...rest].join(" ") } });
}

// Wrap it exactly the way Meta does, then deliver it to the bot
const delivery = { object: "whatsapp_business_account", entry: [{ changes: [{ field: "messages", value: { messages: [message] } }] }] };
const res = await fetch(`http://localhost:${process.env.PORT || 3000}/webhook`, { method: "POST", body: JSON.stringify(delivery) })
  .catch(() => null);
console.log(res?.ok ? "📱 Sent! Watch out/chat.html" : "❌ The bot isn't running. Start it with:  OFFLINE=1 node bot.mjs");
