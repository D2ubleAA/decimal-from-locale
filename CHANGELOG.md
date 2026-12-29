# Changelog

## 0.2.0 — 2026-12-29

- Add en-IN grouping to the parser, TypeScript declarations and browser demo. Keep the existing formats strict.
- Adopt ISC for this release and standardize the README badges.

## 0.1.2 — 2026-12-29

- Add a screenshot to each README that opens the demo in the same language. GitHub Pages hosts the images so the npm archive stays small.

## 0.1.1 — 2026-12-29

- Publish the [interactive demo](https://d2ubleaa.github.io/decimal-from-locale/) in English and Spanish on GitHub Pages.
- Link the demo from both READMEs and the npm homepage. The parser and TypeScript declarations are unchanged.

## 0.1.0 — 2026-12-29

- Parse complete localized decimal fields into JSON-safe text, sign and scale.
- Support es-ES, en-US, de-DE, fr-FR and explicit decimal/group separators.
- Report invalid grouping, incomplete input and unsupported characters at their original offsets.
- Convert to scaled BigInt exactly, with a diagnostic if rounding would be necessary.
- Ship one ES module and TypeScript declarations with zero dependencies.
