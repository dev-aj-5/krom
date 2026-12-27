/**
 * Mode B — Scene Match Model (Reference Still + User Footage Frame, Pro LUT Editor)
 *
 * Numerically stabilized, film-safe Linear Monge-Kantorovich (MKL) transfer in Oklab:
 * 1. Decouples Luminance (L) from Chrominance (a, b) so bright clouds/dark dirt
 *    never inherit false-positive magenta/green cross-axis shifts.
 * 2. Regularizes the 2×2 (a, b) covariance with adaptive Tikhonov shrinkage.
 * 3. Clamps eigenvalues (NOT raw matrix entries!) to keep T strictly positive-definite
 *    — guaranteeing zero hue inversions or axis swaps on desaturated/monochrome shots.
 * 4. Softly damps off-diagonal chroma rotation & extreme global mean shifts so
 *    even loud/vivid references produce cohesive, filmic color grades instead of neon soup.
 */

import { clamp, lerp, linearRgbToOklab, srgbToLinearChannel, type Oklab } from '@/engine/colorSpace'
import { decodeInputProfile, type InputProfileId } from '@/engine/inputProfiles'

type Mat3 = [
  number, number, number,
  number, number, number,
  number, number, number,
]

type Mat2 = [number, number, number, number]

export interface MklModel {
  kind: 'mkl'
  meanSrc: [number, number, number]
  meanRef: [number, number, number]
  matrix: Mat3
}

// Filmic safety envelopes (prevents radioactive neon gains & hue flips)
const LUMA_GAIN_MIN = 0.78
const LUMA_GAIN_MAX = 1.32
const LUMA_MEAN_WEIGHT = 0.48
const LUMA_MEAN_CAP = 0.14

const CHROMA_EIG_MIN = 0.65
const CHROMA_EIG_MAX = 1.48
const CHROMA_OFF_DIAG_DAMP = 0.25 // preserves recognizable hues (blue stays blue, red stays red)
const CHROMA_MEAN_WEIGHT = 0.55
const CHROMA_MEAN_MAX_DIST = 0.048

function mulMat2(A: Mat2, B: Mat2): Mat2 {
  return [
    A[0] * B[0] + A[1] * B[2],
    A[0] * B[1] + A[1] * B[3],
    A[2] * B[0] + A[3] * B[2],
    A[2] * B[1] + A[3] * B[3],
  ]
}

/** Exact analytical eigendecomposition of a symmetric 2×2 matrix [a, b; b, d]. */
function eigenSym2(M: Mat2): { l1: number; l2: number; v1: [number, number]; v2: [number, number] } {
  const a = M[0]
  const b = M[1]
  const d = M[3]
  const tr = a + d
  const diff = a - d
  const disc = Math.sqrt(Math.max(0, diff * diff + 4 * b * b))
  const l1 = 0.5 * (tr + disc)
  const l2 = 0.5 * (tr - disc)

  if (Math.abs(b) < 1e-12) {
    if (a >= d) return { l1: a, l2: d, v1: [1, 0], v2: [0, 1] }
    return { l1: d, l2: a, v1: [0, 1], v2: [1, 0] }
  }

  let vx = l1 - d
  let vy = b
  const norm = Math.hypot(vx, vy) || 1
  vx /= norm
  vy /= norm
  return {
    l1,
    l2,
    v1: [vx, vy],
    v2: [-vy, vx],
  }
}

function buildSym2(
  l1: number,
  l2: number,
  v1: [number, number],
  v2: [number, number],
): Mat2 {
  return [
    l1 * v1[0] * v1[0] + l2 * v2[0] * v2[0],
    l1 * v1[0] * v1[1] + l2 * v2[0] * v2[1],
    l1 * v1[1] * v1[0] + l2 * v2[1] * v2[0],
    l1 * v1[1] * v1[1] + l2 * v2[1] * v2[1],
  ]
}

function matPowSym2(M: Mat2, power: number, floor = 1e-5): Mat2 {
  const { l1, l2, v1, v2 } = eigenSym2(M)
  return buildSym2(
    Math.pow(Math.max(floor, l1), power),
    Math.pow(Math.max(floor, l2), power),
    v1,
    v2,
  )
}

function clampSym2Eigenvalues(M: Mat2, minVal: number, maxVal: number): Mat2 {
  const { l1, l2, v1, v2 } = eigenSym2(M)
  return buildSym2(clamp(l1, minVal, maxVal), clamp(l2, minVal, maxVal), v1, v2)
}

function statsOklab(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  profile: InputProfileId,
  decodeLog: boolean,
): { mean: [number, number, number]; varL: number; covAB: Mat2 } {
  const n = Math.max(1, width * height)
  let m0 = 0
  let m1 = 0
  let m2 = 0

  const labs = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) {
    const o = i * 4
    const rgb = { r: rgba[o] / 255, g: rgba[o + 1] / 255, b: rgba[o + 2] / 255 }
    const lin = decodeLog
      ? decodeInputProfile(rgb, profile)
      : {
          r: srgbToLinearChannel(rgb.r),
          g: srgbToLinearChannel(rgb.g),
          b: srgbToLinearChannel(rgb.b),
        }
    const lab = linearRgbToOklab(lin.r, lin.g, lin.b)
    labs[i * 3] = lab.L
    labs[i * 3 + 1] = lab.a
    labs[i * 3 + 2] = lab.b
    m0 += lab.L
    m1 += lab.a
    m2 += lab.b
  }

  m0 /= n
  m1 /= n
  m2 /= n

  let vL = 0
  let caa = 0
  let cab = 0
  let cbb = 0
  for (let i = 0; i < n; i++) {
    const dL = labs[i * 3] - m0
    const da = labs[i * 3 + 1] - m1
    const db = labs[i * 3 + 2] - m2
    vL += dL * dL
    caa += da * da
    cab += da * db
    cbb += db * db
  }

  const inv = 1 / n
  return {
    mean: [m0, m1, m2],
    varL: Math.max(1e-5, vL * inv),
    covAB: [caa * inv, cab * inv, cab * inv, cbb * inv],
  }
}

