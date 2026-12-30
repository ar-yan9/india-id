import { test } from "node:test";
import assert from "node:assert/strict";
import { phone, pan, aadhaar, ifsc, upi, gstin, pincode, epic, micr, passport, vehicle, tan, cin, dl, maskAadhaar, maskPan, maskPhone, maskGstin, maskCin, maskDl, maskIfsc, maskEpic, maskVehicle, maskPassport, maskUpi, maskTan, maskMicr, maskPincode, mask, scrub, verhoeffCheck, verhoeffDigit } from "../src/index.js";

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
  // 99 is a real state code now, so this one is rejected for its check character alone
  assert.equal(gstin("99ABCPE1234F1ZA").valid, false);
});

test("gstin accepts the two special state codes", () => {
  // 97 is Other Territory, 99 is Centre Jurisdiction: real registrations, not typos
  assert.equal(gstin("97ABCPE1234F1Z4").valid, true);
  assert.equal(gstin("99ABCPE1234F1Z0").valid, true);
  assert.equal(gstin("29ABCPE1234F1Z7").valid, true);
});

test("gstin still rejects a state code that does not exist", () => {
  // 98 with a correct check character, so only the state rule can reject it
  const r = gstin("98ABCPE1234F1Z2");
  assert.equal(r.valid, false);
  assert.match(r.reason ?? "", /state code/);
});

test("pincode checks six digits and a real leading digit", () => {
  assert.deepEqual(pincode("110001"), { valid: true, normalized: "110001" });
  assert.deepEqual(pincode(" 560 001 "), { valid: true, normalized: "560001" });
  assert.deepEqual(pincode("900001"), { valid: true, normalized: "900001" });
  assert.equal(pincode("011001").valid, false);
  assert.equal(pincode("1100011").valid, false);
  assert.equal(pincode("11000a").valid, false);
  assert.equal(pincode("").valid, false);
});

test("epic checks 3 letters then 7 digits", () => {
  assert.deepEqual(epic("ABC1234567"), { valid: true, normalized: "ABC1234567" });
  assert.deepEqual(epic(" abc 1234567 "), { valid: true, normalized: "ABC1234567" });
});

test("epic rejects the near misses", () => {
  assert.equal(epic("AB1234567").valid, false);
  assert.equal(epic("ABCD1234567").valid, false);
  assert.equal(epic("ABC123456").valid, false);
  assert.equal(epic("ABC12345678").valid, false);
  assert.equal(epic("1234567890").valid, false);
  assert.equal(epic("ABC123456A").valid, false);
  assert.equal(epic("").valid, false);
});

test("micr checks nine digits", () => {
  assert.deepEqual(micr("400 002 015"), { valid: true, normalized: "400002015" });
  assert.deepEqual(micr("400-002-015"), { valid: true, normalized: "400002015" });
  assert.equal(micr("40000201").valid, false);
  assert.equal(micr("4000020155").valid, false);
  assert.equal(micr("40000A015").valid, false);
  assert.equal(micr("").valid, false);
});

test("passport checks one letter then seven digits", () => {
  assert.deepEqual(passport("a1234567"), { valid: true, normalized: "A1234567" });
  assert.deepEqual(passport(" A1234567 "), { valid: true, normalized: "A1234567" });
  assert.equal(passport("AB1234567").valid, false);
  assert.equal(passport("A123456").valid, false);
  assert.equal(passport("11234567").valid, false);
  assert.equal(passport("A12345678").valid, false);
});

test("vehicle registration accepts the state and Bharat series", () => {
  assert.deepEqual(vehicle("ka 05 ab 1234"), { valid: true, normalized: "KA05AB1234" });
  assert.deepEqual(vehicle("KA-05-1234"), { valid: true, normalized: "KA051234" });
  assert.deepEqual(vehicle("22 BH 1234 AA"), { valid: true, normalized: "22BH1234AA" });
  assert.equal(vehicle("K105AB1234").valid, false);
  assert.equal(vehicle("KA05AB123").valid, false);
  assert.equal(vehicle("22BH1234").valid, false);
});

test("tan checks four letters, five digits and a letter", () => {
  assert.deepEqual(tan("delh12345e"), { valid: true, normalized: "DELH12345E" });
  assert.deepEqual(tan(" DELH 12345 E "), { valid: true, normalized: "DELH12345E" });
  assert.equal(tan("DEL12345E").valid, false);
  assert.equal(tan("DELH1234E").valid, false);
  assert.equal(tan("DELH12345").valid, false);
});

test("cin checks the 21-character shape and the state code", () => {
  assert.deepEqual(cin("u74999ka2016ptc098765"), { valid: true, normalized: "U74999KA2016PTC098765" });
  assert.deepEqual(cin(" U74999 KA 2016 PTC 098765 "), { valid: true, normalized: "U74999KA2016PTC098765" });
  assert.deepEqual(cin("L01111OR1949PLC000001"), { valid: true, normalized: "L01111OR1949PLC000001" });
  assert.equal(cin("U74999ZZ2016PTC098765").valid, false);
  assert.equal(cin("X74999KA2016PTC098765").valid, false);
  assert.equal(cin("U7499KA2016PTC098765").valid, false);
  assert.equal(cin("U74999KA2016PTC09876").valid, false);
});

