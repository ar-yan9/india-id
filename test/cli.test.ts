import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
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

function runStdin(args: string[], input: string): { code: number; out: string; err: string } {
  const r = spawnSync(process.execPath, [cli, ...args], { input, encoding: "utf8" });
  return { code: r.status ?? 1, out: r.stdout ?? "", err: r.stderr ?? "" };
}

test("cli scrub names the kinds of identifier it hid", () => {
  const { out } = run(["scrub", "pan abcpe1234f, call +919876543210"]);
  assert.deepEqual(JSON.parse(out).types, { pan: 1, phone: 1 });

  const stdin = runStdin(["scrub", "-"], "pan abcpe1234f\n");
  assert.deepEqual(JSON.parse(stdin.err).types, { pan: 1 });
});

test("cli scrubs a log on stdin and keeps the count off stdout", () => {
  const { code, out, err } = runStdin(["scrub", "-"], "pan abcpe1234f, call +919876543210\nclean line\n");
  assert.equal(code, 0);
  assert.equal(out, "pan XXXXXX234F, call +91XXXXXX3210\nclean line\n");
  assert.equal(JSON.parse(err).masked, 2);
  assert.equal(JSON.parse(err).lines, 3);
});

test("cli scrub on stdin keeps blank lines and a line with nothing to hide", () => {
  const { out, err } = runStdin(["scrub", "-"], "nothing here\n\n");
  assert.equal(out, "nothing here\n\n");
  assert.equal(JSON.parse(err).masked, 0);
});

test("cli scrub can fail a pipeline when it hid something", () => {
  const dirty = runStdin(["scrub", "-", "--fail-if-found"], "pan abcpe1234f\n");
  assert.equal(dirty.code, 1);
  assert.equal(dirty.out, "pan XXXXXX234F\n");

  const clean = runStdin(["scrub", "-", "--fail-if-found"], "nothing here\n");
  assert.equal(clean.code, 0);

  assert.equal(run(["scrub", "pan abcpe1234f", "--fail-if-found"]).code, 1);
  assert.equal(run(["scrub", "nothing here", "--fail-if-found"]).code, 0);
});

test("cli checks one value per line from stdin", () => {
  const { code, out } = runStdin(["phone", "-"], "+919876543210\n9876543210\n\n");
  const lines = out.trimEnd().split("\n");
  assert.equal(lines.length, 2);
  assert.equal(JSON.parse(lines[0]).valid, true);
  assert.equal(JSON.parse(lines[1]).normalized, "+919876543210");
  assert.equal(code, 0);
});

test("cli batch check fails when any value in the batch fails", () => {
  const { code, out } = runStdin(["pan", "-"], "abcpe1234f\nnope\n");
  const lines = out.trimEnd().split("\n");
  assert.equal(lines.length, 2);
  assert.equal(JSON.parse(lines[0]).valid, true);
  assert.equal(JSON.parse(lines[1]).valid, false);
  assert.equal(code, 1);
});