/**
 * Fits a film-safe, hue-preserving regularized MKL transfer mapping Source Frame -> Reference Still.
 */
export function fitMklTransfer(
  srcRgba: Uint8ClampedArray,
  srcW: number,
  srcH: number,
  refRgba: Uint8ClampedArray,
  refW: number,
  refH: number,
  srcProfile: InputProfileId,
): MklModel {
  const srcStats = statsOklab(srcRgba, srcW, srcH, srcProfile, true)
  const refStats = statsOklab(refRgba, refW, refH, 'REC.709', false)

  // 1. Decoupled Luminance contrast & exposure gain (safe filmic bounds)
  const rawLumaGain = Math.sqrt(refStats.varL / srcStats.varL)
  const lumaGain = clamp(lerp(1, rawLumaGain, 0.72), LUMA_GAIN_MIN, LUMA_GAIN_MAX)

  // 2. Adaptive Tikhonov regularization for 2×2 (a, b) chroma covariance
  const traceSrc = srcStats.covAB[0] + srcStats.covAB[3]
  const traceRef = refStats.covAB[0] + refStats.covAB[3]
  // High shrinkage floor prevents low-chroma/desaturated scenes from amplifying noise 5×
  const jitter = Math.max(3.5e-4, 0.25 * 0.5 * (traceSrc + traceRef))

  const A: Mat2 = [
    srcStats.covAB[0] + jitter,
    srcStats.covAB[1],
    srcStats.covAB[2],
    srcStats.covAB[3] + jitter,
  ]
  const B: Mat2 = [
    refStats.covAB[0] + jitter,
    refStats.covAB[1],
    refStats.covAB[2],
    refStats.covAB[3] + jitter,
  ]

  // Analytical 2×2 MKL optimal transport: T = A^{-1/2} (A^{1/2} B A^{1/2})^{1/2} A^{-1/2}
  const A_sqrt = matPowSym2(A, 0.5)
  const A_invSqrt = matPowSym2(A, -0.5)
  const midRaw = mulMat2(mulMat2(A_sqrt, B), A_sqrt)
  const midSym: Mat2 = [midRaw[0], 0.5 * (midRaw[1] + midRaw[2]), 0.5 * (midRaw[1] + midRaw[2]), midRaw[3]]
  const midSqrt = matPowSym2(midSym, 0.5)
  const rawT2 = mulMat2(mulMat2(A_invSqrt, midSqrt), A_invSqrt)
  const symT2: Mat2 = [rawT2[0], 0.5 * (rawT2[1] + rawT2[2]), 0.5 * (rawT2[1] + rawT2[2]), rawT2[3]]

  // Clamp eigenvalues strictly inside [0.65, 1.48] so T remains positive-definite (zero hue flip!)
  const psdT2 = clampSym2Eigenvalues(symT2, CHROMA_EIG_MIN, CHROMA_EIG_MAX)

  // Damp off-diagonal cross-channel rotation so recognizable hues stay true
  const taa = Number.isFinite(psdT2[0]) ? psdT2[0] : 1
  const tbb = Number.isFinite(psdT2[3]) ? psdT2[3] : 1
  const tab = Number.isFinite(psdT2[1]) ? psdT2[1] * CHROMA_OFF_DIAG_DAMP : 0

  // 3. Softly damped & capped mean shifts
  const dL = clamp((refStats.mean[0] - srcStats.mean[0]) * LUMA_MEAN_WEIGHT, -LUMA_MEAN_CAP, LUMA_MEAN_CAP)
  let da = (refStats.mean[1] - srcStats.mean[1]) * CHROMA_MEAN_WEIGHT
  let db = (refStats.mean[2] - srcStats.mean[2]) * CHROMA_MEAN_WEIGHT
  const chromaShiftDist = Math.hypot(da, db)
  if (chromaShiftDist > CHROMA_MEAN_MAX_DIST) {
    const scale = CHROMA_MEAN_MAX_DIST / chromaShiftDist
    da *= scale
    db *= scale
  }

  return {
    kind: 'mkl',
    meanSrc: srcStats.mean,
    meanRef: [
      srcStats.mean[0] + dL,
      srcStats.mean[1] + da,
      srcStats.mean[2] + db,
    ],
    matrix: [
      lumaGain, 0,   0,
      0,        taa, tab,
      0,        tab, tbb,
    ],
  }
}

export function applyMklTransfer(lab: Oklab, model: MklModel): Oklab {
  const d0 = lab.L - model.meanSrc[0]
  const d1 = lab.a - model.meanSrc[1]
  const d2 = lab.b - model.meanSrc[2]
  const T = model.matrix

  const L = T[0] * d0 + model.meanRef[0]
  const a = T[4] * d1 + T[5] * d2 + model.meanRef[1]
  const b = T[7] * d1 + T[8] * d2 + model.meanRef[2]

  if (!Number.isFinite(L) || !Number.isFinite(a) || !Number.isFinite(b)) {
    return lab
  }

  return { L: clamp(L, 0, 1), a, b }
}
