#!/usr/bin/env node
import { phone, pan, aadhaar, ifsc, upi, gstin, pincode, epic, micr, passport, vehicle, tan, cin, dl } from "./validators.js";
import { detect } from "./detect.js";

const checkers: Record<string, (v: string) => ReturnType<typeof phone>> = {
  phone, pan, aadhaar, ifsc, upi, gstin, pincode, epic, micr, passport, vehicle, tan, cin, dl,
};

const [type, value] = process.argv.slice(2);
if (type === "detect" && value) {
  // detect answers with a type name, not a Result, so it is not one of the checkers
  const found = detect(value);
  console.log(JSON.stringify({ type: "detect", input: value, found }));
  process.exit(found ? 0 : 1);
}
if (!type || !value || !(type in checkers)) {
  console.error("usage: india-id <phone|pan|aadhaar|ifsc|upi|gstin|pincode|epic|micr|passport|vehicle|tan|cin|dl|detect> <value>");
  process.exit(2);
}
const r = checkers[type](value);
console.log(JSON.stringify({ type, input: value, ...r }));
process.exit(r.valid ? 0 : 1);
