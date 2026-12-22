import { verhoeffCheck } from "./verhoeff.js";

export interface Result {
  valid: boolean;
  normalized?: string;
  reason?: string;
}

/** Indian mobile: accepts +91/91/0 prefixes or bare 10 digits, series 6-9. */
export function phone(input: string): Result {
  const digits = input.replace(/[\s()-]/g, "").replace(/^\+/, "");
  let ten: string;
  if (/^91\d{10}$/.test(digits)) ten = digits.slice(2);
  else if (/^0\d{10}$/.test(digits)) ten = digits.slice(1);
  else if (/^\d{10}$/.test(digits)) ten = digits;
  else return { valid: false, reason: "expected 10 digits with optional +91/91/0 prefix" };
  if (!/^[6-9]/.test(ten)) return { valid: false, reason: "Indian mobile numbers start with 6, 7, 8 or 9" };
  return { valid: true, normalized: `+91${ten}` };
}

/** PAN: 5 letters, 4 digits, 1 letter. Fourth letter encodes holder type. */
export function pan(input: string): Result {
  const v = input.trim().toUpperCase();
  if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(v)) return { valid: false, reason: "expected format AAAAA9999A" };
  if (!/^[A-Z]{3}[PCHFATBLJG]/.test(v)) return { valid: false, reason: "4th character must be a valid holder-type letter" };
  return { valid: true, normalized: v };
}

/** Aadhaar: 12 digits, first digit 2-9, Verhoeff checksum. Format check only. */
export function aadhaar(input: string): Result {
  const v = input.replace(/[\s-]/g, "");
  if (!/^\d{12}$/.test(v)) return { valid: false, reason: "expected 12 digits" };
  if (!/^[2-9]/.test(v)) return { valid: false, reason: "Aadhaar numbers start with 2-9" };
  if (!verhoeffCheck(v)) return { valid: false, reason: "Verhoeff checksum failed" };
  return { valid: true, normalized: v.replace(/(\d{4})(\d{4})(\d{4})/, "$1 $2 $3") };
}

/** IFSC: 4 letters (bank), 0, then 6 alphanumeric (branch). */
export function ifsc(input: string): Result {
  const v = input.trim().toUpperCase();
  if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(v)) return { valid: false, reason: "expected format BBBB0BBBBBB (4 letters, 0, 6 alphanumeric)" };
  return { valid: true, normalized: v };
}

/** UPI handle: local@bank, letters/digits/./-/_ before the @. */
export function upi(input: string): Result {
  const v = input.trim().toLowerCase();
  if (!/^[a-z0-9._-]{2,256}@[a-z][a-z0-9]{1,63}$/.test(v)) return { valid: false, reason: "expected format name@bank" };
  return { valid: true, normalized: v };
}

