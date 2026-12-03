// ai.mjs — let Claude write fresher headlines and fortunes for the slides.
//
// PRIVACY: Claude never sees the chat. It only sees the NUMBERS from stats.mjs,
// with every name swapped for a code (PERSON_A, PERSON_1, GROUP_NAME…). We put the names back afterwards.
//
// If there's no ANTHROPIC_API_KEY, or anything goes wrong, we quietly use the
// built-in lines instead, so a wrap never fails because of AI.
//
// Three kinds of wrap use this: one-to-one chats (makeCopy), groups (makeGroupCopy) and Your Top 3 (makeTop3Copy).

import { builtInCopy, factsFor, SLIDE_IDS, SLIDE_VOICE, JAB_SLIDES, relationshipById } from "./copy.mjs";
import { GROUP, TOP3, groupFacts, top3Facts, builtInFor, groupTypeById } from "./copy-more.mjs";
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

// The rules every kind of wrap shares
const COMMON_RULES = `People post these slides on their WhatsApp Status for friends and family, so every line must feel lovely to share.

THE MOST IMPORTANT RULE: positive vibes. Whatever the numbers say, put a warm, positive spin on it. Jabs: only slides marked "jab": true get one, and it must be VERY subtle. Hide it inside a compliment, so a stranger reads the line as completely sweet and only the people in the chat catch the meaning and smile. Never name the flaw directly (don't say "slow", "ignored", "quiet", "never replies", "finally"), and never use winking or teasing emojis (😉 😜 🙃 😏) because they give the jab away.
- Too obvious: "Dami might pick up a little faster next year 😉"
- Just right: "I see Tolu calling all through next year, and Dami getting to know that ringtone very well."
Every slide marked "jab": false is pure warmth: compliments, sweet observations or hopeful wishes, with no teasing at all.

Language: clear, simple English that anyone can read. Nigerian warmth is welcome, but use Pidgin only as a rare light touch: at most a word or short phrase on 2 or 3 slides. Never tack filler words onto the end of sentences ("oya", "abeg", "o", "shey", "na so", "wahala"). No mysticism: no spirits, cowries, oracles, destiny or prophecy talk.

For EACH slide write:
- "title": the headline, at most ${MAX_TITLE} characters. Make it SPECIFIC to this slide's facts and usually name a person. Use sentence case (only the first word and names get capitals).
- "fortune": ONE short line in that slide's voice, at most ${MAX_FORTUNE} characters.
The slide already shows the numbers in big text, so the fortune must NOT repeat the stats. Give at most ONE number, and only if it helps. Make one sweet joke, compliment or hopeful prediction, not a summary.

Voices:
- playful: a fun friend gently teasing them, always with love.
- oracle: a warm fortune teller making a hopeful prediction about next year ("I see…").
- cookie: a fortune cookie, short and wise-sounding with a light, happy twist.

Rules:
- People appear as codes (PERSON_A, PERSON_1, GROUP_NAME…). Use exactly those codes when you mention them. Never use he/she or gendered words like king, queen, guy or girl for them.
- "tie": true means people are (almost) equal on that slide, so never say one of them did more.
- Only use facts that appear in the slide's facts. Never invent anything, and make sure the line matches the facts.
- Family-friendly: no swearing, nothing sexual, no remarks about looks, weight, money, tribe or religion.
- Don't start the fortune with an emoji (the slide adds its own label). At most one emoji per line.
- Every line must make sense on its own to someone who has never seen the chat. If a joke needs explaining, write a simpler one.
- Write completely new lines; never reuse the example lines above. Vary your sentence openings across slides.`;

