<p align="center">
  <img src="assets/banner.svg" alt="imlo — a small toolkit for Uzbek text" width="100%">
</p>

<h1 align="center">imlo</h1>

<p align="center">
  <b>A small, dependency-free toolkit for Uzbek text.</b><br>
  Cyrillic ⇄ Latin · oʻ / gʻ apostrophe fixing · numbers and money in words
</p>

<p align="center">
  <a href="https://github.com/rahmonovme/imlo/actions/workflows/ci.yml"><img src="https://github.com/rahmonovme/imlo/actions/workflows/ci.yml/badge.svg" alt="CI status"></a>
  <img src="https://img.shields.io/badge/dependencies-0-2ea44f" alt="Zero dependencies">
  <img src="https://img.shields.io/badge/types-included-3178c6?logo=typescript&logoColor=white" alt="TypeScript types included">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT license"></a>
</p>

---

Uzbek is written in two scripts, and the Latin one has a famous problem: the letters **oʻ** and **gʻ**
and the **tutuq belgisi** (ʼ) are typed in at least seven different ways — `'` `` ` `` `‘` `’` `ʻ` `ʼ` `´`.
That breaks search, sorting, deduplication and every "find this customer" query in a bot or a CRM.

**imlo** (*orthography*) fixes that, converts between the scripts following the current spelling rules,
and writes numbers and sums in words for receipts and contracts.

```js
import { toLatin, toCyrillic, normalize, numberToWords, sumToWords } from "imlo";

toLatin("Ўзбекистон Республикаси, маъно, поезд, цирк, милиция");
// → "Oʻzbekiston Respublikasi, maʼno, poyezd, sirk, militsiya"

toCyrillic("Toshkent shahri, O'zbekiston, Is'hoq, obyekt");
// → "Тошкент шаҳри, Ўзбекистон, Исҳоқ, объект"

normalize("o`zbek g’isht tog' ma‘no");
// → "oʻzbek gʻisht togʻ maʼno"   (U+02BB for oʻ gʻ, U+02BC for ʼ)

numberToWords(1234567);
// → "bir million ikki yuz oʻttiz toʻrt ming besh yuz oltmish yetti"

sumToWords(1250.5);
// → "ming ikki yuz ellik soʻm ellik tiyin"
```

## Install

```bash
npm install github:rahmonovme/imlo
```

Node 18+, ESM, types included. Works in the browser too — it is plain JavaScript with no Node APIs.

## What it handles

### Cyrillic → Latin (`toLatin`)

| Rule | Example |
|---|---|
| **е** is *ye* at the start of a word, after a vowel and after ъ / ь, *e* elsewhere | Ер → **Ye**r, поезд → po**ye**zd, бекат → b**e**kat |
| **ц** is *s* at the start and after a consonant, *ts* after a vowel | цирк → **s**irk, концерт → kon**s**ert, милиция → mili**ts**iya |
| **ъ** is dropped before е ё ю я, otherwise it is the tutuq belgisi | объект → obyekt, маъно → maʼno |
| **ь** is dropped | коньки → konki |
| Case is kept for two-letter sounds | Шаҳар → **Sh**ahar, ШАҲАР → **SH**AHAR |
| `{ apostrophe: "ascii" }` for systems that only take ASCII | Ўзбек → O'zbek |

### Latin → Cyrillic (`toCyrillic`)

Accepts any apostrophe style. *e* becomes **э** at the start of a word and after a vowel (ekran → экран,
poet → поэт), *ye* after a consonant gets a hard sign (obyekt → объект), and a separator between
*s* and *h* keeps them apart (Is'hoq → Исҳоқ, not Ишоқ).

### Apostrophes (`normalize`, `toAscii`)

Turns every variant into the official characters, leaves quotation marks around words alone
(`'Salom' dedi u` is untouched) and knows that *gʻ* can end a word (*togʻ, bogʻ*).

### Numbers and money (`numberToWords`, `sumToWords`)

Integers up to 10¹⁸ (pass a `bigint` or a digit string for big ones), negative numbers, Latin or
Cyrillic output, and `explicitOne: true` for the "bir yuz, bir ming" style used in financial
documents. `sumToWords` takes `currency` and `minor` for other currencies:

```js
sumToWords(12.3, { currency: "dollar", minor: "sent" }); // "oʻn ikki dollar oʻttiz sent"
sumToWords(5000, { script: "cyrillic" });                 // "беш минг сўм"
```

### Script detection (`detectScript`)

`"cyrillic" | "latin" | "mixed" | "none"` — useful for deciding whether a message needs converting.

## Command line

```bash
npx github:rahmonovme/imlo latin "Ўзбекистон"          # Oʻzbekiston
npx github:rahmonovme/imlo cyr  "Is'hoq"               # Исҳоқ
cat hujjat.txt | npx github:rahmonovme/imlo latin > hujjat-lotin.txt
npx github:rahmonovme/imlo sum 1250.50                  # ming ikki yuz ellik soʻm ellik tiyin
npx github:rahmonovme/imlo words 2024 --cyr             # икки минг йигирма тўрт
```

## Known limits

Script conversion follows rules, not a dictionary, so a few loanwords come out differently from
their dictionary spelling — for example *ts* in Latin stays **тс** (it cannot know that *militsiya*
is милиция), and Russian words with **ь** lose it on the way to Latin and do not get it back.
If you hit a word that matters for your use, please [open an issue](https://github.com/rahmonovme/imlo/issues)
with the expected spelling.

## Contributing

Bug reports with a real sentence and the expected output are the most useful thing you can send.
See [CONTRIBUTING](https://github.com/rahmonovme/.github/blob/main/CONTRIBUTING.md); run `npm test` before a pull request.

## License

[MIT](LICENSE) © [Ismoil Rahmonov](https://ismoilrahmonov.com)
