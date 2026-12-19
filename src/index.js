// imlo — a small, dependency-free toolkit for Uzbek text.
//   toLatin()      Cyrillic → Latin (1995 alphabet, current orthography rules)
//   toCyrillic()   Latin → Cyrillic
//   normalize()    fix the five ways people type oʻ / gʻ / tutuq belgisi
//   numberToWords(), sumToWords()   numbers and money amounts in words

/** Official characters: oʻ, gʻ use U+02BB; the tutuq belgisi (ʼ) is U+02BC. */
export const OKINA = "\u02BB";
export const TUTUQ = "\u02BC";

// Everything people actually type for those two marks.
const APOS = "'`\u2018\u2019\u02BB\u02BC\u02B9\u00B4";
const APOS_RE = `[${APOS}]`;

const isUpper = (c) => !!c && c !== c.toLowerCase() && c === c.toUpperCase();
const isLetter = (c) => !!c && /\p{L}/u.test(c);

// ───────────────────────────── Cyrillic → Latin ─────────────────────────────

const C2L = {
  а: "a", б: "b", в: "v", г: "g", д: "d", ё: "yo", ж: "j", з: "z", и: "i", й: "y",
  к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u",
  ф: "f", х: "x", ч: "ch", ш: "sh", ы: "i", э: "e", ю: "yu", я: "ya",
  ў: "o" + OKINA, қ: "q", ғ: "g" + OKINA, ҳ: "h",
};
const CYR_VOWELS = new Set("аеёиоуэюяўы");
const IOTATED = new Set("еёюя");

/** Copy the case of `src` (one Cyrillic letter) onto `lat` (one or two Latin letters). */
function caseLike(lat, src, prev, next) {
  if (!isUpper(src)) return lat;
  // SH, CH, YO… stay all-caps inside an all-caps word, otherwise Sh, Ch, Yo
  const allCaps = (isUpper(next) && isLetter(next)) || (isUpper(prev) && isLetter(prev) && !isLetter(next));
  return allCaps ? lat.toUpperCase() : lat[0].toUpperCase() + lat.slice(1);
}

/**
 * Cyrillic Uzbek → Latin Uzbek.
 * @param {string} text
 * @param {{ apostrophe?: "unicode" | "ascii" }} [opts] "ascii" writes o' g' and ' instead of oʻ gʻ ʼ
 */
export function toLatin(text, opts = {}) {
  const s = String(text);
  let out = "";
  for (let i = 0; i < s.length; i++) {
    const ch = s[i], lo = ch.toLowerCase();
    const prev = s[i - 1], next = s[i + 1];
    const plo = prev?.toLowerCase();
    let lat;
    if (lo === "е") {
      // ye at the start of a word, after a vowel and after ъ/ь; e elsewhere
      const atStart = !isLetter(prev) || CYR_VOWELS.has(plo) || plo === "ъ" || plo === "ь";
      lat = atStart ? "ye" : "e";
    } else if (lo === "ц") {
      // ts after a vowel (militsiya), s at word start and after a consonant (sirk, konsert)
      lat = prev && CYR_VOWELS.has(plo) ? "ts" : "s";
    } else if (lo === "ъ") {
      // dropped before е ё ю я in loanwords (объект → obyekt), tutuq belgisi otherwise (маъно → maʼno)
      lat = next && IOTATED.has(next.toLowerCase()) ? "" : TUTUQ;
    } else if (lo === "ь") {
      lat = "";
    } else if (lo in C2L) {
      lat = C2L[lo];
    } else {
      out += ch;
      continue;
    }
    out += lat ? caseLike(lat, ch, prev, next) : "";
  }
  return opts.apostrophe === "ascii" ? toAscii(out) : out;
}

// ───────────────────────────── Latin → Cyrillic ─────────────────────────────

const L2C = {
  a: "а", b: "б", d: "д", f: "ф", g: "г", h: "ҳ", i: "и", j: "ж", k: "к", l: "л",
  m: "м", n: "н", o: "о", p: "п", q: "қ", r: "р", s: "с", t: "т", u: "у", v: "в",
  x: "х", y: "й", z: "з", c: "с", w: "в",
};
const LAT_VOWELS = new Set("aeiou");

function matchCase(cyr, srcFirst) {
  return isUpper(srcFirst) ? cyr.toUpperCase() : cyr;
}

