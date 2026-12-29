// @ts-check
/** @import { DecimalFormat, DecimalErrorCode, DecimalError } from './index.js' */

const LIMIT = 10_000
const SPACES = ' \u00a0\u2009\u202f'

/** @param {DecimalFormat} format */
function separators(format) {
  switch (format) {
    case 'en-IN':
    case 'en-US': return ['.', ',']
    case 'es-ES':
    case 'de-DE': return [',', '.']
    case 'fr-FR': return [',', SPACES]
  }

  if (format && typeof format === 'object' && !Array.isArray(format) && Object.hasOwn(format, 'decimal')) {
    const decimal = format.decimal
    const group = Object.hasOwn(format, 'group') ? format.group : undefined
    const validGroup = group === undefined || (typeof group === 'string' &&
      group.length === 1 && (SPACES + ".,'’").includes(group) && group !== decimal)
    if ((decimal === '.' || decimal === ',') && validGroup &&
        Object.keys(format).every(key => key === 'decimal' || key === 'group')) {
      return [decimal, group ?? '']
    }
  }
  throw new TypeError('Expected es-ES, en-US, en-IN, de-DE, fr-FR or explicit decimal and optional group separators')
}

/** @param {DecimalErrorCode} code @param {number} index @returns {DecimalError} */
function error(code, index) {
  return { ok: false, code, index }
}

/** @type {typeof import('./index.js').parseDecimal} */
export const parseDecimal = (input, format) => {
  if (typeof input !== 'string') throw new TypeError('Expected the original decimal text')
  const [decimal, groups] = separators(format)
  // The rightmost group always has three digits. en-IN uses pairs to its left.
  const secondary = format === 'en-IN' ? 2 : 3
  if (input.length > LIMIT) return error('TOO_LONG', LIMIT)

  let start = 0
  let end = input.length
  while (start < end && SPACES.includes(input[start])) start++
  while (end > start && SPACES.includes(input[end - 1])) end--
  if (start === end) return error('EMPTY', 0)

  const negative = input[start] === '-' || input[start] === '−'
  if (negative || input[start] === '+') start++
  if (start === end) return error('MISSING_INTEGER', start)

  let integer = ''
  let groupIndex = -1
  let fractionStart = -1
  for (let i = start; i < end; i++) {
    const ch = input[i]
    if (ch >= '0' && ch <= '9') {
      if (fractionStart < 0) integer += ch
    } else if (ch === decimal) {
      if (fractionStart >= 0) return error('MULTIPLE_DECIMALS', i)
      if (!integer) return error('MISSING_INTEGER', i)
      fractionStart = i + 1
    } else if (groups.includes(ch)) {
      if (fractionStart >= 0 || i === start) return error('INVALID_GROUPING', i)
      // Check each group before discarding its separator. French spaces must match.
      if (groupIndex < 0) {
        if (i - start > secondary) return error('INVALID_GROUPING', i)
      } else {
        if (ch !== input[groupIndex]) return error('INVALID_GROUPING', i)
        if (i - groupIndex !== secondary + 1) return error('INVALID_GROUPING', groupIndex)
      }
      groupIndex = i
    } else {
      return error('INVALID_CHARACTER', i)
    }
  }

  const integerEnd = fractionStart < 0 ? end : fractionStart - 1
  if (groupIndex >= 0 && integerEnd - groupIndex !== 4) return error('INVALID_GROUPING', groupIndex)
  if (fractionStart === end) return error('MISSING_FRACTION', end)

  const fraction = fractionStart < 0 ? '' : input.slice(fractionStart, end)
  const value = (negative ? '-' : '') + integer.replace(/^0+(?=\d)/, '') + (fraction ? '.' + fraction : '')
  return { ok: true, value, sign: negative ? -1 : 1, scale: fraction.length }
}

/** @type {typeof import('./index.js').parseScaled} */
export const parseScaled = (input, format, scale) => {
  if (!Number.isInteger(scale) || scale < 0 || scale > LIMIT) {
    throw new RangeError('Scale must be an integer from 0 to 10000')
  }
  const parsed = parseDecimal(input, format)
  if (!parsed.ok) return parsed

  const digits = parsed.value.replace('.', '')
  const excess = parsed.scale - scale
  if (excess > 0) {
    const lost = digits.slice(-excess).search(/[1-9]/)
    // Fraction digits are contiguous in the source, even with a grouped integer.
    if (lost >= 0) return error('INEXACT_SCALE', input.trimEnd().length - excess + lost)
    return { ok: true, units: BigInt(digits.slice(0, -excess)), scale }
  }
  return { ok: true, units: BigInt(digits + '0'.repeat(-excess)), scale }
}
