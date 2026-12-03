/**
 * Fotos de comprovação. Somente a embalagem é fotografada (LGPD: nunca pessoas).
 * Fotos reais são reduzidas e guardadas como JPEG; fotos de demonstração são
 * desenhadas em SVG a partir de uma chave "sample:<código>:<in|out>".
 */

export async function compressImage(file: File, max = 720): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image()
      i.onload = () => resolve(i)
      i.onerror = reject
      i.src = url
    })
    const scale = Math.min(1, max / Math.max(img.width, img.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(img.width * scale)
    canvas.height = Math.round(img.height * scale)
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/jpeg', 0.72)
  } finally {
    URL.revokeObjectURL(url)
  }
}

export function sampleKey(code: string, stage: 'in' | 'out') {
  return `sample:${code || 'SEM-CODIGO'}:${stage}`
}

function hash(s: string) {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0
  return Math.abs(h)
}

const BOX_TONES = ['#c9a47a', '#b8916a', '#d2b48c', '#a88462', '#c4a07c']

function sampleSvg(code: string, stage: 'in' | 'out') {
  const h = hash(code)
  const box = BOX_TONES[h % BOX_TONES.length]
  const bg = stage === 'in' ? '#e9e6df' : '#dfe7e4'
  const w = 150 + (h % 40)
  const ht = 100 + (h % 30)
  const x = (320 - w) / 2
  const y = 120 - ht / 2 + 10
  const label = stage === 'in' ? 'ENTRADA' : 'ENTREGA'
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240">
  <rect width="320" height="240" fill="${bg}"/>
  <rect y="190" width="320" height="50" fill="#00000010"/>
  <ellipse cx="160" cy="${y + ht + 6}" rx="${w / 1.8}" ry="8" fill="#00000018"/>
  <polygon points="${x},${y} ${x + 22},${y - 18} ${x + w + 22},${y - 18} ${x + w},${y}" fill="${box}" style="filter:brightness(1.08)"/>
  <polygon points="${x + w},${y} ${x + w + 22},${y - 18} ${x + w + 22},${y + ht - 18} ${x + w},${y + ht}" fill="${box}" style="filter:brightness(.82)"/>
  <rect x="${x}" y="${y}" width="${w}" height="${ht}" fill="${box}"/>
  <rect x="${x + w / 2 - 9}" y="${y}" width="18" height="${ht}" fill="#00000012"/>
  <rect x="${x + 14}" y="${y + 16}" width="${w * 0.5}" height="40" rx="3" fill="#fbfaf7"/>
  <g fill="#16181d">${Array.from({ length: 14 }, (_, i) => `<rect x="${x + 20 + i * 4.4}" y="${y + 22}" width="${(h >> i) % 2 ? 2.4 : 1.2}" height="18"/>`).join('')}</g>
  <text x="${x + 20}" y="${y + 51}" font-family="monospace" font-size="8" fill="#16181d">${code.slice(0, 16)}</text>
  <rect x="10" y="10" width="${label.length * 7.4 + 16}" height="20" rx="10" fill="#16181dcc"/>
  <text x="18" y="24" font-family="Arial, sans-serif" font-weight="700" font-size="10" fill="#fff" letter-spacing="1">${label}</text>
</svg>`
}

export function photoSrc(value?: string) {
  if (!value) return ''
  if (value.startsWith('sample:')) {
    const [, code, stage] = value.split(':')
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(sampleSvg(code, stage as 'in' | 'out'))
  }
  return value
}
