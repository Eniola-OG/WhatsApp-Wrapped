// reader.mjs — the chat reader
// Give it the text of a WhatsApp export, get back a clean list of messages.

// iPhone:  [03/12/2026, 2:05:00 PM] Tolu: hello
const iphone =
  /^\u200e?\[(\d{1,2})\/(\d{1,2})\/(\d{2,4}), (\d{1,2}):(\d{2}):(\d{2})(?:[\u202f ]([AP]M))?\] (.+?): ?(.*)$/;
// Android: 03/12/2026, 14:05 - Tolu: hello   (also 3/12/26, 2:05 pm - …  and  03.12.26, 14:05 - …)
// Android system lines have no name: "03/12/2026, 14:05 - Tolu added Dami"
const android =
  /^\u200e?(\d{1,2})[\/.](\d{1,2})[\/.](\d{2,4}),? (\d{1,2}):(\d{2})(?::(\d{2}))?(?:[\u202f\u00a0 ]?([AaPp])\.? ?[Mm]\.?)? - (.*)$/;

// Read one line in either format → [day-or-month, month-or-day, year, hour, min, sec, AM/PM, sender, text], or null
function matchLine(line) {
  const m = line.match(iphone);
  if (m) return m;
  const a = line.match(android);
  if (!a) return null;
  const rest = a[8];
  const colon = rest.indexOf(": ");
  const ampm = a[7] ? `${a[7].toUpperCase()}M` : undefined;
  // No "Name: " part → a system line (someone added, left, changed the group name…)
  const [sender, text] = colon > 0 ? [rest.slice(0, colon), rest.slice(colon + 2)] : ["", rest];
  const out = [line, a[1], a[2], a[3], a[4], a[5], a[6] || "0", ampm, sender, text];
  out.system = colon <= 0;
  return out;
}

// "export" means: other files are allowed to use this function
export function parseChat(text) {
  const lines = text.split(/\r?\n/);

  // ---- 1) Day-first or month-first? ----
  let dayFirst = true;
  for (const line of lines) {
    const match = matchLine(line);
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
    const match = matchLine(line);
    if (match) {
      messages.push({ date: toDate(match), sender: match[8].trim(), text: match[9], system: match.system });
    } else if (messages.length > 0) {
      const last = messages[messages.length - 1];
      last.text = last.text + "\n" + line;
    }
  }

  // ---- 4) Give every message a type ----
  for (const m of messages) {
    classify(m);
    if (m.system) m.type = "system"; // Android lines with no name
    delete m.system;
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

  if (/^(You deleted this message|This message was deleted)\.?$/.test(clean)) {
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
  } else if (clean === "<Media omitted>") {
    // Android exports without media don't say which kind
    message.type = "media";
    message.media = "media";
  } else if (/\(file attached\)$/.test(clean)) {
    // Android exports WITH media: "STK-2026….webp (file attached)"
    message.type = "media";
    const kind = clean.match(/^(STK|PTT|AUD|IMG|VID|DOC)-/)?.[1];
    message.media = { STK: "sticker", PTT: "audio", AUD: "audio", IMG: "image", VID: "video", DOC: "document" }[kind] || "media";
  } else if (/^Messages and calls are end-to-end encrypted|^You (blocked|unblocked) this/.test(clean)) {
    message.type = "system";
  } else if (clean.startsWith("Location: ")) {
    message.type = "location";
  } else {
    message.type = "text";
  }

  message.text = clean;
}