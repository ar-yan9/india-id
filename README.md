# india-id

TypeScript library and CLI for validating Indian identifiers: mobile
phone, PAN, Aadhaar, IFSC, UPI handle, GSTIN, PIN code, EPIC (voter ID), MICR
(cheque code), passport number, vehicle registration, TAN, CIN and driving licence. Zero runtime
dependencies, strict TypeScript, Node 20+.

## What it does (and does not do)

Each validator checks **format and checksum only** - the same offline
rules the official specifications define (for example the Verhoeff
checksum inside Aadhaar numbers, and the GSTIN check character).
Passing a check means a value is well-formed, **not** that it exists or
belongs to someone. There is no network call and no government-database
verification in this package.

## Install and build

```bash
npm ci
npm run build   # tsc -> dist/
npm test        # build + node --test over every file in dist/test
```

## Library usage

```ts
import { phone, pan, aadhaar, ifsc, upi, gstin, pincode, epic, micr, passport, vehicle, tan,
         maskAadhaar, maskPan, maskPhone } from "india-id";

phone("98765 43210");   // { valid: true, normalized: "+919876543210" }
pan("abcpe1234f");      // { valid: true, normalized: "ABCPE1234F" }
aadhaar("2999 1234 5673");
ifsc("sbin0001234");    // { valid: true, normalized: "SBIN0001234" }
upi("Name@OKSBI");      // { valid: true, normalized: "name@oksbi" }
gstin("29ABCPE1234F1Z7");
pincode("560 001");     // { valid: true, normalized: "560001" }
epic("abc1234567");     // { valid: true, normalized: "ABC1234567" }
micr("400 002 015");     // { valid: true, normalized: "400002015" }
passport("a1234567");   // { valid: true, normalized: "A1234567" }
vehicle("ka 05 ab 1234"); // { valid: true, normalized: "KA05AB1234" }
tan("delh12345e");      // { valid: true, normalized: "DELH12345E" }
cin("u74999ka2016ptc098765"); // { valid: true, normalized: "U74999KA2016PTC098765" }
dl("ka05 2019 0001234");     // { valid: true, normalized: "KA0520190001234" }
```

## Masking for logs

```ts
maskAadhaar("2999 1234 5673"); // "XXXX XXXX 5673"
maskPan("abcpe1234f");         // "XXXXXX234F"
maskPhone("9876543210");       // "+91XXXXXX3210"
maskGstin("29ABCPE1234F1Z7");  // "XXXXXXXXXXXF1Z7"
maskCin("U74999KA2016PTC098765"); // "XXXXXXXXXXXXXXXXX8765"
maskDl("KA05 2019 0001234");   // "XXXXXXXXXXX1234"
maskIfsc("SBIN0001234");       // "XXXXXXX1234"
maskEpic("ABC1234567");        // "XXXXXX4567"
maskVehicle("KA05AB1234");     // "XXXXXX1234"
maskPassport("A1234567");      // "XXXXX4567"
maskUpi("Name@OKSBI");         // "XXXX@oksbi"
```

Every identifier the library validates has a mask, so a log line can show which
record a value belongs to without printing the value itself. `mask(value)` does
the choosing for you: it detects the type and returns the masked form, or `null`
when the value is not an identifier it knows.

```ts
import { mask } from "india-id";

mask("2999 1234 5673");   // "XXXX XXXX 5673"
mask("+91 98765 43210");  // "+91XXXXXX3210"
mask("560 001");          // "XXXX01"
mask("hello world");      // null
```

`scrub(line)` does the same for a whole log line: it masks every identifier it
finds, keeps the punctuation around it, and returns how many it hid. The
count is there to be read - a line where nothing was hidden is a line the
scrubber did not understand, not a line that was proven clean.

Two identifiers are also caught when they are typed in groups, which is how
people write them on a form: an Aadhaar split into fours (`2999 1234 5673`)
and a phone number whose country code is separated (`+91 98765 43210`). Those
shapes are matched before the token pass, so the count includes them.

```ts
import { scrub } from "india-id";

scrub("pan abcpe1234f, call +919876543210");
// { text: "pan XXXXXX234F, call +91XXXXXX3210", masked: 2 }

scrub("aadhaar 2999 1234 5673, call +91 98765 43210");
// { text: "aadhaar XXXX XXXX 5673, call +91XXXXXX3210", masked: 2,
//   types: { aadhaar: 1, phone: 1 } }
```

`types` says which kinds of identifier were hidden, which is the question a
person asks before sharing a log: the count says something was in there, the
types say whether the line can leave the machine at all.

