/**
 * Mode A — Portable Look Model (1 Reference Still, Standard LUT Editor)
 * Computes a clean, portable parametric look in Oklab:
 * - Soft overlapping Shadow / Midtone / Highlight tint biases
 * - Exposure neutralization (prevents night stills from crushing daylight footage)
 * - Monotonic percentile tone curve with toe & shoulder roll-off
 * - Per-zone chroma envelope
 */

import { clamp, lerp, linearRgbToOklab, srgbToLinearChannel, type Oklab } from '@/engine/colorSpace'

export interface PortableLookModel {
  kind: 'portable'
  shadowBias: { a: number; b: number }
  midBias: { a: number; b: number }
  highBias: { a: number; b: number }
  /** 5 monotonic tone-curve control points at L = [0.05, 0.25, 0.50, 0.75, 0.95] */
  toneKnots: readonly [number, number, number, number, number]
  shadowChromaScale: number
  midChromaScale: number
  highChromaScale: number
}

const KNOT_XS = [0.05, 0.25, 0.5, 0.75, 0.95] as const

function percentile(sorted: Float32Array, p: number): number {
  if (sorted.length === 0) return p
  const idx = clamp(p * (sorted.length - 1), 0, sorted.length - 1)
  const lo = Math.floor(idx)
  const hi = Math.ceil(idx)
  return lerp(sorted[lo], sorted[hi], idx - lo)
}

/** Extracts a PortableLookModel from raw RGBA sRGB pixel buffer (<=256px wide downscale). */
export function fitPortableLook(rgba: Uint8ClampedArray, width: number, height: number): PortableLookModel {
  const count = width * height
  const lumas = new Float32Array(count)

  let shW = 0, shA = 0, shB = 0, shC = 0
  let mdW = 0, mdA = 0, mdB = 0, mdC = 0
  let hiW = 0, hiA = 0, hiB = 0, hiC = 0

  for (let i = 0; i < count; i++) {
    const o = i * 4
    const lr = srgbToLinearChannel(rgba[o] / 255)
    const lg = srgbToLinearChannel(rgba[o + 1] / 255)
    const lb = srgbToLinearChannel(rgba[o + 2] / 255)
    const lab = linearRgbToOklab(lr, lg, lb)
    const L = clamp(lab.L, 0, 1)
    const C = Math.hypot(lab.a, lab.b)
    lumas[i] = L

    // Soft overlapping zone weights (zero hard thresholds -> zero LUT banding)
    const wSh = Math.pow(Math.max(0, 1 - L / 0.58), 1.6)
    const wHi = Math.pow(Math.max(0, (L - 0.42) / 0.58), 1.6)
    const wMd = Math.exp(-Math.pow((L - 0.5) / 0.24, 2))

    shW += wSh; shA += lab.a * wSh; shB += lab.b * wSh; shC += C * wSh
    mdW += wMd; mdA += lab.a * wMd; mdB += lab.b * wMd; mdC += C * wMd
    hiW += wHi; hiA += lab.a * wHi; hiB += lab.b * wHi; hiC += C * wHi
  }

  lumas.sort()

  const p05 = percentile(lumas, 0.05)
  const p25 = percentile(lumas, 0.25)
  const p50 = percentile(lumas, 0.5)
  const p75 = percentile(lumas, 0.75)
  const p95 = percentile(lumas, 0.95)

  // Exposure neutralization: damp extreme global brightness shifts so night frames
  // transfer their contrast & mood without destroying daylight footage.
  const medianShift = clamp((p50 - 0.5) * 0.28, -0.09, 0.08)
  const spread = clamp(p95 - p05, 0.28, 0.96)
  const contrastPull = clamp((spread - 0.72) * 0.35 + 1.0, 0.88, 1.18)

  const mapKnot = (x: number, raw: number, damp: number) => {
    const centered = 0.5 + (x - 0.5) * contrastPull + medianShift
    const blended = lerp(centered, raw, damp)
    return clamp(blended, 0.015, 0.985)
  }

  // Toe & shoulder protection for rich blacks and filmic highlight roll-off
  let k0 = mapKnot(0.05, p05 * 0.65 + 0.025, 0.28)
  let k1 = mapKnot(0.25, p25, 0.16)
  let k2 = mapKnot(0.5, p50, 0.14)
  let k3 = mapKnot(0.75, p75, 0.16)
  let k4 = mapKnot(0.95, lerp(0.95, p95, 0.35), 0.28)

  // Enforce strict monotonicity (minimum delta prevents flat/inverted LUT tone bands)
  k0 = clamp(k0, 0.02, 0.14)
  k1 = clamp(Math.max(k1, k0 + 0.09), 0.12, 0.36)
  k2 = clamp(Math.max(k2, k1 + 0.12), 0.34, 0.66)
  k3 = clamp(Math.max(k3, k2 + 0.12), 0.62, 0.86)
  k4 = clamp(Math.max(k4, k3 + 0.07), 0.86, 0.985)

  // Neutralize extreme global white-balance spikes gently while preserving split-tone signature
  const shMeanA = shA / Math.max(1e-5, shW)
  const shMeanB = shB / Math.max(1e-5, shW)
  const mdMeanA = mdA / Math.max(1e-5, mdW)
  const mdMeanB = mdB / Math.max(1e-5, mdW)
  const hiMeanA = hiA / Math.max(1e-5, hiW)
  const hiMeanB = hiB / Math.max(1e-5, hiW)

  const dampTint = (v: number, scale: number, cap: number) => clamp(v * scale, -cap, cap)

  // Per-zone chroma envelope relative to typical SDR average chroma (~0.068)
  const chromaScale = (sumC: number, w: number, lo: number, hi: number) => {
    const avg = sumC / Math.max(1e-5, w)
    return clamp(1 + (avg - 0.068) * 3.4, lo, hi)
  }

  return {
    kind: 'portable',
    shadowBias: { a: dampTint(shMeanA, 0.62, 0.065), b: dampTint(shMeanB, 0.62, 0.065) },
    midBias: { a: dampTint(mdMeanA, 0.44, 0.05), b: dampTint(mdMeanB, 0.44, 0.05) },
    highBias: { a: dampTint(hiMeanA, 0.56, 0.065), b: dampTint(hiMeanB, 0.56, 0.065) },
    toneKnots: [k0, k1, k2, k3, k4],
    shadowChromaScale: chromaScale(shC, shW, 0.82, 1.16),
    midChromaScale: chromaScale(mdC, mdW, 0.86, 1.24),
    highChromaScale: chromaScale(hiC, hiW, 0.84, 1.18),
  }
}

