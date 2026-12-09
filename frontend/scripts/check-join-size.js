// After `vite build`: the JavaScript the phone page loads must stay under 60 kB gzip
// (specs/017 research R8: a light page for every phone on school wifi).
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import process from 'node:process'
import { gzipSync } from 'node:zlib'

const LIMIT = 60 * 1024
const dist = fileURLToPath(new URL('../dist/', import.meta.url))
const html = readFileSync(join(dist, 'join.html'), 'utf8')
const scripts = [...html.matchAll(/(?:src|href)="\/(assets\/[^"]+\.js)"/g)].map((m) => m[1])
let total = 0
for (const file of scripts) {
  const size = gzipSync(readFileSync(join(dist, file))).length
  total += size
  console.log(`${file}: ${(size / 1024).toFixed(1)} kB gzip`)
}
console.log(`Telefoonpagina: ${(total / 1024).toFixed(1)} kB gzip (grens ${LIMIT / 1024} kB)`)
if (scripts.length === 0 || total >= LIMIT) process.exit(1)
