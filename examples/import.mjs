import { createReadStream } from 'node:fs'
import { createInterface } from 'node:readline'
import { parseDecimal } from 'decimal-from-locale'

// One raw field per line, as supplied by a spreadsheet or an existing CSV reader.
const input = createReadStream(new URL('./amounts.txt', import.meta.url))
let row = 0
for await (const text of createInterface({ input, crlfDelay: Infinity })) {
  const result = parseDecimal(text, 'es-ES')
  console.log(JSON.stringify({ row: ++row, ...result }))
}