A validator proves a value is well formed; it does not make it safe to print.
These keep the tail a person recognises and hide the rest, and they return
`null` for an input they do not understand rather than a half-masked string.

## Detect

```ts
import { detect } from "india-id";

detect("29ABCPE1234F1Z7"); // "gstin"
detect("+91 98765 43210"); // "phone"
detect("hello");           // null
```

`detect` says what one string looks like, so a log viewer or a form does not
have to try every validator itself. It answers with the first type whose shape
the value matches, checking the distinctive shapes before the plain ones
(GSTIN, CIN and DL before PAN and TAN, and so on), and `null` when nothing
accepts it - a near miss is not guessed into a type.

Every validator returns `{ valid, normalized?, reason? }` - `normalized`
is the canonical form (E.164 phone, upper-cased PAN/IFSC/GSTIN), and
`reason` explains a rejection.

## CLI

```bash
npm run build
node dist/src/cli.js phone "+91 98765 43210"
node dist/src/cli.js pincode "560 001"
node dist/src/cli.js epic "abc1234567"
node dist/src/cli.js micr "400 002 015"
node dist/src/cli.js passport "a1234567"
node dist/src/cli.js vehicle "ka 05 ab 1234"
node dist/src/cli.js tan "delh12345e"
node dist/src/cli.js cin "u74999 ka 2016 ptc 098765"
node dist/src/cli.js detect "29ABCPE1234F1Z7"   # {"type":"detect","input":"…","found":"gstin"}
node dist/src/cli.js mask "2999 1234 5673"       # {"type":"mask","found":"aadhaar","masked":"XXXX XXXX 5673"}
node dist/src/cli.js scrub "pan abcpe1234f, call +919876543210"
# {"type":"scrub","masked":2,"text":"pan XXXXXX234F, call +91XXXXXX3210"}
node dist/src/cli.js scrub - < app.log > clean.log
# the cleaned lines go to stdout so the pipe keeps working, and the count
# goes to stderr: {"type":"scrub","lines":812,"masked":6,"types":{"aadhaar":2,"pan":4}}
node dist/src/cli.js scrub - --fail-if-found < app.log > clean.log
# same output, exit 1 when anything was hidden: a build step can refuse a log
# that carried identifiers instead of quietly cleaning it
node dist/src/cli.js phone - < numbers.txt
# one JSON line per value on stdin, exit 1 if any of them failed
node dist/src/cli.js dl "ka05 2019 0001234"
# {"type":"phone","input":"+91 98765 43210","valid":true,"normalized":"+919876543210"}
```

## Rules covered

- **Phone**: 10 digits, series 6-9, optional +91 / 91 / 0 prefix; normalizes to E.164.
- **PAN**: `AAAAA9999A`, 4th letter must be a valid holder-type letter.
- **Aadhaar**: 12 digits, starts 2-9, Verhoeff checksum.
- **IFSC**: 4 bank letters, `0`, 6 alphanumeric branch characters.
- **UPI**: `name@bank` handle format.
- **GSTIN**: state code 01-38 (plus 97 for Other Territory and 99 for Centre
  Jurisdiction), embedded PAN, entity code, `Z`, Luhn-mod-36 style checksum.
- **PIN code**: 6 digits, first digit never 0 (9 is the army postal service).
- **EPIC**: 3 letters then 7 digits. Format only: the letters are not a state
  code, whatever the folklore says, so nothing is inferred from them.
- **MICR**: 9 digits, spaces or dashes allowed on input and dropped on
  normalisation. Format only: the city, bank and branch groups are not looked up
  in a bank directory.
- **Passport**: one letter then 7 digits, upper-cased on normalisation. Format
  only: nothing is checked against a passport register.
- **TAN**: 4 letters, 5 digits, 1 letter, upper-cased on normalisation. Format
  only: the jurisdiction code is not looked up.
- **Vehicle registration**: state series `AA00AA0000` (series letters optional)
  or Bharat series `00BH0000AA`, upper-cased and stripped of spaces and dashes.
  Format only: the state and RTO codes are not looked up.
- **Driving licence**: 15 characters, `AA` state code, two-digit RTO code,
  four-digit issue year between 1939 and today, seven-digit serial. Format
  only: the RTO and the serial are not looked up in the transport register.
- **CIN**: 21 characters, `L`/`U`, five industry digits, a two-letter state
  code, four-digit year, three-letter company type, six-digit registration
  number. The state code must be one MCA prints, old and current spellings
  both (OR and OD, CT and CG, UA/UK and UT); the number itself is not looked up
  in the MCA register.

CI runs the full test suite on every push (see Actions).
