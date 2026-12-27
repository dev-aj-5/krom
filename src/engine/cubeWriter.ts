/**
 * KROM 3D LUT Builder, Trilinear Preview Sampler & Strict Adobe/Premiere .cube Writer.
 *
 * Pipeline order (COLOR_ENGINE_SPEC.md):
 *   Input Profile Decode (curve + 3×3 matrix)
 *     -> Linear RGB -> Oklab
 *     -> Grade (Mode A: Portable Look | Mode B: Regularized Linear MKL)
 *     -> Skin Guard (3-gate smoothstep I-line protection)
 *     -> Ottosson Hue-Preserving Gamut Clip -> Linear sRGB
 *     -> Strength linear lerp (identity RGB <-> graded sRGB)
 *     -> Finite clamp [0, 1]
 */

import {
  clamp,
  clamp01,
  lerp,
  linearRgbToOklab,
  linearToSrgb,
  oklabToLinearRgbClipped,
} from '@/engine/colorSpace'
import { decodeInputProfile, type InputProfileId } from '@/engine/inputProfiles'
import { applyMklTransfer, type MklModel } from '@/engine/mklTransfer'
import { applyPortableLook, type PortableLookModel } from '@/engine/portableLook'
import { applySkinGuard } from '@/engine/skinGuard'

export type GradeModel = PortableLookModel | MklModel
export type LutGridSize = 17 | 33 | 65

export interface Lut3D {
  size: LutGridSize
  /** Flat RGB float array, length = size^3 * 3, strict red-fastest order: (r + N*g + N*N*b)*3 */
  data: Float32Array
}

export interface BuildLutParams {
  size: LutGridSize
  model: GradeModel
  inputProfile: InputProfileId
  /** 0..100 */
  strength: number
  skinGuard: boolean
}

export interface LoadedImageData {
  rgba: Uint8ClampedArray
  width: number
  height: number
  naturalWidth: number
  naturalHeight: number
}

/** Loads any image URL / objectURL into an offscreen downscaled RGBA buffer. */
export function loadImageRgba(src: string, maxWidth = 256): Promise<LoadedImageData> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.decoding = 'async'
    img.onload = () => {
      const natW = img.naturalWidth || 1
      const natH = img.naturalHeight || 1
      const scale = Math.min(1, maxWidth / natW)
      const w = Math.max(16, Math.round(natW * scale))
      const h = Math.max(16, Math.round(natH * scale))
      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      if (!ctx) {
        reject(new Error('Canvas 2D unavailable'))
        return
      }
      ctx.drawImage(img, 0, 0, w, h)
      const imageData = ctx.getImageData(0, 0, w, h)
      resolve({
        rgba: imageData.data,
        width: w,
        height: h,
        naturalWidth: natW,
        naturalHeight: natH,
      })
    }
    img.onerror = () => reject(new Error(`Failed to decode image: ${src}`))
    img.src = src
  })
}

/** Builds a finite [0, 1] 3D LUT in strict red-fastest order. */
export function buildLut3D({
  size,
  model,
  inputProfile,
  strength,
  skinGuard,
}: BuildLutParams): Lut3D {
  const N = size
  const data = new Float32Array(N * N * N * 3)
  const k = clamp01(strength / 100)
  const invNm1 = 1 / Math.max(1, N - 1)

  let offset = 0
  // Mandatory red-fastest loop order: Blue outer -> Green middle -> Red inner
  for (let b = 0; b < N; b++) {
    const bf = b * invNm1
    for (let g = 0; g < N; g++) {
      const gf = g * invNm1
      for (let r = 0; r < N; r++) {
        const rf = r * invNm1

        if (k === 0) {
          data[offset++] = rf
          data[offset++] = gf
          data[offset++] = bf
          continue
        }

        // 1. Decode input profile (curve + matching 3×3 matrix for Log)
        const linIn = decodeInputProfile({ r: rf, g: gf, b: bf }, inputProfile)

        // 2. Linear RGB -> Oklab
        const idLab = linearRgbToOklab(linIn.r, linIn.g, linIn.b)

        // 3. Apply look model (Portable Look vs. MKL Scene Match)
        const gradedRaw =
          model.kind === 'mkl'
            ? applyMklTransfer(idLab, model)
            : applyPortableLook(idLab, model)

        // 4. Skin-Tone Guard (3-gate smoothstep I-line protection)
        const guardedLab = applySkinGuard(idLab, gradedRaw, skinGuard)

        // 5. Björn Ottosson hue-preserving gamut clip -> Linear sRGB -> Display sRGB
        const linClipped = oklabToLinearRgbClipped(guardedLab)
        const srgbGraded = linearToSrgb(linClipped)

        // 6. Strength blend (identity <-> graded) + strict finite [0, 1] clamp
        const outR = lerp(rf, srgbGraded.r, k)
        const outG = lerp(gf, srgbGraded.g, k)
        const outB = lerp(bf, srgbGraded.b, k)

        data[offset++] = Number.isFinite(outR) ? clamp01(outR) : rf
        data[offset++] = Number.isFinite(outG) ? clamp01(outG) : gf
        data[offset++] = Number.isFinite(outB) ? clamp01(outB) : bf
      }
    }
  }

  return { size: N, data }
}

