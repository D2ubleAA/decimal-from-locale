import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseDecimal, parseScaled } from 'decimal-from-locale'

test('one-cent differences survive a JSON round trip beyond the safe integer range', () => {
  const pair = ['9.007.199.254.740.993,01', '9.007.199.254.740.993,02']
  const values = pair.map(text => parseDecimal(text, 'es-ES'))
  assert.deepEqual(JSON.parse(JSON.stringify(values)), [
    { ok: true, value: '9007199254740993.01', sign: 1, scale: 2 },
    { ok: true, value: '9007199254740993.02', sign: 1, scale: 2 },
  ])
  assert.equal(Number(values[0].value), Number(values[1].value))
  assert.equal(parseScaled(pair[1], 'es-ES', 2).units - parseScaled(pair[0], 'es-ES', 2).units, 1n)
})

test('the source format owns the meaning of a single separator', () => {
  assert.equal(parseDecimal('1,234', 'en-US').value, '1234')
  assert.equal(parseDecimal('1,234', 'es-ES').value, '1.234')
  assert.equal(parseDecimal('1.234', 'de-DE').value, '1234')
  assert.equal(parseDecimal('1.234', 'en-US').value, '1.234')
  assert.equal(parseDecimal('1.234', 'fr-FR').ok, false)
  assert.equal(parseDecimal('1,234', { decimal: '.' }).ok, false)
})

test('a pasted spreadsheet cell and an ungrouped form can enforce different rules', () => {
  assert.equal(parseDecimal('7.000', 'es-ES').value, '7000')
  assert.equal(parseDecimal('7.000', { decimal: ',' }).ok, false)
  assert.equal(parseDecimal('1234.7', { decimal: ',' }).ok, false)
  assert.equal(parseDecimal('5 982,77', 'fr-FR').value, '5982.77')
  assert.equal(parseDecimal('5,982.77', 'fr-FR').ok, false)
})

test('leading zeros, explicit signs and fractional scale are independent', () => {
  for (const [text, value, sign, scale] of [
    ['0', '0', 1, 0],
    [' +0000 ', '0', 1, 0],
    ['-0', '-0', -1, 0],
    ['−000,0000', '-0.0000', -1, 4],
    ['\u00a0+0007,0100\u202f', '7.0100', 1, 4],
    ['-1.234,50', '-1234.50', -1, 2],
    ['1234,50', '1234.50', 1, 2],
    ['123,00000000000000001', '123.00000000000000001', 1, 17],
  ]) {
    assert.deepEqual(parseDecimal(text, 'es-ES'), { ok: true, value, sign, scale }, text)
  }
})

test('French grouping accepts four space forms, one at a time', () => {
  for (const space of [' ', '\u00a0', '\u2009', '\u202f']) {
    const text = ['1', '234', '567,80'].join(space)
    assert.equal(parseDecimal(text, 'fr-FR').value, '1234567.80')
    assert.equal(parseDecimal(text, { decimal: ',', group: space }).value, '1234567.80')
    assert.equal(parseDecimal(text, 'de-DE').ok, false)
  }
  assert.deepEqual(parseDecimal('1 234\u202f567,80', 'fr-FR'), { ok: false, code: 'INVALID_GROUPING', index: 5 })
  assert.equal(parseDecimal('1 234,80', { decimal: ',', group: '\u202f' }).ok, false)
})

test('explicit separators can forbid grouping or accept Swiss apostrophes', () => {
  assert.equal(parseDecimal('1234,00', { decimal: ',' }).value, '1234.00')
  for (const group of ["'", '’']) {
    assert.equal(parseDecimal('1' + group + '234.90', { decimal: '.', group }).value, '1234.90')
  }
  assert.equal(parseDecimal('1,234.50', { decimal: '.', group: ',' }).value, '1234.50')
  assert.equal(parseDecimal('1.234,50', { decimal: ',', group: '.' }).value, '1234.50')
})

test('diagnostics refer to the unmodified field, including surrounding spaces and signs', () => {
  for (const [text, code, index] of [
    ['', 'EMPTY', 0],
    [' \u00a0 ', 'EMPTY', 0],
    ['-', 'MISSING_INTEGER', 1],
    ['+  ', 'MISSING_INTEGER', 1],
    ['−,5', 'MISSING_INTEGER', 1],
    ['34, ', 'MISSING_FRACTION', 3],
    ['1,2,3', 'MULTIPLE_DECIMALS', 3],
    ['12.34,56', 'INVALID_GROUPING', 2],
    ['1,234.56', 'INVALID_GROUPING', 5],
    ['  -12.34,56 ', 'INVALID_GROUPING', 5],
    ['1.23.456', 'INVALID_GROUPING', 1],
    ['1.2345', 'INVALID_GROUPING', 1],
    ['1234.567', 'INVALID_GROUPING', 4],
    ['.100', 'INVALID_GROUPING', 0],
    ['1..000', 'INVALID_GROUPING', 1],
    ['1.', 'INVALID_GROUPING', 1],
    ['1.234.,50', 'INVALID_GROUPING', 5],
    ['1,00 €', 'INVALID_CHARACTER', 4],
    ['1e4', 'INVALID_CHARACTER', 1],
    ['-+5', 'INVALID_CHARACTER', 1],
    ['2-', 'INVALID_CHARACTER', 1],
    ['12🙂', 'INVALID_CHARACTER', 2],
    ['1\n2', 'INVALID_CHARACTER', 1],
    ['1\t', 'INVALID_CHARACTER', 1],
    ['\u200b5', 'INVALID_CHARACTER', 0],
    ['١٢٣', 'INVALID_CHARACTER', 0],
    ['１２３', 'INVALID_CHARACTER', 0],
    ['NaN', 'INVALID_CHARACTER', 0],
    ['Infinity', 'INVALID_CHARACTER', 0],
    ['(1,23)', 'INVALID_CHARACTER', 0],
    ['1%', 'INVALID_CHARACTER', 1],
  ]) {
    const expected = { ok: false, code, index }
    assert.deepEqual(parseDecimal(text, 'es-ES'), expected, text)
    assert.deepEqual(parseScaled(text, 'es-ES', 2), expected, text)
  }
})

