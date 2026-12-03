// themes/evidence.mjs — the 🕵🏾‍♀️ Evidence theme (cheeky, exposing)
// Every slide is a case-file page: headline → big number → the facts → a fortune in one of three voices.
// Slide functions get (wrap, i, copy): the numbers, the slide number, and the words from copy.mjs / ai.mjs.

import { esc, displayName, num, hourLabel, dayLabel, versus, wordOfTheYear, topEmoji, monthBars, friendly, shareLine, heroSize } from "./shared.mjs";
import { VOICES, factsFor, predictions } from "../copy.mjs";

export const name = "Evidence";

// Background colour rotates teal → cocoa → apricot, slide by slide
const grounds = ["", "cocoa", "apricot"];

// ---------- the look ----------
export const css = `
  .ev { width: 1080px; height: 1920px; position: relative; overflow: hidden;
        --g:#1f8a8a; --sh:#125f60; --st:#e0563b; --hl:#c8ff2e; --tg:#fffdf7;
        background: var(--g); color: #1b1311; font-family: "IBM Plex Mono", monospace; }
  .ev.cocoa { --g:#3a2218; --sh:#1c0f09; --st:#1f8a8a; }
  .ev.apricot { --g:#ffa55c; --sh:#cf6f2f; --st:#1f8a8a; --tg:#1b1311; }
  .ev .paper { position: absolute; left: 60px; right: 60px; top: 96px; bottom: 170px; background: #fffdf7;
               padding: 56px 56px 50px; transform: rotate(-1deg); display: flex; flex-direction: column;
               box-shadow: 17px 17px 0 var(--sh); }
  .ev .hd { display: flex; align-items: baseline; gap: 24px; border-bottom: 8px solid #1b1311; padding-bottom: 14px; }
  .ev .hd b { font: 400 84px/1 Anton, sans-serif; letter-spacing: .02em; }
  .ev .hd small { font: 700 34px "IBM Plex Mono", monospace; }
  .ev .hl { font: 400 104px/1.02 Anton, sans-serif; margin: 40px 0 0; letter-spacing: .005em; }
  .ev .mk { background: linear-gradient(transparent 18%, var(--hl) 18%, var(--hl) 88%, transparent 88%); padding: 0 9px; }
  .ev .huge { font: 400 260px/.9 Anton, sans-serif; margin: 34px 0 6px; white-space: nowrap; }
  .ev .txt { margin: 0 0 26px; font-size: 52px; line-height: 1.3; font-weight: 500; }
  .ev .leg { border-bottom: 4px dashed #1b1311; padding: 30px 0; font-size: 48px; line-height: 1.25; font-weight: 500;
             display: flex; justify-content: space-between; align-items: center; gap: 22px; }
  .ev .leg b { font-weight: 700; white-space: nowrap; }
  .ev .chip { font: 400 58px Anton, sans-serif; padding: 4px 24px; white-space: nowrap; letter-spacing: .03em; }
  .ev .g { background: #1b1311; color: #fffdf7; }
  .ev .ng { border: 4px solid #1b1311; }
  .ev .fortune { margin-top: auto; border: 6px solid #1b1311; background: var(--hl); padding: 32px 38px 38px; box-shadow: 10px 10px 0 #1b1311; }
  .ev .fortune small { display: block; font: 700 38px "IBM Plex Mono", monospace; text-transform: uppercase; letter-spacing: .04em; margin-bottom: 10px; }
  .ev .fortune p { margin: 0; font: 600 56px/1.24 Archivo, sans-serif; }
  .ev .bars { display: flex; align-items: flex-end; gap: 10px; height: 380px; margin: 34px 0 20px; }
  .ev .bars div { flex: 1; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; height: 100%; font-size: 24px; font-weight: 700; gap: 8px; }
  .ev .bars i { display: block; width: 100%; background: #1b1311; }
  .ev .bars i.top { background: var(--hl); outline: 4px solid #1b1311; }
  .ev .who { font: 400 170px/.95 Anton, sans-serif; margin: 40px 0 10px; }
  .ev .box { display: inline-flex; gap: 17px; font-size: 46px; white-space: nowrap; }
  .ev .box span::before { content: ""; display: inline-block; width: 36px; height: 36px; border: 4px solid #1b1311; margin-right: 9px; vertical-align: -4px; }
  .ev .stamp { position: absolute; right: 44px; top: 58px; font: 400 80px Anton, sans-serif; color: var(--st); border: 9px solid var(--st);
               padding: 0 26px; border-radius: 17px; transform: rotate(9deg); background: #fffdf7e6; }
  .pal-1 .ev { --g:#5b3a8c; --sh:#3a2260; --hl:#ffe14d; } .pal-1 .ev.cocoa { --g:#14365e; --sh:#0a1f38; --st:#e0563b; } .pal-1 .ev.apricot { --g:#ff8fb1; --sh:#c95a7d; }
  .pal-2 .ev { --g:#2f6b3a; --sh:#1b4223; --hl:#ffb3d1; } .pal-2 .ev.cocoa { --g:#7a1f2b; --sh:#4a0f18; --st:#2f6b3a; } .pal-2 .ev.apricot { --g:#f2c14e; --sh:#b88a1c; }
  .look-1 .ev .paper { transform: rotate(1deg); }
  .look-1 .ev .stamp { transform: rotate(-9deg); }
  .look-1 .ev .fortune { transform: rotate(-1deg); }
  .look-2 .ev .paper { transform: none; outline: 8px solid #1b1311; outline-offset: -26px; }
  .look-2 .ev .hd { justify-content: center; }
  .look-2 .ev .stamp { transform: rotate(-8deg); }
  .look-2 .ev .fortune { box-shadow: -10px 10px 0 #1b1311; }
  .ev .tag { position: absolute; left: 0; right: 0; bottom: 62px; text-align: center; font: 700 40px "IBM Plex Mono", monospace; color: var(--tg); }
`;

