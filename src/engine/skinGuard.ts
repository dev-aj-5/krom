/**
 * Skin-Tone Guard (Vectorscope I-Line Protection in Oklch).
 * Uses 3 multiplied cubic Hermite smoothstep gates (Hue × Chroma × Luminance)
 * so neutral greys, neon objects, crushed blacks, and specular highlights are never false-triggered.
 */

import { lerp, oklabToOklch, smoothstep, type Oklab } from '@/engine/colorSpace'

// Broadcast skin line (I-line) core mapped into Oklch degrees (~38°, spanning ~15°–55°).
const SKIN_HUE_CENTER_RAD = (38 * Math.PI) / 180
const HUE_INNER_RAD = (16 * Math.PI) / 180
const HUE_OUTER_RAD = (40 * Math.PI) / 180

const DEFAULT_GUARD_WEIGHT = 0.75

function shortestAngularDist(a: number, b: number): number {
  let d = Math.abs(a - b) % (Math.PI * 2)
  if (d > Math.PI) d = Math.PI * 2 - d
  return d
}

/** Computes skin protection mask M ∈ [0, 1] for an ungraded identity pixel in Oklab. */
export function computeSkinMask(identityLab: Oklab): number {
  const { L, C, h } = oklabToOklch(identityLab)

  // 1. Hue gate around I-line core
  const dh = shortestAngularDist(h, SKIN_HUE_CENTER_RAD)
  const wHue = 1 - smoothstep(HUE_INNER_RAD, HUE_OUTER_RAD, dh)
  if (wHue <= 0) return 0

  // 2. Chroma gate — excludes near-neutral greys AND hyper-saturated neon cones
  const wChromaLow = smoothstep(0.015, 0.048, C)
  const wChromaHigh = 1 - smoothstep(0.145, 0.23, C)
  const wChroma = wChromaLow * wChromaHigh
  if (wChroma <= 0) return 0

  // 3. Luminance gate — excludes crushed shadows and blown specular highlights
  const wLumaLow = smoothstep(0.14, 0.30, L)
  const wLumaHigh = 1 - smoothstep(0.84, 0.96, L)
  const wLuma = wLumaLow * wLumaHigh

  return wHue * wChroma * wLuma
}

/** Attenuates harsh grading shifts on skin-masked grid points in Oklab space. */
export function applySkinGuard(
  identityLab: Oklab,
  gradedLab: Oklab,
  enabled: boolean,
  guardWeight = DEFAULT_GUARD_WEIGHT,
): Oklab {
  if (!enabled) return gradedLab
  const mask = computeSkinMask(identityLab)
  if (mask <= 0) return gradedLab
  const k = mask * guardWeight
  return {
    L: lerp(gradedLab.L, identityLab.L, k * 0.55),
    a: lerp(gradedLab.a, identityLab.a, k),
    b: lerp(gradedLab.b, identityLab.b, k),
  }
}
