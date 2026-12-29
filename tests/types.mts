import { parseDecimal, parseScaled, type DecimalErrorCode, type DecimalFormat } from 'decimal-from-locale'

const format = { decimal: '.', group: '’' } satisfies DecimalFormat
const parsed = parseDecimal('1’234.56', format)
if (parsed.ok) {
  const text: string = parsed.value
  const scale: number = parsed.scale
  const sign: -1 | 1 = parsed.sign
  // @ts-expect-error The plain result has no BigInt.
  parsed.units
} else {
  const code: DecimalErrorCode = parsed.code
  const index: number = parsed.index
}
const scaled = parseScaled('1,23', 'es-ES', 2)
// @ts-expect-error Check success before accessing units.
scaled.units
if (scaled.ok) {
  const units: bigint = scaled.units
}
// @ts-expect-error Locale is mandatory.
parseDecimal('10')
// @ts-expect-error The input must be the original text.
parseDecimal(1.23, 'en-US')
// @ts-expect-error Decimal and group must differ.
parseDecimal('1.2', { decimal: '.', group: '.' })
// @ts-expect-error Only the documented presets are supported.
parseDecimal('100', 'es')
// @ts-expect-error Scale is mandatory.
parseScaled('1', 'de-DE')

parseDecimal('12,34,567.80', 'en-IN')