/** GSTIN: 2 digits (state), 10-char PAN, entity code, Z, checksum character. */
export function gstin(input: string): Result {
  const v = input.trim().toUpperCase();
  if (!/^\d{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(v)) return { valid: false, reason: "expected format 22AAAAA0000A1Z5" };
  const panPart = v.slice(2, 12);
  if (!pan(panPart).valid) return { valid: false, reason: "embedded PAN is invalid" };
  const state = Number(v.slice(0, 2));
  if (!gstinStateOk(state)) {
    return { valid: false, reason: "state code must be 01-38, 97 (other territory) or 99 (centre jurisdiction)" };
  }
  if (!gstinChecksumOk(v)) return { valid: false, reason: "checksum character mismatch" };
  return { valid: true, normalized: v };
}

/**
 * GST state codes are 01-38 for states and union territories, plus two special
 * codes: 97 for Other Territory and 99 for Centre Jurisdiction (UN bodies,
 * embassies and similar). Treating 97 and 99 as typos turned away real
 * registrations, so they are allowed and the range check stays for the rest.
 */
function gstinStateOk(code: number): boolean {
  return (code >= 1 && code <= 38) || code === 97 || code === 99;
}

function gstinChecksumOk(v: string): boolean {
  const chars = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  let sum = 0;
  for (let i = 0; i < 14; i++) {
    const cp = chars.indexOf(v[i]);
    const prod = cp * (i % 2 === 0 ? 1 : 2);
    sum += Math.floor(prod / 36) + (prod % 36);
  }
  return v[14] === chars[(36 - (sum % 36)) % 36];
}

/** PIN code: 6 digits, and the first one is never 0 (9 is the army postal service). */
export function pincode(input: string): Result {
  const v = input.replace(/\s/g, "");
  if (!/^\d{6}$/.test(v)) return { valid: false, reason: "expected 6 digits" };
  if (v[0] === "0") return { valid: false, reason: "PIN codes do not start with 0" };
  return { valid: true, normalized: v };
}

/**
 * EPIC (voter ID) number: 3 letters then 7 digits.
 *
 * Format only. The letters are not a state code, whatever the folklore says:
 * they are issued in blocks and carry no geographic meaning a reader can rely
 * on, so this checks the shape and nothing else.
 */
export function epic(input: string): Result {
  const v = input.replace(/\s/g, "").toUpperCase();
  if (!/^[A-Z]{3}[0-9]{7}$/.test(v)) return { valid: false, reason: "expected 3 letters then 7 digits" };
  return { valid: true, normalized: v };
}

/**
 * MICR code: the 9 digits printed at the bottom of a cheque - 3 for the city,
 * 3 for the bank and 3 for the branch.
 *
 * Format only. The digits are not looked up in a bank directory, so a
 * well-formed code can still belong to no branch, and nothing here says the
 * cheque is genuine.
 */
export function micr(input: string): Result {
  const v = input.replace(/[\s-]/g, "");
  if (!/^\d{9}$/.test(v)) return { valid: false, reason: "expected 9 digits" };
  return { valid: true, normalized: v };
}

/**
 * Indian passport number: one letter followed by seven digits.
 *
 * Format only. The letter carries no meaning a reader can rely on and the
 * number is not checked against a passport register, so a well-formed value
 * says nothing about whether the passport exists or is still valid.
 */
export function passport(input: string): Result {
  const v = input.replace(/\s/g, "").toUpperCase();
  if (!/^[A-Z][0-9]{7}$/.test(v)) return { valid: false, reason: "expected one letter then 7 digits" };
  return { valid: true, normalized: v };
}

/**
 * Vehicle registration mark, in either the state series (KA 05 AB 1234) or the
 * Bharat series (22 BH 1234 AB).
 *
 * Format only. The two leading letters of a state-series mark are the state
 * code and the digits after them are the RTO, but neither is checked against a
 * register here, and spaces and hyphens are accepted on input and dropped on
 * normalisation.
 */
export function vehicle(input: string): Result {
  const v = input.replace(/[\s-]/g, "").toUpperCase();
  if (/^[A-Z]{2}[0-9]{1,2}[A-Z]{0,3}[0-9]{4}$/.test(v)) return { valid: true, normalized: v };
  if (/^[0-9]{2}BH[0-9]{4}[A-Z]{1,2}$/.test(v)) return { valid: true, normalized: v };
  return { valid: false, reason: "expected AA00AA0000 (state series) or 00BH0000AA (Bharat series)" };
}

/**
 * TAN: the tax deduction and collection account number, 4 letters, 5 digits and
 * a final letter (DELH12345E).
 *
 * Format only. The first three letters are the jurisdiction code and the fourth
 * is the holder type, but neither is checked against a register here.
 */
/**
 * The two-letter state/union-territory codes Indian registries print. Older
 * codes (OR, CT, UA, UK, TS) still appear on real records, so both spellings
 * pass. Shared by the CIN and driving-licence rules.
 */
const STATE_CODES = new Set([
  "AN", "AP", "AR", "AS", "BR", "CH", "CT", "CG", "DD", "DL", "DN", "GA", "GJ", "HR", "HP",
  "JK", "JH", "KA", "KL", "LD", "MH", "MP", "ML", "MN", "MZ", "NL", "OD", "OR", "PB", "PY",
  "RJ", "SK", "TN", "TS", "TG", "TR", "UA", "UK", "UP", "UT", "WB",
]);

/**
 * CIN: the 21-character company identification number MCA issues.
 * Format only: the number is checked for shape and a known state code, never
 * against the MCA register.
 */
export function cin(input: string): Result {
  const v = input.replace(/\s/g, "").toUpperCase();
  if (!/^[LU][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}$/.test(v))
    return { valid: false, reason: "expected format L99999AA9999AAA999999" };
  const state = v.slice(6, 8);
  if (!STATE_CODES.has(state)) return { valid: false, reason: `unknown state code ${state}` };
  return { valid: true, normalized: v };
}

/**
 * Driving licence: 15 characters, two-letter state code, two-digit RTO code,
 * four-digit issue year, seven-digit serial. Format only: the RTO and the
 * serial are not looked up in the transport register.
 */
export function dl(input: string): Result {
  const v = input.replace(/[\s-]/g, "").toUpperCase();
  if (!/^[A-Z]{2}[0-9]{13}$/.test(v)) return { valid: false, reason: "expected format AA9999999999999" };
  const state = v.slice(0, 2);
  if (!STATE_CODES.has(state)) return { valid: false, reason: `unknown state code ${state}` };
  const year = Number(v.slice(4, 8));
  if (year < 1939 || year > new Date().getFullYear())
    return { valid: false, reason: `issue year ${year} out of range` };
  return { valid: true, normalized: v };
}

export function tan(input: string): Result {
  const v = input.replace(/\s/g, "").toUpperCase();
  if (!/^[A-Z]{4}[0-9]{5}[A-Z]$/.test(v)) return { valid: false, reason: "expected format AAAA99999A" };
  return { valid: true, normalized: v };
}