// ---------- the one-to-one intro ----------
function pairIntro(themeName, relText, known) {
  return `You write the words for "Wrapped", a WhatsApp bot that turns a year of chat between two people into Status slides (like Spotify Wrapped).
PERSON_A and PERSON_B are ${relText}
${known ? `This relationship is the HEART of the wrap. Every line should carry the FEELINGS and MOMENTS listed above (compassion, tenderness, nostalgia, pride, longing, whatever fits), so the wrap feels written only for this pair. Test each line: if it could be pasted into a wrap for a different relationship without changing anything, rewrite it. Always call them by their names, never by a relationship word. Never label the relationship: don't write "Mum", "Dad", "sister", "cousin", "bestie", "partner" or "family". The people in the chat will feel it; a stranger just sees lovely lines.` : ""}
Tone for this style: ${THEME_TONE[themeName]}`;
}

// Swap names for codes (whole words only), or back again
function swapNames(text, from, to) {
  let out = text;
  from.forEach((name, n) => {
    if (!name) return;
    const safe = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    out = out.replace(new RegExp(`(?<![\\p{L}\\p{N}])${safe}(?![\\p{L}\\p{N}])`, "gu"), to[n]);
  });
  return out;
}

// Longest names first, so "Tolu Ade" is swapped before "Tolu"
function namePairs(names, masks) {
  const pairs = names.map((n, i) => [n, masks[i]]).sort((a, b) => b[0].length - a[0].length);
  return [pairs.map((p) => p[0]), pairs.map((p) => p[1])];
}

// The shared engine: send the facts, get words back, check them, fall back if needed
async function writeWithClaude({ ids, voices, jabs, facts, names, masks, system, fallback }) {
  if (!process.env.ANTHROPIC_API_KEY) return { copy: fallback, source: "built-in (no AI key)" };
  try {
    const { default: Anthropic } = await import("@anthropic-ai/sdk");
    const client = new Anthropic({ timeout: 60_000, maxRetries: 1 });
    const [realNames, codes] = namePairs(names, masks);
    const masked = JSON.parse(swapNames(JSON.stringify(facts), realNames, codes));
    const slides = ids.map((id) => ({ slide: id, jab: jabs.includes(id), voice: `${voices[id]}: ${VOICE_GUIDE[voices[id]]}`, facts: masked[id] }));
    const schema = {
      type: "object",
      properties: Object.fromEntries(ids.map((id) => [id, {
        type: "object",
        properties: { title: { type: "string" }, fortune: { type: "string" } },
        required: ["title", "fortune"],
        additionalProperties: false,
      }])),
      required: ids,
      additionalProperties: false,
    };

    const response = await client.messages.create({
      model: MODEL,
      max_tokens: 8000,
      system: `${system}\n\n${COMMON_RULES}`,
      output_config: { effort: "medium", format: { type: "json_schema", schema } },
      messages: [{ role: "user", content: `Write the words for these ${slides.length} slides:\n${JSON.stringify(slides, null, 1)}` }],
    });
    if (response.stop_reason !== "end_turn") throw new Error(`stopped early (${response.stop_reason})`);
    const written = JSON.parse(response.content.find((block) => block.type === "text")?.text);

    // Use each AI line only if it's a sensible length; otherwise keep the built-in one
    const copy = {};
    let used = 0;
    const [back, backTo] = namePairs(masks, names);
    for (const id of ids) {
      const ai = written[id] || {};
      const title = swapNames(String(ai.title || "").trim(), back, backTo);
      const fortune = swapNames(String(ai.fortune || "").trim(), back, backTo);
      const good = title && fortune && title.length <= MAX_TITLE + 12 && fortune.length <= MAX_FORTUNE + 30 && !/PERSON_|GROUP_NAME/.test(title + fortune);
      copy[id] = good ? { voice: voices[id], title, fortune } : fallback[id];
      if (good) used++;
    }
    return { copy, source: `AI (${used}/${ids.length} slides)` };
  } catch (err) {
    console.log("⚠️ AI words skipped, using built-in lines:", err.constructor?.name || "Error", err.status || "", String(err.message).slice(0, 120));
    return { copy: fallback, source: "built-in (AI failed)" };
  }
}

// ---------- 1. one-to-one chats ----------
export async function makeCopy(wrap, themeName) {
  const names = wrap.people.map(displayName);
  const masks = ["PERSON_A", "PERSON_B"];
  const rel = relationshipById(wrap.relationship);
  const parentAt = names.indexOf(wrap.parent);
  const relText = rel.ai.replaceAll("{parent}", masks[parentAt] ?? "").replaceAll("{child}", masks[1 - parentAt] ?? "");
  return writeWithClaude({
    ids: SLIDE_IDS, voices: SLIDE_VOICE, jabs: JAB_SLIDES, facts: factsFor(wrap), names, masks,
    system: pairIntro(themeName, relText, rel.id !== "skip"), fallback: builtInCopy(wrap),
  });
}

// ---------- 2. group chats ----------
export async function makeGroupCopy(wrap) {
  const names = [...wrap.people.map(displayName), wrap.groupName || ""];
  const masks = [...wrap.people.map((_, n) => `PERSON_${n + 1}`), "GROUP_NAME"];
  const type = groupTypeById(wrap.groupType);
  return writeWithClaude({
    ids: GROUP.ids, voices: GROUP.voices, jabs: GROUP.jabs, facts: groupFacts(wrap), names, masks,
    system: `You write the words for "Wrapped", a WhatsApp bot that turns a year of a WhatsApp GROUP chat into Status slides (like Spotify Wrapped). The group is called GROUP_NAME and it is ${type.ai}
Celebrate the group as a whole AND its characters. Every member mentioned should come out looking loved.
Tone: CHEEKY, like a playful detective presenting the evidence, but always affectionate.`,
    fallback: builtInFor(GROUP, groupFacts(wrap), wrap.people.join("|")),
  });
}

// ---------- 3. Your Top 3 ----------
export async function makeTop3Copy(top) {
  const names = [top.you, ...top.others];
  const masks = names.map((_, n) => `PERSON_${n + 1}`);
  return writeWithClaude({
    ids: TOP3.ids, voices: TOP3.voices, jabs: TOP3.jabs, facts: top3Facts(top), names, masks,
    system: `You write the words for "Wrapped", a WhatsApp bot. This is a personal "Your year" wrap for PERSON_1, made from their one-to-one chats with their 3 closest people (PERSON_2, PERSON_3, PERSON_4, ranked by messages). Speak TO PERSON_1 as "you", and make them feel loved and lucky to have their people. Never compare the three in a way that makes anyone feel less loved.
Tone: CHEEKY, like a playful detective presenting the evidence, but always affectionate.`,
    fallback: builtInFor(TOP3, top3Facts(top), names.join("|")),
  });
}
