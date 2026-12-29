import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

// Inline the very same module so the example also works from file:// without a server.
const html = readFileSync('examples/form.html', 'utf8')
const source = readFileSync('index.js', 'utf8')
const statement = "import { parseDecimal, parseScaled } from '../index.js'"
assert(html.includes(statement) && !/<\/script/i.test(source))
const page = html.replace(statement, () => source)
for (const [dir, file] of [['artifacts', 'demo.html'], ['docs', 'index.html']]) {
  mkdirSync(dir, { recursive: true })
  const target = resolve(dir, file)
  writeFileSync(target, page)
  console.log(pathToFileURL(target).href)
}
