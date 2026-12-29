import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { gzipSync } from 'node:zlib'

const npm = process.env.npm_execpath
assert(npm, 'Run via npm run test:pack or npm run release:check')
const artifacts = resolve('artifacts')
mkdirSync(artifacts, { recursive: true })
const info = JSON.parse(execFileSync(process.execPath, [
  npm, 'pack', '--json', '--ignore-scripts', '--pack-destination', artifacts,
], { encoding: 'utf8' }))
const pkg = Array.isArray(info) ? info[0] : info['decimal-from-locale']
assert.equal(pkg.name, 'decimal-from-locale')
assert.deepEqual(pkg.files.map(file => file.path).sort(), [
  'LICENSE', 'README.es.md', 'README.md', 'index.d.ts', 'index.js', 'package.json',
])
const archive = join(artifacts, pkg.filename)
const dir = mkdtempSync(join(tmpdir(), 'decimal consumer '))
const run = (...args) => execFileSync(process.execPath, args, { cwd: dir, stdio: 'inherit' })
try {
  writeFileSync(join(dir, 'package.json'), '{"name":"decimal-consumer","private":true}')
  run(npm, 'install', '--offline', '--ignore-scripts', '--no-fund', '--no-audit', '--package-lock', archive)
  const lock = JSON.parse(readFileSync(join(dir, 'package-lock.json'), 'utf8'))
  assert.deepEqual(Object.keys(lock.packages), ['', 'node_modules/decimal-from-locale'])
  const installed = join(dir, 'node_modules', pkg.name)
  const manifest = JSON.parse(readFileSync(join(installed, 'package.json'), 'utf8'))
  assert.equal(manifest.version, pkg.version)
  assert.equal(manifest.homepage, 'https://d2ubleaa.github.io/decimal-from-locale/')
  for (const key of ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies', 'bundledDependencies']) {
    assert(!Object.keys(manifest[key] ?? {}).length, 'Unexpected ' + key)
  }
  const esm = readFileSync(join(installed, 'index.js'))
  assert.deepEqual(esm, readFileSync('index.js'))
  for (const language of ['module', 'commonjs']) {
    const load = language === 'module'
      ? "import * as api from 'decimal-from-locale'"
      : "const api = require('decimal-from-locale')"
    run('--input-type=' + language, '-e', `
      ${load}
      if (Object.keys(api).sort().join() !== 'parseDecimal,parseScaled' ||
          api.parseDecimal('1.234,50', 'es-ES').value !== '1234.50' ||
          api.parseDecimal('12,34,567.80', 'en-IN').value !== '1234567.80' ||
          api.parseScaled('9,007,199,254,740,993.02', 'en-US', 2).units !== 900719925474099302n ||
          api.parseDecimal('12.34,56', 'de-DE').index !== 2) throw Error('Package API mismatch')
    `)
  }
  for (const [name, lang] of [['README.md', 'en'], ['README.es.md', 'es']]) {
    const readme = readFileSync(join(installed, name), 'utf8')
    const demo = manifest.homepage + (lang === 'es' ? '#es' : '')
    const screenshot = `demo-${lang}.png`
    const linkedImage = `](${manifest.homepage}${screenshot})](${demo})`
    const lines = readme.split('\n')
    assert(lines.some(line => !line.includes('![') && line.includes(`](${demo})`)), 'Missing demo link in ' + name)
    assert(lines.some(line => line.startsWith('[![') && line.includes(linkedImage)), 'Missing linked screenshot in ' + name)
    assert(statSync(join('docs', screenshot)).size > 0, 'Empty screenshot for ' + name)
    const snippet = readme.match(/`{3}js\s*([\s\S]*?)`{3}/)?.[1]
    assert(snippet?.includes("from 'decimal-from-locale'"), 'Missing quick start in ' + name)
    run('--input-type=module', '-e', snippet + `
      import assert from 'node:assert/strict'
      assert.deepEqual(price, { ok: true, value: '1234.50', sign: 1, scale: 2 })
      assert.deepEqual(cents, { ok: true, units: 900719925474099301n, scale: 2 })
      assert.deepEqual(bad, { ok: false, code: 'INVALID_GROUPING', index: 2 })
    `)
  }
  console.log(`${pkg.filename}: ${pkg.size} B packed, ${pkg.unpackedSize} B unpacked. ESM: ${esm.length} B, ${gzipSync(esm).length} B gzip.`)
  console.log('Offline install, dependency count, ESM, require() and both quick starts passed.')
  console.log(pkg.integrity)
} finally {
  rmSync(dir, { recursive: true, force: true })
}

if (process.argv.includes('--dry-run')) {
  execFileSync(process.execPath, [
    npm, 'publish', archive, '--dry-run', '--access=public', '--registry=https://registry.npmjs.org/',
  ], { stdio: 'inherit' })
}
