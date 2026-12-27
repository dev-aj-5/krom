import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  MotionConfig,
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from 'motion/react'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { FILTER_SERIFS } from '@/lib/kromPalette'
import SpotlightCard from '@/components/effects/SpotlightCard'
import DecryptedText from '@/components/effects/DecryptedText'
import GlareHover from '@/components/effects/GlareHover'

const EASE_CINEMA = [0.22, 1, 0.36, 1] as const

const WORKS_COLORS = ['#E31B1B', '#0E7C86', '#1D4ED8', '#C26A0A', '#7C2D8C', '#1C1B19'] as const

const PRINT_SCATTER = [
  { rotate: -4.2, x: -28, y: 46, scale: 0.94, settleAt: 0.78 },
  { rotate: 2.8, x: 6, y: 72, scale: 0.92, settleAt: 0.88 },
  { rotate: 4.5, x: 30, y: 42, scale: 0.94, settleAt: 0.82 },
  { rotate: 3.4, x: -26, y: 96, scale: 0.91, settleAt: 0.94 },
  { rotate: -3.1, x: 8, y: 120, scale: 0.9, settleAt: 1.0 },
  { rotate: -4.0, x: 28, y: 88, scale: 0.92, settleAt: 0.96 },
] as const

function FilmPrintCard({
  index,
  progress,
  reducedMotion,
  children,
}: {
  index: number
  progress: MotionValue<number>
  reducedMotion: boolean
  children: ReactNode
}) {
  const cfg = PRINT_SCATTER[index] ?? PRINT_SCATTER[0]
  const rotate = useTransform(progress, [0, cfg.settleAt], [cfg.rotate, 0])
  const x = useTransform(progress, [0, cfg.settleAt], [cfg.x, 0])
  const y = useTransform(progress, [0, cfg.settleAt], [cfg.y, 0])
  const scale = useTransform(progress, [0, cfg.settleAt], [cfg.scale, 1])
  const opacity = useTransform(progress, [0, cfg.settleAt * 0.65], [0.42, 1])

  if (reducedMotion) {
    return <div className="h-full">{children}</div>
  }

  return (
    <motion.div
      style={{ rotate, x, y, scale, opacity }}
      className="h-full will-change-[transform,opacity]"
    >
      <motion.div
        whileHover={{ y: -5 }}
        transition={{ type: 'spring', stiffness: 360, damping: 24 }}
        className="h-full"
      >
        {children}
      </motion.div>
    </motion.div>
  )
}

const PIPELINE_STEPS = [
  {
    num: '01',
    tag: 'DECODE',
    title: 'Proper input handling.',
    body: 'Whether you shot standard Rec.709 or camera Log (S-Log3, C-Log, V-Log, Flat), KROM decodes both the curve and its matching color gamut together before touching a single mood adjustment.',
  },
  {
    num: '02',
    tag: 'PERCEPTION',
    title: 'Built for human eyes.',
    body: 'Instead of brute-forcing raw red, green, and blue channels, KROM balances color the way humans actually see it, so dark shadows stay clean and bright blues don’t randomly turn purple.',
  },
  {
    num: '03',
    tag: 'MATCH',
    title: 'Have it both ways.',
    body: 'Standard builds a clean, portable mood LUT that works across most clips. Pro compares your reference still directly against your own footage frame so lighting and balance actually fit together.',
  },
  {
    num: '04',
    tag: 'PROTECT',
    title: 'Skin stays human.',
    body: 'Heavy grades tend to wreck human skin tones first. Skin Guard spots human skin ranges and protects them from getting overpowered, maintaining a natural look after the grade.',
  },
  {
    num: '05',
    tag: 'EXPORT',
    title: 'Crafted for real timelines.',
    body: 'Bright spots taper off smoothly instead of clipping into ugly white blocks. Download the .cube file, drop it on your timeline, et voilà.',
  },
]