/**
 * Latin Uzbek → Cyrillic Uzbek. Accepts any apostrophe style.
 * Ambiguous spellings follow the most common reading: `ts` stays тс, `s'h` (with a separator) is сҳ.
 * @param {string} text
 */
export function toCyrillic(text) {
  const s = normalize(String(text));
  let out = "";
  let i = 0;
  while (i < s.length) {
    const ch = s[i], lo = ch.toLowerCase();
    const n1 = s[i + 1]?.toLowerCase() ?? "";
    const prev = s[i - 1];
    const plo = prev?.toLowerCase() ?? "";
    const wordStart = !isLetter(prev) && prev !== TUTUQ && prev !== OKINA;

    if (!/[a-z]/i.test(ch)) {
      // tutuq belgisi: ʼ between letters becomes ъ; a lone separator in s'h / c'h is dropped
      if (ch === TUTUQ && isLetter(prev) && isLetter(s[i + 1])) {
        const sep = /[sc]/i.test(prev) && /h/i.test(s[i + 1]);
        out += sep ? "" : matchCase("ъ", isUpper(prev) && isUpper(s[i + 1]) ? "A" : "a");
      } else out += ch;
      i++;
      continue;
    }

    // two-letter units
    if ((lo === "o" || lo === "g") && s[i + 1] === OKINA) {
      out += matchCase(lo === "o" ? "ў" : "ғ", ch); i += 2; continue;
    }
    if ((lo === "s" || lo === "c") && n1 === "h") {
      out += matchCase(lo === "s" ? "ш" : "ч", ch); i += 2; continue;
    }
    if (lo === "y" && "eoua".includes(n1) && n1) {
      const map = { e: "е", o: "ё", u: "ю", a: "я" };
      // after a consonant, ye needs a hard sign to keep the y sound (obyekt → объект)
      const hard = n1 === "e" && isLetter(prev) && !LAT_VOWELS.has(plo) && plo !== "y";
      const cyr = map[n1];
      out += (hard ? matchCase("ъ", ch) : "") + matchCase(cyr, ch);
      i += 2; continue;
    }
    if (lo === "e") {
      // э at the start of a word or after a vowel, е after a consonant
      out += matchCase(wordStart || LAT_VOWELS.has(plo) ? "э" : "е", ch); i++; continue;
    }
    out += matchCase(L2C[lo] ?? ch, ch);
    i++;
  }
  // all-caps words: ШАҲАР, not ШаҲаР (two-letter units take the case of their first letter)
  return out;
}

// ───────────────────────────── apostrophes ─────────────────────────────

/**
 * Fix apostrophes: every o' g' variant becomes oʻ gʻ (U+02BB) and every other
 * apostrophe inside a word becomes the tutuq belgisi ʼ (U+02BC).
 * Quotes that are not inside a word are left alone.
 * @param {string} text
 * @param {{ apostrophe?: "unicode" | "ascii" }} [opts]
 */
export function normalize(text, opts = {}) {
  let s = String(text)
    // oʻ is always followed by a letter; gʻ can end a word (togʻ, bogʻ)
    .replace(new RegExp(`([oO])${APOS_RE}(?=\\p{L})`, "gu"), `$1${OKINA}`)
    .replace(new RegExp(`(?<=\\p{L})([gG])${APOS_RE}|(?<!\\p{L})([gG])${APOS_RE}(?=\\p{L})`, "gu"), (m, a, b) => (a || b) + OKINA)
    // any other mark between letters is the tutuq belgisi (maʼno, eʼlon), but keep the oʻ / gʻ just placed
    .replace(new RegExp(`(\\p{L})(${APOS_RE})(?=\\p{L})`, "gu"), (m, a, mark) => (mark === OKINA && /[oOgG]/.test(a) ? m : a + TUTUQ));
  return opts.apostrophe === "ascii" ? toAscii(s) : s;
}

/** oʻ gʻ ʼ → o' g' ' — handy for systems that only accept ASCII. */
export function toAscii(text) {
  return String(text).replace(/[\u02BB\u02BC]/g, "'");
}

// ───────────────────────────── numbers in words ─────────────────────────────

