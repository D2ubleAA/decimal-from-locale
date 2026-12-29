import assert from 'node:assert/strict'
import { parseDecimal, parseScaled } from 'decimal-from-locale'

// Generate before timing. Each locale has the same share of rejected fields.
const rows = []
for (const locale of ['es-ES', 'en-US', 'en-IN', 'fr-FR', 'de-DE']) {
  const intl = new Intl.NumberFormat(locale, { useGrouping: true })
  const point = locale.startsWith('en-') ? '.' : ','
  for (let i = 0; i < 20_000; i++) {
    const integer = BigInt(i) + (i % 3 === 0 ? 9007199254740993n : 1000n)
    const fraction = String(i % 100).padStart(2, '0')
    const text = intl.format(integer) + point + fraction + (i % 10 ? '' : 'x')
    rows.push({ locale, text })
  }
}

function measure(name, read) {
  function run() {
    let accepted = 0
    const start = performance.now()
    for (const { text, locale } of rows) {
      if (read(text, locale).ok) accepted++
    }
    const elapsed = performance.now() - start
    assert.equal(accepted, 90_000)
    return elapsed
  }
  run()
  const samples = Array.from({ length: 9 }, run).sort((a, b) => a - b)
  console.log(name, 'median', samples[4].toFixed(1), 'ms, range', samples[0].toFixed(1), 'to', samples[8].toFixed(1), 'ms')
}

console.log(process.version, process.platform, process.arch, '100,000 fields, 10% invalid, 1 warm-up + 9 runs')
measure('parseDecimal', parseDecimal)
measure('parseScaled(2)', (text, locale) => parseScaled(text, locale, 2))
