#!/usr/bin/env node
// imlo latin|cyr|fix|ascii [text]   — reads stdin when no text is given
// imlo words <number> | imlo sum <amount>
import { toLatin, toCyrillic, normalize, toAscii, numberToWords, sumToWords } from "../src/index.js";

const HELP = `imlo — Uzbek text toolkit

Usage
  imlo latin [text]      Cyrillic → Latin
  imlo cyr [text]        Latin → Cyrillic
  imlo fix [text]        fix oʻ gʻ ʼ apostrophes
  imlo ascii [text]      oʻ gʻ ʼ → o' g' '
  imlo words <number>    1234 → ming ikki yuz oʻttiz toʻrt
  imlo sum <amount>      1250.50 → ming ikki yuz ellik soʻm ellik tiyin

Without [text] the command reads standard input, so it works in pipes:
  cat hujjat.txt | imlo latin > hujjat-lotin.txt

Flags
  --ascii      write o' g' ' instead of oʻ gʻ ʼ  (latin, fix)
  --one        "bir yuz", "bir ming"             (words, sum)
  --cyr        answer in Cyrillic                (words, sum)
`;

const argv = process.argv.slice(2);
const flags = new Set(argv.filter((a) => a.startsWith("--")));
const [cmd, ...rest] = argv.filter((a) => !a.startsWith("--"));
const ap = flags.has("--ascii") ? "ascii" : "unicode";
const num = { explicitOne: flags.has("--one"), script: flags.has("--cyr") ? "cyrillic" : "latin" };

const readStdin = async () => {
  if (process.stdin.isTTY) return "";
  let s = "";
  for await (const chunk of process.stdin) s += chunk;
  return s;
};

const run = {
  latin: (t) => toLatin(t, { apostrophe: ap }),
  cyr: (t) => toCyrillic(t),
  fix: (t) => normalize(t, { apostrophe: ap }),
  ascii: (t) => toAscii(t),
  words: (t) => numberToWords(t.trim(), num) + "\n",
  sum: (t) => sumToWords(t.trim(), num) + "\n",
};

if (!cmd || flags.has("--help") || cmd === "help" || !run[cmd]) {
  process.stdout.write(HELP);
  process.exit(cmd && !run[cmd] && cmd !== "help" ? 2 : 0);
}

try {
  const input = rest.length ? rest.join(" ") : await readStdin();
  const out = run[cmd](input);
  process.stdout.write(rest.length && !out.endsWith("\n") ? out + "\n" : out);
} catch (e) {
  console.error(`imlo: ${e.message}`);
  process.exit(1);
}