const HONEST_LIMITS = [
  {
    num: '01',
    title: 'It cannot rescue blown highlights.',
    body: 'If your sky or forehead clipped to pure white in-camera, that data is gone. A .cube file can shift the color you captured, not magically repaint stuff that isn’t there.',
  },
  {
    num: '02',
    title: 'Balance exposure before dropping KROM.',
    body: 'A LUT multiplies whatever mistake is already in the shot. Nudge exposure and temperature accordingly first, then drop the grade for best results.',
  },
  {
    num: '03',
    title: 'One frame isn’t a 20-cut magic wand.',
    body: 'Shot matching across shifting indoor/outdoor light still needs a quick nudge on your timeline. Use KROM to nail the visual identity fast, then trim intensity shot-to-shot.',
  },
  {
    num: '04',
    title: 'Zero cloud, zero secret uploads.',
    body: 'Your frame never leaves your device. Close the tab and your images are gone. Zero cloud storage, zero mystery servers poking at your shots. Not even me!',
  },
]

const COMPARISON_ROWS = [
  { label: 'Best for', std: 'Reusable everyday looks', pro: 'Precision match to one specific shot' },
  { label: 'Your footage frame', std: 'Optional (preview anytime)', pro: 'Required (adapts grade to your shot)' },
  { label: 'Input Profile (Log)', std: 'Rec.709 simple default', pro: 'Rec.709, S-Log3, C-Log, V-Log, Flat' },
  { label: 'Controls', std: 'Strength + Skin Guard', pro: 'Full tools, grid size & RGB Parade scope' },
  { label: '.cube Grid Size', std: '33³ sweet spot', pro: '17³, 33³, or 65³' },
]

