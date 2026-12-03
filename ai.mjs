// ai.mjs — let Claude (Haiku 5.5) write fresher headlines and fortunes for the slides.
//
// PRIVACY: Claude never sees the chat. It only sees the NUMBERS from stats.mjs,
// with the two names swapped for PERSON_A and PERSON_B. We put the names back afterwards.
//
// If there's no ANTHROPIC_API_KEY, or anything goes wrong, we quietly use the
// built-in lines from copy.mjs instead, so a wrap never fails because of AI.

import { builtInCopy, factsFor, SLIDE_IDS, SLIDE_VOICE, VOICES } from "./copy.mjs";
import { displayName } from "./themes/shared.mjs";

const MODEL = "claude-haiku-5-5";
const MAX_TITLE = 48;    // characters, so headlines fit on the slide
const MAX_FORTUNE = 130;

const THEME_TONE = {
  postcards: "SWEET and warm, like a postcard from a friend. Gentle teasing only.",
  evidence: "CHEEKY, like a playful detective exposing the evidence. Bold teasing, never mean.",
};

const VOICE_GUIDE = {
  playful: "playful and teasing, like a funny friend in the group chat",
  oracle: "a dramatic Naija fortune teller: 'I see…', 'the spirits say…', 'the cowries have spoken'",
  cookie: "a fortune cookie: short, wise-sounding, with a twist of humour",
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

function instructions(themeName) {
  return `You write the words for "Wrapped", a WhatsApp bot that turns a year of chat between two people into Status slides (like Spotify Wrapped).
Your audience is Nigerian: mix clear English with light, well-known Pidgin and Naija slang (abeg, omo, wahala, una, e choke, na so, shey, gist, oya, no wahala). Most lines should be understandable to an aunty who only speaks English.

For EACH slide write:
- "title": a punchy headline, at most ${MAX_TITLE} characters.
- "fortune": one closing line in that slide's VOICE, at most ${MAX_FORTUNE} characters.

Tone for this style: ${THEME_TONE[themeName]}
Rules:
- The two people are PERSON_A and PERSON_B. Use exactly those tokens when you mention them. They may be partners, friends, siblings or parent and child, so never assume romance and never use gendered words for them.
- Only use numbers that appear in the facts. Never invent new facts.
- Family-friendly: no swearing, nothing sexual, nothing about religion beyond a light "amen", no insults about looks, weight, money or tribe.
- One or two emojis per line at most. Vary your openings; don't start every line the same way.`;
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
    const slides = SLIDE_IDS.map((id) => ({ slide: id, voice: `${VOICES[SLIDE_VOICE[id]]}: ${VOICE_GUIDE[SLIDE_VOICE[id]]}`, facts: facts[id] }));

    const response = await client.messages.create({
      model: MODEL,
      max_tokens: 8000,
      system: instructions(themeName),
      output_config: { effort: "low", format: { type: "json_schema", schema } },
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
