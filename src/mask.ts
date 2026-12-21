/**
 * Masking helpers for logs and screenshots.
 *
 * A validator tells you a value is well formed; it does not make the value safe
 * to print. These keep the tail that a person recognises and hide the rest, and
 * they never invent a value: an input that is not the expected shape comes back
 * as null instead of a half-masked string a reader could mistake for the real
 * one.
 */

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
