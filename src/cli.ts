#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { phone, pan, aadhaar, ifsc, upi, gstin, pincode, epic, micr, passport, vehicle, tan, cin, dl } from "./validators.js";
import { detect } from "./detect.js";
import { mask, scrub } from "./mask.js";

const checkers: Record<string, (v: string) => ReturnType<typeof phone>> = {
  phone, pan, aadhaar, ifsc, upi, gstin, pincode, epic, micr, passport, vehicle, tan, cin, dl,
};

const argv = process.argv.slice(2);
// --fail-if-found turns scrub into a gate a pipeline can read: the cleaned
// text still goes to stdout, and the exit code says whether anything was
// hidden, so a build step can refuse a log that carried identifiers.
const failIfFound = argv.includes("--fail-if-found");
const [type, value] = argv.filter((arg) => arg !== "--fail-if-found");
if (type === "detect" && value) {
  // detect answers with a type name, not a Result, so it is not one of the checkers
  const found = detect(value);
  console.log(JSON.stringify({ type: "detect", input: value, found }));
  process.exit(found ? 0 : 1);
}
if (type === "mask" && value) {
  // The masked form only: printing the input back would put the identifier in
  // the log this command exists to keep it out of.
  const found = detect(value);
  const masked = mask(value);
  console.log(JSON.stringify({ type: "mask", found, masked }));
  process.exit(masked ? 0 : 1);
}
if (type === "scrub" && value === "-") {
  // A log is a file, not one quoted argument: read it on stdin, write the
  // scrubbed text to stdout so the result can be piped onward, and keep the
  // count on stderr where it cannot end up inside the cleaned log.
  const input = readFileSync(0, "utf8");
  const lines = input.split("\n");
  let masked = 0;
  const types: Record<string, number> = {};
  const cleaned = lines.map((line) => {
    const result = scrub(line);
    masked += result.masked;
    for (const [kind, n] of Object.entries(result.types)) {
      types[kind] = (types[kind] ?? 0) + (n ?? 0);
    }
    return result.text;
  });
  process.stdout.write(cleaned.join("\n"));
  process.stderr.write(`${JSON.stringify({ type: "scrub", lines: lines.length, masked, types })}\n`);
  process.exit(failIfFound && masked > 0 ? 1 : 0);
}
if (type === "scrub" && value) {
  // The scrubbed line and how many values it hid: the count is what tells a
  // reader whether to trust the output for this kind of text.
  const { text, masked, types } = scrub(value);
  console.log(JSON.stringify({ type: "scrub", masked, types, text }));
  process.exit(failIfFound && masked > 0 ? 1 : 0);
}
if (value === "-" && type && type in checkers) {
  // One value per line from stdin, one JSON line per value: checking a column of
  // numbers out of a file is the same job as checking one, done many times, and
  // it should not need a shell loop. Blank lines are skipped; the exit code is
  // 1 if any value failed, so a pipeline can gate on the whole batch.
  const lines = readFileSync(0, "utf8").split("\n").map((line) => line.trim()).filter((line) => line !== "");
  let anyInvalid = false;
  for (const line of lines) {
    const r = checkers[type](line);
    if (!r.valid) anyInvalid = true;
    console.log(JSON.stringify({ type, input: line, ...r }));
  }
  process.exit(anyInvalid ? 1 : 0);
}
if (!type || !value || !(type in checkers)) {
  console.error("usage: india-id <phone|pan|aadhaar|ifsc|upi|gstin|pincode|epic|micr|passport|vehicle|tan|cin|dl|detect|mask|scrub> <value>");
  process.exit(2);
}
const r = checkers[type](value);
console.log(JSON.stringify({ type, input: value, ...r }));
process.exit(r.valid ? 0 : 1);
