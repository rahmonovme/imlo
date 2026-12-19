import { test } from "node:test";
import assert from "node:assert/strict";
import { toLatin, toCyrillic, normalize, toAscii, numberToWords, sumToWords, detectScript } from "../src/index.js";

const L = (s) => s.replace(/'/g, "\u02BB").replace(/`/g, "\u02BC"); // test shorthand: ' = ʻ, ` = ʼ

test("toLatin: core alphabet and digraphs", () => {
  assert.equal(toLatin("Ўзбекистон Республикаси"), L("O'zbekiston Respublikasi"));
  assert.equal(toLatin("Ғалаба, қишлоқ, ҳаво, хат"), L("G'alaba, qishloq, havo, xat"));
  assert.equal(toLatin("чой, шаҳар, журнал"), "choy, shahar, jurnal");
  assert.equal(toLatin("Ёшлар юрти, янги дунё"), "Yoshlar yurti, yangi dunyo");
});

test("toLatin: е is ye at word start, after vowels and hard sign", () => {
  assert.equal(toLatin("Ер ва поезд"), "Yer va poyezd");
  assert.equal(toLatin("бекат"), "bekat");
  assert.equal(toLatin("объект"), "obyekt");
});

test("toLatin: ц is s at start / after consonant, ts after vowel", () => {
  assert.equal(toLatin("цирк, концерт, милиция"), "sirk, konsert, militsiya");
});

test("toLatin: hard and soft signs", () => {
  assert.equal(toLatin("маъно, эълон"), L("ma`no, e`lon"));
  assert.equal(toLatin("коньки"), "konki");
});

test("toLatin: keeps case for digraphs", () => {
  assert.equal(toLatin("ШАҲАР"), "SHAHAR");
  assert.equal(toLatin("Шаҳар"), "Shahar");
  assert.equal(toLatin("ЧОЙ ИЧ"), "CHOY ICH");
  assert.equal(toLatin("ЎЗБЕКИСТОН"), L("O'ZBEKISTON"));
});

test("toLatin: ascii option and untouched text", () => {
  assert.equal(toLatin("Ўзбек тили", { apostrophe: "ascii" }), "O'zbek tili");
  assert.equal(toLatin("2024-йил, 15%!"), "2024-yil, 15%!");
  assert.equal(toLatin("Hello мир"), "Hello mir");
});

test("toCyrillic: core alphabet and digraphs", () => {
  assert.equal(toCyrillic("O'zbekiston Respublikasi"), "Ўзбекистон Республикаси");
  assert.equal(toCyrillic("G‘alaba, qishloq, havo, xat"), "Ғалаба, қишлоқ, ҳаво, хат");
  assert.equal(toCyrillic("choy, shahar"), "чой, шаҳар");
  assert.equal(toCyrillic("Yoshlar yurti, yangi dunyo"), "Ёшлар юрти, янги дунё");
});

test("toCyrillic: e / ye rules", () => {
  assert.equal(toCyrillic("ekran, bekat, poet"), "экран, бекат, поэт");
  assert.equal(toCyrillic("Yer, poyezd, obyekt"), "Ер, поезд, объект");
});

test("toCyrillic: tutuq belgisi and s'h separator", () => {
  assert.equal(toCyrillic("ma'no, e’lon"), "маъно, эълон");
  assert.equal(toCyrillic("Is'hoq"), "Исҳоқ");
  assert.equal(toCyrillic("tog' va bog'"), "тоғ ва боғ");
});

test("toCyrillic: all-caps words", () => {
  assert.equal(toCyrillic("SHAHAR"), "ШАҲАР");
  assert.equal(toCyrillic("O'ZBEKISTON"), "ЎЗБЕКИСТОН");
});

test("round trip Cyrillic → Latin → Cyrillic", () => {
  const text = "Ўзбекистон — гўзал юрт. Тоғлар, боғлар ва қишлоқлар. Маъно, эълон, поезд, объект.";
  assert.equal(toCyrillic(toLatin(text)), text);
});

test("normalize: every apostrophe style becomes the official one", () => {
  for (const a of ["'", "`", "‘", "’", "ʻ", "ʼ", "´"]) {
    assert.equal(normalize(`o${a}zbek g${a}isht tog${a}`), L("o'zbek g'isht tog'"), JSON.stringify(a));
    assert.equal(normalize(`ma${a}no`), L("ma`no"), JSON.stringify(a));
  }
});

test("normalize: leaves quotes around words alone", () => {
  assert.equal(normalize("'Salom' dedi u"), "'Salom' dedi u");
  assert.equal(normalize("U 'bobo' dedi"), "U 'bobo' dedi");
});

test("normalize + toAscii", () => {
  assert.equal(normalize("o‘zbek", { apostrophe: "ascii" }), "o'zbek");
  assert.equal(toAscii(L("O'zbek ma`no")), "O'zbek ma'no");
});

test("numberToWords", () => {
  const cases = {
    0: "nol", 7: "yetti", 10: L("o'n"), 15: L("o'n besh"), 21: "yigirma bir", 40: "qirq",
    99: L("to'qson to'qqiz"), 100: "yuz", 101: "yuz bir", 250: "ikki yuz ellik",
    1000: "ming", 1500: "ming besh yuz", 2024: L("ikki ming yigirma to'rt"),
    1000000: "bir million", 1234567: L("bir million ikki yuz o'ttiz to'rt ming besh yuz oltmish yetti"),
    "-45": "minus qirq besh",
  };
  for (const [n, w] of Object.entries(cases)) assert.equal(numberToWords(n), w, n);
  assert.equal(numberToWords(1100, { explicitOne: true }), "bir ming bir yuz");
  assert.equal(numberToWords(2_000_000_000n), "ikki milliard");
  assert.equal(numberToWords(1234, { script: "cyrillic" }), "минг икки юз ўттиз тўрт");
});

test("numberToWords rejects non-integers", () => {
  assert.throws(() => numberToWords(1.5), TypeError);
  assert.throws(() => numberToWords("abc"), TypeError);
  assert.throws(() => numberToWords(10n ** 18n), RangeError);
});

test("sumToWords", () => {
  assert.equal(sumToWords(1250.5), L("ming ikki yuz ellik so'm ellik tiyin"));
  assert.equal(sumToWords("1250,05"), L("ming ikki yuz ellik so'm besh tiyin"));
  assert.equal(sumToWords(300), L("uch yuz so'm"));
  assert.equal(sumToWords(12.3, { currency: "dollar", minor: "sent" }), L("o'n ikki dollar o'ttiz sent"));
  assert.equal(sumToWords(5000, { script: "cyrillic" }), "беш минг сўм");
  assert.throws(() => sumToWords("12.345"), TypeError);
});

test("detectScript", () => {
  assert.equal(detectScript("Салом дунё"), "cyrillic");
  assert.equal(detectScript("Salom dunyo"), "latin");
  assert.equal(detectScript("Салом dunyo"), "mixed");
  assert.equal(detectScript("123 !?"), "none");
});
