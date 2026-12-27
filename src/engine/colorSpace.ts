/**
 * KROM Color Space & Gamut Mapping Pipeline
 * Working space: Linear RGB -> Oklab / Oklch
 * Output clipping: Björn Ottosson's official hue-preserving Oklab -> linear sRGB gamut clip.
 */

export interface RGBFloat {
  r: number
  g: number
  b: number
}

export interface Oklab {
  L: number
  a: number
  b: number
}

export interface Oklch {
  L: number
  C: number
  h: number // radians [0, 2π)
}

export const clamp = (v: number, lo: number, hi: number): number =>
  v < lo ? lo : v > hi ? hi : v

export const clamp01 = (v: number): number => clamp(v, 0, 1)

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t

/** Cubic Hermite smoothstep — zero derivative at boundaries (prevents LUT banding). */
export function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge0 === edge1) return x >= edge1 ? 1 : 0
  const t = clamp01((x - edge0) / (edge1 - edge0))
  return t * t * (3 - 2 * t)
}

export function srgbToLinearChannel(s: number): number {
  const c = clamp01(s)
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
}

export function linearToSrgbChannel(l: number): number {
  const c = clamp01(l)
  return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055
}

export function srgbToLinear(rgb: RGBFloat): RGBFloat {
  return {
    r: srgbToLinearChannel(rgb.r),
    g: srgbToLinearChannel(rgb.g),
    b: srgbToLinearChannel(rgb.b),
  }
}

export function linearToSrgb(rgb: RGBFloat): RGBFloat {
  return {
    r: linearToSrgbChannel(rgb.r),
    g: linearToSrgbChannel(rgb.g),
    b: linearToSrgbChannel(rgb.b),
  }
}

export function linearRgbToOklab(r: number, g: number, b: number): Oklab {
  const l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b
  const m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b
  const s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b

  const l_ = Math.cbrt(l)
  const m_ = Math.cbrt(m)
  const s_ = Math.cbrt(s)

  return {
    L: 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_,
    a: 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_,
    b: 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_,
  }
}

export function oklabToLinearRgbRaw(L: number, a: number, b: number): RGBFloat {
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b
  const s_ = L - 0.0894841775 * a - 1.291485548 * b

  const l = l_ * l_ * l_
  const m = m_ * m_ * m_
  const s = s_ * s_ * s_

  return {
    r: +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    g: -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    b: -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  }
}

export function oklabToOklch(lab: Oklab): Oklch {
  const C = Math.hypot(lab.a, lab.b)
  let h = Math.atan2(lab.b, lab.a)
  if (h < 0) h += Math.PI * 2
  return { L: lab.L, C, h }
}

export function oklchToOklab(lch: Oklch): Oklab {
  return {
    L: lch.L,
    a: lch.C * Math.cos(lch.h),
    b: lch.C * Math.sin(lch.h),
  }
}

/* ───────────────────────────────────────────────────────────────────────────
   Björn Ottosson's Official Hue-Preserving Oklab -> Linear sRGB Gamut Clip
   Reference: https://bottosson.github.io/posts/gamutclipping/
   ─────────────────────────────────────────────────────────────────────────── */

function computeMaxSaturation(a: number, b: number): number {
  let k0: number, k1: number, k2: number, k3: number, k4: number
  let wl: number, wm: number, ws: number

  if (-1.88170328 * a - 0.80936493 * b > 1) {
    // Red component
    k0 = +1.19086277; k1 = +1.76576728; k2 = +0.59662641; k3 = +0.75515197; k4 = +0.56771245
    wl = +4.0767416621; wm = -3.3077115913; ws = +0.2309699292
  } else if (1.81444104 * a - 1.19445276 * b > 1) {
    // Green component
    k0 = +0.73956515; k1 = -0.45954404; k2 = +0.08285427; k3 = +0.1254107; k4 = +0.14503204
    wl = -1.2684380046; wm = +2.6097574011; ws = -0.3413193965
  } else {
    // Blue component
    k0 = +1.35733652; k1 = -0.00915799; k2 = -1.1513021; k3 = -0.50559606; k4 = +0.00692167
    wl = -0.0041960863; wm = -0.7034186147; ws = +1.707614701
  }

  // Approximate max saturation using a polynomial
  let S = k0 + k1 * a + k2 * b + k3 * a * a + k4 * a * b

  // One step of Halley's method to achieve full float precision
  const k_l = +0.3963377774 * a + 0.2158037573 * b
  const k_m = -0.1055613458 * a - 0.0638541728 * b
  const k_s = -0.0894841775 * a - 1.291485548 * b

  const l_ = 1 + S * k_l
  const m_ = 1 + S * k_m
  const s_ = 1 + S * k_s

  const l = l_ * l_ * l_
  const m = m_ * m_ * m_
  const s = s_ * s_ * s_

  const l_dS = 3 * k_l * l_ * l_
  const m_dS = 3 * k_m * m_ * m_
  const s_dS = 3 * k_s * s_ * s_

  const l_dS2 = 6 * k_l * k_l * l_
  const m_dS2 = 6 * k_m * k_m * m_
  const s_dS2 = 6 * k_s * k_s * s_

  const f = wl * l + wm * m + ws * s
  const f1 = wl * l_dS + wm * m_dS + ws * s_dS
  const f2 = wl * l_dS2 + wm * m_dS2 + ws * s_dS2

  S = S - (f * f1) / (f1 * f1 - 0.5 * f * f2)
  return S
}