const ONES = ["", "bir", "ikki", "uch", "to\u02BBrt", "besh", "olti", "yetti", "sakkiz", "to\u02BBqqiz"];
const TENS = ["", "o\u02BBn", "yigirma", "o\u02BBttiz", "qirq", "ellik", "oltmish", "yetmish", "sakson", "to\u02BBqson"];
const SCALES = ["", "ming", "million", "milliard", "trillion", "kvadrillion"];

function triple(n, explicitOne) {
  const h = Math.floor(n / 100), t = Math.floor((n % 100) / 10), o = n % 10;
  const w = [];
  if (h) w.push(h === 1 && !explicitOne ? "yuz" : `${ONES[h]} yuz`);
  if (t) w.push(TENS[t]);
  if (o) w.push(ONES[o]);
  return w.join(" ");
}

/**
 * Integer → Uzbek words. 1234 → "ming ikki yuz oʻttiz toʻrt".
 * @param {number|bigint|string} value an integer (bigint or a digit string for huge numbers)
 * @param {{ explicitOne?: boolean, script?: "latin" | "cyrillic" }} [opts]
 *   explicitOne: "bir yuz", "bir ming" as in financial documents
 */
export function numberToWords(value, opts = {}) {
  let n;
  try {
    n = BigInt(typeof value === "number" ? (Number.isInteger(value) ? value : NaN) : String(value).trim());
  } catch {
    throw new TypeError(`numberToWords expects an integer, got ${JSON.stringify(value)}`);
  }
  const neg = n < 0n;
  if (neg) n = -n;
  let words;
  if (n === 0n) words = "nol";
  else {
    const groups = [];
    for (let m = n; m > 0n; m /= 1000n) groups.push(Number(m % 1000n));
    if (groups.length > SCALES.length) throw new RangeError("numberToWords supports numbers below 10^18");
    const parts = [];
    for (let g = groups.length - 1; g >= 0; g--) {
      const v = groups[g];
      if (!v) continue;
      if (g === 0) { parts.push(triple(v, opts.explicitOne)); continue; }
      // "ming" alone for 1000, but always "bir million", "bir milliard"
      const one = v === 1 && g === 1 && !opts.explicitOne;
      parts.push(one ? SCALES[g] : `${triple(v, opts.explicitOne)} ${SCALES[g]}`);
    }
    words = parts.join(" ");
  }
  if (neg) words = `minus ${words}`;
  return opts.script === "cyrillic" ? toCyrillic(words) : words;
}

/**
 * Money amount → words, for receipts and invoices.
 * sumToWords(1250.5) → "ming ikki yuz ellik soʻm ellik tiyin"
 * @param {number|string} amount
 * @param {{ explicitOne?: boolean, script?: "latin" | "cyrillic", currency?: string, minor?: string|null }} [opts]
 *   minor: name of the fractional unit (default "tiyin"); pass null to drop it
 */
export function sumToWords(amount, opts = {}) {
  const str = typeof amount === "number" ? amount.toFixed(2) : String(amount).trim().replace(",", ".");
  const m = /^(-)?(\d+)(?:\.(\d{1,2}))?$/.exec(str);
  if (!m) throw new TypeError(`sumToWords expects an amount like 1250.50, got ${JSON.stringify(amount)}`);
  const currency = opts.currency ?? "so\u02BBm";
  const minorName = opts.minor === undefined ? "tiyin" : opts.minor;
  const whole = numberToWords(BigInt(m[2]), { explicitOne: opts.explicitOne });
  const cents = m[3] ? Number(m[3].padEnd(2, "0")) : 0;
  let words = `${m[1] ? "minus " : ""}${whole} ${currency}`;
  if (cents && minorName) words += ` ${numberToWords(cents, { explicitOne: opts.explicitOne })} ${minorName}`;
  return opts.script === "cyrillic" ? toCyrillic(words) : words;
}

/** Guess the script of a text: "cyrillic", "latin", "mixed" or "none". */
export function detectScript(text) {
  const s = String(text);
  const cyr = (s.match(/\p{Script=Cyrillic}/gu) || []).length;
  const lat = (s.match(/\p{Script=Latin}/gu) || []).length;
  if (!cyr && !lat) return "none";
  if (cyr && lat && Math.min(cyr, lat) / Math.max(cyr, lat) > 0.1) return "mixed";
  return cyr > lat ? "cyrillic" : "latin";
}

export default { toLatin, toCyrillic, normalize, toAscii, numberToWords, sumToWords, detectScript };
