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
import { shuffle, bonusFacts, recentLines, rememberLines } from "./variety.mjs";
import { planIds, topicFacts, topicBuiltIn } from "./topics.mjs";

// This wrap's own mix of slides: facts + built-in words for exactly those slides, in order
// Slides with nothing real to show are left out (Android exports have no calls)
const EMPTY = {
  pair: (d) => (d.calls.total === 0 ? ["calls"] : []),
  group: () => [],
  top3: (d) => (d.chats.every((c) => c.wrap.calls.total === 0) ? ["calls"] : []),
};
function mix(kind, baseIds, data, facts, fallback) {
  const empty = EMPTY[kind](data);
  const ids = planIds(kind, baseIds.filter((id) => !empty.includes(id)), data, empty.length);
  const allFacts = { ...facts, ...topicFacts(kind, data, ids) };
  const allFallback = { ...fallback, ...topicBuiltIn(kind, data, ids) };
  return { ids, facts: allFacts, fallback: Object.fromEntries(ids.map((id) => [id, allFallback[id]])) };
}

const MODEL = process.env.WRAPPED_MODEL || "claude-sonnet-5-5"; // Sonnet writes with more feeling (~$0.02 a wrap). "claude-haiku-5-5" is ~$0.001.
const MAX_TITLE = 48;    // characters, so headlines fit on the slide
const MAX_FORTUNE = 130;

const THEME_TONE = {
  postcards: "SWEET and warm, like a postcard from a friend.",
  evidence: "CHEEKY, like a playful detective presenting the evidence, but always affectionate.",
};

const VOICE_GUIDE = {
  playful: "a fun friend gently teasing them, always with love",
  oracle: "a warm fortune teller making a hopeful prediction (vary the opening: not always \"I see\"), no spirits or mysticism",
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
- oracle: a warm fortune teller making a hopeful prediction about next year. Vary how it opens; don't always start with "I see".
- cookie: a fortune cookie, short and wise-sounding with a light, happy twist.

Rules:
- People appear as codes (PERSON_A, PERSON_1, GROUP_NAME…). Use exactly those codes when you mention them. Never use he/she or gendered words like king, queen, guy or girl for them.
- "tie": true means people are (almost) equal on that slide, so never say one of them did more.
- Only use facts that appear in the slide's facts. Never invent anything, and make sure the line matches the facts.
- Phrase counts ("sorry", "love you", "good morning", laughs…) count MESSAGES that contain those words or a laughing emoji/"lol"/"haha". Say "messages", never "times they sent 😂" or "laughing faces". Never call them apologies, fights or mistakes; "sorry" is often sympathy or politeness.
- If a number is 0, don't credit anyone with it.
- Family-friendly: no swearing, nothing sexual, no remarks about looks, weight, money, tribe or religion.
- Don't start the fortune with an emoji (the slide adds its own label). At most one emoji per line.
- Every line must make sense on its own to someone who has never seen the chat. If a joke needs explaining, write a simpler one.
- Write completely new lines; never reuse the example lines above. Vary your sentence openings across slides.

HOW IT SHOULD SOUND (very important): like a warm, sharp friend who just read the numbers and noticed something real about these people. Not a costume, not a performance.
- Every line is built on ONE specific observation from the facts: a contrast between two people, a pattern, or one surprising detail. Say it plainly, then add the warmth or the wish.
- Test each line: could it go, unchanged, into a wrap for a different pair or group? If yes, it is too general. Rewrite it around a detail only this chat has.
- No costumes or formats: no news headlines ("Breaking:", "Reports say", "Sources confirm"), court cases, weather forecasts, recipes, reviews, letters ("Dear…"), toasts, tours or horoscopes. Just talk to them.
- Emojis are rare: most lines have none, and at most 3 lines in the whole wrap get one. Never end a line with an emoji just to decorate it.
- "bonus" lists extra observations about these people. Use them where they make a line more specific (each one at most once). They are what makes this wrap unique, but don't force one into a slide where it doesn't fit.
- Keep it simple: short sentences, everyday words, no puns that need a second read.
- Openings: no two fortunes in the wrap may start with the same two words. At most ONE line in the whole wrap may start with a time phrase like "Next year", "In 2027", "Expect", "This year" or "Here's to". Fortune-teller lines can predict without announcing the date: "Tolu will keep calling, and Dami will keep picking up." works.
- The cover sets up the whole wrap, so its fortune must name the most surprising or specific thing in all the facts and bonus (one real detail about these people). Never a general line about "days" or "stories".
- One clear fact per line is best. If you put two facts in one line, make the link obvious and never let them look like they contradict. Example: "busiest day" (one date) and "busiest weekday" (the day of the week that is busiest overall) are different facts; if you use both, make the difference clear, or just pick one.
- Too general: "Two ordinary people, one chat, and a superpower for turning any day into a good one."
- Costume: "Breaking: PERSON_A and PERSON_B still best seats."
- Just right: "PERSON_A writes the long paragraphs, and PERSON_B reads every single one. That's a good deal for both of you."
- Never use these tired lines or ideas: "kept the chat alive", "the heartbeat", "every group needs", "a year well lived", "pure sunshine", "lighting up the chat", "the glue", "more of the same in next year", "superpower", "origin story".
- "avoid" lists lines from OTHER wraps. Don't reuse their ideas, jokes, images or sentence openings.`;

const SPOTLIGHT_RULE = `SHARE THE SPOTLIGHT: many slides have a "spotlight" person. Make that slide's title and fortune celebrate the spotlight person, using only their own facts (spotlightStat). spotlightRank 1 means they lead that slide; 2 or 3 means they don't, so never say they came first: celebrate them honestly (steady, always there, close behind). spotlightRank null means: celebrate them warmly with no number. The goal: across the whole wrap, every person gets their moment, not just the top person.`;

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
async function writeWithClaude({ ids, voices: _fixedVoices, jabs, facts, bonus = [], names, masks, system, fallback }) {
  if (!process.env.ANTHROPIC_API_KEY) return { copy: fallback, source: "built-in (no AI key)" };
  try {
    const { default: Anthropic } = await import("@anthropic-ai/sdk");
    const client = new Anthropic({ timeout: 60_000, maxRetries: 1 });
    const [realNames, codes] = namePairs(names, masks);
    const masked = JSON.parse(swapNames(JSON.stringify({ facts, bonus }), realNames, codes));
    // A fresh mix for every wrap: a random voice per slide (no more "angles"/costumes: they made lines sound templated)
    const voices = Object.fromEntries(ids.map((id) => [id, shuffle(Object.keys(VOICE_GUIDE))[0]]));
    const slides = ids.map((id) => ({ slide: id, jab: jabs.includes(id), voice: `${voices[id]}: ${VOICE_GUIDE[voices[id]]}`, facts: masked.facts[id] }));
    const avoid = recentLines().slice(0, 60);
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
      messages: [{ role: "user", content: `Write the words for these ${slides.length} slides:\n${JSON.stringify(slides, null, 1)}\n\nbonus:\n${JSON.stringify(masked.bonus, null, 1)}\n\navoid:\n${JSON.stringify(avoid)}` }],
    });
    if (response.stop_reason !== "end_turn") throw new Error(`stopped early (${response.stop_reason})`);
    const written = JSON.parse(response.content.find((block) => block.type === "text")?.text);
    rememberLines(ids.flatMap((id) => [written[id]?.title, written[id]?.fortune]).filter(Boolean)); // still in codes, no names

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
    ...mix("pair", SLIDE_IDS, wrap, factsFor(wrap), builtInCopy(wrap)),
    voices: SLIDE_VOICE, jabs: JAB_SLIDES, bonus: bonusFacts(wrap), names, masks,
    system: pairIntro(themeName, relText, rel.id !== "skip"),
  });
}

