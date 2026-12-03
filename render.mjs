// render.mjs — turn every slide into a real 1080×1920 picture (PNG), for BOTH styles
// Run:  node render.mjs sample-chats/tolu-and-dami.txt              (built-in words, free)
//       node --env-file=.env render.mjs sample-chats/tolu-and-dami.txt --ai   (AI words, costs ~$0.001)
import { readFileSync } from "node:fs";
import { parseChat } from "./reader.mjs";
import { computeStats } from "./stats.mjs";
import { makePictures, themes } from "./pictures.mjs";
import { makeCopy } from "./ai.mjs";
import { builtInCopy } from "./copy.mjs";

const file = process.argv[2] || "private-chats/main-chat.txt";
const useAI = process.argv.includes("--ai");
const wrap = computeStats(parseChat(readFileSync(file, "utf8")));

for (const name of ["postcards", "evidence"]) {
  const { copy, source } = useAI ? await makeCopy(wrap, name) : { copy: builtInCopy(wrap), source: "built-in" };
  const pictures = await makePictures(wrap, name, `out/slides/${name}`, copy);
  console.log(`✓ ${name}: ${pictures.length} pictures, words: ${source}`);
}
console.log("Done → out/slides/");
