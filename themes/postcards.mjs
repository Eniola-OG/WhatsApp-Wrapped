// themes/postcards.mjs — the 💌 Postcards theme (warm, sweet)
// Each slide is a function: (wrap, i, copy) in → HTML for ONE 1080×1920 slide out.
// wrap = the numbers, i = slide number, copy = the headline + fortune words (copy.mjs / ai.mjs).
// Layouts rotate so it never feels like the same card 12 times:
//   "hero"   → a big number          "letter" → a handwritten note with a postmark
//   "bars"   → a little chart         "list"   → ticked predictions

import { esc, displayName, num, hourLabel, dayLabel, versus, wordOfTheYear, topEmoji, monthBars, friendly, shareLine, heroSize } from "./shared.mjs";
import { VOICES, factsFor, predictions } from "../copy.mjs";

export const name = "Postcards";

// Background colours, rotated slide by slide
const GROUNDS = 4; // colours live in the CSS (.g0–.g3), so each wrap can get a different palette

// ---------- the look ----------
export const css = `
  .pc { width: 1080px; height: 1920px; position: relative; overflow: hidden; font-family: Archivo, sans-serif; color: #3a2218; }
  .pc .scene { position: absolute; inset: 0; width: 100%; height: 100%; }
  .pc .hello { position: absolute; left: 76px; right: 76px; top: 110px; }
  .pc .hello small { display: block; font-weight: 800; font-size: 50px; }
  .pc .hello b { display: block; font-weight: 900; font-size: 300px; line-height: .9; letter-spacing: -8px; margin-top: 10px; }
  .pc .hello em { display: block; font: 700 110px/1.05 Caveat, cursive; font-style: normal; margin-top: 20px; }
  .pc .hello h2 { font-weight: 900; font-size: 76px; line-height: 1.02; letter-spacing: -2px; margin: 30px 0 0; }

  .pc .card { position: absolute; left: 56px; right: 56px; top: 110px; bottom: 180px; background: #fff4e6;
              border-radius: 22px; padding: 56px; box-shadow: 0 22px 0 rgba(58,34,24,.22); display: flex; flex-direction: column; }
  .pc .top::after { content: ""; display: block; clear: both; }
  .pc .kicker { font-weight: 800; font-size: 40px; margin: 0; color: #1f8a8a; text-transform: uppercase; letter-spacing: .04em; }
  .pc .hl { font-weight: 900; font-size: 98px; line-height: 1.0; letter-spacing: -2.5px; margin: 18px 0 0; }
  .pc .stamp { float: right; margin: -8px -8px 24px 34px; width: 230px; height: 280px; background: #1f8a8a; color: #fff4e6;
               outline: 10px dotted #fff4e6; outline-offset: -5px; padding: 22px; display: flex; flex-direction: column; justify-content: space-between; transform: rotate(3deg); }
  .pc .stamp small { font-weight: 800; font-size: 28px; line-height: 1.15; }
  .pc .stamp b { font-weight: 900; font-size: 92px; line-height: .9; letter-spacing: -3px; }
  .pc .stamp b.emoji { font-size: 140px; letter-spacing: 0; }
  .pc .hero { font-weight: 900; line-height: .9; letter-spacing: -6px; color: #e0563b; margin: 36px 0 0; white-space: nowrap; }
  .pc .hero small { display: block; font-size: 60px; letter-spacing: -1px; margin-top: 10px; }
  .pc .note { font: 700 84px/1.08 Caveat, cursive; margin: 22px 0 0; }
  .pc .post { float: right; width: 210px; height: 210px; border: 6px solid rgba(58,34,24,.45); border-radius: 50%; display: grid; place-items: center;
              text-align: center; font: 800 26px/1.2 Archivo, sans-serif; color: rgba(58,34,24,.55); transform: rotate(-12deg); margin: 10px 0 0 20px; }
  .pc .letter { font: 700 88px/1.08 Caveat, cursive; margin: 36px 0 0; }
  .pc .sign { font: 700 84px Caveat, cursive; margin: 10px 0 0; text-align: right; }
  .pc .facts { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin-top: 40px;
               border-top: 4px solid #e2c7ad; padding-top: 34px; font-weight: 600; font-size: 36px; line-height: 1.2; }
  .pc .facts b { display: block; font-weight: 900; font-size: 76px; letter-spacing: -1px; }
  .pc .bars { display: flex; align-items: flex-end; gap: 12px; height: 380px; margin-top: 50px; }
  .pc .bars div { flex: 1; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; height: 100%; font-weight: 800; font-size: 24px; gap: 10px; }
  .pc .bars i { display: block; width: 100%; background: #1f8a8a; border-radius: 8px 8px 0 0; }
  .pc .bars i.top { background: #e0563b; }
  .pc .list { list-style: none; padding: 0; margin: 40px 0 0; font: 700 86px/1.05 Caveat, cursive; }
  .pc .list li { margin-bottom: 44px; }
  .pc .list li::before { content: "✓ "; font: 900 50px Archivo, sans-serif; color: #1f8a8a; }
  .pc .list small { display: block; font: 600 38px Archivo, sans-serif; color: #8a6a55; margin-left: 60px; }
  .pc .slip { margin-top: auto; background: #fff; border-top: 5px solid #e0563b; border-bottom: 5px solid #e0563b; padding: 32px 38px 38px;
              transform: rotate(-1.5deg); box-shadow: 0 10px 0 rgba(58,34,24,.12); }
  .pc .slip small { display: block; font-weight: 800; font-size: 36px; color: #1f8a8a; text-transform: uppercase; letter-spacing: .04em; margin-bottom: 8px; }
  .pc .slip p { margin: 0; font-weight: 600; font-size: 56px; line-height: 1.22; }
  .pc .cover-slip { position: absolute; left: 76px; right: 76px; bottom: 210px; margin: 0; }
  .pc.g0 { background: #ff8a5c; } .pc.g1 { background: #2a9d9d; } .pc.g2 { background: #ffb26b; } .pc.g3 { background: #e07a4f; }
  .pal-1 .pc.g0 { background: #e86f9a; } .pal-1 .pc.g1 { background: #5b4b9a; } .pal-1 .pc.g2 { background: #f6b8c8; } .pal-1 .pc.g3 { background: #c2577a; }
  .pal-2 .pc.g0 { background: #7fae6e; } .pal-2 .pc.g1 { background: #2f5d50; } .pal-2 .pc.g2 { background: #e8c86a; } .pal-2 .pc.g3 { background: #c7793f; }
  .look-1 .pc .card { border-radius: 0; transform: rotate(1deg); }
  .look-1 .pc .stamp { float: left; margin: -8px 34px 24px -8px; transform: rotate(-4deg); }
  .look-1 .pc .slip { transform: rotate(1.5deg); }
  .look-2 .pc .card { border-radius: 48px; outline: 6px dashed #e2c7ad; outline-offset: -26px; }
  .look-2 .pc .slip { transform: none; border-radius: 20px; border: 5px solid #e0563b; }
  /* group + top 3 pieces */
  .pc .txt { margin: 0 0 22px; font-size: 50px; line-height: 1.3; font-weight: 600; }
  .pc .mk { background: #ffd8c2; padding: 0 10px; border-radius: 10px; }
  .pc .leg { border-bottom: 4px dotted #e2c7ad; padding: 26px 0; font-size: 46px; line-height: 1.25; font-weight: 600;
             display: flex; justify-content: space-between; align-items: center; gap: 22px; }
  .pc .leg b { font-weight: 900; white-space: nowrap; }
  .pc .chip { font-weight: 900; font-size: 40px; padding: 6px 24px; border-radius: 999px; white-space: nowrap; }
  .pc .chip.g { background: #1f8a8a; color: #fff4e6; } .pc .chip.ng { border: 4px solid #1f8a8a; }
  .pc .who { font-weight: 900; line-height: .95; letter-spacing: -4px; margin: 30px 0 10px; color: #e0563b; }
  .pc .tag { position: absolute; left: 0; right: 0; bottom: 64px; text-align: center; font-weight: 800; font-size: 40px; color: #fff4e6; }
`;

