/**
 * Single-pass client-side Oklab palette & DNA metadata extractor.
 * Feeds the exact 1414x2000 Swiss DNA Card layout with zero hardcoded colors.
 */

export interface RGB {
  r: number
  g: number
  b: number
}

export interface Oklab {
  L: number
  a: number
  b: number
}

export interface TonalDNA {
  shadows: string
  midtones: string
  highlights: string
  summary: string
}

export interface ExtractedDNA {
  gradeId: string
  dateStamp: string
  dominantColor: string
  dominantInk: string
  secondaryPalette: string[]
  /** Dense vertical column colors for seamless blurred movie-barcode rendering */
  barcodeColumns: RGB[]
  bottomMeltColor: string
  baseSurface: string
  inkPrimary: string
  inkMuted: string
  hairline: string
  accentTagBg: string
  accentTagInk: string
  spineBg: string
  spineInk: string
  lumaAvg: number
  aspectRatio: string
  strength: number
  tonalDNA: TonalDNA
  finishingNote: string
  serifFont: string
  serifName: string
}

export const FILTER_SERIFS = [
  { name: 'Instrument Serif', family: '"Instrument Serif", Georgia, serif' },
  { name: 'Cormorant Garamond', family: '"Cormorant Garamond", Georgia, serif' },
  { name: 'Newsreader', family: '"Newsreader", Georgia, serif' },
  { name: 'Playfair Display', family: '"Playfair Display", Georgia, serif' },
  { name: 'Lora', family: '"Lora", Georgia, serif' },
] as const

const clamp01 = (v: number) => Math.max(0, Math.min(1, v))
const clamp255 = (v: number) => Math.max(0, Math.min(255, Math.round(v)))

function srgbToLinear(c: number): number {
  const s = c / 255
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
}

function rgbToOklab({ r, g, b }: RGB): Oklab {
  const lr = srgbToLinear(r)
  const lg = srgbToLinear(g)
  const lb = srgbToLinear(b)

  const l = 0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb
  const m = 0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb
  const s = 0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb

  const l_ = Math.cbrt(l)
  const m_ = Math.cbrt(m)
  const s_ = Math.cbrt(s)

  return {
    L: 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_,
    a: 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_,
    b: 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_,
  }
}

export function rgbToHex({ r, g, b }: RGB): string {
  const h = (n: number) => clamp255(n).toString(16).padStart(2, '0').toUpperCase()
  return `#${h(r)}${h(g)}${h(b)}`
}

function relativeLuminance({ r, g, b }: RGB): number {
  return 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b)
}

export function contrastRatio(a: RGB, b: RGB): number {
  const la = relativeLuminance(a)
  const lb = relativeLuminance(b)
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}

function mixRgb(a: RGB, b: RGB, t: number): RGB {
  const k = clamp01(t)
  return {
    r: Math.round(a.r + (b.r - a.r) * k),
    g: Math.round(a.g + (b.g - a.g) * k),
    b: Math.round(a.b + (b.b - a.b) * k),
  }
}

function pickHarmoniousInk(bg: RGB, darkTint: RGB, lightTint: RGB): RGB {
  return contrastRatio(bg, darkTint) >= contrastRatio(bg, lightTint) ? darkTint : lightTint
}

function tintShift(base: RGB, targetLum: 'dark' | 'light'): RGB {
  if (targetLum === 'dark') {
    return {
      r: Math.round(base.r * 0.14 + 10),
      g: Math.round(base.g * 0.14 + 10),
      b: Math.round(base.b * 0.14 + 10),
    }
  }
  return {
    r: Math.round(base.r * 0.1 + 230),
    g: Math.round(base.g * 0.1 + 229),
    b: Math.round(base.b * 0.1 + 226),
  }
}

function chromaOf(lab: Oklab): number {
  return Math.hypot(lab.a, lab.b)
}