// A case-file page: colour + paper + header + headline + big number + facts + fortune + stamp
export function caseFile(i, words, { title, note, hero, body, stamp }) {
  return `
  <section class="ev ${grounds[i % grounds.length]}">
    <div class="paper">
      <div class="hd"><b>${/^EXHIBIT/.test(title) ? `EXHIBIT ${String.fromCharCode(64 + i)}` : title}</b><small>${note}</small></div>
      <h2 class="hl" style="font-size:${words.title.length > 40 ? 74 : words.title.length > 26 ? 86 : 104}px">${esc(words.title)}</h2>
      ${hero ? `<p class="huge" style="font-size:${heroSize(hero, [340, 280, 220, 170])}px">${hero}</p>` : ""}
      ${body}
      <div class="fortune"><small>${VOICES[words.voice]}</small><p>${esc(words.fortune)}</p></div>
    </div>
    <span class="stamp">${stamp}</span>
    <span class="tag">${esc(shareLine)}</span>
  </section>`;
}

export const line = (label, right) => `<div class="leg"><span>${label}</span>${right}</div>`;
export const chip = (text, solid = true) => `<span class="chip ${solid ? "g" : "ng"}">${esc(text).toUpperCase()}</span>`;

// ---------- 1. cover ----------
function cover(wrap, i, copy) {
  const [a, b] = wrap.people.map(displayName);
  const year = wrap.range.to.getFullYear();
  const ticks = `<span class="box"><span>${esc(a[0])}</span><span>${esc(b[0])}</span></span>`;
  return caseFile(i, copy.cover, {
    title: "CASE FILE", note: `NO. ${year}`,
    body: `<p class="who">${esc(a)} <span class="mk">×</span> ${esc(b)}</p>
      <p class="txt">${num(wrap.totals.messages)} messages. ${num(wrap.range.daysTalked)} days. Make your guesses:</p>
      ${line("Who texts more?", ticks)}
      ${line("Who ignores calls?", ticks)}
      ${line("Who says sorry first?", ticks)}`,
    stamp: "OPEN",
  });
}

