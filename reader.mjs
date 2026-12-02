// reader.mjs — the chat reader
// Give it the text of a WhatsApp export, get back a clean list of messages.

const pattern =
  /^\u200e?\[(\d{1,2})\/(\d{1,2})\/(\d{2,4}), (\d{1,2}):(\d{2}):(\d{2})(?:[\u202f ]([AP]M))?\] (.+?): ?(.*)$/;

// "export" means: other files are allowed to use this function
export function parseChat(text) {
  const lines = text.split(/\r?\n/);

  // ---- 1) Day-first or month-first? ----
  let dayFirst = true;
  for (const line of lines) {
    const match = line.match(pattern);
    if (!match) continue;
    if (Number(match[1]) > 12) { dayFirst = true; break; }
    if (Number(match[2]) > 12) { dayFirst = false; break; }
  }

  // ---- 2) Pieces → real date ----
  function toDate(match) {
    const day = Number(dayFirst ? match[1] : match[2]);
    const month = Number(dayFirst ? match[2] : match[1]);
    let year = Number(match[3]);
    if (year < 100) year = 2000 + year;
    let hour = Number(match[4]);
    const ampm = match[7];
    if (ampm === "PM" && hour < 12) hour = hour + 12;
    if (ampm === "AM" && hour === 12) hour = 0;
    return new Date(year, month - 1, day, hour, Number(match[5]), Number(match[6]));
  }

  // ---- 3) Build the list of messages ----
  const messages = [];
  for (const line of lines) {
    const match = line.match(pattern);
    if (match) {
      messages.push({ date: toDate(match), sender: match[8].trim(), text: match[9] });
    } else if (messages.length > 0) {
      const last = messages[messages.length - 1];
      last.text = last.text + "\n" + line;
    }
  }

  // ---- 4) Give every message a type ----
  for (const m of messages) {
    classify(m);
  }

  // "return" hands the finished list back to whoever asked for it
  return messages;
}

function classify(message) {
  let clean = message.text.replace(/\u200e/g, "").trim();

  message.edited = clean.includes("<This message was edited>");
  if (message.edited) {
    clean = clean.replace("<This message was edited>", "").trim();
  }

  if (clean === "You deleted this message." || clean === "This message was deleted.") {
    message.type = "deleted";
  } else if (/disappearing messages|message timer|default timer/i.test(clean)) {
    message.type = "disappearing";
  } else if (/^(Missed |Silenced )?(Voice|Video|Group) call, |^Call failed/i.test(clean)) {
    // FIXED: the "i" at the end catches "Missed voice call" (small v)
    message.type = "call";
    message.video = /video/i.test(clean);
    // FIXED: "Call failed" is a network problem, not someone ignoring you
    message.missed = /^Missed|No answer/i.test(clean);
    const hr = clean.match(/(\d+) hr/);
    const min = clean.match(/(\d+) min/);
    const sec = clean.match(/(\d+) sec/);
    message.seconds =
      (hr ? Number(hr[1]) * 3600 : 0) +
      (min ? Number(min[1]) * 60 : 0) +
      (sec ? Number(sec[1]) : 0);
  } else if (/(image|sticker|audio|video|document|GIF|Contact card) omitted$/.test(clean)) {
    message.type = "media";
    message.media = clean.match(/(image|sticker|audio|video|document|GIF|Contact card) omitted$/)[1];
  } else if (/^Messages and calls are end-to-end encrypted|^You (blocked|unblocked) this/.test(clean)) {
    message.type = "system";
  } else if (clean.startsWith("Location: ")) {
    message.type = "location";
  } else {
    message.type = "text";
  }

  message.text = clean;
}