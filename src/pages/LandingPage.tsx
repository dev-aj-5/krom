import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react'
import { ArrowUpRight, RefreshCw } from 'lucide-react'
import GlareHover from '@/components/effects/GlareHover'
import TiltedCard from '@/components/effects/TiltedCard'
import { BeforeAfterWipe } from '@/components/krom/BeforeAfterWipe'
import { DnaCardPreview } from '@/components/krom/DnaCardPreview'
import { KromMark } from '@/components/krom/KromMark'
import { SAMPLE_STILLS } from '@/data/sampleStills'
import { FILTER_SERIFS } from '@/lib/kromPalette'

/**
 * Clean, airy, animated editorial landing page with live looping H.264 hero video,
 * subtle cursor-reactive parallax drift, minimalist wipe slider, and expanded Swiss footer.
 */

const EASE_CINEMA = [0.22, 1, 0.36, 1] as const

const STORY_COLORS = ['#E0FF66', '#E31B1B', '#38D9E6', '#F5A623', '#FF6FB5', '#F4F2ED'] as const

const HERO_SUBLINES = [
  'Any still you love. Turned into a grade you actually own.',
  'Take the look from a frame you admire and run it on your own footage.',
  'Reference still in. Clean LUT and Color DNA card out. No detours.',
  'One still. One real grade. Zero presets pretending to be cinema.',
  'Stop eyeballing color wheels at 2 AM. Start with the look already nailed.',
  'Save yourself three hours of nudging teal into shadows.',
]

const BENEFITS = [
  {
    index: '01',
    title: 'Natural skin, every shot.',
    desc: 'Steal the atmosphere of any frame without turning real faces artificial.',
  },
  {
    index: '02',
    title: 'Made for real timelines.',
    desc: 'Export once, drop it in. Resolve, Premiere, Final Cut, CapCut. Keep the tools you already know without any weird plugins.',
  },
  {
    index: '03',
    title: 'Private by default.',
    desc: "No account. No cloud upload. Why would we need a copy of your client's footage?",
  },
]

