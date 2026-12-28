import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const cli = join(here, "..", "src", "cli.js");

function run(args: string[]): { code: number; out: string } {
  try {
    const out = execFileSync(process.execPath, [cli, ...args], { encoding: "utf8" });
    return { code: 0, out };
  } catch (error) {
    const failed = error as { status?: number; stdout?: string };
    return { code: failed.status ?? 1, out: failed.stdout ?? "" };
  }
}

test("cli answers valid input with exit 0 and normalised JSON", () => {
  const { code, out } = run(["pincode", "560 001"]);
  assert.equal(code, 0);
  const body = JSON.parse(out);
  assert.equal(body.valid, true);
  assert.equal(body.normalized, "560001");
});

test("cli answers invalid input with exit 1", () => {
  const { code, out } = run(["pincode", "0123"]);
  assert.equal(code, 1);
  assert.equal(JSON.parse(out).valid, false);
});

test("cli refuses an unknown validator with exit 2", () => {
  const { code, out } = run(["nonsense", "x"]);
  assert.equal(code, 2);
  assert.equal(out, "");
});

test("cli detect names the identifier and exits 0", () => {
  const { code, out } = run(["detect", "29ABCPE1234F1Z7"]);
  assert.equal(code, 0);
  assert.equal(JSON.parse(out).found, "gstin");
});

test("cli detect exits 1 when nothing matches", () => {
  const { code, out } = run(["detect", "hello"]);
  assert.equal(code, 1);
  assert.equal(JSON.parse(out).found, null);
});

test("cli masks a value and does not echo it", () => {
  const { code, out } = run(["mask", "2999 1234 5673"]);
  assert.equal(code, 0);
  const body = JSON.parse(out);
  assert.equal(body.type, "mask");
  assert.equal(body.found, "aadhaar");
  assert.equal(body.masked, "XXXX XXXX 5673");
  assert.equal(out.includes("2999"), false);
});

test("cli refuses a value it cannot name", () => {
  const { code, out } = run(["mask", "hello world"]);
  assert.equal(code, 1);
  assert.deepEqual(JSON.parse(out), { type: "mask", found: null, masked: null });
});

test("cli scrubs a line and says how many values it hid", () => {
  const { code, out } = run(["scrub", "pan abcpe1234f, call +919876543210"]);
  assert.equal(code, 0);
  const body = JSON.parse(out);
  assert.equal(body.type, "scrub");
  assert.equal(body.masked, 2);
  assert.equal(body.text, "pan XXXXXX234F, call +91XXXXXX3210");
});
