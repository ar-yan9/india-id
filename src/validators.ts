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
  if (state < 1 || state > 38) return { valid: false, reason: "state code must be 01-38" };
  if (!gstinChecksumOk(v)) return { valid: false, reason: "checksum character mismatch" };
  return { valid: true, normalized: v };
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
