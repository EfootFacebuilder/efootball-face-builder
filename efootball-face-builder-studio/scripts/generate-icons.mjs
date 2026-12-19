// Regenerate PNG icons from public/icons/icon.svg:  node scripts/generate-icons.mjs
import sharp from 'sharp'
import { readFile } from 'node:fs/promises'

const svg = await readFile('public/icons/icon.svg')
const out = (name, size, pad = 0) =>
  sharp(svg, { density: 384 })
    .resize(size - pad * 2, size - pad * 2)
    .extend({ top: pad, bottom: pad, left: pad, right: pad, background: '#0d0f12' })
    .png()
    .toFile(`public/icons/${name}`)

await out('icon-192.png', 192)
await out('icon-512.png', 512)
await out('icon-maskable-512.png', 512, 64) // safe zone for maskable icons
await out('apple-touch-icon.png', 180)
console.log('icons generated')
