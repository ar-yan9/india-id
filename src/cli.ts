#!/usr/bin/env node
import { phone, pan, aadhaar, ifsc, upi, gstin, pincode, epic, micr, passport, vehicle, tan, cin, dl } from "./validators.js";

const checkers: Record<string, (v: string) => ReturnType<typeof phone>> = {
  phone, pan, aadhaar, ifsc, upi, gstin, pincode, epic, micr, passport, vehicle, tan, cin, dl,
};

const [type, value] = process.argv.slice(2);
if (!type || !value || !(type in checkers)) {
  console.error("usage: india-id <phone|pan|aadhaar|ifsc|upi|gstin|pincode|epic|micr|passport|vehicle|tan|cin|dl> <value>");
  process.exit(2);
}
const r = checkers[type](value);
console.log(JSON.stringify({ type, input: value, ...r }));
process.exit(r.valid ? 0 : 1);