export function LandingPage() {
  const [activeStillId, setActiveStillId] = useState(SAMPLE_STILLS[0].id)
  const [heroSerifIdx, setHeroSerifIdx] = useState(0)
  const [heroLineIdx, setHeroLineIdx] = useState(0)
  const [proofSerifIdx, setProofSerifIdx] = useState<number | null>(null)
  const [storyColorIdx, setStoryColorIdx] = useState(0)
  const prefersReducedMotion = useReducedMotion()

  // Spring-physics tilt/follow for "EVERY FRAME HAS A story." block
  const storyTiltX = useMotionValue(0)
  const storyTiltY = useMotionValue(0)
  const storyShiftX = useMotionValue(0)
  const storyShiftY = useMotionValue(0)
  const storySpringCfg = { stiffness: 260, damping: 20, mass: 0.6 }
  const smoothStoryTiltX = useSpring(storyTiltX, storySpringCfg)
  const smoothStoryTiltY = useSpring(storyTiltY, storySpringCfg)
  const smoothStoryShiftX = useSpring(storyShiftX, storySpringCfg)
  const smoothStoryShiftY = useSpring(storyShiftY, storySpringCfg)

  const cycleStoryColor = () => setStoryColorIdx((prev) => (prev + 1) % STORY_COLORS.length)
  const activeStoryColor = STORY_COLORS[storyColorIdx]

  const handleStoryMove = (e: MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion) return
    const rect = e.currentTarget.getBoundingClientRect()
    const nx = (e.clientX - rect.left) / rect.width - 0.5
    const ny = (e.clientY - rect.top) / rect.height - 0.5
    storyTiltX.set(-ny * 8)
    storyTiltY.set(nx * 10)
    storyShiftX.set(nx * 10)
    storyShiftY.set(ny * 6)
  }

  const handleStoryLeave = () => {
    storyTiltX.set(0)
    storyTiltY.set(0)
    storyShiftX.set(0)
    storyShiftY.set(0)
  }

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) return
    const timer = window.setInterval(() => {
      setHeroLineIdx((i) => (i + 1) % HERO_SUBLINES.length)
    }, 7000)
    return () => window.clearInterval(timer)
  }, [])

  const heroRef = useRef<HTMLElement>(null)
  const showcaseRef = useRef<HTMLElement>(null)
  const closingRef = useRef<HTMLElement>(null)

  const activeStill = SAMPLE_STILLS.find((s) => s.id === activeStillId) ?? SAMPLE_STILLS[0]
  const activeProofSerif = FILTER_SERIFS[proofSerifIdx ?? 0]

  // 1) Whole-page hairline scroll progress ribbon
  const { scrollYProgress: pageProgress } = useScroll()
  const progressScaleX = useSpring(pageProgress, { stiffness: 220, damping: 32, restDelta: 0.001 })

  // Cursor-reactive 3D viewfinder parallax on desktop hero video + subtle title counter-drift
  const rawX = useMotionValue(0)
  const rawY = useMotionValue(0)
  const videoX = useSpring(rawX, { stiffness: 75, damping: 22, mass: 0.8 })
  const videoY = useSpring(rawY, { stiffness: 75, damping: 22, mass: 0.8 })
  const titleX = useTransform(videoX, (v) => v * -0.28)
  const titleCursorY = useTransform(videoY, (v) => v * -0.28)

  // Cursor-reactive gentle drift on closing Loop2 video
  const rawEndX = useMotionValue(0)
  const rawEndY = useMotionValue(0)
  const endVideoX = useSpring(rawEndX, { stiffness: 75, damping: 22, mass: 0.8 })
  const endVideoY = useSpring(rawEndY, { stiffness: 75, damping: 22, mass: 0.8 })

  // 2a) Hero continuous scroll depth (gently scales down + lifts/fades out into cream)
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  })
  const titleScrollY = useTransform(scrollYProgress, [0, 1], [0, -64])
  const titleScrollScale = useTransform(scrollYProgress, [0, 1], [1, 0.92])
  const titleScrollOpacity = useTransform(scrollYProgress, [0, 0.85], [1, 0.12])
  const titleY = useTransform(() => titleCursorY.get() + titleScrollY.get())

  // 2b & 3) Showcase mood curtain (inset rounded theater -> full-bleed) + opposite card/wipe parallax lag
  const { scrollYProgress: showcaseProgress } = useScroll({
    target: showcaseRef,
    offset: ['start end', 'end start'],
  })
  const { scrollYProgress: showcaseEnter } = useScroll({
    target: showcaseRef,
    offset: ['start end', 'start 20%'],
  })
  const curtainScale = useTransform(showcaseEnter, [0, 1], [0.95, 1])
  const curtainRadius = useTransform(showcaseEnter, [0, 1], [28, 0])
  const wipeParallaxY = useTransform(showcaseProgress, [0, 1], [30, -30])
  const cardParallaxY = useTransform(showcaseProgress, [0, 1], [-22, 34])

  // 4) Closing train window de-zoom (walking up to the glass)
  const { scrollYProgress: closingProgress } = useScroll({
    target: closingRef,
    offset: ['start end', 'center center'],
  })
  const trainZoom = useTransform(closingProgress, [0, 1], [1.18, 1.05])

  useEffect(() => {
    const hero = heroRef.current
    if (!hero) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const finePointer = window.matchMedia('(pointer: fine)').matches
    if (reduced || !finePointer) return

    const onMove = (e: PointerEvent) => {
      const rect = hero.getBoundingClientRect()
      const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2
      const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2
      rawX.set(nx * 30)
      rawY.set(ny * 22)
    }

    const onLeave = () => {
      rawX.set(0)
      rawY.set(0)
    }

    hero.addEventListener('pointermove', onMove, { passive: true })
    hero.addEventListener('pointerleave', onLeave)
    return () => {
      hero.removeEventListener('pointermove', onMove)
      hero.removeEventListener('pointerleave', onLeave)
    }
  }, [rawX, rawY])

  useEffect(() => {
    const closing = closingRef.current
    if (!closing) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const finePointer = window.matchMedia('(pointer: fine)').matches
    if (reduced || !finePointer) return

    const onMove = (e: PointerEvent) => {
      const rect = closing.getBoundingClientRect()
      const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2
      const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2
      rawEndX.set(nx * 16)
      rawEndY.set(ny * 12)
    }

    const onLeave = () => {
      rawEndX.set(0)
      rawEndY.set(0)
    }

    closing.addEventListener('pointermove', onMove, { passive: true })
    closing.addEventListener('pointerleave', onLeave)
    return () => {
      closing.removeEventListener('pointermove', onMove)
      closing.removeEventListener('pointerleave', onLeave)
    }
  }, [rawEndX, rawEndY])

  return (
    <MotionConfig reducedMotion="user">
      {/* Hairline scroll progress ribbon replacing the hidden native scrollbar hint */}
      <motion.div
        style={{
          scaleX: progressScaleX,
          transformOrigin: '0% 50%',
          background: 'linear-gradient(90deg, #E31B1B 0%, #E0FF66 100%)',
        }}
        className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[2px]"
        aria-hidden="true"
      />
      <main id="main-content" className="bg-[#F4F2ED] text-[#1C1B19]">
        {/* ════════════════════════════════════════════════════════════════
            BAND 1 — FULL-BLEED RAW VIDEO HERO (NO CREAM WASH, EDGE FADE ONLY)
           ════════════════════════════════════════════════════════════════ */}
        <section
          ref={heroRef}
          className="relative overflow-hidden bg-[#1C1B19]"
        >
          {/* Full-Bleed Live Looping H.264 Video — 100% Vivid Up To y=0 */}
          <motion.div
            style={{ x: videoX, y: videoY }}
            className="pointer-events-none absolute -inset-10 z-0 overflow-hidden"
            aria-hidden="true"
          >
            <video
              autoPlay
              muted
              loop
              playsInline
              preload="auto"
              poster="/video/loop-poster.jpg"
              className="h-full w-full scale-[1.1] object-cover object-center opacity-100"
            >
              <source src="/video/Loop.mp4" type="video/mp4" />
            </video>
          </motion.div>

          {/* Subtle dark edge vignette ONLY (zero cream wash!) so white hero type pops cleanly */}
          <div
            className="pointer-events-none absolute inset-0 z-[1]"
            style={{
              background:
                'radial-gradient(ellipse 90% 82% at 50% 42%, rgba(28,27,25,0.12) 0%, rgba(28,27,25,0.38) 100%)',
            }}
            aria-hidden="true"
          />

          {/* Seamless Cream Fade ONLY around bottom edge -> #F4F2ED canvas below */}
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] h-56 sm:h-72"
            style={{
              background:
                'linear-gradient(to bottom, rgba(244,242,237,0) 0%, rgba(244,242,237,0.12) 32%, rgba(244,242,237,0.48) 64%, rgba(244,242,237,0.88) 86%, #F4F2ED 100%)',
            }}
            aria-hidden="true"
          />

          {/* Centered A24-Style Calligraphic Hero Title Card (35mm Focus Pull) */}
          <motion.div
            style={{ x: titleX, y: titleY, scale: titleScrollScale, opacity: titleScrollOpacity }}
            className="relative z-10 mx-auto flex min-h-[100vh] max-w-[1100px] flex-col items-center justify-center px-6 pb-28 pt-24 text-center sm:px-10"
          >
            <h1
              className="text-[clamp(3.8rem,9.5vw,8.6rem)] font-normal leading-[0.9] tracking-[-0.025em] text-[#F4F2ED] drop-shadow-[0_8px_36px_rgba(0,0,0,0.48)]"
              style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
            >
              <motion.span
                initial={{ opacity: 0.22, scale: 1.09, filter: 'blur(14px)' }}
                animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                transition={{ duration: 1.05, ease: EASE_CINEMA }}
                className="block font-light will-change-[transform,filter,opacity]"
              >
                Grade like
              </motion.span>
              <motion.span
                initial={{ opacity: 0.14, scale: 1.1, filter: 'blur(16px)' }}
                animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                transition={{ duration: 1.15, delay: 0.22, ease: EASE_CINEMA }}
                className="block font-medium italic tracking-[-0.015em] will-change-[transform,filter,opacity]"
              >
                cinema
                <motion.span
                  initial={{ opacity: 0, scale: 1.5, filter: 'blur(6px)' }}
                  animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                  transition={{ duration: 0.55, delay: 0.68, ease: EASE_CINEMA }}
                  className="inline-block text-[#E31B1B]"
                >
                  .
                </motion.span>
              </motion.span>
            </h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.72, delay: 0.24, ease: EASE_CINEMA }}
              className="mt-7 text-[21px] sm:text-[26px] font-light leading-snug text-[#F4F2ED]/95 drop-shadow-[0_2px_20px_rgba(0,0,0,0.55)]"
              style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
            >
              Everything else is a{' '}
              <button
                type="button"
                onClick={() => setHeroSerifIdx((i) => (i + 1) % FILTER_SERIFS.length)}
                className="inline cursor-pointer border-b border-dashed border-[#F4F2ED]/50 bg-transparent p-0 italic font-medium text-[#F4F2ED] transition-colors hover:border-[#E0FF66] hover:text-[#E0FF66]"
                style={{ fontFamily: FILTER_SERIFS[heroSerifIdx].family }}
                aria-label={`Cycle tagline italic serif typeface. Current: ${FILTER_SERIFS[heroSerifIdx].name}`}
              >
                filter.
              </button>
            </motion.p>

            <div className="mt-5 flex min-h-[3.2rem] max-w-[46ch] items-center justify-center">
              <AnimatePresence mode="wait">
                <motion.p
                  key={heroLineIdx}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.45, ease: EASE_CINEMA }}
                  className="text-[15px] leading-relaxed text-[#F4F2ED]/86 drop-shadow-[0_2px_14px_rgba(0,0,0,0.6)]"
                >
                  {HERO_SUBLINES[heroLineIdx]}
                </motion.p>
              </AnimatePresence>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.44, ease: EASE_CINEMA }}
              className="mt-10 flex flex-wrap items-center justify-center gap-4"
            >
              <GlareHover
                borderRadius="999px"
                glareColor="#E0FF66"
                glareOpacity={0.38}
                transitionDuration={480}
              >
                <Link
                  to="/studio"
                  className="group inline-flex min-h-[50px] items-center gap-2 rounded-full border border-white/24 bg-black/22 px-8 py-3 text-[13px] font-semibold tracking-[0.04em] text-[#F4F2ED] shadow-[0_12px_32px_-12px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.18)] backdrop-blur-md transition-all duration-300 hover:border-[#E0FF66]/80 hover:bg-black/38 hover:text-[#E0FF66]"
                >
                  Open Studio
                  <ArrowUpRight
                    className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>
              </GlareHover>

              <GlareHover
                borderRadius="999px"
                glareColor="#E0FF66"
                glareOpacity={0.38}
                transitionDuration={480}
              >
                <a
                  href="#showcase"
                  className="inline-flex min-h-[50px] items-center rounded-full border border-white/24 bg-black/22 px-6 py-3 text-[13px] font-medium text-[#F4F2ED] shadow-[0_12px_32px_-12px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.18)] backdrop-blur-md transition-all duration-300 hover:border-[#E0FF66]/80 hover:bg-black/38 hover:text-[#E0FF66]"
                >
                  Explore Color DNA
                </a>
              </GlareHover>
            </motion.div>
          </motion.div>
        </section>

        {/* ════════════════════════════════════════════════════════════════
            BAND 2 — QUIET THREE-BEAT STORY (+20% Crisp Motion)
           ════════════════════════════════════════════════════════════════ */}
        <section id="why" className="mx-auto max-w-[1440px] px-6 py-28 sm:px-10 sm:py-36">
          <motion.div
            initial={{ opacity: 0, y: 26 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.72, ease: EASE_CINEMA }}
            className="max-w-[920px]"
          >
            <h2 className="font-display text-[clamp(2.4rem,5.2vw,4.4rem)] uppercase leading-[0.94] tracking-[-0.01em]">
              Built for editors who care about the details.
            </h2>
          </motion.div>

          {/* Animated hairline draw */}
          <motion.div
            initial={{ scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.85, ease: EASE_CINEMA }}
            style={{ transformOrigin: 'left' }}
            className="mt-16 h-px w-full bg-[#D8D5CD]"
            aria-hidden="true"
          />

          <div className="grid grid-cols-1 gap-14 pt-12 md:grid-cols-3 md:gap-12">
            {BENEFITS.map((item, idx) => (
              <motion.div
                key={item.index}
                initial={{ opacity: 0, y: 26 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.65, delay: idx * 0.12, ease: EASE_CINEMA }}
                whileHover={{ y: -4 }}
                className="transition-colors"
              >
                <span className="tabular-mono text-[11px] font-semibold tracking-[0.14em] text-[#E31B1B]">
                  {item.index}
                </span>
                <h3
                  className="mt-4 text-[32px] sm:text-[36px] font-normal leading-[1.06] tracking-[-0.01em] text-[#1C1B19]"
                  style={{ fontFamily: '"Instrument Serif", Georgia, serif' }}
                >
                  {item.title}
                </h3>
                <p className="mt-3 max-w-[32ch] text-[15px] leading-relaxed text-[#1C1B19]/72">
                  {item.desc}
                </p>
              </motion.div>
            ))}
          </div>
        </section>

        {/* ════════════════════════════════════════════════════════════════
            BAND 3 — MOOD CURTAIN GALLERY (CHARCOAL #1C1B19 + PARALLAX LAG)
           ════════════════════════════════════════════════════════════════ */}
        <section
          id="showcase"
          ref={showcaseRef}
          className="relative bg-[#F4F2ED] overflow-x-clip"
        >
          <motion.div
            style={{
              scale: curtainScale,
              borderTopLeftRadius: curtainRadius,
              borderTopRightRadius: curtainRadius,
            }}
            className="krom-dark-surface origin-top overflow-hidden bg-[#1C1B19] text-[#F4F2ED] will-change-transform"
          >
          <div className="mx-auto max-w-[1440px] px-6 py-24 sm:px-10 sm:py-32">
            {/* Minimal Header + Animated Sliding Pill Switcher */}
            <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
              <div
                onMouseEnter={cycleStoryColor}
                onMouseMove={handleStoryMove}
                onMouseLeave={handleStoryLeave}
                onClick={cycleStoryColor}
                className="inline-block select-none [perspective:900px]"
              >
                <motion.div
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 22 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{ duration: 0.68, ease: EASE_CINEMA }}
                  style={
                    prefersReducedMotion
                      ? undefined
                      : {
                          rotateX: smoothStoryTiltX,
                          rotateY: smoothStoryTiltY,
                          x: smoothStoryShiftX,
                          y: smoothStoryShiftY,
                          transformStyle: 'preserve-3d',
                        }
                  }
                  whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                  className="cursor-pointer"
                  title="Hover or click to shift color"
                >
                  <h2 className="font-display text-[clamp(2.4rem,5vw,4.2rem)] uppercase leading-[0.94]">
                    Every frame has a{' '}
                    <motion.span
                      animate={{ color: activeStoryColor }}
                      whileHover={
                        prefersReducedMotion ? undefined : { rotate: -3.5, scale: 1.07 }
                      }
                      transition={{ type: 'spring', stiffness: 420, damping: 16 }}
                      className="relative inline-block origin-bottom-left lowercase italic font-medium tracking-[-0.01em] text-[1.08em]"
                      style={{ fontFamily: activeProofSerif.family }}
                    >
                      story.
                      <motion.span
                        aria-hidden="true"
                        initial={prefersReducedMotion ? { scaleX: 1 } : { scaleX: 0 }}
                        whileInView={{ scaleX: 1 }}
                        animate={{ backgroundColor: activeStoryColor }}
                        viewport={{ once: true, amount: 0.5 }}
                        transition={{ duration: 0.45, ease: EASE_CINEMA }}
                        className="absolute -bottom-0.5 left-0 h-[3px] w-full origin-left"
                      />
                    </motion.span>
                  </h2>
                  <p
                    className="mt-4 max-w-[44ch] text-[19px] sm:text-[21px] leading-snug text-[#F4F2ED]/82 transition-all duration-300"
                    style={{ fontFamily: activeProofSerif.family }}
                  >
                    Switch a still and watch its entire Color DNA card adapt in real time.
                  </p>
                </motion.div>
              </div>

              <div
                role="tablist"
                aria-label="Choose a sample frame"
                className="flex flex-wrap gap-2 lg:flex-nowrap"
              >
                {SAMPLE_STILLS.map((still) => {
                  const active = still.id === activeStill.id
                  return (
                    <button
                      key={still.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveStillId(still.id)}
                      className={`relative min-h-[40px] cursor-pointer whitespace-nowrap rounded-full px-5 py-2 text-[14px] font-medium tracking-[0.04em] transition-colors ${
                        active
                          ? 'text-[#1C1B19]'
                          : 'border border-[#4A4741] text-[#F4F2ED]/85 hover:border-[#F4F2ED] hover:text-[#F4F2ED]'
                      }`}
                      style={{ fontFamily: activeProofSerif.family }}
                    >
                      {active && (
                        <motion.span
                          layoutId="krom-active-mood-pill"
                          transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                          className="absolute inset-0 rounded-full bg-[#E0FF66]"
                          aria-hidden="true"
                        />
                      )}
                      <span className="relative z-10">{still.title}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Clean Two-Piece Exhibition: Minimalist Wipe + Exact 1414x2000 DNA Card (differential scroll lag) */}
            <div className="mt-14 grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
              <motion.div style={{ y: wipeParallaxY }} className="lg:col-span-7 will-change-transform">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeStill.id}
                    initial={{ opacity: 0, y: 14, scale: 0.99 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -12, scale: 0.99 }}
                    transition={{ duration: 0.38, ease: EASE_CINEMA }}
                  >
                    <BeforeAfterWipe
                      src={activeStill.src}
                      videoSrc={activeStill.videoSrc}
                      alt={activeStill.alt}
                      beforeFilter={activeStill.beforeFilter}
                      aspectClassName="aspect-[16/10]"
                      initialPosition={48}
                      beforeLabel="BEFORE"
                      afterLabel="AFTER"
                    />
                  </motion.div>
                </AnimatePresence>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={() =>
                      setProofSerifIdx((prev) =>
                        prev === null ? 0 : (prev + 1) % FILTER_SERIFS.length,
                      )
                    }
                    className="group inline-flex min-h-[40px] cursor-pointer items-center gap-2 text-[12px] font-medium text-[#F4F2ED]/72 transition-colors hover:text-[#F4F2ED]"
                  >
                    <RefreshCw
                      className="h-3.5 w-3.5 transition-transform duration-300 group-hover:rotate-180"
                      aria-hidden="true"
                    />
                    <span>Cycle serif</span>
                    <span className="tabular-mono text-[10px] uppercase tracking-[0.1em] text-[#F4F2ED]/48">
                      | {activeProofSerif.name}
                    </span>
                  </button>

                  <Link
                    to="/studio"
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#F4F2ED] px-6 py-2.5 text-[12px] font-semibold tracking-[0.04em] text-[#1C1B19] transition-colors hover:bg-[#E0FF66]"
                  >
                    Try your own still
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </motion.div>

              {/* Exact 1414x2000 Dynamic DNA Card */}
              <motion.div
                style={{ y: cardParallaxY }}
                className="mx-auto w-full max-w-[440px] lg:col-span-5 lg:max-w-[470px] will-change-transform"
              >
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeStill.id}
                    initial={{ opacity: 0, y: 20, scale: 0.975 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -14, scale: 0.975 }}
                    transition={{ duration: 0.44, ease: EASE_CINEMA }}
                    className="aspect-[1414/2000] w-full"
                  >
                    <TiltedCard
                      containerWidth="100%"
                      containerHeight="100%"
                      imageWidth="100%"
                      imageHeight="100%"
                      scaleOnHover={1.02}
                      rotateAmplitude={6}
                      glare={0.16}
                      shadow={0.45}
                      radius={0}
                      showTooltip={false}
                      intro={false}
                    >
                      <DnaCardPreview
                        src={activeStill.src}
                        title={activeStill.title}
                        strength={activeStill.strength}
                        inputProfile={activeStill.inputLabel}
                        overrideSerifIndex={proofSerifIdx}
                        serifList={FILTER_SERIFS}
                      />
                    </TiltedCard>
                  </motion.div>
                </AnimatePresence>
              </motion.div>
            </div>
          </div>
          </motion.div>
        </section>

        {/* ════════════════════════════════════════════════════════════════
            BAND 4 + FOOTER — FULL-BLEED CLOSING VIDEO DOWN TO BOTTOM EDGE
           ════════════════════════════════════════════════════════════════ */}
        <section
          ref={closingRef}
          className="krom-dark-surface relative overflow-hidden bg-[#1C1B19] text-[#F4F2ED]"
        >
          {/* Full-Bleed Live Looping H.264 Video running all the way through footer (de-zooms on scroll!) */}
          <motion.div
            style={{ x: endVideoX, y: endVideoY, scale: trainZoom }}
            className="pointer-events-none absolute -inset-8 z-0 overflow-hidden will-change-transform"
            aria-hidden="true"
          >
            <video
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
              poster="/video/loop2-poster.jpg"
              className="h-full w-full scale-[1.06] object-cover object-center opacity-100"
            >
              <source src="/video/Loop2.mp4" type="video/mp4" />
            </video>
          </motion.div>

          {/* Subtle dark vignette for crisp light typography across CTA + footer */}
          <div
            className="pointer-events-none absolute inset-0 z-[1]"
            style={{
              background:
                'radial-gradient(ellipse 88% 82% at 50% 42%, rgba(28,27,25,0.22) 0%, rgba(28,27,25,0.52) 100%)',
            }}
            aria-hidden="true"
          />

          {/* Seamless top melt directly out of Band 3 Deep Charcoal #1C1B19 */}
          <div
            className="pointer-events-none absolute inset-x-0 top-0 z-[2] h-40 sm:h-52"
            style={{
              background:
                'linear-gradient(to bottom, #1C1B19 0%, rgba(28,27,25,0.74) 32%, rgba(28,27,25,0.2) 72%, rgba(28,27,25,0) 100%)',
            }}
            aria-hidden="true"
          />

          {/* Soft bottom gradient so footer links stay razor-sharp over train floor */}
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] h-72"
            style={{
              background:
                'linear-gradient(to bottom, rgba(28,27,25,0) 0%, rgba(28,27,25,0.48) 45%, rgba(28,27,25,0.78) 100%)',
            }}
            aria-hidden="true"
          />

          {/* Closing CTA */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.78, ease: EASE_CINEMA }}
            className="relative z-10 mx-auto flex min-h-[72vh] max-w-[760px] flex-col items-center justify-center px-6 pb-20 pt-36 text-center sm:px-10"
          >
            <h2
              className="text-[clamp(3.2rem,7.2vw,6.2rem)] font-normal leading-[0.92] tracking-[-0.02em] text-[#F4F2ED] drop-shadow-[0_6px_30px_rgba(0,0,0,0.48)]"
              style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
            >
              <span className="block font-light">Make it look</span>
              <span className="block font-medium italic">
                like you meant it<span className="text-[#E31B1B]">.</span>
              </span>
            </h2>
            <p className="mt-6 max-w-[44ch] text-[16px] leading-relaxed text-[#F4F2ED]/88 drop-shadow-[0_2px_14px_rgba(0,0,0,0.55)]">
              Bring a screenshot from the movie that made you pick up a camera.
            </p>
            <div className="mt-10">
              <GlareHover
                borderRadius="999px"
                glareColor="#E0FF66"
                glareOpacity={0.38}
                transitionDuration={480}
              >
                <Link
                  to="/studio"
                  className="group inline-flex min-h-[54px] items-center gap-2.5 rounded-full border border-white/24 bg-black/22 px-9 py-3.5 text-[13px] font-semibold tracking-[0.04em] text-[#F4F2ED] shadow-[0_12px_32px_-12px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.18)] backdrop-blur-md transition-all duration-300 hover:border-[#E0FF66]/80 hover:bg-black/38 hover:text-[#E0FF66]"
                >
                  Open Studio
                  <ArrowUpRight
                    className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>
              </GlareHover>
            </div>
          </motion.div>

          {/* ════════════════════════════════════════════════════════════════
              EXPANDED SWISS EDITORIAL FOOTER (Floating over Loop2.mp4)
             ════════════════════════════════════════════════════════════════ */}
          <footer className="relative z-10 border-t border-white/15 bg-black/14 text-[#F4F2ED] backdrop-blur-[2px]">
            <div className="mx-auto max-w-[1440px] px-6 pb-8 pt-14 sm:px-10 sm:pt-16">
              <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12">
                {/* Brand Column */}
                <div className="lg:col-span-5">
                  <div className="flex items-center gap-3">
                    <KromMark className="h-10 w-10 text-[#F4F2ED]" />
                    <span className="font-sans text-[18px] font-black tracking-[0.22em]">KROM</span>
                  </div>
                  <p className="mt-3 text-[15px] text-[#F4F2ED]/78">
                    Everything else is a{' '}
                    <em
                      className="italic"
                      style={{ fontFamily: FILTER_SERIFS[heroSerifIdx].family }}
                    >
                      filter.
                    </em>
                  </p>
                </div>

                {/* Explore Column */}
                <div className="lg:col-span-2">
                  <h3 className="tabular-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#F4F2ED]/58">
                    Explore
                  </h3>
                  <ul className="mt-4 space-y-2.5 text-[13.5px] font-medium text-[#F4F2ED]/85">
                    <li>
                      <Link to="/studio" className="transition-colors hover:text-[#E0FF66]">
                        Studio
                      </Link>
                    </li>
                    <li>
                      <a href="/#showcase" className="transition-colors hover:text-[#E0FF66]">
                        Color DNA
                      </a>
                    </li>
                    <li>
                      <Link to="/method" className="transition-colors hover:text-[#E0FF66]">
                        Method
                      </Link>
                    </li>
                  </ul>
                </div>

                {/* Social Column (placeholders ready to wire) */}
                <div className="lg:col-span-2">
                  <h3 className="tabular-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#F4F2ED]/58">
                    Social
                  </h3>
                  <ul className="mt-4 space-y-2.5 text-[13.5px] font-medium text-[#F4F2ED]/85">
                    <li>
                      <a
                        href="https://www.instagram.com/krom.biz/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 transition-colors hover:text-[#E0FF66]"
                      >
                        Instagram
                        <ArrowUpRight className="h-3 w-3 opacity-60" aria-hidden="true" />
                      </a>
                    </li>
                    <li>
                      <a
                        href="https://x.com/hey_Ariesx"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 transition-colors hover:text-[#E0FF66]"
                      >
                        X
                        <ArrowUpRight className="h-3 w-3 opacity-60" aria-hidden="true" />
                      </a>
                    </li>
                    <li>
                      <a
                        href="https://github.com/dev-aj-5/krom"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 transition-colors hover:text-[#E0FF66]"
                      >
                        GitHub
                        <ArrowUpRight className="h-3 w-3 opacity-60" aria-hidden="true" />
                      </a>
                    </li>
                  </ul>
                </div>

                {/* Legal & Connect Column */}
                <div className="lg:col-span-3">
                  <h3 className="tabular-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#F4F2ED]/58">
                    Connect &amp; Legal
                  </h3>
                  <ul className="mt-4 space-y-2.5 text-[13.5px] font-medium text-[#F4F2ED]/85">
                    <li>
                      <a href="mailto:creator@krom.works" className="transition-colors hover:text-[#E0FF66]">
                        Connect
                      </a>
                    </li>
                    <li>
                      <Link to="/privacy" className="transition-colors hover:text-[#E0FF66]">
                        Privacy Policy
                      </Link>
                    </li>
                    <li>
                      <Link to="/terms" className="transition-colors hover:text-[#E0FF66]">
                        Terms &amp; Conditions
                      </Link>
                    </li>
                  </ul>
                </div>
              </div>

              {/* Bottom Hairline Strip */}
              <div className="tabular-mono mt-14 flex flex-col items-start justify-between gap-2 border-t border-white/15 pt-6 text-[10.5px] uppercase tracking-[0.12em] text-[#F4F2ED]/62 sm:flex-row sm:items-center">
                <span>© 2026 KROM | V1.0</span>
                <span>LOCAL-FIRST | ZERO UPLOADS</span>
              </div>
            </div>
          </footer>
        </section>
      </main>
    </MotionConfig>
  )
}
