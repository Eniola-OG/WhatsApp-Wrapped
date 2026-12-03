// themes/evidence.mjs — the 🕵🏾‍♀️ Evidence theme (cheeky, exposing)
// Same slides as Postcards, told as a case file. Same rules: wrap in → HTML out.

import { esc, displayName, num, hourLabel, dayLabel, versus, wordOfTheYear, topEmoji, predictions, monthBars, friendly } from "./shared.mjs";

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
  .ev .paper { position: absolute; left: 76px; right: 76px; top: 108px; bottom: 162px; background: #fffdf7;
               padding: 65px 60px 54px; transform: rotate(-1deg); display: flex; flex-direction: column;
               box-shadow: 17px 17px 0 var(--sh); }
  .ev .hd { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 8px solid #1b1311; padding-bottom: 17px; }
  .ev .hd b { font: 400 91px/1 Anton, sans-serif; letter-spacing: .02em; }
  .ev .hd small { font: 700 35px "IBM Plex Mono", monospace; text-align: right; line-height: 1.25; }
  .ev .who { font: 400 140px/.95 Anton, sans-serif; margin: 54px 0 22px; letter-spacing: .01em; }
  .ev .mk { background: linear-gradient(transparent 18%, var(--hl) 18%, var(--hl) 88%, transparent 88%); padding: 0 9px; }
  .ev .leg { border-bottom: 4px dashed #1b1311; padding: 28px 0; font-size: 45px; line-height: 1.3;
             display: flex; justify-content: space-between; align-items: center; gap: 22px; }
  .ev .box { display: inline-flex; gap: 17px; font-size: 39px; white-space: nowrap; }
  .ev .box span::before { content: ""; display: inline-block; width: 35px; height: 35px; border: 4px solid #1b1311; margin-right: 9px; vertical-align: -4px; }
  .ev .chip { font: 400 48px Anton, sans-serif; padding: 4px 22px; white-space: nowrap; letter-spacing: .03em; }
  .ev .g { background: #1b1311; color: #fffdf7; }
  .ev .ng { border: 4px solid #1b1311; }
  .ev .huge { font: 400 340px/.85 Anton, sans-serif; margin: 50px 0 10px; }
  .ev .huge.mid { font-size: 230px; }
  .ev .txt { margin: 0 0 32px; font-size: 48px; line-height: 1.35; }
  .ev .barcode { height: 86px; margin-top: auto; background: repeating-linear-gradient(90deg,#1b1311 0 5px,transparent 5px 13px,#1b1311 13px 26px,transparent 26px 31px,#1b1311 31px 36px,transparent 36px 48px); }
  .ev .bars { display: flex; align-items: flex-end; gap: 10px; height: 300px; margin: 20px 0 30px; }
  .ev .bars div { flex: 1; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; height: 100%; font-size: 22px; font-weight: 700; gap: 8px; }
  .ev .bars i { display: block; width: 100%; background: #1b1311; }
  .ev .bars i.top { background: var(--hl); outline: 4px solid #1b1311; }
  .ev .stamp { position: absolute; right: 65px; font: 400 92px Anton, sans-serif; color: var(--st); border: 9px solid var(--st);
               padding: 0 28px; border-radius: 17px; transform: rotate(-13deg); background: #fffdf7d9; }
  .ev .tag { position: absolute; left: 0; right: 0; bottom: 60px; text-align: center; font: 700 38px "IBM Plex Mono", monospace; color: var(--tg); }
`;

// A case-file page: rotating colour + paper + header + body + a rubber stamp
function caseFile(i, { title, note, body, stamp, stampAt = "bottom:24%" }) {
  return `
  <section class="ev ${grounds[i % grounds.length]}">
    <div class="paper">
      <div class="hd"><b>${title}</b><small>${note}</small></div>
      ${body}
    </div>
    <span class="stamp" style="${stampAt}">${stamp}</span>
    <span class="tag">send your chat to Wrapped 🎁</span>
  </section>`;
}

const line = (label, right) => `<div class="leg"><span>${label}</span>${right}</div>`;
const chip = (text, solid = true) => `<span class="chip ${solid ? "g" : "ng"}">${esc(text).toUpperCase()}</span>`;

// ---------- 1. cover ----------
function cover(wrap, i) {
  const [a, b] = wrap.people.map(displayName);
  const year = wrap.range.to.getFullYear();
  const ticks = `<span class="box"><span>${esc(a[0])}</span><span>${esc(b[0])}</span></span>`;
  return caseFile(i, {
    title: "CASE FILE", note: `NO. ${year}<br>${num(wrap.totals.messages)} MSGS`,
    body: `<p class="who">${esc(a)} <span class="mk">×</span> ${esc(b)}</p>
      ${line("Who texts more?", ticks)}
      ${line("Who ignores calls?", ticks)}
      ${line("Who says sorry first?", ticks)}
      <p class="txt" style="margin-top:40px">Make your guesses. The evidence is next.</p>
      <div class="barcode"></div>`,
    stamp: "OPEN", stampAt: "bottom:28%",
  });
}

// ---------- 2. who texts more ----------
function texts(wrap, i) {
  const v = versus(wrap, (c) => c.messages);
  const pct = Math.round((v.topValue / wrap.totals.messages) * 100);
  return caseFile(i, {
    title: "EXHIBIT A", note: "MESSAGES",
    body: `<p class="huge">${pct}%</p>
      <p class="txt">of all messages came from <span class="mk">${esc(v.top)}</span>. ${esc(v.other)} sent ${num(v.otherValue)}.</p>
      ${line("Texts the most", chip(v.top))}
      ${line("Total words", `<b>${num(wrap.totals.words)}</b>`)}`,
    stamp: v.tie ? "DRAW" : "GUILTY",
  });
}

// ---------- 3. who starts it ----------
function starter(wrap, i) {
  const s = versus(wrap, (c) => c.started);
  const e = versus(wrap, (c) => c.ended);
  const pct = Math.round((s.topValue / wrap.totals.conversations) * 100);
  return caseFile(i, {
    title: "EXHIBIT B", note: "WHO TEXTS FIRST",
    body: `<p class="huge">${pct}%</p>
      <p class="txt">of ${num(wrap.totals.conversations)} conversations were started by <span class="mk">${esc(s.top)}</span>.</p>
      ${line("Always texts first", chip(s.top))}
      ${line("Gets the last word", chip(e.top))}
      ${line(`${esc(s.other)} texting first`, chip(s.otherValue < 10 ? "rare" : "sometimes", false))}`,
    stamp: s.tie ? "FAIR" : "NOTED",
  });
}

// ---------- 4. reply speed ----------
function replies(wrap, i) {
  const fast = versus(wrap, (c) => -c.typicalReply);
  const slow = versus(wrap, (c) => c.longestOnRead);
  return caseFile(i, {
    title: "EXHIBIT C", note: "LEFT ON READ",
    body: `<p class="huge mid">${friendly(slow.topValue)}</p>
      <p class="txt"><span class="mk">${esc(slow.top)}</span> once left ${esc(slow.other)} on read this long. Sleep hours don't count.</p>
      ${line("Fastest replier", chip(fast.top))}
      ${line(`${esc(fast.top)} usually replies in`, `<b>${friendly(-fast.topValue)}</b>`)}
      ${line(`${esc(fast.other)} usually replies in`, `<b>${friendly(-fast.otherValue)}</b>`)}`,
    stamp: "SEEN",
  });
}

// ---------- 5. calls ----------
function calls(wrap, i) {
  const ig = versus(wrap, (c) => c.callsIgnored);
  const caller = versus(wrap, (c) => c.callsStarted);
  return caseFile(i, {
    title: "EXHIBIT D", note: "CALL LOG",
    body: `<p class="huge">${num(wrap.calls.total)}</p>
      <p class="txt">calls, <span class="mk">${wrap.calls.hours} hours</span> on the line. Longest: ${friendly(wrap.calls.longestCall)}.</p>
      ${line("Ignored the most calls", chip(ig.top))}
      ${line("Calls left ringing", `<b>${num(ig.topValue)} vs ${num(ig.otherValue)}</b>`)}
      ${line("Calls the most", chip(caller.top))}`,
    stamp: ig.tie ? "CLEARED" : "GUILTY",
  });
}

// ---------- 6. secrets ----------
function secrets(wrap, i) {
  const e = wrap.evidence;
  const del = versus(wrap, (c) => c.deleted);
  const ed = versus(wrap, (c) => c.edited);
  return caseFile(i, {
    title: "EXHIBIT E", note: "TAMPERED<br>EVIDENCE",
    body: `<p class="huge">${num(e.deleted + e.edited)}</p>
      <p class="txt">messages <span class="mk">deleted or edited</span>. We saw that.</p>
      ${line(`Deleted ${num(e.deleted)}`, chip(del.top))}
      ${line(`Edited ${num(e.edited)}`, chip(ed.top))}
      ${line("Disappearing msgs on/off", `<b>${num(e.disappearingSwitches)}×</b>`)}`,
    stamp: "REDACTED",
  });
}

// ---------- 7. busiest ----------
function busiest(wrap, i) {
  const t = wrap.time;
  const owl = versus(wrap, (c) => c.nightMessages);
  return caseFile(i, {
    title: "EXHIBIT F", note: "TIMELINE",
    body: `<p class="huge mid">${dayLabel(t.busiestDay)}</p>
      <p class="txt">The loudest day: <span class="mk">${num(t.busiestDayCount)} messages</span>.</p>
      ${line("Busiest hour", `<b>${hourLabel(t.busiestHour)}</b>`)}
      ${line("Favourite day", `<b>${esc(t.busiestWeekday)}</b>`)}
      ${line("Night owl (12–5am)", chip(owl.top))}`,
    stamp: "LOUD",
  });
}

// ---------- 8. emojis & words ----------
function words(wrap, i) {
  const w = wordOfTheYear(wrap);
  const rows = wrap.people.map((p) => {
    const e = topEmoji(wrap.person[p]);
    return line(`${esc(displayName(p))}'s emoji`, `<b>${e ? `${e.emoji} ×${num(e.count)}` : "none"}</b>`);
  }).join("");
  return caseFile(i, {
    title: "EXHIBIT G", note: "WORD OF<br>THE YEAR",
    body: `<p class="huge mid">“${w ? esc(w.word) : "…"}”</p>
      <p class="txt">said <span class="mk">${w ? num(w.count) : 0} times</span>. Your word of the year.</p>
      ${rows}`,
    stamp: "QUOTED",
  });
}

// ---------- 9. love words ----------
function love(wrap, i) {
  const lv = versus(wrap, (c) => c.phrases.loveYou);
  const sr = versus(wrap, (c) => c.phrases.sorry);
  const gm = versus(wrap, (c) => c.phrases.goodMorning);
  return caseFile(i, {
    title: "EXHIBIT H", note: "SOFT<br>EVIDENCE",
    body: `<p class="huge">${num(lv.topValue + lv.otherValue)}</p>
      <p class="txt">times somebody typed <span class="mk">“love you”</span>.</p>
      ${line("Says “love you” more", chip(lv.tie ? "tie" : lv.top))}
      ${line("Says sorry more", chip(sr.tie ? "tie" : sr.top))}
      ${line("Good morning texter", chip(gm.tie ? "tie" : gm.top))}`,
    stamp: "SOFT",
  });
}

// ---------- 10. streak ----------
function streak(wrap, i) {
  const r = wrap.range;
  const bars = monthBars(wrap);
  return caseFile(i, {
    title: "EXHIBIT I", note: "ATTENDANCE",
    body: `<p class="huge">${num(r.longestStreak)}</p>
      <p class="txt">days in a row, <span class="mk">no break</span>. Talked on ${num(r.daysTalked)} of ${num(r.totalDays)} days.</p>
      <div class="bars">${bars.map(([m, , pct]) => `<div><i class="${pct === 100 ? "top" : ""}" style="height:${Math.max(pct, 2)}%"></i>${m}</div>`).join("")}</div>`,
    stamp: "PRESENT",
  });
}

// ---------- 11. verdict ----------
function future(wrap, i) {
  const year = wrap.range.to.getFullYear() + 1;
  return caseFile(i, {
    title: "VERDICT", note: `FOR ${year}`,
    body: `<div style="margin-top:30px">${predictions(wrap).map((p) => line(esc(p.text), chip(p.sure ? "certain" : "unlikely", p.sure))).join("")}</div>
      <p class="txt" style="margin-top:50px">Sentence: <span class="mk">one more year of this chat</span>. No appeal.</p>
      <div class="barcode"></div>`,
    stamp: "CASE CLOSED", stampAt: "bottom:20%",
  });
}

// The slides, in order
export const slides = [cover, texts, starter, replies, calls, secrets, busiest, words, love, streak, future];
