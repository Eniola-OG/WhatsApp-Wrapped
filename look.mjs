// look.mjs — run the whole engine on a chat and peek at the wrap data
import { readFileSync } from "node:fs";
import { parseChat } from "./reader.mjs";
import { computeStats, friendly } from "./stats.mjs";

const file = process.argv[2] || "private-chats/main-chat.txt";
const wrap = computeStats(parseChat(readFileSync(file, "utf8")));

console.log("People:", wrap.people.join(" & "));
console.log("From", wrap.range.from.toDateString(), "to", wrap.range.to.toDateString());
console.log("Messages:", wrap.totals.messages, "| Conversations:", wrap.totals.conversations);
console.log("Calls:", wrap.calls.total, "| Hours:", wrap.calls.hours, "| Longest call:", friendly(wrap.calls.longestCall));
console.log("Evidence:", wrap.evidence);
console.log("Busiest day:", wrap.time.busiestDay, `(${wrap.time.busiestDayCount})`, "| Streak:", wrap.range.longestStreak);

for (const p of wrap.people) {
  const c = wrap.person[p];
  console.log(`\n${p}: ${c.messages} msgs (${c.sharePct}%) · started ${c.startedPct}% · reply ${friendly(c.typicalReply)} · on read ${friendly(c.longestOnRead)} · ignored ${c.callsIgnored} calls`);
  console.log("  top emojis:", c.topEmojis.map(([e, n]) => `${e}${n}`).join(" "));
}