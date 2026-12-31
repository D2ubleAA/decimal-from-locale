# decimal-from-locale

[![Version](https://img.shields.io/npm/v/decimal-from-locale.svg?label=version&color=2563eb)](https://www.npmjs.com/package/decimal-from-locale)
[![Monthly npm downloads](https://img.shields.io/npm/dm/decimal-from-locale.svg?label=downloads&color=0f766e)](https://www.npmjs.com/package/decimal-from-locale)
[![Tests](https://img.shields.io/github/actions/workflow/status/D2ubleAA/decimal-from-locale/test.yml?branch=main&label=tests)](https://github.com/D2ubleAA/decimal-from-locale/actions/workflows/test.yml)
[![ISC license](https://img.shields.io/npm/l/decimal-from-locale.svg?label=license&color=6554c0)](https://github.com/D2ubleAA/decimal-from-locale/blob/main/LICENSE)

Parse a localized amount **directly into decimal text**. Keep the last cent, trailing zeros and negative zero when a form or a CSV column feeds a JSON API. Get a field offset for invalid input.

**[Try the live demo](https://d2ubleaa.github.io/decimal-from-locale/)** · [Español](https://github.com/D2ubleAA/decimal-from-locale/blob/main/README.es.md) · [npm](https://www.npmjs.com/package/decimal-from-locale) · Zero dependencies · TypeScript declarations · Browser and Node.js

[![Open the demo to see how decimal-from-locale keeps two amounts one cent apart when Number rounds them to the same value.](https://d2ubleaa.github.io/decimal-from-locale/demo-en.png)](https://d2ubleaa.github.io/decimal-from-locale/)

```sh
npm install decimal-from-locale
```

```js
import { parseDecimal, parseScaled } from 'decimal-from-locale'

const price = parseDecimal('1.234,50', 'es-ES')
// { ok: true, value: '1234.50', sign: 1, scale: 2 }
if (price.ok) console.log(JSON.stringify({ amount: price.value }))

const cents = parseScaled('9.007.199.254.740.993,01', 'es-ES', 2)
// { ok: true, units: 900719925474099301n, scale: 2 }

const bad = parseDecimal('12.34,56', 'es-ES')
// { ok: false, code: 'INVALID_GROUPING', index: 2 }
```

| Input in Spain | Exact `value` | After `Number(value)` |
|---|---|---|
| `9.007.199.254.740.993,01` | `"9007199254740993.01"` | `9007199254740994` |
| `9.007.199.254.740.993,02` | `"9007199254740993.02"` | `9007199254740994` |

Keep the original field as a string. Once a spreadsheet, CSV reader or JSON parser has rounded a number, the missing digits cannot be recovered.

## Choose the source format

Pass the format of the **source data** on every call. The same `1,234` means `"1.234"` in Spain and `"1234"` in the US. If the convention is unknown, ask the sender or user to select it first.

| Format | Accepted examples | Decimal | Group |
|---|---|---|---|
| `es-ES`, `de-DE` | `1.234,50`, `1234,50` | comma | dot |
| `en-US` | `1,234.50`, `1234.50` | dot | comma |
| `en-IN` | `12,34,567.80`, `1234567.80` | dot | comma |
| `fr-FR` | `1 234,50`, `1234,50` | comma | space |
| `{ decimal: '.' }` | `1234.50` | dot | forbidden |
| `{ decimal: '.', group: '’' }` | `1’234.50` | dot | exact character |

- Grouping is optional. In `en-IN`, the last group has three digits, intermediate groups have two and the first has one or two. In other formats, the first group has one to three digits and the remaining groups have three.
- French accepts a regular space, non-breaking space, thin space or narrow non-breaking space (U+0020, U+00A0, U+2009, U+202F). Use one kind per amount. These spaces are also accepted at the edges of any field.
- Custom `decimal` is `.` or `,`. Optional `group` is the other separator, one of the four spaces, `'` or `’`. Omit it to **disable grouping** in a form where `1,234` could otherwise silently turn into `1234`.
- Use ASCII digits and an optional leading `+`, `-` or `−`. Include a digit before and after a decimal separator. Currency symbols, percentages, exponents, newlines and partial values such as `1,` are rejected.

## Two exact outputs

**`parseDecimal(text, format)`** returns `{ ok: true, value, sign, scale }`. The decimal point is always a dot. Leading integer zeros and a leading plus are removed. A negative sign and all fractional digits survive, including in `"-0.00"`. The sign is `1` or `-1`. The scale counts the original fractional digits. The result is JSON-safe.

**`parseScaled(text, format, scale)`** returns `{ ok: true, units, scale }` where `units` is a signed `bigint` at the requested scale. Extra zeros may be appended or dropped. A nonzero digit is never rounded away.

```js
parseScaled('12,3',   'de-DE', 2) // { ok: true, units: 1230n, scale: 2 }
parseScaled('12,300', 'de-DE', 2) // { ok: true, units: 1230n, scale: 2 }
parseScaled('12,305', 'de-DE', 2) // { ok: false, code: 'INEXACT_SCALE', index: 5 }
```

BigInt has a single zero. Use `units.toString()` to send units through JSON. To enforce a maximum number of *typed* decimals including zeros, check `parseDecimal`'s successful `scale` instead.

## Report a field error

Invalid text returns `{ ok: false, code, index }`. The zero-based UTF-16 offset refers to the original input, including leading spaces. A missing digit can point to the insertion position at the end.

```js
// Use <input type="text" inputmode="decimal">. Validate on submit or blur.
const result = parseDecimal(field.value, 'fr-FR')
if (!result.ok) {
  field.focus()
  field.setSelectionRange(result.index, result.index + 1)
}
```

| Code | Location |
|---|---|
| `EMPTY` | Start of an empty or space-only field |
| `MISSING_INTEGER`, `MISSING_FRACTION` | Where a digit is needed |
| `INVALID_CHARACTER` | Unsupported character or misplaced sign |
| `INVALID_GROUPING` | Misplaced separator or start of a malformed group |
| `MULTIPLE_DECIMALS` | Second decimal separator |
| `INEXACT_SCALE` | First nonzero digit that would be discarded |
| `TOO_LONG` | First code unit beyond the 10,000-unit input limit |

Passing a non-string input or invalid format throws `TypeError`. A target scale outside the integer range 0–10,000 throws `RangeError`.

## Integration

Keep CSV type conversion off. Pass each decoded cell directly to the parser and keep its row number alongside the result.

```js
const amounts = rows.map(({ amount }, row) => ({ row, ...parseDecimal(amount, 'es-ES') }))
```

One synchronous ES module for modern browsers (ES2022) and Node `^20.19.0 || >=22.12.0`. These Node versions also accept `const { parseDecimal } = require('decimal-from-locale')`. Node 22.12 prints an experimental warning for [require(esm)](https://nodejs.org/api/modules.html#loading-ecmascript-modules-using-require). No build, install scripts, locale database or polyfills.

This package handles complete decimal fields. Arithmetic, CSV tokenization, live input masks and currency conversion belong in the calling application.

In the source checkout, `npm test` runs the tests. Run `npm run demo` to import a sample column, generate the offline form at `artifacts/demo.html` and refresh the GitHub Pages copy at `docs/index.html`. Both commands work without an install.

ISC © AlexGF

---

If this helped you keep track of every last cent, you can buy me a coffee. ☕

[![Sponsor Alex on GitHub](https://raw.githubusercontent.com/D2ubleAA/D2ubleAA/main/assets/sponsor.svg)](https://github.com/sponsors/D2ubleAA)
