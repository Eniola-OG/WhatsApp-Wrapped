// themes/top3.mjs — YOUR TOP 3 wraps, in either style (Evidence or Postcards).
// Here "wrap" is the Top 3 bundle from buildTop3() in copy-more.mjs.

import { esc, num, friendly } from "./shared.mjs";
import { top3Facts } from "../copy-more.mjs";


// Works with either style: give it the style's page maker (file), line and chip
export function build({ file: caseFile, line, chip }) {
const medals = ["🥇", "🥈", "🥉"];

function cover(top, i, copy) {
  const f = top3Facts(top).cover;
  return caseFile(i, copy.cover, {
    title: "YOUR FILE", note: `NO. ${top.year}`,
    body: `<p class="who" style="font-size:${top.you.length > 10 ? 120 : 160}px">${esc(top.you)}</p>
      ${line("Messages with your top people", `<b>${f.total}</b>`)}
      ${top.others.map((n, k) => line(`Suspect #${k + 1}`, `<b>?</b>`)).join("")}`,
    stamp: "OPEN",
  });
}

function podium(top, i, copy) {
  return caseFile(i, copy.podium, {
    title: "EXHIBIT A", note: "YOUR PEOPLE",
    body: `<div style="margin-top:30px">${top.chats.map((c, k) => line(`<span style="font-size:70px">${medals[k]}</span> ${esc(top.others[k])}`, `<b>${num(c.wrap.totals.messages)} msgs</b>`)).join("")}</div>`,
    stamp: "RANKED",
  });
}

function starter(top, i, copy) {
  const f = top3Facts(top).starter;
  return caseFile(i, copy.starter, {
    title: "EXHIBIT B", note: "TEXTS YOU FIRST", hero: `${f.pct}%`,
    body: `<p class="txt">of your chats with <span class="mk">${esc(f.top)}</span> started with them.</p>
      ${top.chats.map((c, k) => line(esc(top.others[k]), `<b>${Math.round((c.wrap.person[c.other].started / Math.max(c.wrap.totals.conversations, 1)) * 100)}%</b>`)).join("")}`,
    stamp: "NOTED",
  });
}

function replies(top, i, copy) {
  const f = top3Facts(top).replies;
  return caseFile(i, copy.replies, {
    title: "EXHIBIT C", note: "REPLY SPEED", hero: f.fastTime,
    body: `<p class="txt">is how fast <span class="mk">${esc(f.fast)}</span> usually replies to you.</p>
      ${top.chats.map((c, k) => line(esc(top.others[k]), `<b>${friendly(c.wrap.person[c.other].typicalReply)}</b>`)).join("")}`,
    stamp: "QUICK",
  });
}

function calls(top, i, copy) {
  const f = top3Facts(top).calls;
  return caseFile(i, copy.calls, {
    title: "EXHIBIT D", note: "CALL LOG", hero: `${f.hours}<small style="font-size:.4em"> HRS</small>`,
    body: `<p class="txt">on calls with <span class="mk">${esc(f.caller)}</span>.</p>
      ${top.chats.map((c, k) => line(esc(top.others[k]), `<b>${c.wrap.calls.hours} hrs</b>`)).join("")}`,
    stamp: "LOGGED",
  });
}

function you(top, i, copy) {
  const f = top3Facts(top).you;
  return caseFile(i, copy.you, {
    title: "EXHIBIT E", note: "ABOUT YOU",
    body: `<p style="font-size:200px;line-height:1.2;margin:20px 0 0">${f.emoji}</p><p class="txt">is your emoji of the year, used ${f.emojiCount} times.</p>
      ${line("You said hi first", `<b>${f.startedPct}%</b>`)}`,
    stamp: "YOU",
  });
}

function months(top, i, copy) {
  const totals = {};
  for (const c of top.chats) for (const [m, n] of Object.entries(c.wrap.time.perMonth)) if (m.endsWith(String(top.year))) totals[m] = (totals[m] || 0) + n;
  const most = Math.max(...Object.values(totals));
  const f = top3Facts(top).months;
  return caseFile(i, copy.months, {
    title: "EXHIBIT F", note: "YOUR YEAR",
    body: `<p class="txt" style="margin-top:30px">Loudest month: <span class="mk">${esc(f.busiestMonth)}</span>.</p>
      <div class="bars">${Object.entries(totals).sort((a, b) => Date.parse(`1 ${a[0]}`) - Date.parse(`1 ${b[0]}`)).map(([m, n]) => `<div><i class="${n === most ? "top" : ""}" style="height:${Math.max(Math.round((n / most) * 100), 2)}%"></i>${m.slice(0, 3)}</div>`).join("")}</div>`,
    stamp: "LOUD",
  });
}

function future(top, i, copy) {
  return caseFile(i, copy.future, {
    title: "VERDICT", note: `FOR ${top.year + 1}`,
    body: `<div style="margin-top:30px">${top.others.map((n, k) => line(`${medals[k]} ${esc(n)}`, chip("keeper"))).join("")}</div>`,
    stamp: "CASE CLOSED",
  });
}

return [cover, podium, starter, replies, calls, you, months, future];
}