function evalToneCurve(L: number, knots: readonly [number, number, number, number, number]): number {
  if (L <= 0) return 0
  if (L >= 1) return 1

  const xs = [0, ...KNOT_XS, 1]
  const ys = [0, ...knots, 1]

  for (let i = 0; i < xs.length - 1; i++) {
    if (L >= xs[i] && L <= xs[i + 1]) {
      const t = (L - xs[i]) / Math.max(1e-6, xs[i + 1] - xs[i])
      // Smooth Hermite blend between segment endpoints for silky monotonic response
      const s = t * t * (3 - 2 * t)
      return lerp(ys[i], ys[i + 1], lerp(t, s, 0.35))
    }
  }
  return L
}

export function applyPortableLook(lab: Oklab, model: PortableLookModel): Oklab {
  const L = clamp(lab.L, 0, 1)
  const L_out = evalToneCurve(L, model.toneKnots)

  // Continuous normalized overlapping weights for lift/gamma/gain tinting
  const wSh = Math.pow(Math.max(0, 1 - L / 0.62), 1.55)
  const wHi = Math.pow(Math.max(0, (L - 0.38) / 0.62), 1.55)
  const wMd = Math.exp(-Math.pow((L - 0.5) / 0.26, 2))
  const wSum = Math.max(1e-5, wSh + wMd + wHi)

  const nSh = wSh / wSum
  const nMd = wMd / wSum
  const nHi = wHi / wSum

  // Taper tint addition down near absolute black (0) and pure white (1) to preserve clean endpoints
  const endpointEnvelope = Math.sin(clamp(L, 0, 1) * Math.PI)
  const tintScale = 0.22 + 0.78 * Math.pow(Math.max(0, endpointEnvelope), 0.7)

  const chromaMul =
    nSh * model.shadowChromaScale +
    nMd * model.midChromaScale +
    nHi * model.highChromaScale

  const aBias = nSh * model.shadowBias.a + nMd * model.midBias.a + nHi * model.highBias.a
  const bBias = nSh * model.shadowBias.b + nMd * model.midBias.b + nHi * model.highBias.b

  return {
    L: L_out,
    a: lab.a * chromaMul + aBias * tintScale,
    b: lab.b * chromaMul + bBias * tintScale,
  }
}
