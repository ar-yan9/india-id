/**
 * Which identifier is this? A small helper for logs and forms: given one
 * string, say what it looks like instead of making the caller try every
 * validator in turn.
 *
 * The answer is the first type that accepts the value, checked in the order
 * below. The order runs from the most distinctive shapes to the plainest, so
 * a value that could read two ways is reported as the type whose shape it
 * matches more exactly. A value nothing accepts comes back as null: guessing
 * a type from a near miss would be worse than saying "I do not know".
 */
import { aadhaar, cin, dl, epic, gstin, ifsc, micr, pan, passport, phone, pincode, tan, upi, vehicle } from "./validators.js";

/** The identifiers `detect` can name. */
export type IdentifierType =
  | "gstin"
  | "cin"
  | "dl"
  | "aadhaar"
  | "pan"
  | "tan"
  | "passport"
  | "ifsc"
  | "vehicle"
  | "epic"
  | "micr"
  | "pincode"
  | "upi"
  | "phone";

const checks: ReadonlyArray<[IdentifierType, (v: string) => { valid: boolean }]> = [
  ["gstin", gstin],
  ["cin", cin],
  ["dl", dl],
  ["aadhaar", aadhaar],
  ["pan", pan],
  ["tan", tan],
  ["passport", passport],
  ["ifsc", ifsc],
  ["vehicle", vehicle],
  ["epic", epic],
  ["micr", micr],
  ["pincode", pincode],
  ["upi", upi],
  ["phone", phone],
];

/** The identifier type a value looks like, or null when it looks like none. */
export function detect(input: string): IdentifierType | null {
  const value = input.trim();
  if (!value) return null;
  for (const [type, check] of checks) {
    if (check(value).valid) return type;
  }
  return null;
}