// ---------- for group + top 3 wraps: the same pieces as Evidence, in postcard clothes ----------
const STAMP_EMOJI = { OPEN: "🎁", LOUD: "📣", NOTED: "👀", FIRST: "👋", AWAKE: "🦉", ASLEEP: "😴", FILED: "🎙️", REDACTED: "🤫",
  QUOTED: "💬", QUICK: "⚡", "CASE CLOSED": "🏆", RANKED: "🥇", LOGGED: "📞", YOU: "💛" };
export const line = (label, right) => `<div class="leg"><span>${label}</span>${right}</div>`;
export const chip = (text, solid = true) => `<span class="chip ${solid ? "g" : "ng"}">${esc(text)}</span>`;
export function pcFile(i, words, { note, hero, body, stamp, emoji }) {
  return postcard(i, words, {
    kicker: note, stampLabel: stamp.toLowerCase(), stampValue: emoji || STAMP_EMOJI[stamp] || "💛", emojiStamp: true,
    body: (hero ? `<p class="hero" style="font-size:${heroSize(String(hero), [300, 240, 190, 150])}px">${hero}</p>` : "") + body,
  });
}

const slip = (words, extra = "") => `<div class="slip ${extra}"><small>${VOICES[words.voice]}</small><p>${esc(words.fortune)}</p></div>`;
const factsRow = (facts) => `<div class="facts">${facts.map(([v, l]) => `<span><b>${v}</b>${l}</span>`).join("")}</div>`;