function findCusp(a: number, b: number): { L: number; C: number } {
  const S_cusp = computeMaxSaturation(a, b)
  const rgbAtMax = oklabToLinearRgbRaw(1, S_cusp * a, S_cusp * b)
  const maxChannel = Math.max(rgbAtMax.r, rgbAtMax.g, rgbAtMax.b)
  const L_cusp = Math.cbrt(1 / Math.max(1e-8, maxChannel))
  const C_cusp = L_cusp * S_cusp
  return { L: L_cusp, C: C_cusp }
}

function findGamutIntersection(
  a: number,
  b: number,
  L1: number,
  C1: number,
  L0: number,
): number {
  const cusp = findCusp(a, b)

  let t: number
  if ((L1 - L0) * cusp.C - (cusp.L - L0) * C1 <= 0) {
    // Lower half
    t = (cusp.C * L0) / Math.max(1e-8, C1 * cusp.L + cusp.C * (L0 - L1))
  } else {
    // Upper half — intersect linear plane first, then refine with Halley's method
    t = (cusp.C * (L0 - 1)) / (C1 * (cusp.L - 1) + cusp.C * (L0 - L1))
    const dL = L1 - L0
    const dC = C1

    const k_l = +0.3963377774 * a + 0.2158037573 * b
    const k_m = -0.1055613458 * a - 0.0638541728 * b
    const k_s = -0.0894841775 * a - 1.291485548 * b

    const l_dt = dL + dC * k_l
    const m_dt = dL + dC * k_m
    const s_dt = dL + dC * k_s

    const L = L0 * (1 - t) + t * L1
    const C = t * C1

    const l_ = L + C * k_l
    const m_ = L + C * k_m
    const s_ = L + C * k_s

    const l = l_ * l_ * l_
    const m = m_ * m_ * m_
    const s = s_ * s_ * s_

    const ldt = 3 * l_dt * l_ * l_
    const mdt = 3 * m_dt * m_ * m_
    const sdt = 3 * s_dt * s_ * s_

    const ldt2 = 6 * l_dt * l_dt * l_
    const mdt2 = 6 * m_dt * m_dt * m_
    const sdt2 = 6 * s_dt * s_dt * s_

    const r = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s - 1
    const r1 = 4.0767416621 * ldt - 3.3077115913 * mdt + 0.2309699292 * sdt
    const r2 = 4.0767416621 * ldt2 - 3.3077115913 * mdt2 + 0.2309699292 * sdt2
    const u_r = r1 / Math.max(1e-12, Math.abs(r1 * r1 - 0.5 * r * r2)) * Math.sign(r1 * r1 - 0.5 * r * r2 || 1)
    let t_r = -r * u_r

    const g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s - 1
    const g1 = -1.2684380046 * ldt + 2.6097574011 * mdt - 0.3413193965 * sdt
    const g2 = -1.2684380046 * ldt2 + 2.6097574011 * mdt2 - 0.3413193965 * sdt2
    const u_g = g1 / Math.max(1e-12, Math.abs(g1 * g1 - 0.5 * g * g2)) * Math.sign(g1 * g1 - 0.5 * g * g2 || 1)
    let t_g = -g * u_g

    const b_ = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s - 1
    const b1 = -0.0041960863 * ldt - 0.7034186147 * mdt + 1.707614701 * sdt
    const b2 = -0.0041960863 * ldt2 - 0.7034186147 * mdt2 + 1.707614701 * sdt2
    const u_b = b1 / Math.max(1e-12, Math.abs(b1 * b1 - 0.5 * b_ * b2)) * Math.sign(b1 * b1 - 0.5 * b_ * b2 || 1)
    let t_b = -b_ * u_b

    t_r = u_r >= 0 ? t_r : Infinity
    t_g = u_g >= 0 ? t_g : Infinity
    t_b = u_b >= 0 ? t_b : Infinity

    const delta = Math.min(t_r, t_g, t_b)
    if (Number.isFinite(delta)) t += delta
  }

  return clamp01(t)
}

/**
 * Hue-preserving gamut clip from Oklab -> finite Linear sRGB in [0, 1].
 * Preserves lightness along constant-hue plane (Ottosson's `clip_preserve_chroma` variant).
 */
export function oklabToLinearRgbClipped(lab: Oklab): RGBFloat {
  const L_in = clamp01(lab.L)
  const raw = oklabToLinearRgbRaw(L_in, lab.a, lab.b)

  if (
    raw.r >= 0 && raw.r <= 1 &&
    raw.g >= 0 && raw.g <= 1 &&
    raw.b >= 0 && raw.b <= 1
  ) {
    return raw
  }

  const C = Math.hypot(lab.a, lab.b)
  if (C < 1e-6) {
    const g = clamp01(oklabToLinearRgbRaw(L_in, 0, 0).g)
    return { r: g, g, b: g }
  }

  const a_ = lab.a / C
  const b_ = lab.b / C

  // Soft adaptive lightness target toward mid-grey (preserves bright colored highlights gently)
  const alpha = 0.05
  const Ld = L_in - 0.5
  const e1 = 0.5 + Math.abs(Ld) + alpha * C
  const L0 = 0.5 * (1 + Math.sign(Ld) * (e1 - Math.sqrt(Math.max(0, e1 * e1 - 2 * Math.abs(Ld)))))

  const t = findGamutIntersection(a_, b_, L_in, C, L0)
  const L_out = L0 * (1 - t) + t * L_in
  const C_out = t * C

  const clipped = oklabToLinearRgbRaw(L_out, C_out * a_, C_out * b_)
  return {
    r: Number.isFinite(clipped.r) ? clamp01(clipped.r) : 0,
    g: Number.isFinite(clipped.g) ? clamp01(clipped.g) : 0,
    b: Number.isFinite(clipped.b) ? clamp01(clipped.b) : 0,
  }
}