// ---------- 2. the very first message ----------
function first(wrap, i, copy) {
  const f = factsFor(wrap).first;
  return caseFile(i, copy.first, {
    title: "EXHIBIT A", note: "THE FIRST TEXT",
    hero: esc(f.time),
    body: `<p class="txt">The first message of ${wrap.year} came from <span class="mk">${esc(f.who)}</span> on ${esc(f.when)}.</p>
      ${line("Made the first move", chip(f.who))}
      ${line("Replied ever since", chip(f.other, false))}`,
    stamp: "DAY ONE",
  });
}

// ---------- 3. who texts more ----------
function texts(wrap, i, copy) {
  const v = versus(wrap, (c) => c.messages);
  const pct = Math.round((v.topValue / wrap.totals.messages) * 100);
  return caseFile(i, copy.texts, {
    title: "EXHIBIT B", note: "MESSAGES",
    hero: `${pct}%`,
    body: `<p class="txt">of all ${num(wrap.totals.messages)} messages came from <span class="mk">${esc(v.top)}</span>.</p>
      ${line(`${esc(v.top)} sent`, `<b>${num(v.topValue)}</b>`)}
      ${line(`${esc(v.other)} sent`, `<b>${num(v.otherValue)}</b>`)}`,
    stamp: v.tie ? "DRAW" : "GUILTY",
  });
}

// ---------- 4. who starts it ----------
function starter(wrap, i, copy) {
  const s = versus(wrap, (c) => c.started);
  const e = versus(wrap, (c) => c.ended);
  const pct = Math.round((s.topValue / wrap.totals.conversations) * 100);
  return caseFile(i, copy.starter, {
    title: "EXHIBIT C", note: "WHO TEXTS FIRST",
    hero: `${pct}%`,
    body: `<p class="txt">${s.tie ? `of ${num(wrap.totals.conversations)} conversations each. <span class="mk">${esc(s.top)} and ${esc(s.other)}</span> split the hellos evenly.` : `of ${num(wrap.totals.conversations)} conversations were started by <span class="mk">${esc(s.top)}</span>.`}</p>
      ${s.tie ? line("Texts first", chip("both, equally")) : line("Always texts first", chip(s.top))}
      ${line("Gets the last word", chip(e.top))}`,
    stamp: s.tie ? "FAIR" : "NOTED",
  });
}

// ---------- 5. reply speed ----------
function replies(wrap, i, copy) {
  const fast = versus(wrap, (c) => -c.typicalReply);
  const slow = versus(wrap, (c) => c.longestOnRead);
  return caseFile(i, copy.replies, {
    title: "EXHIBIT D", note: "LEFT ON READ",
    hero: friendly(slow.topValue),
    body: `<p class="txt">The longest <span class="mk">${esc(slow.top)}</span> left ${esc(slow.other)} on read. Sleep hours don't count.</p>
      ${line(`${esc(fast.top)} usually replies in`, `<b>${friendly(-fast.topValue)}</b>`)}
      ${line(`${esc(fast.other)} usually replies in`, `<b>${friendly(-fast.otherValue)}</b>`)}`,
    stamp: "SEEN",
  });
}

// ---------- 6. calls ----------
function calls(wrap, i, copy) {
  const ig = versus(wrap, (c) => c.callsIgnored);
  const caller = versus(wrap, (c) => c.callsStarted);
  return caseFile(i, copy.calls, {
    title: "EXHIBIT E", note: "CALL LOG",
    hero: `${wrap.calls.hours}<small style="font-size:.4em"> HRS</small>`,
    body: `<p class="txt">on ${num(wrap.calls.total)} calls. Longest call: <span class="mk">${friendly(wrap.calls.longestCall)}</span>.</p>
      ${line("Calls the most", chip(caller.top))}
      ${line(`Calls ${esc(ig.top)} let ring`, `<b>${num(ig.topValue)}</b>`)}`,
    stamp: ig.topValue === 0 ? "CLEARED" : "GUILTY",
  });
}

// ---------- 7. secrets ----------
function secrets(wrap, i, copy) {
  const e = wrap.evidence;
  const del = versus(wrap, (c) => c.deleted);
  const ed = versus(wrap, (c) => c.edited);
  return caseFile(i, copy.secrets, {
    title: "EXHIBIT F", note: "TAMPERED EVIDENCE",
    hero: num(e.deleted + e.edited),
    body: `<p class="txt">messages <span class="mk">deleted or edited</span>. We saw that.</p>
      ${line(`Deleted the most (${num(e.deleted)})`, chip(del.top))}
      ${line(`Edited the most (${num(e.edited)})`, chip(ed.top))}`,
    stamp: "REDACTED",
  });
}

