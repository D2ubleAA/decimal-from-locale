export type DecimalLocale = 'es-ES' | 'en-US' | 'en-IN' | 'de-DE' | 'fr-FR'

type CommonGroup = ' ' | '\u00a0' | '\u2009' | '\u202f' | "'" | '’'

/** Omit group to forbid grouping. An explicit space matches exactly that space. */
export type DecimalFormat =
  | DecimalLocale
  | { readonly decimal: '.'; readonly group?: ',' | CommonGroup }
  | { readonly decimal: ','; readonly group?: '.' | CommonGroup }

export type DecimalErrorCode =
  | 'EMPTY'
  | 'MISSING_INTEGER'
  | 'MISSING_FRACTION'
  | 'INVALID_CHARACTER'
  | 'INVALID_GROUPING'
  | 'MULTIPLE_DECIMALS'
  | 'TOO_LONG'
  | 'INEXACT_SCALE'

export interface DecimalError {
  readonly ok: false
  readonly code: DecimalErrorCode
  /** Zero-based UTF-16 offset in the original text. May point just past the last digit. */
  readonly index: number
}

export interface ParsedDecimal {
  readonly ok: true
  /** Normalized decimal text, including the minus sign on negative zero. */
  readonly value: string
  readonly sign: 1 | -1
  /** Number of fractional digits in the input, including trailing zeros. */
  readonly scale: number
}

export interface ScaledDecimal {
  readonly ok: true
  readonly units: bigint
  /** Requested scale. The exact value is units divided by 10 to this power. */
  readonly scale: number
}

/** Parse a complete field. Invalid text returns an error. Invalid arguments throw. */
export function parseDecimal(input: string, format: DecimalFormat): ParsedDecimal | DecimalError

/** Convert exactly at the requested scale (0 to 10,000). Never rounds. */
export function parseScaled(input: string, format: DecimalFormat, scale: number): ScaledDecimal | DecimalError
