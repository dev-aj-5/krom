/**
 * Pixel-accurate <canvas> DNA Card PNG Exporter (2× / 4× scale).
 * Composites hero image, vignette, frosted pebbled-glass perimeter mask,
 * continuous bottom melt, Swiss hairlines, top-right vertical spine badge,
 * 192-sliver blurred FilmBarcode, dot matrix, dynamic lutSize, tagline with
 * rotating italic serif, and exact vector Gothic K seal (Path2D).
 *
 * Includes hardware safety guard for 4× PNG (~45 MP) on mobile / low-memory devices.
 */

import { KROM_MARK_PATH } from '@/components/krom/KromMark'
import type { ExtractedDNA } from '@/lib/kromPalette'

export type CardAspectMode = '5:7' | '4:5' | '9:16'
export type DnaExportScale = 2 | 4

export interface ExportDnaOptions {
  src: string
  dna: ExtractedDNA
  title: string
  inputProfile: string
  skinGuard: boolean
  lutSize: number
  aspectMode: CardAspectMode
  scale: DnaExportScale
  serifFont: string
}

export interface ExportDnaResult {
  filename: string
  width: number
  height: number
  actualScale: DnaExportScale
  usedFallback: boolean
}

const BASE_DIMS: Record<CardAspectMode, { w: number; h: number }> = {
  '5:7': { w: 707, h: 1000 }, // 2× -> 1414×2000 (exact spec), 4× -> 2828×4000 (crisp 11MP print poster)
  '4:5': { w: 720, h: 900 },  // 2× -> 1440×1800, 4× -> 2880×3600
  '9:16': { w: 540, h: 960 }, // 2× -> 1080×1920, 4× -> 2160×3840
}

function shouldFallback4x(): boolean {
  if (typeof navigator === 'undefined') return false
  const ua = navigator.userAgent || ''
  const isMobile = /iPhone|iPad|iPod|Android/i.test(ua)
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory
  if (isMobile) return true
  if (typeof mem === 'number' && mem <= 4) return true
  return false
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.decoding = 'async'
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error(`Failed to load image: ${src}`))
    img.src = src
  })
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
) {
  const ir = img.naturalWidth / Math.max(1, img.naturalHeight)
  const dr = dw / Math.max(1, dh)
  let sw = img.naturalWidth
  let sh = img.naturalHeight
  let sx = 0
  let sy = 0
  if (ir > dr) {
    sw = sh * dr
    sx = (img.naturalWidth - sw) * 0.5
  } else {
    sh = sw / dr
    sy = (img.naturalHeight - sh) * 0.5
  }
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh)
}

function drawKromMark(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color: string,
) {
  ctx.save()
  ctx.translate(cx - size / 2, cy - size / 2)
  const s = size / 512
  ctx.scale(s, s)
  const path = new Path2D(KROM_MARK_PATH)
  ctx.fillStyle = color
  ctx.fill(path, 'evenodd')
  ctx.restore()
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 4,
): string[] {
  const words = text.split(/\s+/).filter(Boolean)
  const lines: string[] = []
  let current = ''

  for (const w of words) {
    const test = current ? `${current} ${w}` : w
    if (ctx.measureText(test).width <= maxWidth) {
      current = test
    } else {
      if (current) lines.push(current)
      current = w
      if (lines.length === maxLines - 1) break
    }
  }
  if (current && lines.length < maxLines) lines.push(current)
  return lines
}

function drawTrackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  tracking: number,
  align: 'left' | 'center' | 'right' = 'left',
) {
  if (!tracking) {
    ctx.textAlign = align
    ctx.fillText(text, x, y)
    return
  }
  const chars = Array.from(text)
  const widths = chars.map((ch) => ctx.measureText(ch).width)
  const total = widths.reduce((a, b) => a + b, 0) + tracking * Math.max(0, chars.length - 1)
  let cursor = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x
  ctx.textAlign = 'left'
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], cursor, y)
    cursor += widths[i] + tracking
  }
}

