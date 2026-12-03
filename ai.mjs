// ai.mjs — let Claude (Haiku 5.5) write fresher headlines and fortunes for the slides.
//
// PRIVACY: Claude never sees the chat. It only sees the NUMBERS from stats.mjs,
// with the two names swapped for PERSON_A and PERSON_B. We put the names back afterwards.
//
// If there's no ANTHROPIC_API_KEY, or anything goes wrong, we quietly use the
// built-in lines from copy.mjs instead, so a wrap never fails because of AI.

import { builtInCopy, factsFor, SLIDE_IDS, SLIDE_VOICE, VOICES, JAB_SLIDES, relationshipById } from "./copy.mjs";
import { displayName } from "./themes/shared.mjs";

const MODEL = process.env.WRAPPED_MODEL || "claude-sonnet-5-5"; // Sonnet writes with more feeling (~$0.02 a wrap). "claude-haiku-5-5" is ~$0.001.
const MAX_TITLE = 48;    // characters, so headlines fit on the slide
const MAX_FORTUNE = 130;

const THEME_TONE = {
  postcards: "SWEET and warm, like a postcard from a friend.",
  evidence: "CHEEKY, like a playful detective presenting the evidence, but always affectionate.",
};

const VOICE_GUIDE = {
  playful: "a fun friend gently teasing them, always with love",
  oracle: "a warm fortune teller making a hopeful prediction (I see…), no spirits or mysticism",
  cookie: "a fortune cookie: short, wise-sounding, with a light happy twist",
};

// Every slide needs a title and a fortune, nothing else
const schema = {
  type: "object",
  properties: Object.fromEntries(SLIDE_IDS.map((id) => [id, {
    type: "object",
    properties: { title: { type: "string" }, fortune: { type: "string" } },
    required: ["title", "fortune"],
    additionalProperties: false,
  }])),
  required: SLIDE_IDS,
  additionalProperties: false,
};

// Swap the real names for PERSON_A / PERSON_B (whole words only)
function swapNames(text, from, to) {
  let out = text;
  from.forEach((name, n) => {
    const safe = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    out = out.replace(new RegExp(`(?<![\\p{L}\\p{N}])${safe}(?![\\p{L}\\p{N}])`, "gu"), to[n]);
  });
  return out;
}

