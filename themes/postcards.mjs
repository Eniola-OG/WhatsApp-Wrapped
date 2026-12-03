// themes/postcards.mjs — the 💌 Postcards theme (warm, sweet)
// Each slide is a function: wrap data in → HTML for ONE 1080×1920 slide out.

import { esc, displayName, num, hourLabel, dayLabel, versus, wordOfTheYear, topEmoji, predictions, monthBars, friendly } from "./shared.mjs";

export const name = "Postcards";

// Background colours, rotated slide by slide
const grounds = ["#ff8a5c", "#2a9d9d", "#ffb26b", "#e07a4f"];

// ---------- the look ----------
export const css = `
  .pc { width: 1080px; height: 1920px; position: relative; overflow: hidden;
        font-family: Archivo, sans-serif; color: #3a2218; }
  .pc .scene { position: absolute; inset: 0; width: 100%; height: 100%; }
  .pc .hello { position: absolute; left: 76px; right: 76px; top: 110px; }
  .pc .hello small { display: block; font-weight: 800; font-size: 46px; }
  .pc .hello b { display: block; font-weight: 900; font-size: 300px; line-height: .9; letter-spacing: -8px; margin-top: 10px; }
  .pc .hello em { display: block; font: 700 104px/1.05 Caveat, cursive; font-style: normal; margin-top: 20px; }

  .pc .card { position: absolute; left: 64px; right: 64px; top: 150px; bottom: 190px; background: #fff4e6;
              border-radius: 22px; padding: 60px; box-shadow: 0 22px 0 rgba(58,34,24,.22); display: flex; flex-direction: column; }
  .pc .kicker { font-weight: 800; font-size: 40px; margin: 0; max-width: 560px; }
  .pc .stamp { position: absolute; right: 60px; top: 60px; width: 260px; height: 320px; background: #1f8a8a; color: #fff4e6;
               outline: 10px dotted #fff4e6; outline-offset: -5px; padding: 24px; display: flex; flex-direction: column; justify-content: space-between; }
  .pc .stamp small { font-weight: 800; font-size: 28px; line-height: 1.15; }
  .pc .stamp b { font-weight: 900; font-size: 104px; line-height: .9; letter-spacing: -3px; }
  .pc .stamp b.emoji { font-size: 150px; letter-spacing: 0; }
  .pc .post { position: absolute; right: 390px; top: 250px; width: 230px; height: 230px; border: 6px solid rgba(58,34,24,.5);
              border-radius: 50%; display: grid; place-items: center; text-align: center; font: 800 28px/1.2 Archivo, sans-serif;
              color: rgba(58,34,24,.6); transform: rotate(-12deg); }
  .pc .msg { font: 700 82px/1.12 Caveat, cursive; margin: 470px 0 0; }
  .pc .msg.short { margin-top: 120px; }
  .pc .sign { font: 700 76px Caveat, cursive; margin: 24px 0 0; text-align: right; }
  .pc .facts { margin-top: auto; display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px;
               border-top: 4px solid #e2c7ad; padding-top: 34px; font-weight: 600; font-size: 34px; line-height: 1.2; }
  .pc .facts b { display: block; font-weight: 900; font-size: 68px; letter-spacing: -1px; }
  .pc .bars { display: flex; align-items: flex-end; gap: 12px; height: 300px; margin-top: 40px; }
  .pc .bars div { flex: 1; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; height: 100%;
                  font-weight: 800; font-size: 24px; gap: 10px; }
  .pc .bars i { display: block; width: 100%; background: #1f8a8a; border-radius: 8px 8px 0 0; }
  .pc .list { list-style: none; padding: 0; margin: 50px 0 0; font: 700 72px/1.15 Caveat, cursive; }
  .pc .list li { margin-bottom: 26px; }
  .pc .list li::before { content: "✓ "; font: 900 52px Archivo, sans-serif; color: #1f8a8a; }
  .pc .list small { display: block; font: 600 32px Archivo, sans-serif; color: #8a6a55; margin-left: 56px; }
  .pc .big { font-weight: 900; font-size: 120px; line-height: .95; letter-spacing: -4px; margin: 14px 0 0; }
  .pc .tag { position: absolute; left: 0; right: 0; bottom: 64px; text-align: center; font-weight: 800; font-size: 38px; color: #fff4e6; }
`;

