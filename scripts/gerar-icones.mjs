// Gera os ícones PNG do PWA (degradê roxo + check branco) sem dependências externas.
// Uso: node scripts/gerar-icones.mjs
import { writeFileSync } from 'node:fs'
import { deflateSync } from 'node:zlib'

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
const crc32 = (buf) => {
  let c = 0xffffffff
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
const chunk = (type, data) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length)
  const td = Buffer.concat([Buffer.from(type), data])
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td))
  return Buffer.concat([len, td, crc])
}
const png = (size, px) => {
  const raw = Buffer.alloc((size * 4 + 1) * size)
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0
    px.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4)
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])
}
const distSeg = (px, py, ax, ay, bx, by) => {
  const dx = bx - ax, dy = by - ay
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)))
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy))
}
// cantos: raio relativo (0 = quadrado cheio, usado no maskable e no apple-touch-icon)
function desenhar(size, raio, escalaCheck) {
  const px = Buffer.alloc(size * size * 4)
  const c1 = [0x51, 0x45, 0xe5], c2 = [0x79, 0x3a, 0xec]
  const r = raio * size
  const s = size * escalaCheck
  const cx = size / 2, cy = size / 2
  const pts = [[cx - 0.30 * s, cy + 0.02 * s], [cx - 0.08 * s, cy + 0.24 * s], [cx + 0.32 * s, cy - 0.22 * s]]
  const espessura = 0.075 * s
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = (y * size + x) * 4
    // alfa do retângulo arredondado
    let a = 1
    if (r > 0) {
      const qx = Math.max(r - x - 0.5, 0, x + 0.5 - (size - r)), qy = Math.max(r - y - 0.5, 0, y + 0.5 - (size - r))
      const d = Math.hypot(qx, qy) - r
      a = Math.max(0, Math.min(1, 0.5 - d))
    }
    const t = (x + y) / (2 * size)
    let col = c1.map((v, k) => v + (c2[k] - v) * t)
    const d = Math.min(distSeg(x + 0.5, y + 0.5, ...pts[0], ...pts[1]), distSeg(x + 0.5, y + 0.5, ...pts[1], ...pts[2]))
    const w = Math.max(0, Math.min(1, espessura - d + 0.5))
    col = col.map((v) => v + (255 - v) * w)
    px[i] = col[0]; px[i + 1] = col[1]; px[i + 2] = col[2]; px[i + 3] = Math.round(a * 255)
  }
  return png(size, px)
}
writeFileSync('public/icons/icon-192.png', desenhar(192, 0.22, 1))
writeFileSync('public/icons/icon-512.png', desenhar(512, 0.22, 1))
writeFileSync('public/icons/icon-512-maskable.png', desenhar(512, 0, 0.7))
writeFileSync('public/icons/apple-touch-icon.png', desenhar(180, 0, 0.85))
writeFileSync('public/icons/icon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5145E5"/><stop offset="1" stop-color="#793AEC"/></linearGradient></defs><rect width="64" height="64" rx="14" fill="url(#g)"/><path d="M12.8 33.3 26.9 47.4 52.5 18" fill="none" stroke="#fff" stroke-width="9.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`)
console.log('Ícones gerados em public/icons/')
