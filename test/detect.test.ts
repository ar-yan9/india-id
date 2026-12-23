import { test } from "node:test";
import assert from "node:assert/strict";
import { detect } from "../src/index.js";

test("detect names each identifier it knows", () => {
  assert.equal(detect("29ABCPE1234F1Z7"), "gstin");
  assert.equal(detect("U74999KA2016PTC098765"), "cin");
  assert.equal(detect("KA0520190001234"), "dl");
  assert.equal(detect("ABCPE1234F"), "pan");
  assert.equal(detect("DELH12345E"), "tan");
  assert.equal(detect("A1234567"), "passport");
  assert.equal(detect("SBIN0001234"), "ifsc");
  assert.equal(detect("KA05AB1234"), "vehicle");
  assert.equal(detect("ABC1234567"), "epic");
  assert.equal(detect("400002015"), "micr");
  assert.equal(detect("560001"), "pincode");
  assert.equal(detect("name@oksbi"), "upi");
  assert.equal(detect("9876543210"), "phone");
});

test("detect trims before it decides", () => {
  assert.equal(detect("  sbin0001234  "), "ifsc");
  assert.equal(detect("+91 98765 43210"), "phone");
  assert.equal(detect("ka 05 ab 1234"), "vehicle");
});

test("detect says nothing when nothing matches", () => {
  assert.equal(detect(""), null);
  assert.equal(detect("   "), null);
  assert.equal(detect("hello"), null);
  assert.equal(detect("12345"), null);
});