/** Trilinearly applies a Lut3D directly to an RGBA Uint8ClampedArray (in-place or copy). */
export function applyLutToImageData(src: ImageData, lut: Lut3D): ImageData {
  const N = lut.size
  const maxIdx = N - 1
  const table = lut.data
  const s = src.data
  const out = new Uint8ClampedArray(s.length)
  const strideG = N * 3
  const strideB = N * N * 3
  const scale = maxIdx / 255

  for (let i = 0; i < s.length; i += 4) {
    const r = s[i] * scale
    const g = s[i + 1] * scale
    const b = s[i + 2] * scale

    const r0 = r | 0
    const g0 = g | 0
    const b0 = b | 0
    const r1 = r0 < maxIdx ? r0 + 1 : maxIdx
    const g1 = g0 < maxIdx ? g0 + 1 : maxIdx
    const b1 = b0 < maxIdx ? b0 + 1 : maxIdx

    const dr = r - r0
    const dg = g - g0
    const db = b - b0

    const i000 = r0 * 3 + g0 * strideG + b0 * strideB
    const i100 = r1 * 3 + g0 * strideG + b0 * strideB
    const i010 = r0 * 3 + g1 * strideG + b0 * strideB
    const i110 = r1 * 3 + g1 * strideG + b0 * strideB
    const i001 = r0 * 3 + g0 * strideG + b1 * strideB
    const i101 = r1 * 3 + g0 * strideG + b1 * strideB
    const i011 = r0 * 3 + g1 * strideG + b1 * strideB
    const i111 = r1 * 3 + g1 * strideG + b1 * strideB

    const w000 = (1 - dr) * (1 - dg) * (1 - db)
    const w100 = dr * (1 - dg) * (1 - db)
    const w010 = (1 - dr) * dg * (1 - db)
    const w110 = dr * dg * (1 - db)
    const w001 = (1 - dr) * (1 - dg) * db
    const w101 = dr * (1 - dg) * db
    const w011 = (1 - dr) * dg * db
    const w111 = dr * dg * db

    out[i] = clamp(
      Math.round(
        (table[i000] * w000 + table[i100] * w100 + table[i010] * w010 + table[i110] * w110 +
          table[i001] * w001 + table[i101] * w101 + table[i011] * w011 + table[i111] * w111) * 255,
      ),
      0,
      255,
    )
    out[i + 1] = clamp(
      Math.round(
        (table[i000 + 1] * w000 + table[i100 + 1] * w100 + table[i010 + 1] * w010 + table[i110 + 1] * w110 +
          table[i001 + 1] * w001 + table[i101 + 1] * w101 + table[i011 + 1] * w011 + table[i111 + 1] * w111) * 255,
      ),
      0,
      255,
    )
    out[i + 2] = clamp(
      Math.round(
        (table[i000 + 2] * w000 + table[i100 + 2] * w100 + table[i010 + 2] * w010 + table[i110 + 2] * w110 +
          table[i001 + 2] * w001 + table[i101 + 2] * w101 + table[i011 + 2] * w011 + table[i111 + 2] * w111) * 255,
      ),
      0,
      255,
    )
    out[i + 3] = s[i + 3]
  }

  return new ImageData(out, src.width, src.height)
}

function sanitizeTitle(title: string): string {
  const cleaned = title
    .replace(/["\\\r\n]/g, '')
    .replace(/[^\x20-\x7E]/g, '')
    .trim()
  return cleaned.slice(0, 48) || 'KROM GRADE'
}

export function slugifyFilename(title: string): string {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 36) || 'krom-grade'
  )
}

/**
 * Formats a Lut3D into a strict Adobe/Premiere-compatible `.cube` file string.
 * - `#` comments strictly at the very top (zero comments after LUT_3D_SIZE)
 * - Exact red-fastest order, 6 decimal precision, Unix LF endings
 */
export function formatCubeFile(lut: Lut3D, title: string): string {
  const safeTitle = sanitizeTitle(title)
  const N = lut.size
  const total = N * N * N
  const lines = new Array<string>(total + 6)

  // Comment kept domain-free per user instruction until custom domain is ready
  lines[0] = '# Created with KROM | Everything else is a filter.'
  lines[1] = `TITLE "${safeTitle}"`
  lines[2] = `LUT_3D_SIZE ${N}`
  lines[3] = 'DOMAIN_MIN 0.0 0.0 0.0'
  lines[4] = 'DOMAIN_MAX 1.0 1.0 1.0'

  const d = lut.data
  let p = 0
  for (let i = 0; i < total; i++) {
    lines[5 + i] = `${d[p].toFixed(6)} ${d[p + 1].toFixed(6)} ${d[p + 2].toFixed(6)}`
    p += 3
  }
  lines[5 + total] = ''

  return lines.join('\n')
}

export function downloadCubeFile(lut: Lut3D, title: string, suffix = ''): string {
  const text = formatCubeFile(lut, title)
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const filename = `${slugifyFilename(title)}${suffix}-${lut.size}pt.cube`
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1500)
  return filename
}