// A postcard: colour + card + stamp + headline + (hero | letter | anything) + fortune slip
export function postcard(i, words, { kicker, stampLabel, stampValue, emojiStamp = false, body }) {
  return `
  <section class="pc g${i % GROUNDS}">
    <div class="card">
      <div class="top">
        <div class="stamp"><small>${stampLabel}</small><b class="${emojiStamp ? "emoji" : ""}">${stampValue}</b></div>
        <p class="kicker">${kicker}</p>
        <h2 class="hl" style="font-size:${words.title.length > 34 ? 68 : words.title.length > 18 ? 80 : 98}px">${esc(words.title)}</h2>
      </div>
      ${body}
      ${slip(words)}
    </div>
    <div class="tag">${esc(shareLine)}</div>
  </section>`;
}

const hero = (value, label = "") =>
  `<p class="hero" style="font-size:${heroSize(value, [260, 210, 170, 140])}px">${value}${label ? `<small> ${label}</small>` : ""}</p>`;

// ---------- 1. cover ----------
function cover(wrap, i, copy) {
  const [a, b] = wrap.people.map(displayName);
  const year = wrap.range.to.getFullYear();
  return `
  <section class="pc" style="background:#ffb26b">
    <svg class="scene" viewBox="0 0 270 480" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd59a"/><stop offset="1" stop-color="#ff8a5c"/></linearGradient>
        <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a9d9d"/><stop offset="1" stop-color="#156b6e"/></linearGradient>
      </defs>
      <rect width="270" height="480" fill="url(#sky)"/>
      <circle cx="135" cy="318" r="58" fill="#fff1d6"/>
      <g fill="#c8553d" opacity=".55"><rect x="18" y="262" width="22" height="70"/><rect x="44" y="240" width="16" height="92"/><rect x="200" y="250" width="26" height="82"/><rect x="230" y="270" width="18" height="62"/></g>
      <g fill="#8a3324"><rect x="0" y="292" width="30" height="40"/><rect x="60" y="282" width="20" height="50"/><rect x="176" y="276" width="24" height="56"/><rect x="250" y="288" width="20" height="44"/></g>
      <rect y="330" width="270" height="150" fill="url(#sea)"/>
      <g fill="#fff1d6" opacity=".7"><rect x="100" y="344" width="70" height="3" rx="1.5"/><rect x="112" y="360" width="46" height="3" rx="1.5"/><rect x="122" y="376" width="26" height="3" rx="1.5"/></g>
      <path d="M222 480c-4-60 2-110 14-150" stroke="#3a2218" stroke-width="6" fill="none"/>
      <g fill="#3a2218"><path d="M236 330c-22-4-40 4-52 18 18-6 34-8 52-18z"/><path d="M236 330c14-16 34-20 50-14-20 2-34 8-50 14z"/><path d="M236 330c-6-20-22-32-40-34 14 10 26 20 40 34z"/><path d="M236 330c20-4 34 4 42 18-14-8-26-12-42-18z"/></g>
      <path d="M40 410h60l-6 10H48z" fill="#3a2218"/><path d="M70 410V380l22 26z" fill="#fff4e6"/>
    </svg>
    <div class="hello"><small>Greetings from</small><b>${year}</b><em>${esc(a)} &amp; ${esc(b)}</em><h2>${esc(copy.cover.title)}</h2></div>
    ${slip(copy.cover, "cover-slip")}
    <div class="tag">${esc(shareLine)}</div>
  </section>`;
}

