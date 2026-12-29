import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

// Inline the very same module so the example also works from file:// without a server.
const html = readFileSync('examples/form.html', 'utf8')
const source = readFileSync('index.js', 'utf8')
const statement = "import { parseDecimal, parseScaled } from '../index.js'"
assert(html.includes(statement) && !/<\/script/i.test(source))
mkdirSync('artifacts', { recursive: true })
const target = resolve('artifacts/demo.html')
writeFileSync(target, html.replace(statement, () => source))
console.log(pathToFileURL(target).href)
