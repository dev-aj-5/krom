/**
 * Input Profile Decoder (De-Log curve + matching 3×3 Camera Gamut -> Rec.709 Linear matrix).
 * Mandatory rule from COLOR_ENGINE_SPEC.md: Log profiles ALWAYS include BOTH curve AND matrix.
 */

import { clamp01, srgbToLinear, type RGBFloat } from '@/engine/colorSpace'

export type InputProfileId = 'REC.709' | 'S-LOG3' | 'C-LOG' | 'V-LOG' | 'FLAT'

type Mat3 = readonly [
  number, number, number,
  number, number, number,
  number, number, number,
]

function mulMat3(m: Mat3, rgb: RGBFloat): RGBFloat {
  return {
    r: m[0] * rgb.r + m[1] * rgb.g + m[2] * rgb.b,
    g: m[3] * rgb.r + m[4] * rgb.g + m[5] * rgb.b,
    b: m[6] * rgb.r + m[7] * rgb.g + m[8] * rgb.b,
  }
}

/* Official camera gamut -> Rec.709 Linear (D65 white-preserving, row-normalized) */

// Sony S-Gamut3.Cine -> Rec.709 Linear
const SGAMUT3_CINE_TO_REC709: Mat3 = [
   1.6269474, -0.5401385, -0.0868089,
  -0.1785155,  1.4179409, -0.2394254,
   0.0444361, -0.1959200,  1.1514839,
]

// Canon Cinema Gamut -> Rec.709 Linear
const CINEMA_GAMUT_TO_REC709: Mat3 = [
   1.9182389, -0.7852968, -0.1329421,
  -0.1930656,  1.2602925, -0.0672269,
  -0.0252366, -0.1190657,  1.1443023,
]

// Panasonic V-Gamut -> Rec.709 Linear
const VGAMUT_TO_REC709: Mat3 = [
   1.8065763, -0.6956971, -0.1108792,
  -0.1700902,  1.3059550, -0.1358648,
  -0.0252062, -0.1544681,  1.1796743,
]

/* Inverse transfer curves (Log signal in [0, 1] -> Scene-referred Linear) */

function slog3ToLinear(x: number): number {
  const v = clamp01(x)
  const linear =
    v >= 171.2102946929 / 1023
      ? Math.pow(10, (v * 1023 - 420) / 261.5) * (0.18 + 0.01) - 0.01
      : (v * 1023 - 95) * (0.01125 / (171.2102946929 - 95))
  // Normalize gently into display-ready [0, 1+] pivot range (18% grey maps cleanly near 0.18)
  return Math.max(0, linear)
}

function clogToLinear(x: number): number {
  const v = clamp01(x)
  if (v < 0.12512219) {
    return Math.max(0, (v - 0.12512219) / 1.9754798)
  }
  const linear = (Math.pow(10, (v - 0.092864) / 0.529136) - 1) / 10.1596
  return Math.max(0, linear * 0.9)
}

function vlogToLinear(x: number): number {
  const v = clamp01(x)
  const cut = 0.181
  const b = 0.00873
  const c = 0.241514
  const d = 0.598206
  const linear =
    v < cut
      ? (v - 0.125) / 5.6
      : Math.pow(10, (v - d) / c) - b
  return Math.max(0, linear)
}

/** Gentle inverse contrast expansion for generic 8-bit flat/neutral picture profiles. */
function flatToLinear(x: number): number {
  const base = Math.pow(clamp01(x), 2.1)
  // Smooth slight toe/shoulder contrast recovery
  const s = base * base * (3 - 2 * base)
  return clamp01(base * 0.72 + s * 0.28)
}

/**
 * Simple filmic display compression so linear scene values above 1.0 (e.g., S-Log3 highlights)
 * roll off gracefully into our [0, 1] Oklab LUT domain without hard clipping.
 */
function rollOffLogToDisplay(v: number): number {
  if (v <= 0) return 0
  // Soft Reinhard shoulder tuned so 0.18 stays right around midtone ~0.21 linear
  return v / (1 + v * 0.35)
}

/**
 * Decodes an encoded pixel value from `profile` into Rec.709 Linear RGB ready for Oklab grading.
 */
export function decodeInputProfile(rgb: RGBFloat, profile: InputProfileId): RGBFloat {
  switch (profile) {
    case 'S-LOG3': {
      const dec: RGBFloat = {
        r: slog3ToLinear(rgb.r),
        g: slog3ToLinear(rgb.g),
        b: slog3ToLinear(rgb.b),
      }
      const rec = mulMat3(SGAMUT3_CINE_TO_REC709, dec)
      return {
        r: rollOffLogToDisplay(rec.r),
        g: rollOffLogToDisplay(rec.g),
        b: rollOffLogToDisplay(rec.b),
      }
    }
    case 'C-LOG': {
      const dec: RGBFloat = {
        r: clogToLinear(rgb.r),
        g: clogToLinear(rgb.g),
        b: clogToLinear(rgb.b),
      }
      const rec = mulMat3(CINEMA_GAMUT_TO_REC709, dec)
      return {
        r: rollOffLogToDisplay(rec.r),
        g: rollOffLogToDisplay(rec.g),
        b: rollOffLogToDisplay(rec.b),
      }
    }
    case 'V-LOG': {
      const dec: RGBFloat = {
        r: vlogToLinear(rgb.r),
        g: vlogToLinear(rgb.g),
        b: vlogToLinear(rgb.b),
      }
      const rec = mulMat3(VGAMUT_TO_REC709, dec)
      return {
        r: rollOffLogToDisplay(rec.r),
        g: rollOffLogToDisplay(rec.g),
        b: rollOffLogToDisplay(rec.b),
      }
    }
    case 'FLAT':
      return {
        r: flatToLinear(rgb.r),
        g: flatToLinear(rgb.g),
        b: flatToLinear(rgb.b),
      }
    case 'REC.709':
    default:
      return srgbToLinear(rgb)
  }
}
