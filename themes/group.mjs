// themes/group.mjs — GROUP chat wraps, in either style (Evidence or Postcards).
// Each slide: (wrap, i, copy) → HTML. Words come from copy-more.mjs / ai.mjs.

import { esc, num, hourLabel, dayLabel, friendly, monthBars, rank, wordOfTheYear } from "./shared.mjs";
import { groupFacts } from "../copy-more.mjs";


// Works with either style: give it the style's page maker (file), line and chip
export function build({ file: caseFile, line, chip }) {
  // A little leaderboard: top few people with their numbers
  const board = (rows, unit, n = 4) => rows.slice(0, n).map((r, k) => line(`${k + 1}. ${esc(r.name)}`, `<b>${num(r.value)} ${unit}</b>`)).join("");

function cover(wrap, i, copy) {
  const f = groupFacts(wrap).cover;
  return caseFile(i, copy.cover, {
    title: "GROUP FILE", note: `NO. ${f.year}`,
    body: `<p class="who" style="font-size:${f.group.length > 14 ? 110 : 150}px">${esc(f.group)}</p>
      ${line("Members", `<b>${f.members}</b>`)}${line("Messages", `<b>${f.messages}</b>`)}${line("Days active", `<b>${num(wrap.range.daysTalked)}</b>`)}`,
    stamp: "OPEN",
  });
}

function chatty(wrap, i, copy) {
  const rows = rank(wrap, (c) => c.messages);
  return caseFile(i, copy.chatty, {
    title: "EXHIBIT A", note: "LOUDEST MEMBER", hero: `${groupFacts(wrap).chatty.pct}%`,
    body: `<p class="txt">of all messages came from <span class="mk">${esc(rows[0].name)}</span>.</p>${board(rows, "msgs", 3)}`,
    stamp: "LOUD",
  });
}

function quiet(wrap, i, copy) {
  const f = groupFacts(wrap).quiet;
  return caseFile(i, copy.quiet, {
    title: "EXHIBIT B", note: "THE OBSERVER", hero: f.quietCount,
    body: `<p class="txt">messages from <span class="mk">${esc(f.quiet)}</span> all year. Every word counted.</p>`,
    stamp: "NOTED",
  });
}

function starter(wrap, i, copy) {
  const rows = rank(wrap, (c) => c.started);
  return caseFile(i, copy.starter, {
    title: "EXHIBIT C", note: "WHO STARTS IT", hero: `${groupFacts(wrap).starter.pct}%`,
    body: `<p class="txt">of conversations were started by <span class="mk">${esc(rows[0].name)}</span>.</p>${board(rows, "", 3)}`,
    stamp: "FIRST",
  });
}

function owl(wrap, i, copy) {
  const rows = rank(wrap, (c) => c.nightMessages);
  const f = groupFacts(wrap).owl;
  return caseFile(i, copy.owl, {
    title: "EXHIBIT D", note: "12–5AM", hero: f.owlCount,
    body: `<p class="txt">messages after midnight${f.noOwl ? "." : ` from <span class="mk">${esc(f.owl)}</span>.`}</p>${f.noOwl ? "" : board(rows.filter((r) => r.value), "", 3)}`,
    stamp: f.noOwl ? "ASLEEP" : "AWAKE",
  });
}

function media(wrap, i, copy) {
  const top = (get) => rank(wrap, get)[0];
  const s = top((c) => c.stickers), v = top((c) => c.voiceNotes), p = top((c) => c.photos);
  const row = (label, r, unit) => line(label, r.value ? chip(`${r.name} · ${num(r.value)}`) : `<b>nobody</b>`);
  return caseFile(i, copy.media, {
    title: "EXHIBIT E", note: "MEDIA DEPT.",
    body: `<div style="margin-top:40px">${row("Sticker champion", s)}${row("Voice note champion", v)}${row("Photo champion", p)}</div>`,
    stamp: "FILED",
  });
}

function secrets(wrap, i, copy) {
  const e = wrap.evidence;
  return caseFile(i, copy.secrets, {
    title: "EXHIBIT F", note: "TAMPERED EVIDENCE", hero: num(e.deleted + e.edited),
    body: `<p class="txt">messages <span class="mk">deleted or edited</span>.</p>${line(`Deleted (${num(e.deleted)})`, e.deleted ? chip(rank(wrap, (c) => c.deleted)[0].name) : "<b>none</b>")}${line(`Edited (${num(e.edited)})`, e.edited ? chip(rank(wrap, (c) => c.edited)[0].name) : "<b>none</b>")}`,
    stamp: "REDACTED",
  });
}

function busiest(wrap, i, copy) {
  const t = wrap.time;
  return caseFile(i, copy.busiest, {
    title: "EXHIBIT G", note: "TIMELINE", hero: num(t.busiestDayCount),
    body: `<p class="txt">messages on <span class="mk">${dayLabel(t.busiestDay)}</span>, the loudest day.</p>
      <div class="bars">${monthBars(wrap).map(([m, , pct]) => `<div><i class="${pct === 100 ? "top" : ""}" style="height:${Math.max(pct, 2)}%"></i>${m}</div>`).join("")}</div>`,
    stamp: "LOUD",
  });
}

function words(wrap, i, copy) {
  const w = wordOfTheYear(wrap);
  const f = groupFacts(wrap).words;
  return caseFile(i, copy.words, {
    title: "EXHIBIT H", note: "QUOTED", hero: w ? `×${num(w.count)}` : "",
    body: `<p class="txt">${w ? `times the group typed <span class="mk">“${esc(w.word)}”</span>.` : ""}</p>${line("Group emoji", `<b>${f.emoji}</b>`)}`,
    stamp: "QUOTED",
  });
}

function fast(wrap, i, copy) {
  const rows = rank(wrap, (c) => -c.typicalReply, 20);
  const shown = rows.slice(0, 3).map((r, k) => line(`${k + 1}. ${esc(r.name)}`, `<b>${friendly(-r.value)}</b>`)).join("");
  return caseFile(i, copy.fast, {
    title: "EXHIBIT I", note: "REPLY SPEED", hero: rows[0] ? friendly(-rows[0].value) : "",
    body: `<p class="txt">is how fast <span class="mk">${esc(rows[0]?.name || "")}</span> usually replies.</p>${shown}`,
    stamp: "QUICK",
  });
}

function awards(wrap, i, copy) {
  const top = (get, min) => rank(wrap, get, min)[0];
  const list = [
    ["Chief talker", top((c) => c.messages)],
    ["Night owl", top((c) => c.nightMessages)],
    ["Sticker champion", top((c) => c.stickers)],
    ["Voice note champion", top((c) => c.voiceNotes)],
    ["Says \"love you\" most", top((c) => c.phrases.loveYou)],
    ["Says sorry most", top((c) => c.phrases.sorry)],
  ].filter(([, r]) => r && r.value > 0).slice(0, 4);
  return caseFile(i, copy.awards, {
    title: "VERDICT", note: `AWARDS ${wrap.range.to.getFullYear()}`,
    body: `<div style="margin-top:30px">${list.map(([label, r]) => line(label, chip(r.name))).join("")}</div>`,
    stamp: "CASE CLOSED",
  });
}

return [cover, chatty, quiet, starter, owl, media, secrets, busiest, words, fast, awards];
}