// ---------- 2. the very first message ----------
function first(wrap, i, copy) {
  const f = factsFor(wrap).first;
  return postcard(i, copy.first, {
    kicker: `First text of ${wrap.year}`, stampLabel: "First text", stampValue: "✉️", emojiStamp: true,
    body: `${hero(esc(f.time))}<p class="note">${esc(f.who)} sent the first message of ${wrap.year}, on ${esc(f.when)}.</p>`,
  });
}

// ---------- 3. who texts more ----------
function texts(wrap, i, copy) {
  const v = versus(wrap, (c) => c.messages);
  const pct = Math.round((v.topValue / wrap.totals.messages) * 100);
  return postcard(i, copy.texts, {
    kicker: "Who texts more?", stampLabel: `${esc(v.top)}'s share`, stampValue: pct + "%",
    body: `${hero(num(v.topValue), "messages")}<p class="note">from ${esc(v.top)}. ${esc(v.other)} sent ${num(v.otherValue)}.</p>
      ${factsRow([[num(wrap.totals.messages), "messages"], [num(wrap.totals.words), "words"], [num(wrap.totals.conversations), "chats"]])}`,
  });
}

// ---------- 4. who starts it (letter) ----------
function starter(wrap, i, copy) {
  const v = versus(wrap, (c) => c.started);
  const pct = Math.round((v.topValue / wrap.totals.conversations) * 100);
  return postcard(i, copy.starter, {
    kicker: "Who texts first?", stampLabel: v.tie ? "Each of you" : `Started by ${esc(v.top)}`, stampValue: pct + "%",
    body: `<p class="letter"><span class="post">FIRST<br>TEXT</span>Dear ${esc(v.other)},<br>${v.tie ? "We take turns saying hi first, almost exactly half each. Perfect balance." : `I started ${pct}% of our ${num(wrap.totals.conversations)} chats, and I'd happily start the next ones too.`}</p>
      <p class="sign">— ${esc(v.top)}</p>`,
  });
}

// ---------- 5. reply speed ----------
function replies(wrap, i, copy) {
  const fast = versus(wrap, (c) => -c.typicalReply);
  const slow = versus(wrap, (c) => c.longestOnRead);
  return postcard(i, copy.replies, {
    kicker: "How fast do you reply?", stampLabel: "Fastest", stampValue: esc(fast.top),
    body: `${hero(friendly(-fast.topValue))}<p class="note">is ${esc(fast.top)}'s usual reply. ${esc(fast.other)} usually takes ${friendly(-fast.otherValue)}.</p>
      ${factsRow([[friendly(slow.topValue), `${esc(slow.top)}'s longest "seen"`], ["0–7am", "sleep not counted"], [num(wrap.totals.conversations), "chats"]])}`,
  });
}

// ---------- 6. calls (letter) ----------
function calls(wrap, i, copy) {
  const ig = versus(wrap, (c) => c.callsIgnored);
  const [a, b] = wrap.people.map(displayName);
  const letter = ig.topValue === 0
    ? `Dear ${esc(b)},<br>${num(wrap.calls.total)} calls and you picked up every single one. Who does that? 🥹</p><p class="sign">— ${esc(a)}`
    : `Dear ${esc(ig.top)},<br>I called and you let it ring ${num(ig.topValue)} times. Still, I'd call again.</p><p class="sign">— ${esc(ig.other)}`;
  return postcard(i, copy.calls, {
    kicker: "Ring ring", stampLabel: "Hours on calls", stampValue: wrap.calls.hours,
    body: `<p class="letter"><span class="post">ON THE<br>LINE</span>${letter}</p>
      ${factsRow([[num(wrap.calls.total), "calls"], [friendly(wrap.calls.longestCall), "longest call"], [num(wrap.calls.missed), "missed"]])}`,
  });
}

// ---------- 7. little secrets ----------
function secrets(wrap, i, copy) {
  const e = wrap.evidence;
  return postcard(i, copy.secrets, {
    kicker: "Some things stay between us", stampLabel: "Sealed", stampValue: "🤫", emojiStamp: true,
    body: `${hero(num(e.deleted + e.edited), "secrets")}<p class="note">messages deleted or edited. We'll never tell.</p>
      ${factsRow([[num(e.deleted), "deleted"], [num(e.edited), "edited"], [num(e.disappearingSwitches), "disappearing switches"]])}`,
  });
}

// ---------- 8. busiest moments (letter) ----------
function busiest(wrap, i, copy) {
  const t = wrap.time;
  const owl = versus(wrap, (c) => c.nightMessages);
  return postcard(i, copy.busiest, {
    kicker: "Our loudest day", stampLabel: "Messages that day", stampValue: num(t.busiestDayCount),
    body: `<p class="letter"><span class="post">${dayLabel(t.busiestDay).toUpperCase().replace(" ", "<br>")}</span>Note to self:<br>${dayLabel(t.busiestDay)} was our busiest day. We're loudest around ${hourLabel(t.busiestHour)}.</p>
      ${factsRow([[hourLabel(t.busiestHour), "busiest hour"], [esc(t.busiestWeekday.slice(0, 3)), "favourite day"], owl.topValue ? [esc(owl.top), "night owl 🦉"] : ["0", "texts after midnight 😴"]])}`,
  });
}

// ---------- 9. emojis & words ----------
function words(wrap, i, copy) {
  const [p1, p2] = wrap.people;
  const e1 = topEmoji(wrap.person[p1]);
  const e2 = topEmoji(wrap.person[p2]);
  const w = wordOfTheYear(wrap);
  return postcard(i, copy.words, {
    kicker: "In our own words", stampLabel: `${esc(displayName(p1))}'s emoji`, stampValue: e1 ? e1.emoji : "🙂", emojiStamp: true,
    body: `${w ? hero(`×${num(w.count)}`) + `<p class="note">“${esc(w.word)}”, our word of the year.</p>` : ""}
      ${factsRow([[e1 ? `${e1.emoji}` : "–", `${esc(displayName(p1))}, ×${e1 ? num(e1.count) : 0}`], [e2 ? `${e2.emoji}` : "–", `${esc(displayName(p2))}, ×${e2 ? num(e2.count) : 0}`], [num(wrap.totals.words), "words"]])}`,
  });
}

// ---------- 10. love words (letter) ----------
function love(wrap, i, copy) {
  const [c1, c2] = wrap.people.map((p) => wrap.person[p]);
  const sum = (k) => c1.phrases[k] + c2.phrases[k];
  const lv = versus(wrap, (c) => c.phrases.loveYou);
  return postcard(i, copy.love, {
    kicker: "The soft side", stampLabel: "Love you", stampValue: "×" + num(sum("loveYou")),
    body: `<p class="letter"><span class="post">WITH<br>LOVE</span>“Love you” ×${num(sum("loveYou"))}<br>“Miss you” ×${num(sum("missYou"))}<br>“Sorry” ×${num(sum("sorry"))}</p>
      <p class="sign">${lv.tie ? "said equally. Cute." : `— mostly ${esc(lv.top)}`}</p>
      ${factsRow([[num(sum("goodMorning")), "good mornings"], [num(sum("goodNight")), "good nights"], [num(sum("laughing")), "laughs 😂"]])}`,
  });
}

// ---------- 11. streak & months ----------
function streak(wrap, i, copy) {
  const r = wrap.range;
  const bars = monthBars(wrap);
  return postcard(i, copy.streak, {
    kicker: "Day after day", stampLabel: "Days talked", stampValue: num(r.daysTalked),
    body: `${hero(num(r.longestStreak), "days in a row")}
      <div class="bars">${bars.map(([m, , pct]) => `<div><i class="${pct === 100 ? "top" : ""}" style="height:${Math.max(pct, 2)}%"></i>${m}</div>`).join("")}</div>`,
  });
}

// ---------- 12. postcard from the future ----------
function future(wrap, i, copy) {
  const year = wrap.range.to.getFullYear() + 1;
  return postcard(i, copy.future, {
    kicker: "Postcard from the future", stampLabel: "Next stop", stampValue: year,
    body: `<ul class="list">${predictions(wrap).map((p) => `<li>${esc(p.text)}<small>${p.sure ? "certain" : "likely"}, ${esc(p.basis)}</small></li>`).join("")}</ul>`,
  });
}

// The slides, in order (same order as SLIDE_VOICE in copy.mjs)
export const slides = [cover, first, texts, starter, replies, calls, secrets, busiest, words, love, streak, future];