export async function exportDnaCardPng(opts: ExportDnaOptions): Promise<ExportDnaResult> {
  const {
    src,
    dna,
    title,
    inputProfile,
    skinGuard,
    lutSize,
    aspectMode,
    scale,
    serifFont,
  } = opts

  const usedFallback = scale === 4 && shouldFallback4x()
  const actualScale: DnaExportScale = usedFallback ? 2 : scale

  const base = BASE_DIMS[aspectMode]
  const W = base.w
  const H = base.h
  const isStory = aspectMode === '9:16'

  if (document.fonts?.ready) {
    await document.fonts.ready
  }

  const [heroImg, glassImg] = await Promise.all([
    loadImage(src),
    loadImage('/textures/frosted-glass.jpg').catch(() => null),
  ])

  const canvas = document.createElement('canvas')
  canvas.width = W * actualScale
  canvas.height = H * actualScale
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D unavailable')

  ctx.scale(actualScale, actualScale)

  // 1. Base surface
  ctx.fillStyle = dna.baseSurface
  ctx.fillRect(0, 0, W, H)

  // 2. Hero image (top 62%)
  const heroH = H * 0.62
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, 0, W, heroH)
  ctx.clip()
  drawCoverImage(ctx, heroImg, 0, 0, W, heroH)

  // Soft corner feather vignette
  const vig = ctx.createRadialGradient(W * 0.54, heroH * 0.34, W * 0.16, W * 0.54, heroH * 0.34, W * 0.85)
  vig.addColorStop(0, 'rgba(0,0,0,0)')
  vig.addColorStop(0.5, 'rgba(0,0,0,0)')
  vig.addColorStop(1, `${dna.baseSurface}AA`)
  ctx.fillStyle = vig
  ctx.fillRect(0, 0, W, heroH)

  // Real frosted pebbled-glass perimeter texture (clear center)
  if (glassImg) {
    const off = document.createElement('canvas')
    off.width = W
    off.height = Math.ceil(heroH)
    const octx = off.getContext('2d')
    if (octx) {
      drawCoverImage(octx, glassImg, 0, 0, W, heroH)
      octx.globalCompositeOperation = 'destination-in'
      const mask = octx.createRadialGradient(W * 0.52, heroH * 0.32, W * 0.18, W * 0.52, heroH * 0.32, W * 0.72)
      mask.addColorStop(0, 'rgba(0,0,0,0)')
      mask.addColorStop(0.55, 'rgba(0,0,0,0)')
      mask.addColorStop(1, 'rgba(0,0,0,0.65)')
      octx.fillStyle = mask
      octx.fillRect(0, 0, W, heroH)

      ctx.save()
      ctx.globalCompositeOperation = 'soft-light'
      ctx.globalAlpha = 0.55
      ctx.drawImage(off, 0, 0)
      ctx.restore()
    }
  }

  // Soft bottom-edge blur + continuous color melt into lower Swiss grid
  const melt = ctx.createLinearGradient(0, heroH * 0.46, 0, heroH)
  melt.addColorStop(0, 'rgba(0,0,0,0)')
  melt.addColorStop(0.45, `${dna.baseSurface}88`)
  melt.addColorStop(0.76, `${dna.baseSurface}E6`)
  melt.addColorStop(1, dna.baseSurface)
  ctx.fillStyle = melt
  ctx.fillRect(0, heroH * 0.46, W, heroH * 0.54)

  // Left-rail scrim for crisp ID/date contrast
  const leftScrim = ctx.createLinearGradient(0, 0, W * 0.28, 0)
  leftScrim.addColorStop(0, `${dna.baseSurface}E6`)
  leftScrim.addColorStop(0.58, `${dna.baseSurface}99`)
  leftScrim.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = leftScrim
  ctx.fillRect(0, 0, W * 0.28, heroH)
  ctx.restore()

  // 3. Exact Swiss architectural hairlines
  const xRail = W * 0.195
  const xMid = W * 0.508
  const xShift = W * 0.595
  const xRightCol = W * 0.777
  const xLeft = W * 0.035
  const xRight = W * 0.96
  const yGridTop = H * 0.483
  const yGridMid = H * 0.679
  const yBotRule = H * 0.86

  ctx.fillStyle = dna.hairline
  // Left vertical rule
  ctx.fillRect(xRail, H * 0.052, 1.4, H * 0.893)
  // Grid top horizontal
  ctx.fillRect(xRail, yGridTop, xRight - xRail, 1.4)
  // Upper divider
  ctx.fillRect(xMid, yGridTop, 1.4, yGridMid - yGridTop)
  // Mid horizontal
  ctx.fillRect(xRail, yGridMid, xRightCol - xRail, 1.4)
  // Shifted lower vertical divider
  ctx.fillRect(xShift, yGridMid, 1.4, yBotRule - yGridMid)
  // Right column vertical divider
  ctx.fillRect(xRightCol, yGridTop, 1.4, yBotRule - yGridTop)
  // Right column horizontal dividers
  ctx.fillRect(xRightCol, H * 0.631, xRight - xRightCol, 1.4)
  ctx.fillRect(xRightCol, H * 0.714, xRight - xRightCol, 1.4)
  // Bottom rule
  ctx.fillRect(xLeft, yBotRule, xRight - xLeft, 1.4)
  // Footer separator tick
  ctx.fillRect(xRightCol, H * 0.875, 1.4, H * 0.07)

  // Left rail ticks
  ctx.fillStyle = dna.inkPrimary
  ctx.fillRect(xLeft, H * 0.216, W * 0.133, 3.6)
  ctx.fillStyle = dna.hairline
  ctx.fillRect(xLeft, H * 0.398, W * 0.133, 1.4)
  ctx.fillStyle = dna.inkPrimary
  ctx.fillRect(xLeft, H * 0.583, W * 0.133, 3.6)

  // 4. Top-right vertical spine badge
  const spW = W * 0.086
  const spH = H * 0.32
  const spX = W * 0.977 - spW
  const spY = H * 0.036
  const tabH = spH * 0.24

  ctx.fillStyle = dna.baseSurface
  ctx.fillRect(spX, spY, spW, spH)
  ctx.fillStyle = dna.spineBg
  ctx.fillRect(spX, spY, spW, spW)
  drawKromMark(ctx, spX + spW / 2, spY + spW / 2, spW * 0.64, dna.spineInk)

  ctx.fillStyle = dna.accentTagBg
  ctx.fillRect(spX, spY + spH - tabH, spW, tabH)

  ctx.strokeStyle = dna.inkPrimary
  ctx.lineWidth = 1.5
  ctx.strokeRect(spX, spY, spW, spH)
  ctx.beginPath()
  ctx.moveTo(spX, spY + spW)
  ctx.lineTo(spX + spW, spY + spW)
  ctx.moveTo(spX, spY + spH - tabH)
  ctx.lineTo(spX + spW, spY + spH - tabH)
  ctx.stroke()

  // Vertical spine text reading downward
  ctx.save()
  ctx.translate(spX + spW / 2, spY + spW + (spH - spW - tabH) / 2)
  ctx.rotate(Math.PI / 2)
  ctx.fillStyle = dna.inkPrimary
  ctx.textBaseline = 'middle'
  ctx.font = '900 18px "Inter", system-ui, sans-serif'
  drawTrackedText(ctx, 'KROM', 0, -6, 3.4, 'center')
  ctx.globalAlpha = 0.78
  ctx.font = '600 9.5px "Barlow Semi Condensed", "Inter", sans-serif'
  drawTrackedText(ctx, `COLOR DNA | ${lutSize}PT`, 0, 10, 1.1, 'center')
  ctx.restore()

  ctx.save()
  ctx.translate(spX + spW / 2, spY + spH - tabH / 2)
  ctx.rotate(Math.PI / 2)
  ctx.fillStyle = dna.accentTagInk
  ctx.textBaseline = 'middle'
  ctx.font = '700 11px "Barlow Semi Condensed", "Inter", sans-serif'
  drawTrackedText(ctx, 'DNA V1.0', 0, 0, 1.5, 'center')
  ctx.restore()

  // 5. Hero title
  const displayTitle = (title || 'UNTITLED GRADE').toUpperCase()
  ctx.save()
  ctx.fillStyle = dna.inkPrimary
  ctx.textBaseline = 'bottom'
  ctx.shadowColor = `${dna.baseSurface}CC`
  ctx.shadowBlur = 24
  ctx.font = `400 ${isStory ? 62 : 76}px "Anton", "Oswald", sans-serif`
  const titleLines = wrapTextLines(ctx, displayTitle, W * 0.62, 2)
  let ty = H * 0.462 - (titleLines.length - 1) * (isStory ? 56 : 68)
  for (const line of titleLines) {
    drawTrackedText(ctx, line, W * 0.225, ty, 0.8, 'left')
    ty += isStory ? 56 : 68
  }
  ctx.restore()

  // 6. Left rail metadata
  ctx.textBaseline = 'top'
  ctx.fillStyle = dna.inkPrimary
  ctx.font = `700 ${isStory ? 13.5 : 17}px "Barlow Semi Condensed", "Inter", sans-serif`
  drawTrackedText(ctx, dna.gradeId, xLeft, H * 0.232, isStory ? 0.3 : 1, 'left')
  ctx.save()
  ctx.globalAlpha = 0.78
  ctx.font = `500 ${isStory ? 11.5 : 14.5}px "Barlow Semi Condensed", "Inter", sans-serif`
  drawTrackedText(ctx, dna.dateStamp, xLeft, H * 0.232 + 23, 0.5, 'left')
  ctx.restore()

  // Luma Avg
  ctx.fillStyle = dna.inkMuted
  ctx.font = `600 ${isStory ? 11.5 : 13.5}px "Barlow Semi Condensed", "Inter", sans-serif`
  drawTrackedText(ctx, 'LUMA AVG', xLeft, H * 0.414, 0.8, 'left')
  ctx.fillStyle = dna.inkPrimary
  ctx.font = `400 ${isStory ? 34 : 44}px "Anton", "Oswald", sans-serif`
  drawTrackedText(ctx, `${dna.lumaAvg}%`, xLeft, H * 0.414 + 20, -0.5, 'left')

  // Spec stack
  const specFontSz = isStory ? 10.5 : 12.5
  const specs = [
    ['GRID', `${lutSize}×${lutSize}×${lutSize}`],
    ['INPUT', inputProfile],
    ['SKIN', skinGuard ? 'GUARD ON' : 'GUARD OFF'],
  ]
  let sy = H * 0.604
  for (const [k, v] of specs) {
    ctx.fillStyle = dna.inkMuted
    ctx.save()
    ctx.globalAlpha = 0.75
    ctx.font = `500 ${specFontSz}px "Barlow Semi Condensed", "Inter", sans-serif`
    drawTrackedText(ctx, k, xLeft, sy, 0.6, 'left')
    ctx.restore()
    ctx.fillStyle = dna.inkPrimary
    ctx.font = `600 ${specFontSz + 0.5}px "Barlow Semi Condensed", "Inter", sans-serif`
    drawTrackedText(ctx, v, xLeft, sy + 15, 0.4, 'left')
    sy += 42
  }

  // 7. Dominant color square (no watermark inside)
  ctx.fillStyle = dna.dominantColor
  ctx.fillRect(xRail, yGridTop, xMid - xRail, yGridMid - yGridTop)
  ctx.fillStyle = dna.dominantInk
  ctx.textBaseline = 'bottom'
  ctx.font = '600 16px "Barlow Semi Condensed", "Inter", sans-serif'
  drawTrackedText(ctx, dna.dominantColor, xMid - 14, yGridMid - 12, 1.1, 'right')

  // 8. Tonal DNA box
  const tdPad = W * 0.026
  ctx.textBaseline = 'top'
  ctx.fillStyle = dna.inkMuted
  ctx.font = '700 14px "Barlow Semi Condensed", "Inter", sans-serif'
  drawTrackedText(ctx, 'TONAL DNA', xMid + tdPad, yGridTop + tdPad, 1.6, 'left')

  const rows = [
    ['SH', dna.tonalDNA.shadows],
    ['MD', dna.tonalDNA.midtones],
    ['HI', dna.tonalDNA.highlights],
  ]
  let ry = yGridTop + (isStory ? 62 : 56)
  for (const [label, val] of rows) {
    ctx.fillStyle = dna.inkMuted
    ctx.font = '500 14px "Barlow Semi Condensed", "Inter", sans-serif'
    drawTrackedText(ctx, label, xMid + tdPad, ry, 0.8, 'left')
    ctx.fillStyle = dna.inkPrimary
    ctx.font = '600 14px "Barlow Semi Condensed", "Inter", sans-serif'
    drawTrackedText(ctx, val, xRightCol - tdPad, ry, 0.6, 'right')
    ry += isStory ? 28 : 22
  }

  if (!isStory) {
    ctx.fillStyle = dna.inkMuted
    ctx.font = '400 14px "Inter", system-ui, sans-serif'
    const sumLines = wrapTextLines(ctx, dna.tonalDNA.summary, xRightCol - xMid - tdPad * 2, 3)
    let sumY = yGridMid - tdPad - sumLines.length * 18 + 2
    for (const ln of sumLines) {
      drawTrackedText(ctx, ln, xMid + tdPad, sumY, 0, 'left')
      sumY += 18
    }
  }

  // 9. Dot matrix (5 cols × 6 rows)
  const dotRamp = [dna.dominantColor, ...dna.secondaryPalette, dna.inkPrimary, dna.inkMuted]
  const dmLeft = xRightCol + W * 0.022
  const dmTop = yGridTop + H * 0.018
  const dmW = xRight - xRightCol - W * 0.044
  const dmH = H * 0.148 - H * 0.036
  for (let i = 0; i < 30; i++) {
    const col = i % 5
    const row = Math.floor(i / 5)
    const cx = dmLeft + ((col + 0.5) / 5) * dmW
    const cy = dmTop + ((row + 0.5) / 6) * dmH
    ctx.save()
    ctx.globalAlpha = 0.45 + (i / 29) * 0.55
    ctx.fillStyle = dotRamp[i % dotRamp.length]
    ctx.beginPath()
    ctx.arc(cx, cy, isStory ? 3 : 3.6, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  // 10. Aspect ratio & dynamic LUT size
  ctx.textBaseline = 'middle'
  ctx.fillStyle = dna.inkPrimary
  ctx.font = `400 ${isStory ? 24 : 28}px "Anton", "Oswald", sans-serif`
  drawTrackedText(ctx, dna.aspectRatio, (xRightCol + xRight) / 2, H * 0.666, 0.8, 'center')
  ctx.fillStyle = dna.inkMuted
  ctx.font = '600 12px "Barlow Semi Condensed", "Inter", sans-serif'
  drawTrackedText(ctx, `${lutSize}PT`, (xRightCol + xRight) / 2, H * 0.692, 1.2, 'center')

  // 11. Blurred secondary palette gradient
  const sgPad = W * 0.012
  const sgX = xRightCol + sgPad
  const sgY = H * 0.714 + sgPad
  const sgW = xRight - xRightCol - sgPad * 2
  const sgH = yBotRule - H * 0.714 - sgPad * 2
  const secGrad = ctx.createLinearGradient(0, sgY, 0, sgY + sgH)
  dna.secondaryPalette.forEach((hex, i, arr) => {
    secGrad.addColorStop(i / Math.max(1, arr.length - 1), hex)
  })
  ctx.fillStyle = secGrad
  ctx.fillRect(sgX, sgY, sgW, sgH)

  // 12. Strength + 192-sliver blurred FilmBarcode
  const stPad = W * 0.026
  ctx.textBaseline = 'top'
  ctx.fillStyle = dna.inkPrimary
  ctx.font = `400 ${isStory ? 46 : 68}px "Anton", "Oswald", sans-serif`
  drawTrackedText(ctx, `${dna.strength}%`, xRail + stPad, yGridMid + stPad, -0.5, 'left')
  if (!isStory) {
    ctx.fillStyle = dna.inkMuted
    ctx.font = '600 13px "Barlow Semi Condensed", "Inter", sans-serif'
    drawTrackedText(ctx, 'STRENGTH', xShift - stPad, yGridMid + stPad + 10, 1.1, 'right')
  }

  // Draw dense film barcode onto an offscreen canvas with slight horizontal blur
  const bcX = xRail + stPad
  const bcW = xShift - xRail - stPad * 2
  const bcH = (yBotRule - yGridMid) * 0.44
  const bcY = yBotRule - stPad - bcH
  const cols = dna.barcodeColumns
  if (cols.length > 0) {
    const bcOff = document.createElement('canvas')
    bcOff.width = Math.max(192, Math.round(bcW))
    bcOff.height = Math.round(bcH)
    const bctx = bcOff.getContext('2d')
    if (bctx) {
      const stripW = bcOff.width / cols.length
      for (let i = 0; i < cols.length; i++) {
        const c = cols[i]
        bctx.fillStyle = `rgb(${c.r},${c.g},${c.b})`
        bctx.fillRect(Math.floor(i * stripW), 0, Math.ceil(stripW) + 1, bcOff.height)
      }
      ctx.save()
      ctx.beginPath()
      ctx.rect(bcX, bcY, bcW, bcH)
      ctx.clip()
      ctx.filter = 'blur(1.4px)'
      ctx.drawImage(bcOff, bcX - 3, bcY, bcW + 6, bcH)
      ctx.restore()
    }
  }

  // 13. Finishing note
  const ntPad = W * 0.02
  ctx.textBaseline = 'top'
  ctx.fillStyle = dna.inkMuted
  ctx.font = `700 ${isStory ? 10 : 12}px "Barlow Semi Condensed", "Inter", sans-serif`
  drawTrackedText(ctx, 'NOTE', xShift + ntPad, yGridMid + ntPad + 2, 1.2, 'left')
  ctx.font = `400 ${isStory ? 10.5 : 12.5}px "Inter", system-ui, sans-serif`
  const noteLines = wrapTextLines(ctx, dna.finishingNote, xRightCol - xShift - ntPad * 2, 6)
  let ny = yGridMid + ntPad + 24
  for (const ln of noteLines) {
    drawTrackedText(ctx, ln, xShift + ntPad, ny, 0, 'left')
    ny += isStory ? 14 : 17
  }

  // 14. Footer strip
  const fMidY = yBotRule + (H * 0.98 - yBotRule) / 2
  ctx.textBaseline = 'middle'
  ctx.fillStyle = dna.inkMuted
  ctx.font = '600 13px "Barlow Semi Condensed", "Inter", sans-serif'
  drawTrackedText(ctx, 'KROM | V1.0', xLeft, fMidY, 1.2, 'left')
  drawTrackedText(ctx, `GRADE | ${dna.gradeId}`, xRail + stPad, fMidY, 1.0, 'left')

  // Tagline with dynamic rotating italic serif on "filter."
  ctx.textAlign = 'right'
  ctx.fillStyle = dna.inkPrimary
  ctx.font = 'italic 500 22px ' + serifFont
  const filterText = 'filter.'
  const filterW = ctx.measureText(filterText).width
  ctx.fillText(filterText, xRightCol - stPad, fMidY)

  ctx.font = '400 20px "Inter", system-ui, sans-serif'
  ctx.fillText('Everything else is a ', xRightCol - stPad - filterW - 2, fMidY)

  // Bottom-right Gothic K seal
  drawKromMark(ctx, (W * 0.79 + xRight) / 2, (H * 0.868 + H * 0.978) / 2, isStory ? 74 : 92, dna.inkPrimary)

  // Export blob & trigger download
  const blob: Blob = await new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('PNG encode failed'))),
      'image/png',
    )
  })
  const slug =
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 32) || 'krom-dna'
  const filename = `${slug}-${aspectMode.replace(':', 'x')}-${actualScale}x.png`
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1500)

  return {
    filename,
    width: canvas.width,
    height: canvas.height,
    actualScale,
    usedFallback,
  }
}