function instructions(themeName, relText, known) {
  return `PERSON_A and PERSON_B are ${relText}
${known ? `This relationship is the HEART of the wrap. Every line should carry the FEELINGS and MOMENTS listed above (compassion, tenderness, nostalgia, pride, longing, whatever fits), so the wrap feels written only for this pair. Test each line: if it could be pasted into a wrap for a different relationship without changing anything, rewrite it. Always call them by their names (PERSON_A and PERSON_B), never by a relationship word. Never label the relationship: don't write "Mum", "Dad", "sister", "cousin", "bestie", "partner" or "family". The people in the chat will feel it; a stranger just sees lovely lines.` : ""}
You write the words for "Wrapped", a WhatsApp bot that turns a year of chat between two people into Status slides (like Spotify Wrapped). People post these on their Status for friends and family, so every line must feel lovely to share.

THE MOST IMPORTANT RULE: positive vibes. Whatever the numbers say, put a warm, positive spin on it. Jabs: only the 3 slides marked "jab": true get one, and it must be VERY subtle. Hide it inside a compliment, so a stranger reads the line as completely sweet and only the two people in the chat catch the meaning and smile. Never name the flaw directly (don't say "slow", "ignored", "picks up faster", "left on read", "finally"), and never use winking or teasing emojis (😉 😜 🙃 😏) because they give the jab away.
- Too obvious: "Dami might pick up a little faster next year 😉"
- Just right: "I see Tolu calling all through next year, and Dami getting to know that ringtone very well."
- Too obvious: "Dami's messages are fewer, but worth the wait 😉"
- Just right: "Tolu never runs out of things to say, and Dami never runs out of patience 💛"
Every slide marked "jab": false is pure warmth: compliments, sweet observations or hopeful wishes, with no teasing at all.

Language: clear, simple English that anyone can read. Nigerian warmth is welcome, but use Pidgin only as a rare light touch: at most a word or short phrase on 2 or 3 of the 12 slides. Never tack filler words onto the end of sentences ("oya", "abeg", "o", "shey", "na so", "wahala"). No mysticism: no spirits, cowries, oracles, destiny or prophecy talk.

For EACH slide write:
- "title": the headline, at most ${MAX_TITLE} characters. Make it SPECIFIC to this slide's facts and usually name a person: "Tolu carried this chat 💪" is good, "Messages Report" is bad.
- "fortune": ONE short line in that slide's voice, at most ${MAX_FORTUNE} characters.

The slide already shows the numbers in big text, so the fortune must NOT repeat the stats. Give at most ONE number, and only if it helps. Make one sweet joke, compliment or hopeful prediction, not a summary.

Voices:
- playful: a fun friend gently teasing them, always with love.
- oracle: a warm fortune teller making a hopeful prediction about next year ("I see…").
- cookie: a fortune cookie, short and wise-sounding with a light, happy twist.

Examples of the TONE only (from other chats). Never copy or rephrase these lines or their ideas (no "patience", no "ringtone"); write completely new ones for this pair:
- (jab) {"title": "Tolu carried this chat 💪", "fortune": "Tolu brought the words, Dami brought the vibes. Fair trade."}
- (no jab) {"title": "Fast fingers award: Kemi", "fortune": "Some chats are worth dropping everything for. This is one of them ⚡"}
- (no jab) {"title": "Ada always says hi first", "fortune": "Whoever texts first, cares loudly. Ada cares a lot 💛"}
- (jab) {"title": "June took a breather", "fortune": "June took a little breather. October more than made up for it."}
- (no jab) {"title": "Na Tolu start am", "fortune": "I see a Saturday that changed everything. Tolu said hello, and the rest is history ✨"}

Tone for this style: ${THEME_TONE[themeName]}

Rules:
- The two people are PERSON_A and PERSON_B. Use exactly those tokens when you mention them. They may be partners, friends, siblings, or parent and child, so never assume romance and never use he/she or gendered words like king, queen, guy or girl for them.
- "tie": true means the two people are (almost) equal on that slide, so never say one of them did more.
- Only use facts that appear in the slide's facts. Never invent anything, and make sure the line matches the facts.
- Family-friendly: no swearing, nothing sexual, no remarks about looks, weight, money, tribe or religion.
- Don't start the fortune with an emoji (the slide adds its own label). At most one emoji per line.
- Every line must make sense on its own to someone who has never seen the chat. If a joke needs explaining, write a simpler one.
- Vary your sentence openings across slides.`;
}

export async function makeCopy(wrap, themeName) {
  const fallback = builtInCopy(wrap);
  if (!process.env.ANTHROPIC_API_KEY) return { copy: fallback, source: "built-in (no AI key)" };

  try {
    const { default: Anthropic } = await import("@anthropic-ai/sdk");
    const client = new Anthropic({ timeout: 45_000, maxRetries: 1 });

    const names = wrap.people.map(displayName);
    const masks = ["PERSON_A", "PERSON_B"];
    const facts = JSON.parse(swapNames(JSON.stringify(factsFor(wrap)), names, masks));
    const slides = SLIDE_IDS.map((id) => ({ slide: id, jab: JAB_SLIDES.includes(id), voice: `${VOICES[SLIDE_VOICE[id]]}: ${VOICE_GUIDE[SLIDE_VOICE[id]]}`, facts: facts[id] }));

    const rel = relationshipById(wrap.relationship);
    const parentAt = names.indexOf(wrap.parent);
    const relText = rel.ai.replaceAll("{parent}", masks[parentAt] ?? "").replaceAll("{child}", masks[1 - parentAt] ?? "");

    const response = await client.messages.create({
      model: MODEL,
      max_tokens: 8000,
      system: instructions(themeName, relText, rel.id !== "skip"),
      output_config: { effort: "medium", format: { type: "json_schema", schema } },
      messages: [{ role: "user", content: `Write the words for these ${slides.length} slides:\n${JSON.stringify(slides, null, 1)}` }],
    });

    if (response.stop_reason !== "end_turn") throw new Error(`stopped early (${response.stop_reason})`);
    const text = response.content.find((block) => block.type === "text")?.text;
    const written = JSON.parse(text);

    // Use each AI line only if it's a sensible length; otherwise keep the built-in one
    const copy = {};
    let used = 0;
    for (const id of SLIDE_IDS) {
      const ai = written[id] || {};
      const title = swapNames(String(ai.title || "").trim(), masks, names);
      const fortune = swapNames(String(ai.fortune || "").trim(), masks, names);
      const good = title && fortune && title.length <= MAX_TITLE + 12 && fortune.length <= MAX_FORTUNE + 30 && !/PERSON_/.test(title + fortune);
      copy[id] = good ? { voice: SLIDE_VOICE[id], title, fortune } : fallback[id];
      if (good) used++;
    }
    return { copy, source: `AI (${used}/${SLIDE_IDS.length} slides)` };
  } catch (err) {
    console.log("⚠️ AI words skipped, using built-in lines:", err.constructor?.name || "Error", err.status || "", String(err.message).slice(0, 120));
    return { copy: fallback, source: "built-in (AI failed)" };
  }
}