// ---------- 8. busiest ----------
function busiest(wrap, i, copy) {
  const t = wrap.time;
  const owl = versus(wrap, (c) => c.nightMessages);
  return caseFile(i, copy.busiest, {
    title: "EXHIBIT G", note: "TIMELINE",
    hero: num(t.busiestDayCount),
    body: `<p class="txt">messages on <span class="mk">${dayLabel(t.busiestDay)}</span>, your loudest day.</p>
      ${line("Busiest hour", `<b>${hourLabel(t.busiestHour)}</b>`)}
      ${owl.topValue ? line("Night owl (12–5am)", chip(owl.top)) : line("Favourite day", `<b>${esc(t.busiestWeekday)}</b>`)}`,
    stamp: "LOUD",
  });
}

// ---------- 9. emojis & words ----------
function words(wrap, i, copy) {
  const w = wordOfTheYear(wrap);
  const rows = wrap.people.map((p) => {
    const e = topEmoji(wrap.person[p]);
    return line(`${esc(displayName(p))}'s emoji`, `<b>${e ? `${e.emoji} ×${num(e.count)}` : "none"}</b>`);
  }).join("");
  return caseFile(i, copy.words, {
    title: "EXHIBIT H", note: "QUOTED",
    hero: w ? `×${num(w.count)}` : "",
    body: `<p class="txt">${w ? `times somebody typed <span class="mk">“${esc(w.word)}”</span>.` : ""}</p>${rows}`,
    stamp: "QUOTED",
  });
}

// ---------- 10. love words ----------
function love(wrap, i, copy) {
  const lv = versus(wrap, (c) => c.phrases.loveYou);
  const sr = versus(wrap, (c) => c.phrases.sorry);
  const gm = versus(wrap, (c) => c.phrases.goodMorning);
  return caseFile(i, copy.love, {
    title: "EXHIBIT I", note: "SOFT EVIDENCE",
    hero: num(lv.topValue + lv.otherValue),
    body: `<p class="txt">times somebody typed <span class="mk">“love you”</span>.</p>
      ${line("Says sorry more", chip(sr.tie ? "tie" : sr.top))}
      ${line("Good morning texter", chip(gm.tie ? "tie" : gm.top))}`,
    stamp: "SOFT",
  });
}

// ---------- 11. streak & months ----------
function streak(wrap, i, copy) {
  const r = wrap.range;
  const bars = monthBars(wrap);
  return caseFile(i, copy.streak, {
    title: "EXHIBIT J", note: "ATTENDANCE",
    hero: `${num(r.longestStreak)}<small style="font-size:.4em"> DAYS</small>`,
    body: `<p class="txt">in a row, <span class="mk">no break</span>. Talked on ${num(r.daysTalked)} of ${num(r.totalDays)} days.</p>
      <div class="bars">${bars.map(([m, , pct]) => `<div><i class="${pct === 100 ? "top" : ""}" style="height:${Math.max(pct, 2)}%"></i>${m}</div>`).join("")}</div>`,
    stamp: "PRESENT",
  });
}

// ---------- 12. verdict ----------
function future(wrap, i, copy) {
  return caseFile(i, copy.future, {
    title: "VERDICT", note: `FOR ${wrap.range.to.getFullYear() + 1}`,
    body: `<div style="margin-top:30px">${predictions(wrap).map((p) => line(`${esc(p.text)}<br><small style="font-size:30px;opacity:.7">${esc(p.basis)}</small>`, chip(p.sure ? "certain" : "likely", p.sure))).join("")}</div>`,
    stamp: "CASE CLOSED",
  });
}

// The slides, in order (same order as SLIDE_VOICE in copy.mjs)
export const slides = [cover, first, texts, starter, replies, calls, secrets, busiest, words, love, streak, future];
