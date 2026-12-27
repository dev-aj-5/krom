import { useState, type MouseEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'motion/react'
import { ArrowUpRight, Check, Copy, ImagePlus, Terminal } from 'lucide-react'
import GlareHover from '@/components/effects/GlareHover'
import { GUIDE_APPS, QUICK_FIXES } from '@/data/guideApps'

const EASE_CINEMA = [0.22, 1, 0.36, 1] as const

export function GuidePage() {
  const [activeId, setActiveId] = useState<string>(GUIDE_APPS[0].id)
  const [copiedPath, setCopiedPath] = useState<string | null>(null)
  const prefersReducedMotion = useReducedMotion()

  // Subtle spring-physics tilt/follow for the "SOMETHING LOOK OFF?" block
  const tiltX = useMotionValue(0)
  const tiltY = useMotionValue(0)
  const shiftX = useMotionValue(0)
  const shiftY = useMotionValue(0)
  const springCfg = { stiffness: 260, damping: 20, mass: 0.6 }
  const smoothTiltX = useSpring(tiltX, springCfg)
  const smoothTiltY = useSpring(tiltY, springCfg)
  const smoothShiftX = useSpring(shiftX, springCfg)
  const smoothShiftY = useSpring(shiftY, springCfg)

  const handleHeadingMove = (e: MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion) return
    const rect = e.currentTarget.getBoundingClientRect()
    const nx = (e.clientX - rect.left) / rect.width - 0.5
    const ny = (e.clientY - rect.top) / rect.height - 0.5
    tiltX.set(-ny * 8)
    tiltY.set(nx * 10)
    shiftX.set(nx * 10)
    shiftY.set(ny * 6)
  }

  const handleHeadingLeave = () => {
    tiltX.set(0)
    tiltY.set(0)
    shiftX.set(0)
    shiftY.set(0)
  }

  const activeApp = GUIDE_APPS.find((a) => a.id === activeId) ?? GUIDE_APPS[0]

  const copyPath = (path: string) => {
    navigator.clipboard?.writeText(path).catch(() => {})
    setCopiedPath(path)
    window.setTimeout(() => setCopiedPath((cur) => (cur === path ? null : cur)), 1800)
  }

  return (
    <MotionConfig reducedMotion="user">
      <main id="main-content" className="min-h-screen bg-[#F4F2ED] text-[#1C1B19]">
        {/* ── FULL-WIDTH VIDEO HERO (Starts at y=0, fades cleanly into cream #F4F2ED) ── */}
        <section className="relative w-full overflow-hidden bg-[#141311]">
          {/* Background Video Layer — fits full width from top */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
            <video
              src="/video/guide-bg.mp4"
              poster="/video/guide-bg-poster.jpg"
              autoPlay={!prefersReducedMotion}
              muted
              loop
              playsInline
              preload="auto"
              className="h-full w-full object-cover object-center"
            />
            {/* Gentle top shadow + directional left scrim so white hero text stays crisp over sunlit flowers */}
            <div
              className="absolute inset-x-0 top-0 h-44"
              style={{
                background: 'linear-gradient(to bottom, rgba(16,15,13,0.58) 0%, transparent 100%)',
              }}
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(100deg, rgba(16,15,13,0.72) 0%, rgba(16,15,13,0.44) 48%, rgba(16,15,13,0.08) 82%, transparent 100%)',
              }}
            />
            {/* Seamless bottom melt straight into #F4F2ED cream */}
            <div
              className="absolute inset-x-0 bottom-0 h-[26%]"
              style={{
                background:
                  'linear-gradient(to bottom, rgba(244,242,237,0) 0%, rgba(244,242,237,0.28) 42%, rgba(244,242,237,0.78) 78%, #F4F2ED 100%)',
              }}
            />
          </div>

          {/* Foreground Hero Content + 5-App Selector */}
          <div className="relative z-10 mx-auto max-w-[1200px] px-5 pb-16 pt-32 sm:px-8 sm:pb-24 sm:pt-40">
            <div className="max-w-[740px]">
              <span className="inline-block rounded-full border border-white/18 bg-black/35 px-3.5 py-1 text-[11px] font-semibold text-[#E0FF66] backdrop-blur-md">
                How to load | .cube Guide
              </span>
              <motion.h1
                initial={prefersReducedMotion ? false : { opacity: 0, filter: 'blur(10px)', scale: 1.02 }}
                animate={{ opacity: 1, filter: 'blur(0px)', scale: 1 }}
                transition={{ duration: 0.75, ease: EASE_CINEMA }}
                className="mt-5 text-[clamp(2.8rem,6.2vw,4.8rem)] font-normal leading-[0.95] tracking-[-0.025em] text-[#F4F2ED] drop-shadow-[0_4px_24px_rgba(0,0,0,0.5)]"
                style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
              >
                Loading your <em className="italic">grade.</em>
              </motion.h1>
              <p className="mt-4 max-w-[52ch] text-[15.5px] leading-relaxed text-[#F4F2ED]/88 drop-shadow-[0_2px_14px_rgba(0,0,0,0.55)]">
                Pick your editor, drop the <code className="rounded border border-white/18 bg-black/35 px-1.5 py-0.5 text-[13.5px] font-medium text-[#F4F2ED] backdrop-blur-sm">.cube</code> file, stop overthinking it. No weird plugins or account prompts.
              </p>
            </div>

            {/* 5-App Interactive Tab Bar (smoked glass pill over meadow fade) */}
            <div
              role="tablist"
              aria-label="Choose your editing software"
              className="no-scrollbar mt-10 flex w-full gap-1.5 overflow-x-auto rounded-full border border-[#1C1B19]/12 bg-[#F4F2ED]/82 p-1.5 shadow-[0_12px_36px_-16px_rgba(28,27,25,0.28)] backdrop-blur-md sm:inline-flex sm:w-auto"
            >
              {GUIDE_APPS.map((app) => {
                const active = app.id === activeId
                return (
                  <button
                    key={app.id}
                    role="tab"
                    type="button"
                    aria-selected={active}
                    onClick={() => setActiveId(app.id)}
                    className={`relative shrink-0 cursor-pointer rounded-full px-4 py-2.5 text-[12.5px] font-medium transition-colors sm:px-5 ${
                      active ? 'text-[#F4F2ED]' : 'text-[#1C1B19]/78 hover:text-[#1C1B19]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="guide-app-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                        className="absolute inset-0 rounded-full bg-[#1C1B19]"
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-10 flex items-center gap-2">
                      {active && (
                        <span className="h-1.5 w-1.5 rounded-full bg-[#E0FF66]" aria-hidden="true" />
                      )}
                      <span className="hidden sm:inline">{app.name}</span>
                      <span className="sm:hidden">{app.shortName}</span>
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        </section>

        {/* ── ACTIVE APP GUIDE PANEL ── */}
        <section className="mx-auto max-w-[1200px] px-5 pb-20 sm:px-8">
          <AnimatePresence mode="wait">
            <motion.article
              key={activeApp.id}
              role="tabpanel"
              aria-label={`${activeApp.name} guide`}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.32, ease: EASE_CINEMA }}
              className="grid grid-cols-1 gap-10 rounded-3xl border border-[#D8D5CD] bg-[#EDEAE2]/55 p-6 sm:p-10 lg:grid-cols-12 lg:gap-12"
            >
              {/* Left Column: Steps + Gotcha + Copyable Folder Paths */}
              <div className="flex flex-col justify-between lg:col-span-6">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D8D5CD] pb-5">
                    <div>
                      <span className="block text-[11.5px] font-medium text-[#1C1B19]/55">
                        {activeApp.methodLabel}
                      </span>
                      <h2
                        className="mt-1 text-[clamp(1.9rem,3.4vw,2.55rem)] font-medium leading-[1.04] tracking-[-0.02em]"
                        style={{ fontFamily: '"Newsreader", Georgia, serif' }}
                      >
                        {activeApp.name}
                      </h2>
                    </div>
                  </div>

                  <p className="mt-4 text-[14.5px] leading-relaxed text-[#1C1B19]/75">
                    {activeApp.tagline}
                  </p>

                  {/* Numbered Steps */}
                  <ol className="mt-7 space-y-5">
                    {activeApp.steps.map((step) => (
                      <li key={step.num} className="flex gap-4">
                        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#1C1B19]/18 bg-[#F4F2ED] text-[11px] font-semibold tabular-nums text-[#E31B1B]">
                          {step.num}
                        </span>
                        <div>
                          <h3 className="text-[14.5px] font-semibold text-[#1C1B19]">
                            {step.title}
                          </h3>
                          <p className="mt-1 text-[13.5px] leading-relaxed text-[#1C1B19]/70">
                            {step.detail}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>

                {/* Gotcha Callout + Folder Paths */}
                <div className="mt-8 space-y-4">
                  <div className="rounded-2xl border border-[#1C1B19]/12 bg-[#1C1B19] px-5 py-4 text-[#F4F2ED]">
                    <span className="text-[11px] font-semibold text-[#E0FF66]">
                      Heads up
                    </span>
                    <p className="mt-1 text-[13px] leading-relaxed text-[#F4F2ED]/82">
                      {activeApp.gotcha}
                    </p>
                  </div>

                  {activeApp.folderPaths && activeApp.folderPaths.length > 0 && (
                    <div className="space-y-2 pt-1">
                      <span className="flex items-center gap-1.5 text-[11.5px] font-medium text-[#1C1B19]/58">
                        <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
                        Optional LUT folder paths
                      </span>
                      {activeApp.folderPaths.map((fp) => {
                        const isCopied = copiedPath === fp.path
                        return (
                          <button
                            key={fp.path}
                            type="button"
                            onClick={() => copyPath(fp.path)}
                            className="group flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-[#D8D5CD] bg-[#F4F2ED] px-3.5 py-2.5 text-left transition-colors hover:border-[#1C1B19]/45"
                            title={`Copy ${fp.os} path`}
                          >
                            <div className="min-w-0">
                              <span className="block text-[10.5px] font-semibold text-[#1C1B19]/50">
                                {fp.os}
                              </span>
                              <span className="block truncate text-[12px] font-medium text-[#1C1B19]/88">
                                {fp.path}
                              </span>
                            </div>
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#D8D5CD] bg-[#EDEAE2] px-2.5 py-1 text-[11px] font-medium text-[#1C1B19]/75 transition-colors group-hover:border-[#1C1B19] group-hover:text-[#1C1B19]">
                              {isCopied ? (
                                <>
                                  <Check className="h-3 w-3 text-[#1C1B19]" aria-hidden="true" />
                                  Copied
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3 w-3" aria-hidden="true" />
                                  Copy
                                </>
                              )}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column: Visual Media Slot (Temp labeled placeholder ready for upload) */}
              <div className="flex flex-col justify-center lg:col-span-6">
                <div className="overflow-hidden rounded-2xl border border-[#D8D5CD] bg-[#F4F2ED] p-3 shadow-[0_20px_50px_-28px_rgba(28,27,25,0.28)]">
                  {activeApp.mediaSrc ? (
                    activeApp.mediaSrc.endsWith('.mp4') ? (
                      <video
                        src={activeApp.mediaSrc}
                        autoPlay
                        muted
                        loop
                        controls
                        playsInline
                        preload="metadata"
                        className="aspect-[16/10] w-full rounded-xl bg-[#141311] object-contain"
                      />
                    ) : (
                      <img
                        src={activeApp.mediaSrc}
                        alt={`${activeApp.name} LUT import walkthrough`}
                        className="aspect-[16/10] w-full rounded-xl object-cover"
                      />
                    )
                  ) : (
                    <div className="relative flex aspect-[16/10] w-full flex-col items-center justify-center rounded-xl border border-dashed border-[#1C1B19]/22 bg-[#EDEAE2]/80 px-6 text-center">
                      {/* Temp registration corners */}
                      <span className="pointer-events-none absolute left-3 top-3 h-3 w-3 border-l border-t border-[#1C1B19]/30" aria-hidden="true" />
                      <span className="pointer-events-none absolute right-3 top-3 h-3 w-3 border-r border-t border-[#1C1B19]/30" aria-hidden="true" />
                      <span className="pointer-events-none absolute bottom-3 left-3 h-3 w-3 border-b border-l border-[#1C1B19]/30" aria-hidden="true" />
                      <span className="pointer-events-none absolute bottom-3 right-3 h-3 w-3 border-b border-r border-[#1C1B19]/30" aria-hidden="true" />

                      <span className="flex h-12 w-12 items-center justify-center rounded-full border border-[#1C1B19]/15 bg-[#F4F2ED] text-[#1C1B19]/75">
                        <ImagePlus className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="mt-4 rounded-full bg-[#1C1B19] px-3 py-1 text-[10.5px] font-semibold text-[#E0FF66]">
                        Placeholder | {activeApp.shortName}
                      </span>
                      <p className="mt-3 max-w-[36ch] text-[13.5px] font-medium text-[#1C1B19]/82">
                        {activeApp.placeholder.caption}
                      </p>
                      <p className="mt-1.5 text-[11.5px] text-[#1C1B19]/55">
                        Drop file at <strong className="font-semibold text-[#1C1B19]/78">{activeApp.placeholder.filePath}</strong>
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#1C1B19]/45">
                        Recommended: {activeApp.placeholder.dimensions}
                      </p>
                    </div>
                  )}
                </div>

                <div className="mt-3 flex items-center justify-between px-1 text-[11.5px] text-[#1C1B19]/52">
                  <span>{activeApp.name} walkthrough</span>
                  <span>16:10 frame</span>
                </div>
              </div>
            </motion.article>
          </AnimatePresence>
        </section>

        {/* ── QUICK FIXES ── */}
        <section className="border-t border-[#D8D5CD] bg-[#EDEAE2]/45">
          <div className="mx-auto max-w-[1200px] px-5 py-20 sm:px-8">
            <div
              onMouseMove={handleHeadingMove}
              onMouseLeave={handleHeadingLeave}
              className="inline-block max-w-[680px] select-none [perspective:900px]"
            >
              <motion.div
                style={
                  prefersReducedMotion
                    ? undefined
                    : {
                        rotateX: smoothTiltX,
                        rotateY: smoothTiltY,
                        x: smoothShiftX,
                        y: smoothShiftY,
                        transformStyle: 'preserve-3d',
                      }
                }
                whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                className="cursor-default"
              >
                <motion.h2
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 26, rotate: -1.2 }}
                  whileInView={{ opacity: 1, y: 0, rotate: 0 }}
                  viewport={{ once: true, amount: 0.5 }}
                  transition={{ duration: 0.65, ease: EASE_CINEMA }}
                  className="font-display text-[clamp(2.2rem,4.5vw,3.4rem)] font-normal uppercase leading-[0.95] tracking-[0.01em]"
                >
                  Something look{' '}
                  <motion.span
                    whileHover={
                      prefersReducedMotion
                        ? undefined
                        : { rotate: -3.5, scale: 1.04, color: '#E31B1B' }
                    }
                    transition={{ type: 'spring', stiffness: 420, damping: 16 }}
                    className="relative inline-block origin-bottom-left"
                  >
                    off?
                    <motion.span
                      aria-hidden="true"
                      initial={prefersReducedMotion ? { scaleX: 1 } : { scaleX: 0 }}
                      whileInView={{ scaleX: 1 }}
                      viewport={{ once: true, amount: 0.5 }}
                      transition={{ duration: 0.55, delay: 0.28, ease: EASE_CINEMA }}
                      className="absolute -bottom-1 left-0 h-[4px] w-full origin-left bg-[#E31B1B]"
                    />
                  </motion.span>
                </motion.h2>
                <motion.p
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.5 }}
                  transition={{ duration: 0.5, delay: 0.16, ease: EASE_CINEMA }}
                  className="mt-3.5 text-[14.5px] text-[#1C1B19]/68"
                >
                  <strong className="font-semibold text-[#1C1B19]">90%</strong> of weird LUT results come down to these three things.
                </motion.p>
              </motion.div>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-3">
              {QUICK_FIXES.map((fix, idx) => (
                <motion.div
                  key={fix.num}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{ duration: 0.5, delay: idx * 0.08, ease: EASE_CINEMA }}
                  className="border-t border-[#1C1B19]/16 pt-5"
                >
                  <span className="text-[11px] font-semibold tabular-nums text-[#E31B1B]">
                    {fix.num}
                  </span>
                  <h3 className="font-condensed mt-2.5 text-[23px] font-semibold uppercase leading-[1.08] tracking-[0.01em] text-[#1C1B19]">
                    {fix.title}
                  </h3>
                  <p className="mt-2.5 text-[14px] leading-relaxed text-[#1C1B19]/70">
                    {fix.body}
                  </p>
                </motion.div>
              ))}
            </div>

            {/* Bottom CTA back to Studio */}
            <div className="mt-16 flex flex-col items-start justify-between gap-6 rounded-3xl border border-[#D8D5CD] bg-[#F4F2ED] p-8 sm:flex-row sm:items-center sm:p-10">
              <div>
                <h2
                  className="text-[clamp(1.8rem,3.4vw,2.6rem)] font-normal leading-[1.04] tracking-[-0.02em]"
                  style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
                >
                  Ready to build your next <em className="italic">look?</em>
                </h2>
                <p className="mt-1.5 text-[14px] text-[#1C1B19]/68">
                  Drop a movie frame and grab a clean <code className="rounded bg-[#1C1B19]/[0.07] px-1.5 py-0.5 text-[12.5px] font-medium">.cube</code> straight in your browser.
                </p>
              </div>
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
            </div>
          </div>
        </section>

        {/* Quiet Footer Strip */}
        <footer className="border-t border-[#D8D5CD] bg-[#F4F2ED]">
          <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-3 px-5 py-6 text-[11.5px] text-[#1C1B19]/52 sm:px-8">
            <span>© 2026 KROM | V1.0</span>
            <span>Local-first | Zero uploads</span>
          </div>
        </footer>
      </main>
    </MotionConfig>
  )
}