// A postcard: background colour + white card + stamp + postmark + message + facts
function postcard(i, { kicker, stampLabel, stampValue, emojiStamp = false, postmark, body, facts }) {
  return `
  <section class="pc" style="background:${grounds[i % grounds.length]}">
    <div class="card">
      <p class="kicker">${kicker}</p>
      <div class="stamp"><small>${stampLabel}</small><b class="${emojiStamp ? "emoji" : ""}">${stampValue}</b></div>
      <div class="post">${postmark}</div>
      ${body}
      ${facts ? `<div class="facts">${facts.map(([v, l]) => `<span><b>${v}</b>${l}</span>`).join("")}</div>` : ""}
    </div>
    <div class="tag">send your chat to Wrapped 🎁</div>
  </section>`;
}

// ---------- 1. cover ----------
function cover(wrap) {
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
    <div class="hello"><small>Greetings from</small><b>${year}</b><em>${esc(a)} &amp; ${esc(b)}</em></div>
    <div class="tag">send your chat to Wrapped 🎁</div>
  </section>`;
}

// ---------- 2. who texts more ----------
function texts(wrap, i) {
  const v = versus(wrap, (c) => c.messages);
  const pct = Math.round((v.topValue / wrap.totals.messages) * 100);
  return postcard(i, {
    kicker: "Who texts more?",
    stampLabel: "Their share", stampValue: pct + "%",
    postmark: "MESSAGES<br>SENT",
    body: `<p class="msg">Dear ${esc(v.other)},<br>I sent ${num(v.topValue)} messages this year. You sent ${num(v.otherValue)}. Just saying.</p><p class="sign">— ${esc(v.top)}</p>`,
    facts: [[num(wrap.totals.messages), "messages"], [num(wrap.totals.words), "words"], [num(wrap.totals.conversations), "chats"]],
  });
}

// ---------- 3. who starts it ----------
function starter(wrap, i) {
  const v = versus(wrap, (c) => c.started);
  const pct = Math.round((v.topValue / wrap.totals.conversations) * 100);
  return postcard(i, {
    kicker: "Who texts first?",
    stampLabel: "Started by them", stampValue: pct + "%",
    postmark: "FIRST<br>TEXT",
    body: v.tie
      ? `<p class="msg">Dear ${esc(v.other)},<br>We take turns texting first. Exactly 50/50. That's love.</p><p class="sign">— ${esc(v.top)}</p>`
      : `<p class="msg">Dear ${esc(v.other)},<br>I started ${pct}% of our conversations. Text first sometimes, abeg God dey.</p><p class="sign">— ${esc(v.top)}</p>`,
    facts: [[num(v.topValue), `started by ${esc(v.top)}`], [num(v.otherValue), `by ${esc(v.other)}`], [num(wrap.totals.conversations), "chats"]],
  });
}

// ---------- 4. reply speed ----------
function replies(wrap, i) {
  const fast = versus(wrap, (c) => -c.typicalReply); // smaller is faster, so flip the sign
  const slow = versus(wrap, (c) => c.longestOnRead);
  return postcard(i, {
    kicker: "How fast do you reply?",
    stampLabel: `${esc(fast.top)}'s usual reply`, stampValue: friendly(-fast.topValue),
    postmark: "REPLY<br>SPEED",
    body: `<p class="msg">Dear ${esc(slow.top)},<br>You once left me on read for ${friendly(slow.topValue)}. I missed you the whole time.</p><p class="sign">— ${esc(slow.other)}</p>`,
    facts: [[friendly(-fast.topValue), `${esc(fast.top)} usually`], [friendly(-fast.otherValue), `${esc(fast.other)} usually`], ["0–7am", "sleep doesn't count"]],
  });
}

// ---------- 5. calls ----------
function calls(wrap, i) {
  const ig = versus(wrap, (c) => c.callsIgnored);
  return postcard(i, {
    kicker: "Ring ring",
    stampLabel: "Hours on calls", stampValue: wrap.calls.hours,
    postmark: "ON THE<br>LINE",
    body: `<p class="msg">Dear ${esc(ig.top)},<br>I called and you let it ring ${num(ig.topValue)} times. Still, I'd call again.</p><p class="sign">— ${esc(ig.other)}</p>`,
    facts: [[num(wrap.calls.total), "calls"], [friendly(wrap.calls.longestCall), "longest call"], [num(ig.otherValue), `ignored by ${esc(ig.other)}`]],
  });
}

// ---------- 6. little secrets ----------
function secrets(wrap, i) {
  const e = wrap.evidence;
  return postcard(i, {
    kicker: "Some things stay between us",
    stampLabel: "Edited after sending", stampValue: num(e.edited),
    postmark: "SEALED<br>WITH A<br>SECRET",
    body: `<p class="msg">Dear diary,<br>${num(e.deleted)} messages deleted. ${num(e.edited)} edited.${e.disappearingSwitches ? ` Disappearing messages switched ${num(e.disappearingSwitches)} times.` : ""} We'll never tell.</p>`,
    facts: [[num(e.deleted), "deleted"], [num(e.edited), "edited"], [num(e.disappearingSwitches), "disappearing switches"]],
  });
}