// ---------- 2. group chats ----------
export async function makeGroupCopy(wrap, style = "evidence") {
  const names = [...wrap.people.map(displayName), wrap.groupName || ""];
  const masks = [...wrap.people.map((_, n) => `PERSON_${n + 1}`), "GROUP_NAME"];
  const type = groupTypeById(wrap.groupType);
  return writeWithClaude({
    ...mix("group", GROUP.ids, wrap, groupFacts(wrap), builtInFor(GROUP, groupFacts(wrap), wrap.people.join("|"))),
    voices: GROUP.voices, jabs: GROUP.jabs, bonus: bonusFacts(wrap, 10), names, masks,
    system: `You write the words for "Wrapped", a WhatsApp bot that turns a year of a WhatsApp GROUP chat into Status slides (like Spotify Wrapped). The group is called GROUP_NAME and it is ${type.ai}
Celebrate the group as a whole AND its characters. Every member mentioned should come out looking loved.
${SPOTLIGHT_RULE}
Tone for this style: ${THEME_TONE[style]}`,
  });
}

// ---------- 3. Your Top 3 ----------
export async function makeTop3Copy(top, style = "evidence") {
  const names = [top.you, ...top.others];
  const masks = names.map((_, n) => `PERSON_${n + 1}`);
  return writeWithClaude({
    ...mix("top3", TOP3.ids, top, top3Facts(top), builtInFor(TOP3, top3Facts(top), names.join("|"))),
    voices: TOP3.voices, jabs: TOP3.jabs, bonus: top.chats.flatMap((c) => bonusFacts(c.wrap, 3)), names, masks,
    system: `You write the words for "Wrapped", a WhatsApp bot. This is a personal "Your year" wrap for PERSON_1, made from their one-to-one chats with their 3 closest people (PERSON_2, PERSON_3, PERSON_4, ranked by messages). Speak TO PERSON_1 as "you", and make them feel loved and lucky to have their people. Never compare the three in a way that makes anyone feel less loved.
${SPOTLIGHT_RULE}
Tone for this style: ${THEME_TONE[style]}`,
  });
}
