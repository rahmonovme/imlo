export const OKINA: "\u02BB";
export const TUTUQ: "\u02BC";

export interface ApostropheOptions {
  /** "unicode" (default) writes oʻ gʻ ʼ; "ascii" writes o' g' ' */
  apostrophe?: "unicode" | "ascii";
}
export interface NumberOptions {
  /** "bir yuz", "bir ming" — as in financial documents. Default false. */
  explicitOne?: boolean;
  script?: "latin" | "cyrillic";
}
export interface SumOptions extends NumberOptions {
  /** Major unit, default "soʻm". */
  currency?: string;
  /** Minor unit, default "tiyin"; null drops it. */
  minor?: string | null;
}

export function toLatin(text: string, opts?: ApostropheOptions): string;
export function toCyrillic(text: string): string;
export function normalize(text: string, opts?: ApostropheOptions): string;
export function toAscii(text: string): string;
export function numberToWords(value: number | bigint | string, opts?: NumberOptions): string;
export function sumToWords(amount: number | string, opts?: SumOptions): string;
export function detectScript(text: string): "cyrillic" | "latin" | "mixed" | "none";

declare const imlo: {
  toLatin: typeof toLatin; toCyrillic: typeof toCyrillic; normalize: typeof normalize;
  toAscii: typeof toAscii; numberToWords: typeof numberToWords; sumToWords: typeof sumToWords;
  detectScript: typeof detectScript;
};
export default imlo;