// ---------- 7. busiest moments ----------
function busiest(wrap, i) {
  const t = wrap.time;
  return postcard(i, {
    kicker: "Our loudest day",
    stampLabel: "Messages that day", stampValue: num(t.busiestDayCount),
    postmark: dayLabel(t.busiestDay).toUpperCase().replace(" ", "<br>"),
    body: `<p class="msg">Dear ${dayLabel(t.busiestDay)},<br>You were our busiest day: ${num(t.busiestDayCount)} messages. We're usually loudest around ${hourLabel(t.busiestHour)}.</p>`,
    facts: [[hourLabel(t.busiestHour), "busiest hour"], [esc(t.busiestWeekday), "favourite day"], [num(t.busiestHourCount), "msgs that hour"]],
  });
}

// ---------- 8. emojis & words ----------
function words(wrap, i) {
  const [p1, p2] = wrap.people;
  const e1 = topEmoji(wrap.person[p1]);
  const e2 = topEmoji(wrap.person[p2]);
  const w = wordOfTheYear(wrap);
  return postcard(i, {
    kicker: "In our own words",
    stampLabel: `${esc(displayName(p1))}'s emoji`, stampValue: e1 ? e1.emoji : "🙂", emojiStamp: true,
    postmark: "WORD OF<br>THE YEAR",
    body: `<p class="msg">${w ? `Our word of the year: “${esc(w.word)}”, ${num(w.count)} times.` : "We kept it short this year."}<br>${e2 ? `${esc(displayName(p2))}'s emoji: ${e2.emoji} ×${num(e2.count)}` : ""}</p>`,
    facts: [[e1 ? num(e1.count) : 0, `${esc(displayName(p1))}'s ${e1 ? e1.emoji : "emoji"}`], [e2 ? num(e2.count) : 0, `${esc(displayName(p2))}'s ${e2 ? e2.emoji : "emoji"}`], [num(wrap.totals.words), "words"]],
  });
}

// ---------- 9. love words ----------
function love(wrap, i) {
  const [p1, p2] = wrap.people.map((p) => wrap.person[p]);
  const sum = (k) => p1.phrases[k] + p2.phrases[k];
  const lv = versus(wrap, (c) => c.phrases.loveYou);
  return postcard(i, {
    kicker: "The soft side",
    stampLabel: "I love you", stampValue: "×" + num(sum("loveYou")),
    postmark: "WITH<br>LOVE",
    body: `<p class="msg">“I love you” ${num(sum("loveYou"))} times, “I miss you” ${num(sum("missYou"))}, “sorry” ${num(sum("sorry"))}.<br>${lv.tie ? "Said equally. Cute." : `${esc(lv.top)} said it more.`}</p>`,
    facts: [[num(sum("goodMorning")), "good mornings"], [num(sum("goodNight")), "good nights"], [num(sum("laughing")), "laughs"]],
  });
}

// ---------- 10. streak ----------
function streak(wrap, i) {
  const r = wrap.range;
  const bars = monthBars(wrap);
  return postcard(i, {
    kicker: "Day after day",
    stampLabel: "Longest streak (days)", stampValue: num(r.longestStreak),
    postmark: "EVERY<br>DAY",
    body: `<p class="msg">We talked on ${num(r.daysTalked)} of ${num(r.totalDays)} days.</p>
      <div class="bars">${bars.map(([m, , pct]) => `<div><i style="height:${Math.max(pct, 2)}%"></i>${m}</div>`).join("")}</div>`,
    facts: null,
  });
}

// ---------- 11. postcard from the future ----------
function future(wrap, i) {
  const year = wrap.range.to.getFullYear() + 1;
  return postcard(i, {
    kicker: "Postcard from the future",
    stampLabel: "Next stop", stampValue: year,
    postmark: "SEE YOU<br>SOON",
    body: `<p class="big" style="margin-top:400px">See you in ${year}</p>
      <ul class="list">${predictions(wrap).map((p) => `<li>${esc(p.text)}${p.sure ? "" : ". Maybe."}<small>based on ${esc(p.basis)}</small></li>`).join("")}</ul>`,
    facts: null,
  });
}

// The slides, in order
export const slides = [cover, texts, starter, replies, calls, secrets, busiest, words, love, streak, future];