test('scaled integers pad, preserve or remove only zeros', () => {
  for (const [text, scale, units] of [
    ['123', 0, 123n],
    ['-12', 3, -12000n],
    ['+2,9', 2, 290n],
    ['0,29', 2, 29n],
    ['-1.234,500', 2, -123450n],
    ['-0,00', 0, 0n],
    ['-0,007', 3, -7n],
    ['0,00000000000000001', 17, 1n],
  ]) {
    assert.deepEqual(parseScaled(text, 'es-ES', scale), { ok: true, units, scale }, text)
  }
})

test('refuse rounding at the first nonzero digit that would be discarded', () => {
  for (const [text, scale, index] of [
    ['0,005', 2, 4],
    ['  -01.234,5001\u00a0', 2, 13],
    ['−1,0007', 0, 6],
    ['123,004090', 3, 8],
  ]) {
    assert.deepEqual(parseScaled(text, 'es-ES', scale), { ok: false, code: 'INEXACT_SCALE', index }, text)
  }
})

test('configuration mistakes fail loudly instead of silently picking a locale', () => {
  for (const format of [
    undefined, null, '', 'en', 'es-MX', 'constructor', '__proto__', 2, [], {},
    { decimal: ',', group: ',' }, { decimal: 'x' }, { decimal: '..' },
    { decimal: '.', group: '' }, { decimal: '.', group: '+' }, { decimal: ',', group: 'e' },
    { decimal: ',', group: '  ' }, { decimal: '.', group: null }, { decimal: '.', groups: ',' },
    Object.create({ decimal: '.' }),
  ]) {
    assert.throws(() => parseDecimal('', format), TypeError)
  }
  for (const value of [null, 1.25, 1n, undefined, {}, ['1']]) {
    assert.throws(() => parseDecimal(value, 'es-ES'), TypeError)
  }
  for (const scale of [undefined, '2', null, 2n, -1, 0.1, NaN, Infinity, 10_001]) {
    assert.throws(() => parseScaled('1', 'en-US', scale), RangeError)
  }
})

test('bounded input length and scale include their upper limits', () => {
  const max = '9'.repeat(10_000)
  assert.equal(parseDecimal(max, 'en-US').value, max)
  assert.equal(parseScaled('1', 'en-US', 10_000).units, 10n ** 10_000n)
  assert.deepEqual(parseDecimal(max + ' ', 'en-US'), { ok: false, code: 'TOO_LONG', index: 10_000 })
  assert.equal(parseDecimal('0'.repeat(10_000), 'es-ES').value, '0')
  const tiny = '0,' + '0'.repeat(30) + '1'
  assert.equal(parseDecimal(tiny, 'es-ES').scale, 31)
  assert.equal(parseScaled(tiny, 'es-ES', 31).units, 1n)
})

test('formatted BigInts round-trip over five locales, with and without grouping', () => {
  for (const locale of ['es-ES', 'en-US', 'en-IN', 'fr-FR', 'de-DE']) {
    for (const useGrouping of [true, false]) {
      const intl = new Intl.NumberFormat(locale, { useGrouping })
      const point = locale.startsWith('en-') ? '.' : ','
      for (let digits = 1; digits <= 100; digits++) {
        const integer = 10n ** BigInt(digits) - 1n
        const fraction = String(digits).padStart(3, '0') + '0'
        const text = intl.format(-integer) + point + fraction
        assert.equal(parseDecimal(text, locale).value, '-' + integer + '.' + fraction)
        assert.equal(parseScaled(text, locale, 4).units, -integer * 10000n - BigInt(fraction))
      }
    }
  }
})

test('all short dot/comma combinations agree with an independent grammar', () => {
  const grammar = /^[+-]?(?:[0-9]+|[0-9]{1,3}(?:,[0-9]{3})+)(?:\.[0-9]+)?$/
  function check(text) {
    const result = parseDecimal(text, 'en-US')
    assert.equal(result.ok, grammar.test(text), text)
    if (text.length < 7) for (const ch of '2.,-+') check(text + ch)
  }
  check('')
})

test('en-IN groups from the right and preserves source offsets and scale', () => {
  for (const input of ['1234567.80', '12,34,567.80']) {
    assert.equal(parseDecimal(input, 'en-IN').value, '1234567.80')
    assert.equal(parseScaled(input, 'en-IN', 2).units, 123456780n)
  }
  assert.equal(parseDecimal('−1,23,45,678.900', 'en-IN').value, '-12345678.900')
  for (const [invalid, offset] of [['123,456', 3], ['1,234,567', 1], ['12,34,56.78', 5], [' -12,3,456', 4]]) {
    assert.deepEqual(parseDecimal(invalid, 'en-IN'), { ok: false, code: 'INVALID_GROUPING', index: offset })
  }
  for (const format of ['en-US', { decimal: '.', group: ',' }]) {
    assert.equal(parseDecimal('12,34,567.80', format).ok, false)
  }
})
