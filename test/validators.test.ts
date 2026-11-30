import { test } from "node:test";
import assert from "node:assert/strict";
import { phone, pan, aadhaar, ifsc, upi, gstin, verhoeffCheck, verhoeffDigit } from "../src/index.js";

test("phone normalizes to E.164", () => {
  assert.deepEqual(phone("9876543210"), { valid: true, normalized: "+919876543210" });
  assert.deepEqual(phone("+91 98765 43210"), { valid: true, normalized: "+919876543210" });
  assert.deepEqual(phone("919876543210"), { valid: true, normalized: "+919876543210" });
  assert.deepEqual(phone("09876543210"), { valid: true, normalized: "+919876543210" });
});

test("phone rejects bad series and lengths", () => {
  assert.equal(phone("1234567890").valid, false);
  assert.equal(phone("5876543210").valid, false);
  assert.equal(phone("987654321").valid, false);
  assert.equal(phone("+9198765432100").valid, false);
});

test("verhoeff canonical vector and round trip", () => {
  assert.equal(verhoeffDigit("2363"), "4");
  assert.equal(verhoeffCheck("23634"), true);
  const body = "29991234567";
  const withCheck = body + verhoeffDigit(body);
  assert.equal(verhoeffCheck(withCheck), true);
  assert.equal(verhoeffCheck(body + "0"), false);
});

test("aadhaar validates checksum and format", () => {
  const body = "29991234567";
  const good = body + verhoeffDigit(body);
  assert.equal(aadhaar(good).valid, true);
  assert.equal(aadhaar("123456789012").valid, false);
  const wrong = body + String((Number(verhoeffDigit(body)) + 1) % 10);
  assert.equal(aadhaar(wrong).valid, false);
});

test("pan format and holder letter", () => {
  assert.deepEqual(pan("abcpe1234f"), { valid: true, normalized: "ABCPE1234F" });
  assert.equal(pan("ABCZE1234F").valid, false);
  assert.equal(pan("ABCD1234FA").valid, false);
});

test("ifsc format", () => {
  assert.deepEqual(ifsc("sbin0001234"), { valid: true, normalized: "SBIN0001234" });
  assert.equal(ifsc("SBIN1001234").valid, false);
});

test("upi handle", () => {
  assert.deepEqual(upi("Name.Sur-Name@OKSBI"), { valid: true, normalized: "name.sur-name@oksbi" });
  assert.equal(upi("bad handle@oksbi").valid, false);
  assert.equal(upi("nobank@").valid, false);
});

test("gstin full checksum", () => {
  const chars = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const body14 = "29ABCPE1234F1Z";
  let sum = 0;
  for (let i = 0; i < 14; i++) {
    const cp = chars.indexOf(body14[i]);
    const prod = cp * (i % 2 === 0 ? 1 : 2);
    sum += Math.floor(prod / 36) + (prod % 36);
  }
  const good = body14 + chars[(36 - (sum % 36)) % 36];
  assert.equal(gstin(good).valid, true);
  const bad = body14 + chars[(36 - (sum % 36) + 1) % 36];
  assert.equal(gstin(bad).valid, false);
  assert.equal(gstin("99ABCPE1234F1ZA").valid, false);
});
