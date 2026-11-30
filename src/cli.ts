#!/usr/bin/env node
import { phone, pan, aadhaar, ifsc, upi, gstin } from "./validators.js";

const checkers: Record<string, (v: string) => ReturnType<typeof phone>> = {
  phone, pan, aadhaar, ifsc, upi, gstin,
};

const [type, value] = process.argv.slice(2);
if (!type || !value || !(type in checkers)) {
  console.error("usage: bharat-id <phone|pan|aadhaar|ifsc|upi|gstin> <value>");
  process.exit(2);
}
const r = checkers[type](value);
console.log(JSON.stringify({ type, input: value, ...r }));
process.exit(r.valid ? 0 : 1);
