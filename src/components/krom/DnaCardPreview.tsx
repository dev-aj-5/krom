import { useEffect, useState } from 'react'
import GradualBlur from '@/components/effects/GradualBlur'
import { FilmBarcode } from '@/components/krom/FilmBarcode'
import { KromMark } from '@/components/krom/KromMark'
import { extractDNAFromImageSrc, type ExtractedDNA } from '@/lib/kromPalette'

interface DnaCardPreviewProps {
  src: string
  title?: string
  strength?: number
  inputProfile?: string
  skinGuard?: boolean
  lutSize?: number
  aspectMode?: '5:7' | '4:5' | '9:16'
  overrideSerifIndex?: number | null
  serifList?: readonly { name: string; family: string }[]
  className?: string
  onDnaReady?: (dna: ExtractedDNA) => void
}

const CARD_ASPECT_CLASS: Record<'5:7' | '4:5' | '9:16', string> = {
  '5:7': 'aspect-[1414/2000]',
  '4:5': 'aspect-[4/5]',
  '9:16': 'aspect-[9/16]',
}

/**
 * Exact 1414x2000 Swiss-grid KROM Color DNA Card.
 * Built directly to the approved layout coordinates:
 * - Full-height left rail (x = 19.5%, y = 5.2% -> 94.5%) with 3 horizontal ticks
 * - Top-right vertical spine badge reading top-to-bottom (single pipe '|')
 * - Main upper grid at y = 48.3% -> 67.9% (dominant block, tonal DNA, 5x6 dots)
 * - Shifted lower divider at x = 59.5% (strength + dense blurred barcode | finishing note)
 * - Right-column tight blurred secondary palette gradient below aspect ratio
 * - Full-width rule at y = 86.0% + gothic K seal in bottom-right corner
 * - ZERO hardcoded brand colors anywhere on the card
 */
