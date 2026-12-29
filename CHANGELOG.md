# Changelog

## 0.1.0 — 2026-12-29

- Parse complete localized decimal fields into JSON-safe text, sign and scale.
- Support es-ES, en-US, de-DE, fr-FR and explicit decimal/group separators.
- Report invalid grouping, incomplete input and unsupported characters at their original offsets.
- Convert to scaled BigInt exactly, with a diagnostic if rounding would be necessary.
- Ship one ES module and TypeScript declarations with zero dependencies.
