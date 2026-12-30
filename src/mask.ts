/**
 * Masking helpers for logs and screenshots.
 *
 * A validator tells you a value is well formed; it does not make the value safe
 * to print. These keep the tail that a person recognises and hide the rest, and
 * they never invent a value: an input that is not the expected shape comes back
 * as null instead of a half-masked string a reader could mistake for the real
 * one.
 */
import { detect, type IdentifierType } from "./detect.js";

/** Aadhaar: 12 digits in, `XXXX XXXX 1234` out. */
export function maskAadhaar(input: string): string | null {
  const v = input.replace(/[\s-]/g, "");
  if (!/^\d{12}$/.test(v)) return null;
  return `XXXX XXXX ${v.slice(-4)}`;
}

/** PAN: 10 characters in, `XXXXXX234F` out. */
export function maskPan(input: string): string | null {
  const v = input.trim().toUpperCase();
  if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(v)) return null;
  return `XXXXXX${v.slice(-4)}`;
}

/** Phone: any accepted form in, `+91XXXXXX3210` out. */
export function maskPhone(input: string): string | null {
  const digits = input.replace(/[\s()-]/g, "").replace(/^\+/, "");
  let ten: string | null = null;
  if (/^91\d{10}$/.test(digits)) ten = digits.slice(2);
  else if (/^0\d{10}$/.test(digits)) ten = digits.slice(1);
  else if (/^\d{10}$/.test(digits)) ten = digits;
  if (ten === null) return null;
  return `+91XXXXXX${ten.slice(-4)}`;
}

/** GSTIN: 15 characters in, `XXXXXXXXXXX1Z7` out - the last four survive. */
export function maskGstin(input: string): string | null {
  const v = input.trim().toUpperCase();
  if (!/^\d{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(v)) return null;
  return `${"X".repeat(11)}${v.slice(-4)}`;
}

/** CIN: 21 characters in, `XXXXXXXXXXXXXXXXX8765` out. */
export function maskCin(input: string): string | null {
  const v = input.replace(/\s/g, "").toUpperCase();
  if (!/^[LU][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}$/.test(v)) return null;
  return `${"X".repeat(17)}${v.slice(-4)}`;
}

/** Driving licence: 15 characters in, `XXXXXXXXXXX1234` out. */
export function maskDl(input: string): string | null {
  const v = input.replace(/[\s-]/g, "").toUpperCase();
  if (!/^[A-Z]{2}[0-9]{13}$/.test(v)) return null;
  return `${"X".repeat(11)}${v.slice(-4)}`;
}

/** IFSC: 11 characters in, `XXXXXXX1234` out - the branch code survives. */
export function maskIfsc(input: string): string | null {
  const v = input.trim().toUpperCase();
  if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(v)) return null;
  return `${"X".repeat(7)}${v.slice(-4)}`;
}

/** EPIC: 10 characters in, `XXXXXX4567` out. */
export function maskEpic(input: string): string | null {
  const v = input.trim().toUpperCase();
  if (!/^[A-Z]{3}[0-9]{7}$/.test(v)) return null;
  return `${"X".repeat(6)}${v.slice(-4)}`;
}

/** Vehicle registration: `AA00AA0000` in, `XXXXXX1234` out. */
export function maskVehicle(input: string): string | null {
  const v = input.replace(/[\s-]/g, "").toUpperCase();
  if (!/^[A-Z]{2}[0-9]{2}[A-Z]{0,3}[0-9]{4}$/.test(v)) return null;
  return `${"X".repeat(v.length - 4)}${v.slice(-4)}`;
}

/** Passport: one letter and seven digits in, `XXXXX4567` out. */
export function maskPassport(input: string): string | null {
  const v = input.trim().toUpperCase();
  if (!/^[A-Z][0-9]{7}$/.test(v)) return null;
  return `${"X".repeat(5)}${v.slice(-4)}`;
}

/**
 * UPI: `name@bank` in, `XXXX@bank` out. The handle is what a support person
 * needs to see; the part that names the person is what has to go.
 */
export function maskUpi(input: string): string | null {
  const v = input.trim().toLowerCase();
  const at = v.lastIndexOf("@");
  if (at < 1 || at === v.length - 1) return null;
  const handle = v.slice(at + 1);
  if (!/^[a-z][a-z0-9]{1,}$/.test(handle)) return null;
  return `XXXX@${handle}`;
}