function moodLabel(a: number, b: number): string {
  const c = Math.hypot(a, b)
  if (c < 0.018) return 'NEUTRAL'
  const deg = ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360
  if (deg >= 15 && deg < 65) return '+AMBER'
  if (deg >= 65 && deg < 115) return '+GOLD'
  if (deg >= 115 && deg < 165) return '+SAGE'
  if (deg >= 165 && deg < 225) return '+TEAL'
  if (deg >= 225 && deg < 290) return '+COBALT'
  if (deg >= 290 && deg < 345) return '+MAGENTA'
  return '+CRIMSON'
}

function formatAspectRatio(w: number, h: number): string {
  const r = w / Math.max(1, h)
  if (r > 2.2) return '2.39:1'
  if (r > 1.72) return '16:9'
  if (r > 1.45) return '3:2'
  if (r > 1.25) return '4:3'
  if (r > 0.94) return '1:1'
  if (r > 0.72) return '4:5'
  return '9:16'
}

function hashId(seed: string): string {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return `KRM-${(h >>> 0).toString(16).slice(0, 4).toUpperCase().padStart(4, '0')}`
}

function buildFinishingNote(lumaAvg: number, shadowMood: string, highlightMood: string, chromaAvg: number): string {
  // Slot A: Exposure / luma guidance
  let exposureNote: string
  if (lumaAvg < 34) {
    exposureNote = 'Low-key frame — lift black point slightly to keep shadow detail.'
  } else if (lumaAvg < 46) {
    exposureNote = 'Dense shadows carry the mood; avoid crushing them further.'
  } else if (lumaAvg > 66) {
    exposureNote = 'High-key exposure — soften highlight roll-off to keep skies intact.'
  } else if (lumaAvg > 56) {
    exposureNote = 'Bright midtones; pull highlights back gently for filmic density.'
  } else {
    exposureNote = 'Balanced exposure curve with room to shape midtone contrast.'
  }

  // Slot B: Color mood / saturation guidance
  let colorNote: string
  if (shadowMood.includes('TEAL') && (highlightMood.includes('AMBER') || highlightMood.includes('GOLD'))) {
    colorNote = 'Subtle halation sharpens the cool-warm split.'
  } else if (chromaAvg > 0.1) {
    colorNote = 'Trim vivid saturation slightly so skin stays believable.'
  } else if (chromaAvg < 0.035) {
    colorNote = 'Restrained palette — fine 35mm grain completes the texture.'
  } else if (shadowMood.includes('TEAL') || shadowMood.includes('BLUE') || shadowMood.includes('COOL')) {
    colorNote = 'Cool shadow bias pairs cleanly with warm practical lights.'
  } else if (highlightMood.includes('AMBER') || highlightMood.includes('GOLD') || highlightMood.includes('WARM')) {
    colorNote = 'Warm highlights anchor the look; keep a touch of vignette.'
  } else {
    colorNote = 'Keep sharpening minimal and finish with light grain.'
  }

  return `${exposureNote} ${colorNote}`
}

function formatDateStamp(): string {
  const d = new Date()
  const dd = String(d.getDate()).padStart(2, '0')
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const yy = String(d.getFullYear()).slice(-2)
  return `${dd}.${mm}.${yy}`
}