export function MethodPage() {
  const prefersReducedMotion = useReducedMotion()
  const heroRef = useRef<HTMLElement>(null)
  const pipelineGridRef = useRef<HTMLDivElement>(null)
  const [worksColorIdx, setWorksColorIdx] = useState(0)
  const [worksSerifIdx, setWorksSerifIdx] = useState(0)
  const [hoveredNodeIdx, setHoveredNodeIdx] = useState<number | null>(null)

  // Option 1: Scroll-scrubbed "film prints settling" progress for the 3×2 grid
  const { scrollYProgress: rawPipelineProgress } = useScroll({
    target: pipelineGridRef,
    offset: ['start 96%', 'center 58%'],
  })
  const pipelineProgress = useSpring(rawPipelineProgress, {
    stiffness: 110,
    damping: 24,
    mass: 0.5,
  })

  // Spring-physics 3D tilt/follow for "HOW IT ACTUALLY works." heading block
  const worksTiltX = useMotionValue(0)
  const worksTiltY = useMotionValue(0)
  const worksShiftX = useMotionValue(0)
  const worksShiftY = useMotionValue(0)
  const worksSpringCfg = { stiffness: 260, damping: 20, mass: 0.6 }
  const smoothWorksTiltX = useSpring(worksTiltX, worksSpringCfg)
  const smoothWorksTiltY = useSpring(worksTiltY, worksSpringCfg)
  const smoothWorksShiftX = useSpring(worksShiftX, worksSpringCfg)
  const smoothWorksShiftY = useSpring(worksShiftY, worksSpringCfg)

  const cycleWorksStyle = () => {
    setWorksColorIdx((prev) => (prev + 1) % WORKS_COLORS.length)
    setWorksSerifIdx((prev) => (prev + 1) % FILTER_SERIFS.length)
  }
  const activeWorksColor = WORKS_COLORS[worksColorIdx]
  const activeWorksSerif = FILTER_SERIFS[worksSerifIdx]

  const handleWorksMove = (e: MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion) return
    const rect = e.currentTarget.getBoundingClientRect()
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5
    worksTiltX.set(-ny * 8)
    worksTiltY.set(nx * 10)
    worksShiftX.set(nx * 10)
    worksShiftY.set(ny * 6)
  }

  const handleWorksLeave = () => {
    worksTiltX.set(0)
    worksTiltY.set(0)
    worksShiftX.set(0)
    worksShiftY.set(0)
  }

  // Cursor-reactive 3D viewfinder parallax on the background video + subtle title counter-drift
  const rawParallaxX = useMotionValue(0)
  const rawParallaxY = useMotionValue(0)
  const videoX = useSpring(rawParallaxX, { stiffness: 75, damping: 22, mass: 0.8 })
  const videoY = useSpring(rawParallaxY, { stiffness: 75, damping: 22, mass: 0.8 })
  const contentX = useTransform(videoX, (v) => v * -0.26)
  const contentY = useTransform(videoY, (v) => v * -0.26)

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
      rawParallaxX.set(nx * 30)
      rawParallaxY.set(ny * 22)
    }

    const onLeave = () => {
      rawParallaxX.set(0)
      rawParallaxY.set(0)
    }

    hero.addEventListener('pointermove', onMove, { passive: true })
    hero.addEventListener('pointerleave', onLeave)
    return () => {
      hero.removeEventListener('pointermove', onMove)
      hero.removeEventListener('pointerleave', onLeave)
    }
  }, [rawParallaxX, rawParallaxY])

  return (
    <MotionConfig reducedMotion="user">
      <main id="main-content" className="min-h-screen bg-[#F4F2ED] text-[#1C1B19]">
        {/* ════════════════════════════════════════════════════════════════
            BAND 1 — FULL-WIDTH VIDEO HERO (fades seamlessly into cream #F4F2ED)
           ════════════════════════════════════════════════════════════════ */}
        <section
          ref={heroRef}
          className="krom-dark-surface relative flex min-h-[78vh] items-center overflow-hidden bg-[#141311] text-[#F4F2ED]"
        >
          {/* Background Video Layer with cursor parallax */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
            <motion.div
              style={{ x: videoX, y: videoY }}
              className="absolute -inset-10 will-change-transform"
            >
              <video
                src="/video/method-bg.mp4"
                poster="/video/method-bg-poster.jpg"
                autoPlay={!prefersReducedMotion}
                muted
                loop
                playsInline
                preload="auto"
                className="h-full w-full scale-[1.1] object-cover object-center"
              />
            </motion.div>
            {/* Balanced dark scrim so text stays sharp across both light & dark montage cuts */}
            <div
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse 72% 68% at 50% 48%, rgba(16,15,13,0.68) 0%, rgba(16,15,13,0.5) 60%, rgba(16,15,13,0.72) 100%)',
              }}
            />
            {/* Top shadow for smoked-glass TopNav */}
            <div
              className="absolute inset-x-0 top-0 h-36"
              style={{ background: 'linear-gradient(to bottom, rgba(16,15,13,0.58), transparent)' }}
            />
            {/* Seamless bottom melt straight into #F4F2ED cream */}
            <div
              className="absolute inset-x-0 bottom-0 h-[30%]"
              style={{
                background:
                  'linear-gradient(to bottom, rgba(244,242,237,0) 0%, rgba(244,242,237,0.3) 44%, rgba(244,242,237,0.8) 80%, #F4F2ED 100%)',
              }}
            />
          </div>

          <motion.div
            style={{ x: contentX, y: contentY }}
            className="relative z-10 mx-auto flex max-w-[900px] flex-col items-center px-5 pb-28 pt-36 text-center will-change-transform sm:px-8 sm:pb-36 sm:pt-44"
          >
            <h1
              className="text-[clamp(3.2rem,7.2vw,6rem)] font-normal leading-[0.94] tracking-[-0.025em] drop-shadow-[0_6px_28px_rgba(0,0,0,0.55)]"
              style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
            >
              <motion.span
                initial={prefersReducedMotion ? false : { opacity: 0.2, scale: 1.09, filter: 'blur(14px)' }}
                animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                transition={{ duration: 1.05, ease: EASE_CINEMA }}
                className="inline-block will-change-[transform,filter,opacity]"
              >
                Under the
              </motion.span>{' '}
              <motion.em
                initial={prefersReducedMotion ? false : { opacity: 0.14, scale: 1.1, filter: 'blur(16px)' }}
                animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                transition={{ duration: 1.15, delay: 0.18, ease: EASE_CINEMA }}
                className="inline-block italic will-change-[transform,filter,opacity]"
              >
                hood.
              </motion.em>
            </h1>

            <motion.p
              initial={prefersReducedMotion ? false : { opacity: 0, filter: 'blur(8px)', y: 12 }}
              animate={{ opacity: 1, filter: 'blur(0px)', y: 0 }}
              transition={{ duration: 0.8, delay: 0.28, ease: EASE_CINEMA }}
              className="mt-5 max-w-[52ch] text-[15.5px] leading-relaxed text-[#F4F2ED]/86 drop-shadow-[0_2px_14px_rgba(0,0,0,0.55)] will-change-[transform,filter,opacity]"
            >
              Most tools sell you a magic button, but I don’t. Here is how KROM handles color, keeps skin looking normal, and tells you what a <code className="rounded border border-white/18 bg-black/38 px-1.5 py-0.5 text-[13px] backdrop-blur-sm">.cube</code> file can’t fix instead of promising you Hollywood in one click.
            </motion.p>

            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.72, delay: 0.4, ease: EASE_CINEMA }}
              className="mt-9 flex flex-wrap items-center justify-center gap-3.5"
            >
              <GlareHover
                borderRadius="999px"
                glareColor="#1C1B19"
                glareOpacity={0.18}
                transitionDuration={480}
              >
                <Link
                  to="/studio"
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[#E0FF66] px-7 py-3 text-[12.5px] font-bold tracking-[0.02em] text-[#1C1B19] transition-colors hover:bg-[#F4F2ED]"
                >
                  Open Studio
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </GlareHover>

              <Link
                to="/guide"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-white/22 bg-black/30 px-6 py-3 text-[12.5px] font-medium text-[#F4F2ED] backdrop-blur-md transition-colors hover:border-[#E0FF66]/70 hover:text-[#E0FF66]"
              >
                How to Load
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </motion.div>
          </motion.div>
        </section>

        {/* ════════════════════════════════════════════════════════════════
            BAND 2 — EDITORIAL CREAM: 5-STEP PIPELINE (Vault SpotlightCard)
           ════════════════════════════════════════════════════════════════ */}
        <section className="mx-auto max-w-[1320px] overflow-x-clip px-5 py-24 sm:px-8 sm:py-32">
          <div
            onMouseEnter={cycleWorksStyle}
            onMouseMove={handleWorksMove}
            onMouseLeave={handleWorksLeave}
            onClick={cycleWorksStyle}
            className="inline-block max-w-[780px] select-none [perspective:900px]"
          >
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 24, rotate: -1 }}
              whileInView={{ opacity: 1, y: 0, rotate: 0 }}
              viewport={{ once: true, amount: 0.45 }}
              transition={{ duration: 0.68, ease: EASE_CINEMA }}
              style={
                prefersReducedMotion
                  ? undefined
                  : {
                      rotateX: smoothWorksTiltX,
                      rotateY: smoothWorksTiltY,
                      x: smoothWorksShiftX,
                      y: smoothWorksShiftY,
                      transformStyle: 'preserve-3d',
                    }
              }
              whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
              className="cursor-pointer"
              title="Hover or click to cycle serif & color"
            >
              <h2 className="font-display text-[clamp(2.4rem,5vw,4.1rem)] font-normal uppercase leading-[0.94] tracking-[0.005em]">
                How it actually{' '}
                <motion.span
                  animate={{ color: activeWorksColor }}
                  whileHover={
                    prefersReducedMotion ? undefined : { rotate: -3.5, scale: 1.07 }
                  }
                  transition={{ type: 'spring', stiffness: 420, damping: 16 }}
                  className="relative inline-block origin-bottom-left lowercase italic font-normal tracking-[-0.01em] text-[1.12em]"
                  style={{ fontFamily: activeWorksSerif.family }}
                >
                  works.
                  <motion.span
                    aria-hidden="true"
                    initial={prefersReducedMotion ? { scaleX: 1 } : { scaleX: 0 }}
                    whileInView={{ scaleX: 1 }}
                    animate={{ backgroundColor: activeWorksColor }}
                    viewport={{ once: true, amount: 0.5 }}
                    transition={{ duration: 0.45, ease: EASE_CINEMA }}
                    className="absolute -bottom-0.5 left-0 h-[3px] w-full origin-left"
                  />
                </motion.span>
              </h2>
              <p className="mt-3.5 max-w-[54ch] text-[15px] leading-relaxed text-[#1C1B19]/70">
                No mystery sauce happening on a server somewhere. Just five straightforward steps run right on your machine so your footage doesn’t fall apart.
              </p>
            </motion.div>
          </div>

          <motion.div
            initial={prefersReducedMotion ? false : { scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.8, ease: EASE_CINEMA }}
            style={{ transformOrigin: 'left' }}
            className="mt-12 h-px w-full bg-[#D8D5CD]"
            aria-hidden="true"
          />

          <div
            ref={pipelineGridRef}
            onMouseLeave={() => setHoveredNodeIdx(null)}
            className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3"
          >
            {PIPELINE_STEPS.map((step, idx) => {
              const isActive = !prefersReducedMotion && hoveredNodeIdx === idx
              return (
                <FilmPrintCard
                  key={step.num}
                  index={idx}
                  progress={pipelineProgress}
                  reducedMotion={Boolean(prefersReducedMotion)}
                >
                  <div
                    onMouseEnter={() => setHoveredNodeIdx(idx)}
                    className={`relative h-full overflow-hidden rounded-3xl transition-[box-shadow,border-color] duration-300 ${
                      isActive
                        ? 'shadow-[0_20px_50px_-24px_rgba(227,27,27,0.28)]'
                        : ''
                    }`}
                  >
                    {/* Sweeping hairline signal bar on hover only */}
                    {isActive && (
                      <motion.span
                        key={`bar-${step.num}`}
                        aria-hidden="true"
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{ duration: 0.35, ease: EASE_CINEMA }}
                        className="pointer-events-none absolute inset-x-0 top-0 z-20 h-[2.5px] origin-left bg-[#E31B1B]"
                      />
                    )}
                    <SpotlightCard
                      theme="light"
                      spotlightColor="#1C1B19"
                      intensity={0.14}
                      spotlightSize={260}
                      borderGlow={0.45}
                      grain={0.04}
                      className={`h-full border p-7 transition-colors duration-300 ${
                        isActive
                          ? 'border-[#E31B1B]/65 bg-[#F4F2ED]'
                          : 'border-[#D8D5CD] bg-[#EDEAE2]/65'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-2 text-[11px] font-semibold tabular-nums text-[#E31B1B]">
                          <span
                            aria-hidden="true"
                            className={`h-1.5 w-1.5 rounded-full bg-[#E31B1B] transition-all duration-300 ${
                              isActive ? 'scale-110 opacity-100' : 'scale-50 opacity-0'
                            }`}
                          />
                          {step.num}
                        </span>
                        <span
                          className={`text-[11px] font-semibold tracking-[0.06em] transition-colors duration-300 ${
                            isActive ? 'text-[#1C1B19]' : 'text-[#1C1B19]/48'
                          }`}
                        >
                          <DecryptedText
                            text={step.tag}
                            animateOn="hover"
                            speed={28}
                            scrambleColor="#E31B1B"
                          />
                        </span>
                      </div>
                      <h3
                        className="mt-5 text-[30px] font-normal leading-[1.06] tracking-[-0.015em] text-[#1C1B19]"
                        style={{ fontFamily: '"Instrument Serif", Georgia, serif' }}
                      >
                        {step.title}
                      </h3>
                      <p className="mt-3 text-[14.5px] leading-relaxed text-[#1C1B19]/72">
                        {step.body}
                      </p>
                    </SpotlightCard>
                  </div>
                </FilmPrintCard>
              )
            })}

            {/* 6th slot fills the 3×2 grid cleanly as a jump straight into Studio */}
            <FilmPrintCard
              index={5}
              progress={pipelineProgress}
              reducedMotion={Boolean(prefersReducedMotion)}
            >
              <Link
                to="/studio"
                onMouseEnter={() => setHoveredNodeIdx(5)}
                className={`group relative flex h-full min-h-[240px] flex-col justify-between overflow-hidden rounded-3xl border bg-[#1C1B19] p-7 text-[#F4F2ED] transition-[border-color,box-shadow] duration-300 ${
                  !prefersReducedMotion && hoveredNodeIdx === 5
                    ? 'border-[#E0FF66] shadow-[0_24px_60px_-24px_rgba(224,255,102,0.3)]'
                    : 'border-[#1C1B19] hover:border-[#E0FF66]'
                }`}
              >
                {!prefersReducedMotion && hoveredNodeIdx === 5 && (
                  <motion.span
                    key="bar-cta"
                    aria-hidden="true"
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: 0.35, ease: EASE_CINEMA }}
                    className="pointer-events-none absolute inset-x-0 top-0 z-20 h-[2.5px] origin-left bg-[#E0FF66]"
                  />
                )}
                <span className="inline-flex items-center gap-2 text-[11px] font-semibold text-[#E0FF66]">
                  <span
                    aria-hidden="true"
                    className={`h-1.5 w-1.5 rounded-full bg-[#E0FF66] transition-all duration-300 ${
                      !prefersReducedMotion && hoveredNodeIdx === 5
                        ? 'scale-110 opacity-100'
                        : 'scale-50 opacity-0'
                    }`}
                  />
                  Test it yourself
                </span>
                <div>
                  <h3
                    className="text-[32px] font-normal leading-[1.04] tracking-[-0.015em]"
                    style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
                  >
                    Drop a frame. Pull the <em className="italic">grade.</em>
                  </h3>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#E0FF66]">
                    Open Studio
                    <ArrowUpRight
                      className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </span>
                </div>
              </Link>
            </FilmPrintCard>
          </div>
        </section>

        {/* ════════════════════════════════════════════════════════════════
            BAND 3 — CHARCOAL CONTRAST: HONEST LIMITS (Vault SpotlightCard)
           ════════════════════════════════════════════════════════════════ */}
        <section className="krom-dark-surface bg-[#1C1B19] text-[#F4F2ED]">
          <div className="mx-auto max-w-[1320px] px-5 py-24 sm:px-8 sm:py-32">
            <div className="max-w-[740px]">
              <span className="text-[11.5px] font-semibold text-[#E0FF66]">
                Straight talk
              </span>
              <h2
                className="mt-3 text-[clamp(2.2rem,4.6vw,3.6rem)] font-normal leading-[1.02] tracking-[-0.02em]"
                style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
              >
                What KROM won’t <em className="italic">pretend</em> to do.
              </h2>
              <p className="mt-3.5 max-w-[54ch] text-[15px] leading-relaxed text-[#F4F2ED]/68">
                Every LUT tool on the internet promises one-click Hollywood miracles. Telling you where a LUT actually ends saves you way more time.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-2">
              {HONEST_LIMITS.map((item, idx) => (
                <motion.div
                  key={item.num}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.5, delay: idx * 0.07, ease: EASE_CINEMA }}
                >
                  <SpotlightCard
                    theme="dark"
                    spotlightColor="#E0FF66"
                    intensity={0.14}
                    spotlightSize={280}
                    borderGlow={0.55}
                    grain={0.05}
                    className="h-full border border-white/10 bg-[#141311] p-7 sm:p-8"
                  >
                    <span className="text-[11px] font-semibold tabular-nums text-[#E31B1B]">
                      {item.num}
                    </span>
                    <h3 className="font-condensed mt-3 text-[24px] font-semibold uppercase leading-[1.08] tracking-[0.01em] text-[#F4F2ED]">
                      {item.title}
                    </h3>
                    <p className="mt-2.5 text-[14.5px] leading-relaxed text-[#F4F2ED]/70">
                      {item.body}
                    </p>
                  </SpotlightCard>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* ════════════════════════════════════════════════════════════════
            BAND 4 — EDITORIAL CREAM: STANDARD VS PRO + CTA + FOOTER
           ════════════════════════════════════════════════════════════════ */}
        <section className="mx-auto max-w-[1320px] px-5 py-24 sm:px-8 sm:py-28">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-display text-[clamp(2.2rem,4.4vw,3.4rem)] font-normal uppercase leading-[0.95]">
                Standard vs Pro.
              </h2>
              <p className="mt-2.5 text-[14.5px] text-[#1C1B19]/68">
                One for everyday speed, one for detailing a single shot properly.
              </p>
            </div>
          </div>

          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.55, ease: EASE_CINEMA }}
            className="mt-10 overflow-hidden rounded-3xl border border-[#D8D5CD] bg-[#EDEAE2]/50"
          >
            <div className="hidden grid-cols-3 border-b border-[#D8D5CD] bg-[#EDEAE2] px-5 py-3.5 text-[11.5px] font-semibold text-[#1C1B19]/65 sm:grid sm:px-7">
              <span>Detail</span>
              <span>Standard Editor</span>
              <span>Pro Editor</span>
            </div>
            {COMPARISON_ROWS.map((row, idx) => (
              <motion.div
                key={row.label}
                initial={prefersReducedMotion ? false : { opacity: 0, x: -10 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.35 }}
                transition={{ duration: 0.42, delay: idx * 0.06, ease: EASE_CINEMA }}
                className="group relative grid grid-cols-1 gap-1.5 px-5 py-4 text-[13.5px] transition-colors duration-250 hover:bg-[#F4F2ED]/90 sm:grid-cols-3 sm:gap-4 sm:px-7"
              >
                {/* Subtle left-edge Swiss Red indicator on row hover */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 w-[2.5px] origin-center scale-y-0 bg-[#E31B1B] transition-transform duration-250 ease-out group-hover:scale-y-100"
                />
                {/* Animated hairline divider between rows */}
                {idx < COMPARISON_ROWS.length - 1 && (
                  <motion.span
                    aria-hidden="true"
                    initial={prefersReducedMotion ? { scaleX: 1 } : { scaleX: 0 }}
                    whileInView={{ scaleX: 1 }}
                    viewport={{ once: true, amount: 0.4 }}
                    transition={{ duration: 0.55, delay: 0.1 + idx * 0.06, ease: EASE_CINEMA }}
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-px origin-left bg-[#D8D5CD]/80"
                  />
                )}
                <span className="font-semibold text-[#1C1B19] transition-transform duration-250 ease-out group-hover:translate-x-1">
                  {row.label}
                </span>
                <span className="text-[#1C1B19]/72">
                  <strong className="mr-1.5 text-[11px] font-semibold uppercase tracking-[0.04em] text-[#1C1B19]/48 sm:hidden">
                    Standard:
                  </strong>
                  {row.std}
                </span>
                <span className="font-medium text-[#1C1B19]">
                  <strong className="mr-1.5 text-[11px] font-semibold uppercase tracking-[0.04em] text-[#E31B1B] sm:hidden">
                    Pro:
                  </strong>
                  {row.pro}
                </span>
              </motion.div>
            ))}
          </motion.div>

          {/* Bottom CTA */}
          <div className="group/cta relative mt-14 flex flex-col items-start justify-between gap-6 rounded-3xl border border-[#D8D5CD] bg-[#EDEAE2]/65 px-8 pb-8 pt-14 sm:flex-row sm:items-center sm:px-10 sm:pb-10 sm:pt-16">
            <div>
              <h2
                className="text-[clamp(1.85rem,3.4vw,2.65rem)] font-normal leading-[1.04] tracking-[-0.02em]"
                style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
              >
                I’
                <span className="relative inline-block origin-[50%_-0.88em] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/cta:-rotate-[5deg]">
                  <img
                    src="/brand/puppet-hand.png?v=2"
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-[0.93em] left-1/2 w-[1.08em] max-w-none -translate-x-[52%] select-none opacity-92"
                  />
                  ll
                </span>{' '}
                make you a grade you can’t <em className="italic">refuse.</em>
              </h2>
              <p className="mt-1.5 text-[14px] text-[#1C1B19]/68">
                Open Studio and test it on your own footage.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <GlareHover
                borderRadius="999px"
                glareColor="#E0FF66"
                glareOpacity={0.32}
                transitionDuration={480}
              >
                <Link
                  to="/studio"
                  className="inline-flex min-h-[48px] shrink-0 items-center gap-2 rounded-full bg-[#1C1B19] px-7 py-3 text-[12.5px] font-semibold text-[#F4F2ED] transition-colors hover:bg-[#E0FF66] hover:text-[#1C1B19]"
                >
                  Open Studio
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </GlareHover>
              <Link
                to="/guide"
                className="inline-flex min-h-[48px] shrink-0 items-center gap-1.5 rounded-full border border-[#1C1B19]/22 px-6 py-3 text-[12.5px] font-medium text-[#1C1B19] transition-colors hover:border-[#1C1B19]"
              >
                How to Load
              </Link>
            </div>
          </div>
        </section>

        <footer className="border-t border-[#D8D5CD] bg-[#F4F2ED]">
          <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-3 px-5 py-6 text-[11.5px] text-[#1C1B19]/52 sm:px-8">
            <span>© 2026 KROM | V1.0</span>
            <span>Local-first | Zero uploads</span>
          </div>
        </footer>
      </main>
    </MotionConfig>
  )
}