export function DnaCardPreview({
  src,
  title = 'UNTITLED GRADE',
  strength = 65,
  inputProfile = 'REC.709',
  skinGuard = true,
  lutSize = 33,
  aspectMode = '5:7',
  overrideSerifIndex = null,
  serifList,
  className = '',
  onDnaReady,
}: DnaCardPreviewProps) {
  const [dna, setDna] = useState<ExtractedDNA | null>(null)

  useEffect(() => {
    let active = true
    extractDNAFromImageSrc(src, strength)
      .then((result) => {
        if (!active) return
        setDna(result)
        onDnaReady?.(result)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [src, strength, onDnaReady])

  if (!dna) {
    return (
      <div
        className={`relative ${CARD_ASPECT_CLASS[aspectMode]} w-full animate-pulse overflow-hidden bg-neutral-800/30 ${className}`}
        aria-label="Analyzing frame palette"
      />
    )
  }

  const activeSerif =
    overrideSerifIndex !== null && serifList && serifList[overrideSerifIndex]
      ? serifList[overrideSerifIndex].family
      : dna.serifFont

  const isStory = aspectMode === '9:16'

  const dotRamp = [
    dna.dominantColor,
    ...dna.secondaryPalette,
    dna.inkPrimary,
    dna.inkMuted,
  ]

  // Tight, seamlessly blurred secondary color gradient (no cheap hard seams!)
  const secondaryGradient = `linear-gradient(180deg, ${dna.secondaryPalette
    .map((hex, i, arr) => `${hex} ${Math.round((i / Math.max(1, arr.length - 1)) * 100)}%`)
    .join(', ')})`

  return (
    <article
      className={`relative ${CARD_ASPECT_CLASS[aspectMode]} w-full overflow-hidden font-sans transition-colors duration-500 ${className}`}
      style={{
        backgroundColor: dna.baseSurface,
        color: dna.inkPrimary,
        boxShadow: '0 32px 80px -24px rgba(0, 0, 0, 0.5)',
      }}
      aria-label={`Color DNA Card for ${title}, grade ${dna.gradeId}`}
    >
      {/* ── IMAGE CANVAS (Top ~64% melting seamlessly into baseSurface) ── */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[62%] overflow-hidden">
        <img
          src={src}
          alt={title}
          draggable={false}
          className="h-full w-full object-cover object-center"
        />

        {/* Soft corner feather vignette */}
        <div
          className="absolute inset-0"
          style={{
            background: `radial-gradient(ellipse 86% 78% at 54% 34%, transparent 40%, ${dna.baseSurface}AA 100%)`,
          }}
          aria-hidden="true"
        />

        {/* Real frosted pebbled-glass texture masked strictly to perimeter */}
        <div className="dna-glass-edge absolute inset-0" aria-hidden="true" />

        {/* Exponential blur melt at bottom edge */}
        <GradualBlur
          position="bottom"
          height="42%"
          strength={1.5}
          layers={6}
          curve="ease-out"
          exponential
          zIndex={2}
        />

        {/* Continuous boundary-sampled color melt into lower Swiss grid */}
        <div
          className="absolute inset-x-0 bottom-0 z-[3] h-[54%]"
          style={{
            background: `linear-gradient(to bottom, transparent 0%, ${dna.baseSurface}88 42%, ${dna.baseSurface}E6 74%, ${dna.baseSurface} 100%)`,
          }}
          aria-hidden="true"
        />

        {/* Soft left-rail scrim so ID/date stay crisp over bright light streaks */}
        <div
          className="absolute inset-y-0 left-0 z-[3] w-[28%]"
          style={{
            background: `linear-gradient(to right, ${dna.baseSurface}E6 0%, ${dna.baseSurface}99 58%, transparent 100%)`,
          }}
          aria-hidden="true"
        />
      </div>

      {/* ── SWISS ARCHITECTURAL HAIRLINES (Exact reference coordinates) ── */}
      {/* Continuous full-height left vertical rule at x = 19.5% */}
      <div
        className="pointer-events-none absolute z-[6]"
        style={{
          left: '19.5%',
          top: '5.2%',
          bottom: '5.5%',
          width: '1px',
          backgroundColor: dna.hairline,
        }}
        aria-hidden="true"
      />

      {/* Left rail tick 1 (thick) at y = 21.6% */}
      <div
        className="pointer-events-none absolute z-[6]"
        style={{
          left: '3.5%',
          width: '13.3%',
          top: '21.6%',
          height: '2.5px',
          backgroundColor: dna.inkPrimary,
        }}
        aria-hidden="true"
      />

      {/* Left rail tick 2 (thin) at y = 39.8% */}
      <div
        className="pointer-events-none absolute z-[6]"
        style={{
          left: '3.5%',
          width: '13.3%',
          top: '39.8%',
          height: '1px',
          backgroundColor: dna.hairline,
        }}
        aria-hidden="true"
      />

      {/* Left rail tick 3 (thick) at y = 58.3% */}
      <div
        className="pointer-events-none absolute z-[6]"
        style={{
          left: '3.5%',
          width: '13.3%',
          top: '58.3%',
          height: '2.5px',
          backgroundColor: dna.inkPrimary,
        }}
        aria-hidden="true"
      />

      {/* Main grid top horizontal rule at y = 48.3% */}
      <div
        className="pointer-events-none absolute z-[6]"
        style={{
          left: '19.5%',
          right: '4%',
          top: '48.3%',
          height: '1px',
          backgroundColor: dna.hairline,
        }}
        aria-hidden="true"
      />

      {/* Upper grid divider between dominant square and tonal DNA at x = 50.8% */}
      <div
        className="pointer-events-none absolute z-[6]"
        style={{
          left: '50.8%',
          top: '48.3%',
          height: '19.6%',
          width: '1px',
          backgroundColor: dna.hairline,
        }}
        aria-hidden="true"
      />

      {/* Horizontal divider between upper & lower grid (x = 19.5% -> 77.7%) at y = 67.9% */}
      <div
        className="pointer-events-none absolute z-[6]"
        style={{
          left: '19.5%',
          width: '58.2%',
          top: '67.9%',
          height: '1px',
          backgroundColor: dna.hairline,
        }}
        aria-hidden="true"
      />

      {/* Shifted lower grid vertical divider at x = 59.5% (exact asymmetry!) */}
      <div
        className="pointer-events-none absolute z-[6]"
        style={{
          left: '59.5%',
          top: '67.9%',
          height: '18.1%',
          width: '1px',
          backgroundColor: dna.hairline,
        }}
        aria-hidden="true"
      />

      {/* Right column vertical divider at x = 77.7% (y = 48.3% -> 86.0%) */}
      <div
        className="pointer-events-none absolute z-[6]"
        style={{
          left: '77.7%',
          top: '48.3%',
          height: '37.7%',
          width: '1px',
          backgroundColor: dna.hairline,
        }}
        aria-hidden="true"
      />

      {/* Right column horizontal divider below dots at y = 63.1% */}
      <div
        className="pointer-events-none absolute z-[6]"
        style={{
          left: '77.7%',
          right: '4%',
          top: '63.1%',
          height: '1px',
          backgroundColor: dna.hairline,
        }}
        aria-hidden="true"
      />

      {/* Right column horizontal divider above secondary gradient at y = 71.4% */}
      <div
        className="pointer-events-none absolute z-[6]"
        style={{
          left: '77.7%',
          right: '4%',
          top: '71.4%',
          height: '1px',
          backgroundColor: dna.hairline,
        }}
        aria-hidden="true"
      />

      {/* Full-width bottom horizontal rule at y = 86.0% */}
      <div
        className="pointer-events-none absolute z-[6]"
        style={{
          left: '3.5%',
          right: '4%',
          top: '86.0%',
          height: '1px',
          backgroundColor: dna.hairline,
        }}
        aria-hidden="true"
      />

      {/* Footer separator tick at x = 77.7% */}
      <div
        className="pointer-events-none absolute z-[6]"
        style={{
          left: '77.7%',
          top: '87.5%',
          height: '7%',
          width: '1px',
          backgroundColor: dna.hairline,
        }}
        aria-hidden="true"
      />

      {/* ── TOP-RIGHT VERTICAL SPINE BADGE (Unified border, centered text, zero clipping) ── */}
      <div
        className="absolute z-[8] flex flex-col overflow-hidden"
        style={{
          right: '2.3%',
          top: '3.6%',
          width: '8.6%',
          height: '32%',
          backgroundColor: dna.baseSurface,
          boxShadow: `0 0 0 1px ${dna.inkPrimary}`,
        }}
      >
        {/* Top Square with Gothic K */}
        <div
          className="flex aspect-square w-full shrink-0 items-center justify-center p-[18%]"
          style={{ backgroundColor: dna.spineBg, color: dna.spineInk }}
        >
          <KromMark className="h-full w-full" />
        </div>

        {/* Middle vertical text strip reading downward (clean single axis, crisp contrast) */}
        <div
          className="flex flex-1 items-center justify-center overflow-hidden border-t py-2.5"
          style={{
            borderColor: dna.inkPrimary,
            color: dna.inkPrimary,
          }}
        >
          <div
            className="flex flex-col items-center justify-center gap-1 whitespace-nowrap leading-none"
            style={{ writingMode: 'vertical-rl' }}
          >
            <span className="font-sans text-[10px] sm:text-[11px] font-black tracking-[0.22em]">
              KROM
            </span>
            <span
              className="tabular-mono text-[5.4px] sm:text-[6px] font-semibold uppercase tracking-[0.12em]"
              style={{ color: dna.inkPrimary, opacity: 0.78 }}
            >
              COLOR DNA | {lutSize}PT
            </span>
          </div>
        </div>

        {/* Bottom accent tab: DNA V1.0 (generous vertical padding, dead-center) */}
        <div
          className="flex h-[24%] shrink-0 items-center justify-center border-t py-2"
          style={{
            backgroundColor: dna.accentTagBg,
            color: dna.accentTagInk,
            borderColor: dna.inkPrimary,
          }}
        >
          <span
            className="tabular-mono whitespace-nowrap text-[6.2px] sm:text-[6.8px] font-bold uppercase leading-none tracking-[0.14em]"
            style={{ writingMode: 'vertical-rl' }}
          >
            DNA V1.0
          </span>
        </div>
      </div>

      {/* ── HERO TITLE (placed cleanly inside upper-left of main frame) ── */}
      <div
        className="absolute z-[7]"
        style={{ left: '22.5%', right: '14%', bottom: '53.5%' }}
      >
        <p
          className="font-display text-[clamp(1.6rem,3.6vw,2.75rem)] uppercase leading-[0.9] tracking-[0.015em]"
          style={{
            color: dna.inkPrimary,
            textShadow: `0 2px 24px ${dna.baseSurface}CC`,
          }}
        >
          {title || 'UNTITLED GRADE'}
        </p>
      </div>

      {/* ── LEFT RAIL CONTENT (x = 3.5% -> 18%) ── */}
      {/* Slot 1: Grade ID + Date (y = 22.8% -> 39%) */}
      <div
        className="tabular-mono absolute z-[7] flex flex-col justify-start uppercase tracking-[0.06em]"
        style={{ left: '3.5%', width: '14.5%', top: '23.2%' }}
      >
        <span className={isStory ? 'text-[6.8px] font-bold leading-tight tracking-[0.02em]' : 'text-[8px] sm:text-[9.5px] font-bold leading-tight'}>
          {dna.gradeId}
        </span>
        <span
          className={isStory ? 'mt-1 text-[5.4px] font-medium leading-tight tracking-[0.01em]' : 'mt-1 text-[7px] sm:text-[8px] font-medium leading-tight'}
          style={{ color: dna.inkPrimary, opacity: 0.78 }}
        >
          {dna.dateStamp}
        </span>
      </div>

      {/* Slot 2: Average Luminance (y = 41% -> 57%) */}
      <div
        className="tabular-mono absolute z-[7] flex flex-col justify-start uppercase tracking-[0.06em]"
        style={{ left: '3.5%', width: '14.5%', top: '41.4%' }}
      >
        <span className="text-[6.5px] sm:text-[7.5px] leading-tight" style={{ color: dna.inkMuted }}>
          LUMA AVG
        </span>
        <span className={isStory ? 'font-display mt-1 text-[16px] leading-none tracking-tight' : 'font-display mt-1 text-[19px] sm:text-[24px] leading-none tracking-tight'}>
          {dna.lumaAvg}%
        </span>
      </div>

      {/* Slot 3: Spec Stack (y = 60% -> 84%) */}
      <div
        className={isStory ? 'tabular-mono absolute z-[7] flex flex-col gap-1 text-[5.2px] uppercase leading-[1.3] tracking-[0.01em]' : 'tabular-mono absolute z-[7] flex flex-col gap-1 text-[6.2px] sm:text-[7.2px] uppercase leading-[1.3] tracking-[0.05em]'}
        style={{ left: '3.5%', width: '14.5%', top: '60.4%', color: dna.inkMuted }}
      >
        <div>
          <span className="block opacity-70">GRID</span>
          <span className="font-semibold" style={{ color: dna.inkPrimary }}>
            {lutSize}×{lutSize}×{lutSize}
          </span>
        </div>
        <div className="mt-1">
          <span className="block opacity-70">INPUT</span>
          <span className="font-semibold" style={{ color: dna.inkPrimary }}>{inputProfile}</span>
        </div>
        <div className="mt-1">
          <span className="block opacity-70">SKIN</span>
          <span className="font-semibold" style={{ color: dna.inkPrimary }}>
            {skinGuard ? 'GUARD ON' : 'GUARD OFF'}
          </span>
        </div>
      </div>

      {/* ── MAIN UPPER ROW (y = 48.3% -> 67.9%) ── */}
      {/* Big #1 Dominant Color Square (ZERO watermark inside!) */}
      <div
        className="absolute z-[7]"
        style={{
          left: '19.5%',
          width: '31.3%',
          top: '48.3%',
          height: '19.6%',
          backgroundColor: dna.dominantColor,
        }}
      >
        <span
          className="tabular-mono absolute bottom-2 right-2 text-[8px] sm:text-[9px] font-semibold uppercase tracking-[0.08em]"
          style={{ color: dna.dominantInk }}
        >
          {dna.dominantColor}
        </span>
      </div>

      {/* Tonal DNA Box (x = 50.8% -> 77.7%) */}
      <div
        className="absolute z-[7] flex flex-col justify-between p-[2.6%]"
        style={{
          left: '50.8%',
          width: '26.9%',
          top: '48.3%',
          height: '19.6%',
        }}
      >
        <span
          className="tabular-mono text-[7px] sm:text-[8px] font-bold uppercase tracking-[0.12em]"
          style={{ color: dna.inkMuted }}
        >
          TONAL DNA
        </span>

        <div className="tabular-mono space-y-1 text-[7px] sm:text-[8px] uppercase leading-tight tracking-[0.04em]">
          <div className="flex justify-between gap-1">
            <span style={{ color: dna.inkMuted }}>SH</span>
            <span className="font-semibold">{dna.tonalDNA.shadows}</span>
          </div>
          <div className="flex justify-between gap-1">
            <span style={{ color: dna.inkMuted }}>MD</span>
            <span className="font-semibold">{dna.tonalDNA.midtones}</span>
          </div>
          <div className="flex justify-between gap-1">
            <span style={{ color: dna.inkMuted }}>HI</span>
            <span className="font-semibold">{dna.tonalDNA.highlights}</span>
          </div>
        </div>

        {!isStory && (
          <p
            className="text-[7px] sm:text-[8px] leading-[1.28]"
            style={{ color: dna.inkMuted }}
          >
            {dna.tonalDNA.summary}
          </p>
        )}
      </div>

      {/* Swiss Dot Matrix (5 cols × 6 rows = 30 dots, exact rhythm!) */}
      <div
        className="absolute z-[7] grid grid-cols-5 place-items-center p-[2.2%]"
        style={{
          left: '77.7%',
          right: '4%',
          top: '48.3%',
          height: '14.8%',
        }}
        aria-hidden="true"
      >
        {Array.from({ length: 30 }).map((_, i) => (
          <span
            key={i}
            className="block h-[3.5px] w-[3.5px] rounded-full sm:h-[4px] sm:w-[4px]"
            style={{
              backgroundColor: dotRamp[i % dotRamp.length],
              opacity: 0.45 + (i / 29) * 0.55,
            }}
          />
        ))}
      </div>

      {/* ── RIGHT COLUMN BELOW DOTS (x = 77.7% -> 96%) ── */}
      {/* Aspect Ratio & LUT Size */}
      <div
        className="tabular-mono absolute z-[7] flex flex-col items-center justify-center uppercase tracking-[0.1em]"
        style={{
          left: '77.7%',
          right: '4%',
          top: '63.1%',
          height: '8.3%',
        }}
      >
        <span className="font-display text-[13px] sm:text-[15px] leading-none tracking-wide">
          {dna.aspectRatio}
        </span>
        <span className="mt-0.5 text-[6px] sm:text-[7px]" style={{ color: dna.inkMuted }}>
          {lutSize}PT
        </span>
      </div>

      {/* Seamless Blurred Secondary Palette Field (y = 71.4% -> 86.0%) */}
      <div
        className="absolute z-[7] overflow-hidden p-[1.2%]"
        style={{
          left: '77.7%',
          right: '4%',
          top: '71.4%',
          height: '14.6%',
        }}
        aria-hidden="true"
      >
        <div
          className="h-full w-full"
          style={{
            background: secondaryGradient,
            filter: 'blur(0.4px)',
          }}
        />
      </div>

      {/* ── MAIN LOWER ROW (y = 67.9% -> 86.0%) ── */}
      {/* Giant Strength + Dense Blurred Film Barcode (x = 19.5% -> 59.5%) */}
      <div
        className="absolute z-[7] flex flex-col justify-between p-[2.6%]"
        style={{
          left: '19.5%',
          width: '40.0%',
          top: '67.9%',
          height: '18.1%',
        }}
      >
        <div className="flex items-baseline justify-between gap-1 overflow-hidden">
          <span className={`font-display leading-[0.88] tracking-tight ${isStory ? 'text-[24px]' : 'text-[28px] sm:text-[38px]'}`}>
            {dna.strength}%
          </span>
          {!isStory && (
            <span
              className="tabular-mono shrink-0 text-[6.5px] sm:text-[7.5px] uppercase tracking-[0.1em]"
              style={{ color: dna.inkMuted }}
            >
              STRENGTH
            </span>
          )}
        </div>

        <FilmBarcode
          columns={dna.barcodeColumns}
          className="h-[46%] w-full overflow-hidden"
        />
      </div>

      {/* Finishing Note (x = 59.5% -> 77.7%) */}
      <div
        className={`absolute z-[7] flex flex-col justify-start overflow-hidden ${isStory ? 'p-[1.8%]' : 'px-[2%] py-[2.2%]'}`}
        style={{
          left: '59.5%',
          width: '18.2%',
          top: '67.9%',
          height: '18.1%',
        }}
      >
        <span
          className={`tabular-mono shrink-0 font-bold uppercase tracking-[0.12em] ${isStory ? 'mb-0.5 text-[5px]' : 'mb-1 text-[5.8px] sm:text-[6.4px]'}`}
          style={{ color: dna.inkMuted }}
        >
          NOTE
        </span>
        <p
          className={
            isStory
              ? 'line-clamp-5 text-[5.4px] leading-[1.2]'
              : 'line-clamp-6 text-[6px] sm:text-[6.6px] leading-[1.25]'
          }
          style={{ color: dna.inkMuted }}
        >
          {dna.finishingNote}
        </p>
      </div>

      {/* ── FOOTER STRIP (y = 86.0% -> 98%) ── */}
      {/* Left rail bottom stamp */}
      <div
        className="tabular-mono absolute z-[7] flex items-center text-[6.5px] sm:text-[7.5px] font-semibold uppercase tracking-[0.1em]"
        style={{
          left: '3.5%',
          width: '14.5%',
          top: '86.0%',
          bottom: '2%',
          color: dna.inkMuted,
        }}
      >
        KROM | V1.0
      </div>

      {/* Center editorial tagline (NO "TAGLINE" label!) */}
      <div
        className="absolute z-[7] flex items-center justify-between gap-2 px-[2.6%]"
        style={{
          left: '19.5%',
          width: '58.2%',
          top: '86.0%',
          bottom: '2%',
        }}
      >
        <span
          className="tabular-mono whitespace-nowrap text-[6px] sm:text-[6.8px] uppercase tracking-[0.06em]"
          style={{ color: dna.inkMuted }}
        >
          GRADE | {dna.gradeId}
        </span>

        <span
          className="text-[10px] sm:text-[12px] tracking-normal"
          style={{ color: dna.inkPrimary }}
        >
          Everything else is a{' '}
          <em
            className="italic font-medium"
            style={{ fontFamily: activeSerif }}
          >
            filter.
          </em>
        </span>
      </div>

      {/* Bottom-Right Gothic K Seal */}
      <div
        className="absolute z-[7] flex items-center justify-center p-[1.2%]"
        style={{
          left: '79%',
          right: '4%',
          top: '86.8%',
          bottom: '2.2%',
        }}
      >
        <KromMark
          className="h-full max-h-[54px] w-auto"
          style={{ color: dna.inkPrimary }}
        />
      </div>
    </article>
  )
}