function extractFromCanvas(img: HTMLImageElement, srcKey: string, strength = 65): ExtractedDNA {
  const targetW = 192
  const aspect = img.naturalHeight / Math.max(1, img.naturalWidth)
  const targetH = Math.max(32, Math.round(targetW * aspect))

  const canvas = document.createElement('canvas')
  canvas.width = targetW
  canvas.height = targetH
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('Canvas 2D unavailable')

  ctx.drawImage(img, 0, 0, targetW, targetH)
  const { data } = ctx.getImageData(0, 0, targetW, targetH)

  let sumL = 0
  let sumC = 0
  let totalCount = 0

  let shW = 0, shA = 0, shB = 0
  let mdW = 0, mdA = 0, mdB = 0
  let hiW = 0, hiA = 0, hiB = 0

  let botR = 0, botG = 0, botB = 0, botCount = 0
  const botStartRow = Math.floor(targetH * 0.9)

  const buckets = new Map<number, { r: number; g: number; b: number; w: number; lab: Oklab; c: number }>()

  // Sample every single pixel column (192 slivers) for authentic blurred movie barcode
  const colAcc = Array.from({ length: targetW }, () => ({ r: 0, g: 0, b: 0, n: 0 }))

  for (let y = 0; y < targetH; y++) {
    for (let x = 0; x < targetW; x++) {
      const idx = (y * targetW + x) * 4
      const r = data[idx]
      const g = data[idx + 1]
      const b = data[idx + 2]
      const lab = rgbToOklab({ r, g, b })
      const c = chromaOf(lab)

      sumL += lab.L
      sumC += c
      totalCount++

      const wShadow = Math.max(0, 1 - lab.L / 0.5)
      const wHighlight = Math.max(0, (lab.L - 0.5) / 0.5)
      const wMid = Math.max(0, 1 - Math.abs(lab.L - 0.5) * 2.4)

      shW += wShadow; shA += lab.a * wShadow; shB += lab.b * wShadow
      mdW += wMid; mdA += lab.a * wMid; mdB += lab.b * wMid
      hiW += wHighlight; hiA += lab.a * wHighlight; hiB += lab.b * wHighlight

      if (y >= botStartRow) {
        botR += r; botG += g; botB += b; botCount++
      }

      colAcc[x].r += r
      colAcc[x].g += g
      colAcc[x].b += b
      colAcc[x].n++

      if (lab.L > 0.14 && lab.L < 0.94) {
        const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4)
        const weight = 0.25 + c * 5.2
        const prev = buckets.get(key)
        if (prev) {
          prev.r += r * weight
          prev.g += g * weight
          prev.b += b * weight
          prev.w += weight
        } else {
          buckets.set(key, { r: r * weight, g: g * weight, b: b * weight, w: weight, lab, c })
        }
      }
    }
  }

  // Build dense 192-column RGB array slightly enriched with contrast for vivid barcode ribbons
  const barcodeColumns: RGB[] = colAcc.map((col) => {
    const n = Math.max(1, col.n)
    return {
      r: Math.round(col.r / n),
      g: Math.round(col.g / n),
      b: Math.round(col.b / n),
    }
  })

  const ranked = Array.from(buckets.values())
    .sort((a, b) => b.w - a.w)
    .map((entry) => {
      const rgb = {
        r: Math.round(entry.r / entry.w),
        g: Math.round(entry.g / entry.w),
        b: Math.round(entry.b / entry.w),
      }
      return { rgb, lab: rgbToOklab(rgb), hex: rgbToHex(rgb) }
    })

  const chosen: typeof ranked = []
  for (const item of ranked) {
    if (chosen.length === 0) {
      chosen.push(item)
      continue
    }
    const minDist = chosen.reduce((min, prev) => {
      const d = Math.hypot(
        item.lab.L - prev.lab.L,
        (item.lab.a - prev.lab.a) * 1.6,
        (item.lab.b - prev.lab.b) * 1.6,
      )
      return Math.min(min, d)
    }, Infinity)
    if (minDist > 0.1) {
      chosen.push(item)
      if (chosen.length >= 6) break
    }
  }

  while (chosen.length < 6 && ranked.length > 0) {
    chosen.push(ranked[chosen.length % ranked.length])
  }

  const dominantRgb = chosen[0]?.rgb ?? { r: 62, g: 82, b: 96 }
  const secondaryPalette = chosen.slice(1, 6).map((c) => c.hex)

  const bottomRaw: RGB =
    botCount > 0
      ? { r: Math.round(botR / botCount), g: Math.round(botG / botCount), b: Math.round(botB / botCount) }
      : dominantRgb

  // Soften boundary color gently for continuous hero→grid canvas
  const bottomLum = relativeLuminance(bottomRaw)
  const baseRgb =
    bottomLum > 0.42
      ? mixRgb(bottomRaw, tintShift(bottomRaw, 'light'), 0.3)
      : mixRgb(bottomRaw, tintShift(bottomRaw, 'dark'), 0.28)

  const darkInk = tintShift(dominantRgb, 'dark')
  const lightInk = tintShift(dominantRgb, 'light')
  const inkPrimaryRgb = pickHarmoniousInk(baseRgb, darkInk, lightInk)
  const inkMutedRgb = mixRgb(inkPrimaryRgb, baseRgb, 0.34)
  const hairlineRgb = mixRgb(inkPrimaryRgb, baseRgb, 0.62)
  const dominantInkRgb = pickHarmoniousInk(dominantRgb, darkInk, lightInk)

  const spineBgRgb = pickHarmoniousInk(baseRgb, darkInk, lightInk)
  const spineInkRgb = pickHarmoniousInk(spineBgRgb, darkInk, lightInk)

  const shadows = moodLabel(shA / Math.max(1e-5, shW), shB / Math.max(1e-5, shW))
  const midtones = moodLabel(mdA / Math.max(1e-5, mdW), mdB / Math.max(1e-5, mdW))
  const highlights = moodLabel(hiA / Math.max(1e-5, hiW), hiB / Math.max(1e-5, hiW))

  const lumaAvg = Math.round((sumL / Math.max(1, totalCount)) * 100)
  const chromaAvg = sumC / Math.max(1, totalCount)

  const gradeId = hashId(`${srcKey}|${rgbToHex(dominantRgb)}|${lumaAvg}`)
  const serifPick = FILTER_SERIFS[Math.abs(parseInt(gradeId.slice(4), 16) || 0) % FILTER_SERIFS.length]

  const summary =
    shadows.includes('TEAL') && (highlights.includes('AMBER') || highlights.includes('GOLD'))
      ? 'Cool shadow floor with warm highlights.'
      : shadows.includes('AMBER') || highlights.includes('AMBER')
        ? 'Cohesive warm wash across midtones.'
        : 'Measured separation with deep contrast.'

  return {
    gradeId,
    dateStamp: formatDateStamp(),
    dominantColor: rgbToHex(dominantRgb),
    dominantInk: rgbToHex(dominantInkRgb),
    secondaryPalette,
    barcodeColumns,
    bottomMeltColor: rgbToHex(baseRgb),
    baseSurface: rgbToHex(baseRgb),
    inkPrimary: rgbToHex(inkPrimaryRgb),
    inkMuted: rgbToHex(inkMutedRgb),
    hairline: rgbToHex(hairlineRgb),
    accentTagBg: rgbToHex(dominantRgb),
    accentTagInk: rgbToHex(dominantInkRgb),
    spineBg: rgbToHex(spineBgRgb),
    spineInk: rgbToHex(spineInkRgb),
    lumaAvg,
    aspectRatio: formatAspectRatio(img.naturalWidth, img.naturalHeight),
    strength,
    tonalDNA: { shadows, midtones, highlights, summary },
    finishingNote: buildFinishingNote(lumaAvg, shadows, highlights, chromaAvg),
    serifFont: serifPick.family,
    serifName: serifPick.name,
  }
}

const dnaCache = new Map<string, ExtractedDNA>()

export function extractDNAFromImageSrc(src: string, strength = 65): Promise<ExtractedDNA> {
  const key = `${src}|${strength}`
  const cached = dnaCache.get(key)
  if (cached) return Promise.resolve(cached)

  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.decoding = 'async'
    img.onload = () => {
      try {
        const result = extractFromCanvas(img, src, strength)
        dnaCache.set(key, result)
        resolve(result)
      } catch (err) {
        reject(err)
      }
    }
    img.onerror = () => reject(new Error(`Failed to load still: ${src}`))
    img.src = src
  })
}