/** TAN: four letters, five digits and a letter in, `XXXXXX345B` out. */
export function maskTan(input: string): string | null {
  const v = input.replace(/\s/g, "").toUpperCase();
  if (!/^[A-Z]{4}[0-9]{5}[A-Z]$/.test(v)) return null;
  return `${"X".repeat(6)}${v.slice(-4)}`;
}

/** MICR: nine digits in, `XXXXX2015` out. */
export function maskMicr(input: string): string | null {
  const v = input.replace(/[\s-]/g, "");
  if (!/^\d{9}$/.test(v)) return null;
  return `${"X".repeat(5)}${v.slice(-4)}`;
}

/** PIN code: six digits in, `XX0001` out. A PIN is a place, not a person, but
 * the masker keeps one shape for every identifier so a caller never has to
 * decide which strings are safe to print. */
export function maskPincode(input: string): string | null {
  const v = input.replace(/\s/g, "");
  if (!/^\d{6}$/.test(v) || v[0] === "0") return null;
  return `${"X".repeat(4)}${v.slice(-2)}`;
}

/** Which masker answers for a type `detect` can name. */
const maskers: Record<IdentifierType, (input: string) => string | null> = {
  aadhaar: maskAadhaar,
  cin: maskCin,
  dl: maskDl,
  epic: maskEpic,
  gstin: maskGstin,
  ifsc: maskIfsc,
  micr: maskMicr,
  pan: maskPan,
  passport: maskPassport,
  phone: maskPhone,
  pincode: maskPincode,
  tan: maskTan,
  upi: maskUpi,
  vehicle: maskVehicle,
};

/**
 * Mask any identifier this library can name. The type is detected first, so a
 * caller holding a string from a log does not have to know what it is; a value
 * nothing recognises comes back as null rather than a half-masked guess.
 */
export function mask(input: string): string | null {
  const type = detect(input);
  if (!type) return null;
  return maskers[type](input);
}

/** A scrubbed text, and how many identifiers were replaced in it. */
export interface Scrubbed {
  text: string;
  masked: number;
  /**
   * How many of each identifier were hidden. The count says something was
   * hidden; this says what kind of data the line carried, which is what
   * decides whether the line can be shared at all.
   */
  types: Partial<Record<IdentifierType, number>>;
}

/**
 * Mask every identifier inside a longer string, such as a log line.
 *
 * Only whole whitespace-separated tokens are considered, and the punctuation
 * around a token is kept: "PAN ABCPE1234F," becomes "PAN XXXXXX234F,". That
 * limit is the honest one - an identifier split by spaces, like a 12-digit
 * number typed in groups of four, is not one token and is not caught. This is
 * a scrubber for logs that print one value per token, not a promise that a
 * text is safe to publish; read the count it returns and look at the result.
 */
export function scrub(input: string): Scrubbed {
  let masked = 0;
  const types: Partial<Record<IdentifierType, number>> = {};
  const count = (type: IdentifierType | null): void => {
    if (type) types[type] = (types[type] ?? 0) + 1;
  };
  // Identifiers people type in groups are the shape the token pass cannot see:
  // an Aadhaar printed "2999 1234 5673" is three tokens, and so is a phone with
  // its country code separated. They are caught before the token pass, which
  // then works on what is left.
  const joined = input
    .replace(/\+91[ -]?\d{5}[ -]\d{5}\b/g, (match) => {
      const hidden = maskPhone(match);
      if (!hidden) return match;
      masked += 1;
      count("phone");
      return hidden;
    })
    .replace(/\b\d{4}[ -]\d{4}[ -]\d{4}\b/g, (match) => {
      const hidden = maskAadhaar(match);
      if (!hidden) return match;
      masked += 1;
      count("aadhaar");
      return hidden;
    });
  const text = joined
    .split(/(\s+)/)
    .map((token) => {
      if (!token || /^\s+$/.test(token)) return token;
      // A leading "+" belongs to the phone number, so it is not treated as punctuation.
      const lead = token.match(/^[^A-Za-z0-9+]*/)?.[0] ?? "";
      const trail = token.match(/[^A-Za-z0-9]*$/)?.[0] ?? "";
      const core = token.slice(lead.length, token.length - trail.length);
      if (!core) return token;
      const hidden = mask(core);
      if (!hidden) return token;
      masked += 1;
      count(detect(core));
      return `${lead}${hidden}${trail}`;
    })
    .join("");
  return { text, masked, types };
}