test("dl checks the 15-character shape, the state and the year", () => {
  assert.deepEqual(dl("ka05 2019 0001234"), { valid: true, normalized: "KA0520190001234" });
  assert.deepEqual(dl("ka-05-2019-0001234"), { valid: true, normalized: "KA0520190001234" });
  assert.deepEqual(dl("dl0120180009876"), { valid: true, normalized: "DL0120180009876" });
  assert.equal(dl("ZZ0520190001234").valid, false);
  assert.equal(dl("KA052019000123").valid, false);
  assert.equal(dl("KA0518000001234").valid, false);
  assert.equal(dl("K10520190001234").valid, false);
});

test("masks keep the tail and hide the rest", () => {
  assert.equal(maskAadhaar("2999 1234 5673"), "XXXX XXXX 5673");
  assert.equal(maskPan("abcpe1234f"), "XXXXXX234F");
  assert.equal(maskPhone("+91 98765 43210"), "+91XXXXXX3210");
  assert.equal(maskPhone("9876543210"), "+91XXXXXX3210");
});

test("masks cover the newer identifiers too", () => {
  assert.equal(maskGstin("29abcpe1234f1z7"), "XXXXXXXXXXXF1Z7");
  assert.equal(maskCin("u74999ka2016ptc098765"), "XXXXXXXXXXXXXXXXX8765");
  assert.equal(maskDl("ka05 2019 0001234"), "XXXXXXXXXXX1234");
});

test("masks cover every identifier that keeps a tail", () => {
  assert.equal(maskIfsc("sbin0001234"), "XXXXXXX1234");
  assert.equal(maskEpic("abc1234567"), "XXXXXX4567");
  assert.equal(maskVehicle("ka05ab1234"), "XXXXXX1234");
  assert.equal(maskPassport("a1234567"), "XXXXX4567");
  assert.equal(maskUpi("Name@OKSBI"), "XXXX@oksbi");
});

test("masks refuse a shape they do not understand", () => {
  assert.equal(maskAadhaar("12345"), null);
  assert.equal(maskPan("not-a-pan"), null);
  assert.equal(maskPhone("12345"), null);
  assert.equal(maskGstin("29abcpe1234f1z"), null);
  assert.equal(maskCin("u74999ka2016ptc09876"), null);
  assert.equal(maskDl("ka05 2019 000123"), null);
  assert.equal(maskIfsc("sbin001234"), null);
  assert.equal(maskEpic("ab1234567"), null);
  assert.equal(maskVehicle("ka05ab123"), null);
  assert.equal(maskPassport("1234567"), null);
  assert.equal(maskUpi("no-handle"), null);
});

test("masks cover the identifiers that had none", () => {
  assert.equal(maskTan("delh12345b"), "XXXXXX345B");
  assert.equal(maskMicr("400 002 015"), "XXXXX2015");
  assert.equal(maskPincode("560 001"), "XXXX01");
  assert.equal(maskTan("not-a-tan"), null);
  assert.equal(maskMicr("40000201"), null);
  assert.equal(maskPincode("011001"), null);
});

test("mask finds the type itself and never guesses", () => {
  assert.equal(mask("2999 1234 5673"), "XXXX XXXX 5673");
  assert.equal(mask("abcpe1234f"), "XXXXXX234F");
  assert.equal(mask("+91 98765 43210"), "+91XXXXXX3210");
  assert.equal(mask("29ABCPE1234F1Z7"), "XXXXXXXXXXXF1Z7");
  assert.equal(mask("name@okhdfcbank"), "XXXX@okhdfcbank");
  assert.equal(mask("hello world"), null);
  assert.equal(mask(""), null);
});

test("scrub hides every identifier in a line and keeps the punctuation", () => {
  const line = "worker +919876543210 pan abcpe1234f, aadhaar 2999 1234 5673";
  const { text, masked } = scrub(line);
  assert.equal(masked, 3);
  assert.equal(text, "worker +91XXXXXX3210 pan XXXXXX234F, aadhaar XXXX XXXX 5673");
});

test("scrub leaves a line with no identifier alone", () => {
  const { text, masked } = scrub("nothing to hide here");
  assert.equal(masked, 0);
  assert.equal(text, "nothing to hide here");
});

test("scrub catches an identifier typed in groups", () => {
  const spacedAadhaar = scrub("aadhaar 2999 1234 5673 on file");
  assert.equal(spacedAadhaar.masked, 1);
  assert.equal(spacedAadhaar.text, "aadhaar XXXX XXXX 5673 on file");

  const spacedPhone = scrub("call +91 98765 43210 now");
  assert.equal(spacedPhone.masked, 1);
  assert.equal(spacedPhone.text, "call +91XXXXXX3210 now");
});

test("scrub does not mistake a longer number for a grouped identifier", () => {
  const { masked } = scrub("order 12345678 9012 shipped");
  assert.equal(masked, 0);
});

test("scrub says which kinds of identifier it hid", () => {
  const { masked, types } = scrub("pan abcpe1234f, call +919876543210, aadhaar 2999 1234 5673");
  assert.equal(masked, 3);
  assert.deepEqual(types, { pan: 1, phone: 1, aadhaar: 1 });

  assert.deepEqual(scrub("nothing to hide here").types, {});
});
