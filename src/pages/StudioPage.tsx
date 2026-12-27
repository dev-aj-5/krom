import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from 'react'
import { Link } from 'react-router-dom'
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'motion/react'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  Download,
  ImagePlus,
  Link2,
  RefreshCw,
  RotateCcw,
  Sliders,
  Sparkles,
  Upload,
  X,
} from 'lucide-react'
import GlareHover from '@/components/effects/GlareHover'
import TiltedCard from '@/components/effects/TiltedCard'
import WakeSlider from '@/components/ui/WakeSlider'
import SquishSwitch from '@/components/ui/SquishSwitch'
import RubberSegment from '@/components/ui/RubberSegment'
import { BeforeAfterWipe } from '@/components/krom/BeforeAfterWipe'
import { DnaCardPreview } from '@/components/krom/DnaCardPreview'
import { KromMark } from '@/components/krom/KromMark'
import { RgbScope } from '@/components/krom/RgbScope'
import { SAMPLE_STILLS } from '@/data/sampleStills'
import { extractDNAFromImageSrc, FILTER_SERIFS, type ExtractedDNA } from '@/lib/kromPalette'
import {
  applyLutToImageData,
  buildLut3D,
  downloadCubeFile,
  loadImageRgba,
  type GradeModel,
  type LoadedImageData,
  type LutGridSize,
} from '@/engine/cubeWriter'
import { fitPortableLook } from '@/engine/portableLook'
import { fitMklTransfer } from '@/engine/mklTransfer'
import { exportDnaCardPng } from '@/engine/dnaExporter'

type EditorMode = null | 'standard' | 'pro'
type InputProfile = 'REC.709' | 'S-LOG3' | 'C-LOG' | 'V-LOG' | 'FLAT'
type LutSize = '17' | '33' | '65'
type ExportScale = '2x' | '4x'
type CardAspect = '5:7' | '4:5' | '9:16'
type ModalReason = null | 'download' | 'preview'

const INPUT_PROFILES: InputProfile[] = ['REC.709', 'S-LOG3', 'C-LOG', 'V-LOG', 'FLAT']

const EASE_CINEMA = [0.22, 1, 0.36, 1] as const

const SAMPLE_BG_TINTS: Record<string, string> = {
  'neon-night': '#00C8D4',
  'track-night': '#FF3D1F',
  'golden-hour': '#F5A623',
  'peeper-eddie': '#84E02B',
}

export function StudioPage() {
  // Navigation state: null = Fork Screen (once refSrc is loaded)
  const [editorMode, setEditorMode] = useState<EditorMode>(null)

  // Inspo / Reference Still (always required first)
  const [refSrc, setRefSrc] = useState<string | null>(null)
  const [refName, setRefName] = useState<string>('')
  const [gradeTitle, setGradeTitle] = useState<string>('UNTITLED GRADE')

  // Footage Frame (optional in Standard, mandatory in Pro)
  const [sourceSrc, setSourceSrc] = useState<string | null>(null)
  const [sourceVideoSrc, setSourceVideoSrc] = useState<string | undefined>(undefined)
  const [sourceName, setSourceName] = useState<string>('')

  // Grade controls
  const [strength, setStrength] = useState<number>(65)
  const [skinGuard, setSkinGuard] = useState<boolean>(true)
  const [inputProfile, setInputProfile] = useState<InputProfile>('REC.709')
  const [lutSize, setLutSize] = useState<LutSize>('33')
  const [exportScale, setExportScale] = useState<ExportScale>('2x')
  const [cardAspect, setCardAspect] = useState<CardAspect>('5:7')
  const [serifIdx, setSerifIdx] = useState<number | null>(null)

  // UI feedback
  const [dna, setDna] = useState<ExtractedDNA | null>(null)
  const [dragActive, setDragActive] = useState<boolean>(false)
  const [hoveredSampleId, setHoveredSampleId] = useState<string | null>(null)
  const [modalReason, setModalReason] = useState<ModalReason>(null)
  const [copiedLink, setCopiedLink] = useState<boolean>(false)
  const [toast, setToast] = useState<string | null>(null)
  const [isExportingDna, setIsExportingDna] = useState<boolean>(false)
  const [isGeneratingCube, setIsGeneratingCube] = useState<boolean>(false)

  // Real Color Engine buffers (Oklab analysis, GPU-composited graded100 preview, RGB Parade scope)
  const [refAnalysis, setRefAnalysis] = useState<LoadedImageData | null>(null)
  const [srcAnalysis, setSrcAnalysis] = useState<LoadedImageData | null>(null)
  const [srcPreviewData, setSrcPreviewData] = useState<ImageData | null>(null)
  const [graded100Data, setGraded100Data] = useState<ImageData | null>(null)

  const prefersReducedMotion = useReducedMotion()
  const refInputRef = useRef<HTMLInputElement>(null)
  const sourceInputRef = useRef<HTMLInputElement>(null)
  const bgVideoRef = useRef<HTMLVideoElement>(null)
  const dragCounterRef = useRef<number>(0)
  const rateRafRef = useRef<number | null>(null)
  const refUrlRef = useRef<string | null>(null)
  const sourceUrlRef = useRef<string | null>(null)
  const toastTimerRef = useRef<number | null>(null)
  const titleInputId = useId()

  // Subtle cursor parallax for the monochrome background loop (State 1 & 2)
  const rawParallaxX = useMotionValue(0)
  const rawParallaxY = useMotionValue(0)
  const parallaxX = useSpring(rawParallaxX, { stiffness: 65, damping: 24, mass: 0.9 })
  const parallaxY = useSpring(rawParallaxY, { stiffness: 65, damping: 24, mass: 0.9 })

  const activeSerif = FILTER_SERIFS[serifIdx ?? 0]
  const proLocked = editorMode === 'pro' && !sourceSrc
  const bgState: 'full' | 'ghost' | 'off' = !refSrc ? 'full' : editorMode === null ? 'ghost' : 'off'
  const hoveredTint = bgState === 'full' && hoveredSampleId ? SAMPLE_BG_TINTS[hoveredSampleId] ?? null : null
  const paletteGradient = useMemo(() => {
    if (!dna) return undefined
    const stops = [dna.dominantColor, ...dna.secondaryPalette.slice(0, 4)]
    return `linear-gradient(90deg, ${stops
      .map((hex, i, arr) => `${hex} ${Math.round((i / Math.max(1, arr.length - 1)) * 100)}%`)
      .join(', ')})`
  }, [dna])

  // Live lightweight DNA extraction ONCE per Inspo Still (never re-runs when dragging Strength!)
  useEffect(() => {
    if (!refSrc) {
      setDna(null)
      return
    }
    let active = true
    extractDNAFromImageSrc(refSrc, 65)
      .then((res) => {
        if (active) setDna(res)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [refSrc])

  // Close DNA Card modal on Escape
  useEffect(() => {
    if (!modalReason) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModalReason(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [modalReason])

  // Background video play/pause by state + smooth slow-mo ramp on drag-over
  useEffect(() => {
    const video = bgVideoRef.current
    if (!video) return

    if (bgState === 'off') {
      video.pause()
      return
    }

    if (prefersReducedMotion) {
      video.pause()
      return
    }

    video.play().catch(() => {})

    const targetRate = dragActive && bgState === 'full' ? 0.35 : 1.0
    if (rateRafRef.current) cancelAnimationFrame(rateRafRef.current)

    const tick = () => {
      const current = video.playbackRate
      const next = current + (targetRate - current) * 0.1
      if (Math.abs(targetRate - next) < 0.01) {
        video.playbackRate = targetRate
        rateRafRef.current = null
        return
      }
      video.playbackRate = next
      rateRafRef.current = requestAnimationFrame(tick)
    }
    rateRafRef.current = requestAnimationFrame(tick)

    return () => {
      if (rateRafRef.current) {
        cancelAnimationFrame(rateRafRef.current)
        rateRafRef.current = null
      }
    }
  }, [bgState, dragActive, prefersReducedMotion])

  // Track subtle cursor parallax while background loop is active
  useEffect(() => {
    if (bgState === 'off' || prefersReducedMotion) {
      rawParallaxX.set(0)
      rawParallaxY.set(0)
      return
    }
    const onPointerMove = (e: PointerEvent) => {
      const nx = e.clientX / window.innerWidth - 0.5
      const ny = e.clientY / window.innerHeight - 0.5
      rawParallaxX.set(nx * -36)
      rawParallaxY.set(ny * -24)
    }
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    return () => window.removeEventListener('pointermove', onPointerMove)
  }, [bgState, prefersReducedMotion, rawParallaxX, rawParallaxY])

  // Clear hover tint whenever leaving State 1
  useEffect(() => {
    if (bgState !== 'full' && hoveredSampleId) setHoveredSampleId(null)
  }, [bgState, hoveredSampleId])

  // Cleanup object URLs & toast timer on unmount
  useEffect(() => {
    return () => {
      if (refUrlRef.current) URL.revokeObjectURL(refUrlRef.current)
      if (sourceUrlRef.current) URL.revokeObjectURL(sourceUrlRef.current)
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
      if (rateRafRef.current) cancelAnimationFrame(rateRafRef.current)
    }
  }, [])

  const showToast = (msg: string) => {
    setToast(msg)
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200)
  }

  const loadInspoSample = (sampleId: string) => {
    const sample = SAMPLE_STILLS.find((s) => s.id === sampleId)
    if (!sample) return
    if (refUrlRef.current) {
      URL.revokeObjectURL(refUrlRef.current)
      refUrlRef.current = null
    }
    setRefSrc(sample.src)
    setRefName(sample.title)
    setGradeTitle(sample.title)
    setStrength(sample.strength)
    showToast(`Inspo loaded: ${sample.title}`)
  }

  const loadFootageSample = (sampleId: string) => {
    const sample = SAMPLE_STILLS.find((s) => s.id === sampleId)
    if (!sample) return
    if (sourceUrlRef.current) {
      URL.revokeObjectURL(sourceUrlRef.current)
      sourceUrlRef.current = null
    }
    setSourceSrc(sample.src)
    setSourceVideoSrc(sample.videoSrc)
    setSourceName(sample.title)
    showToast(`Testing ${refName} on ${sample.title}.`)
  }

  const handleRefFile = (file?: File) => {
    if (!file || !file.type.startsWith('image/')) {
      showToast('Drop a JPG, PNG, or WebP still image.')
      return
    }
    if (refUrlRef.current) URL.revokeObjectURL(refUrlRef.current)
    const url = URL.createObjectURL(file)
    refUrlRef.current = url
    const base = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim().toUpperCase()
    setRefSrc(url)
    setRefName(base || 'CUSTOM INSPO')
    setGradeTitle(base.slice(0, 22) || 'UNTITLED GRADE')
    showToast('Inspo still loaded.')
  }

  const handleSourceFile = (file?: File) => {
    if (!file || !file.type.startsWith('image/')) {
      showToast('Drop a JPG, PNG, or WebP frame from your footage.')
      return
    }
    if (sourceUrlRef.current) URL.revokeObjectURL(sourceUrlRef.current)
    const url = URL.createObjectURL(file)
    sourceUrlRef.current = url
    setSourceSrc(url)
    setSourceVideoSrc(undefined)
    setSourceName(file.name.replace(/\.[^.]+$/, '').toUpperCase())
    showToast('Footage frame loaded. Drag slider to compare.')
  }

  const clearSource = () => {
    if (sourceUrlRef.current) {
      URL.revokeObjectURL(sourceUrlRef.current)
      sourceUrlRef.current = null
    }
    setSourceSrc(null)
    setSourceVideoSrc(undefined)
    setSourceName('')
  }

  const resetControls = () => {
    setStrength(65)
    setSkinGuard(true)
    setInputProfile('REC.709')
    setLutSize('33')
    setExportScale('2x')
    setCardAspect('5:7')
    setSerifIdx(null)
    showToast('Controls reset to defaults.')
  }

  const onDragEnterStage = (e: DragEvent<HTMLElement>) => {
    e.preventDefault()
    dragCounterRef.current += 1
    setDragActive(true)
  }

  const onDragOverStage = (e: DragEvent<HTMLElement>) => {
    e.preventDefault()
  }

  const onDragLeaveStage = () => {
    dragCounterRef.current = Math.max(0, dragCounterRef.current - 1)
    if (dragCounterRef.current === 0) setDragActive(false)
  }

  const onDropStage = (e: DragEvent<HTMLElement>) => {
    e.preventDefault()
    dragCounterRef.current = 0
    setDragActive(false)
    const file = e.dataTransfer.files?.[0]
    if (!refSrc || editorMode === null) handleRefFile(file)
    else handleSourceFile(file)
  }

  // Decode downscaled reference pixels once for Portable Look & MKL analysis (<=256px)
  useEffect(() => {
    if (!refSrc) {
      setRefAnalysis(null)
      return
    }
    let active = true
    loadImageRgba(refSrc, 256)
      .then((res) => {
        if (active) setRefAnalysis(res)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [refSrc])

  // Decode footage pixels once (<=256px for MKL math + <=1440px for sharp lossless LUT preview)
  useEffect(() => {
    if (!sourceSrc) {
      setSrcAnalysis(null)
      setSrcPreviewData(null)
      setGraded100Data(null)
      return
    }
    let active = true
    Promise.all([loadImageRgba(sourceSrc, 256), loadImageRgba(sourceSrc, 1440)])
      .then(([ana, prev]) => {
        if (!active) return
        setSrcAnalysis(ana)
        setSrcPreviewData(new ImageData(new Uint8ClampedArray(prev.rgba), prev.width, prev.height))
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [sourceSrc])

  // Fit real Color Engine model (Mode A: Portable Look | Mode B: Regularized Linear MKL)
  const activeProfile: InputProfile = editorMode === 'pro' ? inputProfile : 'REC.709'
  const gradeModel = useMemo<GradeModel | null>(() => {
    if (!refAnalysis) return null
    if (editorMode === 'pro' && srcAnalysis) {
      return fitMklTransfer(
        srcAnalysis.rgba,
        srcAnalysis.width,
        srcAnalysis.height,
        refAnalysis.rgba,
        refAnalysis.width,
        refAnalysis.height,
        activeProfile,
      )
    }
    return fitPortableLook(refAnalysis.rgba, refAnalysis.width, refAnalysis.height)
  }, [refAnalysis, srcAnalysis, editorMode, activeProfile])

  // Precompute FULL 100%-strength 3D LUT pass ONCE when model/profile/skinGuard/image changes.
  // Dragging Strength then blends at 0ms CPU via GPU opacity — locked 120fps!
  useEffect(() => {
    if (!gradeModel || !srcPreviewData) {
      setGraded100Data(null)
      return
    }

    const frameId = requestAnimationFrame(() => {
      const previewLut = buildLut3D({
        size: 33,
        model: gradeModel,
        inputProfile: activeProfile,
        strength: 100,
        skinGuard,
      })
      setGraded100Data(applyLutToImageData(srcPreviewData, previewLut))
    })

    return () => cancelAnimationFrame(frameId)
  }, [gradeModel, srcPreviewData, activeProfile, skinGuard])

  const testFrameOptions = useMemo(
    () => SAMPLE_STILLS.filter((s) => s.title !== refName).slice(0, 3),
    [refName],
  )

  const handleCubeDownload = () => {
    if (proLocked) {
      showToast('Upload a footage frame to unlock Pro download.')
      return
    }
    if (!gradeModel) {
      showToast('Still analyzing reference frame. Try again in a second.')
      return
    }
    setIsGeneratingCube(true)
    const size = (editorMode === 'pro' ? Number(lutSize) : 33) as LutGridSize
    window.setTimeout(() => {
      try {
        const lut = buildLut3D({
          size,
          model: gradeModel,
          inputProfile: activeProfile,
          strength,
          skinGuard,
        })
        const suffix = editorMode === 'pro' ? '-pro' : '-std'
        const filename = downloadCubeFile(lut, gradeTitle, suffix)
        setModalReason('download')
        showToast(`Downloaded ${filename}`)
      } catch {
        showToast('Could not generate .cube file. Try a smaller grid size.')
      } finally {
        setIsGeneratingCube(false)
      }
    }, 16)
  }

  const handleDnaExport = async () => {
    if (!refSrc || !dna || isExportingDna) return
    setIsExportingDna(true)
    try {
      const requestedScale = (exportScale === '4x' ? 4 : 2) as 2 | 4
      const result = await exportDnaCardPng({
        src: refSrc,
        dna: { ...dna, strength },
        title: gradeTitle,
        inputProfile: activeProfile,
        skinGuard,
        lutSize: editorMode === 'pro' ? Number(lutSize) : 33,
        aspectMode: cardAspect,
        scale: requestedScale,
        serifFont: serifIdx !== null ? FILTER_SERIFS[serifIdx].family : dna.serifFont,
      })
      if (result.usedFallback) {
        showToast(`Saved ${result.filename} (auto-scaled to 2× for device memory).`)
      } else {
        showToast(`Saved ${result.filename} (${result.width}×${result.height}).`)
      }
    } catch {
      showToast('PNG export failed. Check image permissions and try again.')
    } finally {
      setIsExportingDna(false)
    }
  }

  const handleCopyLink = () => {
    navigator.clipboard?.writeText(window.location.origin).catch(() => {})
    setCopiedLink(true)
    showToast('KROM link copied.')
    window.setTimeout(() => setCopiedLink(false), 2000)
  }

  const modalCardWidth =
    cardAspect === '9:16'
      ? 'max-w-[235px] sm:max-w-[260px]'
      : cardAspect === '4:5'
        ? 'max-w-[320px] sm:max-w-[360px]'
        : 'max-w-[310px] sm:max-w-[350px]'

  return (
    <MotionConfig reducedMotion="user">
      <div className="krom-dark-surface relative flex min-h-screen flex-col bg-[#141311] text-[#F4F2ED] lg:h-screen lg:overflow-hidden">
        {/* ── STATE-AWARE STUDIO BACKGROUND VIDEO (Full State 1 | Ghost State 2 | Off State 3) ── */}
        <motion.div
          aria-hidden="true"
          initial={false}
          animate={{
            opacity: bgState === 'full' ? 0.77 : bgState === 'ghost' ? 0.12 : 0,
            filter:
              bgState === 'full'
                ? dragActive
                  ? 'blur(0px) brightness(1.12)'
                  : 'blur(0px) brightness(1)'
                : bgState === 'ghost'
                  ? 'blur(4px) brightness(0.95)'
                  : 'blur(12px) brightness(0.8)',
          }}
          transition={{ duration: 0.75, ease: EASE_CINEMA }}
          className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#141311]"
        >
          <motion.div
            style={{ x: parallaxX, y: parallaxY }}
            animate={{ scale: bgState === 'off' ? 1.12 : dragActive && bgState === 'full' ? 1.09 : 1.06 }}
            transition={{ duration: 0.75, ease: EASE_CINEMA }}
            className="absolute inset-[-4%] h-[108%] w-[108%]"
          >
            <video
              ref={bgVideoRef}
              src="/video/studio-bg.mp4"
              poster="/video/studio-bg-poster.jpg"
              autoPlay={!prefersReducedMotion}
              muted
              loop
              playsInline
              preload="auto"
              className="h-full w-full object-cover"
            />
          </motion.div>

          {/* Hover-to-Color LUT Tint Preview (monochrome rings turn into hovered still's mood) */}
          <div
            className="absolute inset-0 transition-opacity duration-500 ease-out"
            style={{
              opacity: hoveredTint ? 0.88 : 0,
              backgroundColor: hoveredTint ?? 'transparent',
              mixBlendMode: 'color',
            }}
          />
          <div
            className="absolute inset-0 transition-opacity duration-500 ease-out"
            style={{
              opacity: hoveredTint ? 0.24 : 0,
              background: hoveredTint
                ? `radial-gradient(ellipse 72% 62% at 50% 56%, ${hoveredTint} 0%, transparent 72%)`
                : 'none',
              mixBlendMode: 'screen',
            }}
          />
        </motion.div>

        {/* ── HEADER (Exact pixel parity with / KROM capsule; floats over video on State 1) ── */}
        <header
          className={`relative z-20 shrink-0 transition-colors duration-500 ${
            bgState === 'full'
              ? 'border-b border-transparent bg-transparent'
              : 'border-b border-white/10 bg-[#141311]/92 backdrop-blur-md'
          }`}
        >
          <div className="mx-auto flex h-20 max-w-[1440px] items-center justify-between px-5 sm:px-8">
            <div className="flex items-center gap-3">
              <GlareHover
                borderRadius="999px"
                glareColor="#E0FF66"
                glareOpacity={0.34}
                transitionDuration={480}
              >
                <Link
                  to="/"
                  className="group inline-flex min-h-[42px] items-center gap-2.5 rounded-full border border-white/18 bg-black/18 px-4 py-2 text-[#F4F2ED] no-underline shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] backdrop-blur-md transition-all duration-300 hover:border-[#E0FF66]/80 hover:bg-black/38 hover:text-[#E0FF66]"
                  aria-label="Back to KROM home"
                >
                  <KromMark className="h-6 w-6 text-[#F4F2ED] transition-colors duration-300 group-hover:text-[#E0FF66]" />
                  <span className="font-sans text-[14px] font-black tracking-[0.24em]">KROM</span>
                </Link>
              </GlareHover>

              <span className="font-sans hidden text-[11.5px] font-medium tracking-[0.02em] text-[#F4F2ED]/58 sm:inline">
                {editorMode === 'standard'
                  ? 'Standard Editor'
                  : editorMode === 'pro'
                    ? 'Pro Editor'
                    : 'Studio | V1.0'}
              </span>
            </div>

            {/* Center mode breadcrumb switch (only once inside an editor) */}
            <AnimatePresence>
              {refSrc && editorMode && (
                <motion.button
                  type="button"
                  onClick={() => setEditorMode(null)}
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.25, ease: EASE_CINEMA }}
                  className="font-sans hidden cursor-pointer items-center gap-1.5 rounded-full border border-white/14 bg-white/[0.04] px-4 py-2 text-[12px] font-medium text-[#F4F2ED]/82 transition-colors hover:border-[#E0FF66]/70 hover:text-[#E0FF66] sm:inline-flex"
                >
                  <ArrowLeft className="h-3 w-3" aria-hidden="true" />
                  Switch Editor
                </motion.button>
              )}
            </AnimatePresence>

            <div className="flex items-center gap-2">
              <Link
                to="/guide"
                className="font-sans hidden min-h-[38px] items-center gap-1 rounded-full border border-white/14 px-4 py-1.5 text-[12px] font-medium tracking-[0.01em] text-[#F4F2ED]/82 transition-colors hover:border-white/35 hover:text-[#F4F2ED] md:inline-flex"
              >
                How to Load
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <AnimatePresence>
                {refSrc && editorMode && (
                  <motion.button
                    type="button"
                    onClick={resetControls}
                    initial={{ opacity: 0, scale: 0.85 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.85 }}
                    transition={{ duration: 0.25, ease: EASE_CINEMA }}
                    className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/12 text-[#F4F2ED]/70 transition-colors hover:border-[#E31B1B] hover:text-[#E31B1B]"
                    aria-label="Reset controls"
                    title="Reset controls"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  </motion.button>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* Hidden file inputs */}
        <input
          ref={refInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e: ChangeEvent<HTMLInputElement>) => {
            handleRefFile(e.target.files?.[0])
            e.target.value = ''
          }}
        />
        <input
          ref={sourceInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e: ChangeEvent<HTMLInputElement>) => {
            handleSourceFile(e.target.files?.[0])
            e.target.value = ''
          }}
        />

        {/* ── MAIN WORKSPACE ── */}
        <main id="main-content" className="relative z-10 flex min-h-0 flex-1 flex-col lg:flex-row">
          {/* STAGE */}
          <section
            aria-label="Studio workspace"
            onDragEnter={onDragEnterStage}
            onDragOver={onDragOverStage}
            onDragLeave={onDragLeaveStage}
            onDrop={onDropStage}
            className={`no-scrollbar relative flex min-h-[54vh] flex-1 flex-col items-center justify-center overflow-y-auto p-5 transition-colors duration-500 sm:p-8 lg:min-h-0 ${
              bgState === 'off' ? 'bg-[#141311]' : 'bg-transparent'
            }`}
          >
            {/* Drag-over overlay (border glow + slow-mo video underneath) */}
            <AnimatePresence>
              {dragActive && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.22 }}
                  className="pointer-events-none absolute inset-4 z-30 flex items-center justify-center rounded-3xl border-2 border-dashed border-[#E0FF66] bg-[#141311]/45 backdrop-blur-[2px]"
                >
                  <span className="font-sans rounded-full border border-[#E0FF66]/50 bg-[#141311]/80 px-5 py-2 text-[12.5px] font-semibold text-[#E0FF66] backdrop-blur-md">
                    {!refSrc || editorMode === null
                      ? 'Drop inspo still to load'
                      : 'Drop your footage frame'}
                  </span>
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence mode="wait">
              {!refSrc ? (
                /* ═══════════════════════════════════════════════════════
                   STATE 1: EMPTY UPLOAD SCREEN (Smoked Glass + Focus Pull)
                   ═══════════════════════════════════════════════════════ */
                <motion.div
                  key="state-upload"
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.97, filter: 'blur(6px)' }}
                  transition={{ duration: 0.45, ease: EASE_CINEMA }}
                  className="flex w-full max-w-[680px] flex-col items-center"
                >
                  <div className="relative w-full">
                    {/* Subtle static camera viewfinder corner ticks */}
                    <span className="pointer-events-none -left-2 -top-2 absolute h-4 w-4 border-l border-t border-white/30" aria-hidden="true" />
                    <span className="pointer-events-none -right-2 -top-2 absolute h-4 w-4 border-r border-t border-white/30" aria-hidden="true" />
                    <span className="pointer-events-none -bottom-2 -left-2 absolute h-4 w-4 border-b border-l border-white/30" aria-hidden="true" />
                    <span className="pointer-events-none -bottom-2 -right-2 absolute h-4 w-4 border-b border-r border-white/30" aria-hidden="true" />

                    <button
                      type="button"
                      onClick={() => refInputRef.current?.click()}
                      className={`group flex w-full cursor-pointer flex-col items-center justify-center rounded-3xl border border-dashed px-8 py-20 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_24px_80px_rgba(0,0,0,0.45)] backdrop-blur-xl transition-all duration-300 ${
                        dragActive
                          ? 'scale-[1.01] border-[#E0FF66] bg-[#141311]/48'
                          : 'border-white/22 bg-[#141311]/58 hover:border-[#E0FF66]/80 hover:bg-[#141311]/66'
                      }`}
                    >
                      <span
                        className={`flex h-14 w-14 items-center justify-center rounded-full border backdrop-blur-md transition-all duration-300 ${
                          dragActive
                            ? 'scale-110 border-[#E0FF66] bg-[#E0FF66]/15 text-[#E0FF66]'
                            : 'border-white/20 bg-white/[0.06] text-[#F4F2ED] group-hover:scale-105 group-hover:border-[#E0FF66] group-hover:text-[#E0FF66]'
                        }`}
                      >
                        <Upload className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <motion.h1
                        initial={prefersReducedMotion ? false : { opacity: 0, filter: 'blur(12px)', scale: 1.03 }}
                        animate={{ opacity: 1, filter: 'blur(0px)', scale: 1 }}
                        transition={{ duration: 0.9, ease: EASE_CINEMA }}
                        className="mt-6 text-[clamp(2.2rem,4.6vw,3.3rem)] font-normal leading-[1] tracking-[-0.02em] text-[#F4F2ED] drop-shadow-[0_2px_18px_rgba(0,0,0,0.45)]"
                        style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
                      >
                        Drop the look you want to <em className="italic">steal.</em>
                      </motion.h1>
                      <p className="mt-3 max-w-[42ch] text-[14px] text-[#F4F2ED]/72">
                        Upload any movie frame or reference photo. Next, pick how you want to build your LUT.
                      </p>
                    </button>
                  </div>

                  <div className="mt-8 w-full">
                    <p className="font-sans mb-3 text-center text-[12px] font-medium text-[#F4F2ED]/72 drop-shadow-[0_1px_8px_rgba(0,0,0,0.65)]">
                      Or start with a sample still
                    </p>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {SAMPLE_STILLS.map((still) => (
                        <button
                          key={still.id}
                          type="button"
                          onClick={() => loadInspoSample(still.id)}
                          onMouseEnter={() => setHoveredSampleId(still.id)}
                          onMouseLeave={() => setHoveredSampleId((cur) => (cur === still.id ? null : cur))}
                          onFocus={() => setHoveredSampleId(still.id)}
                          onBlur={() => setHoveredSampleId((cur) => (cur === still.id ? null : cur))}
                          className="group flex cursor-pointer flex-col overflow-hidden rounded-xl border border-white/15 bg-[#141311]/72 text-left backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-[#E0FF66]/75 hover:bg-[#141311]/86"
                        >
                          <div className="aspect-[16/10] w-full overflow-hidden">
                            <img
                              src={still.src}
                              alt={still.alt}
                              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                          </div>
                          <span className="font-sans truncate px-2.5 py-2 text-[11px] font-medium tracking-[0.02em] text-[#F4F2ED]/88 group-hover:text-[#E0FF66]">
                            {still.title}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </motion.div>
              ) : editorMode === null ? (
                /* ═══════════════════════════════════════════════════════
                   STATE 2: THE FORK — STANDARD vs. PRO LUT EDITOR
                   ═══════════════════════════════════════════════════════ */
                <motion.div
                  key="state-fork"
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.4, ease: EASE_CINEMA }}
                  className="flex w-full max-w-[880px] flex-col gap-6"
                >
                  {/* Locked Inspo Banner */}
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/12 bg-[#1C1B19]/82 p-3.5 backdrop-blur-xl">
                    <div className="flex items-center gap-3.5">
                      <img
                        src={refSrc}
                        alt={refName}
                        className="h-12 w-20 rounded-lg object-cover ring-1 ring-white/10"
                      />
                      <div>
                        <span className="font-sans block text-[11px] font-medium tracking-[0.01em] text-[#E0FF66]">
                          Inspo selected
                        </span>
                        <span className="font-condensed text-[19px] font-semibold uppercase tracking-[0.02em] text-[#F4F2ED]">
                          {refName}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      {paletteGradient && (
                        <div
                          className="hidden h-6 w-28 overflow-hidden rounded-full ring-1 ring-white/12 sm:block"
                          aria-label="Extracted inspo color palette"
                        >
                          <div
                            className="h-full w-full scale-110"
                            style={{
                              background: paletteGradient,
                              filter: 'blur(0.6px)',
                            }}
                          />
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => refInputRef.current?.click()}
                        className="font-sans cursor-pointer rounded-full border border-white/16 px-3.5 py-1.5 text-[11.5px] font-medium text-[#F4F2ED]/85 transition-colors hover:border-white/40 hover:text-[#F4F2ED]"
                      >
                        Change inspo
                      </button>
                    </div>
                  </div>

                  {/* Two Clean Doors */}
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    {/* LEFT: Standard LUT Editor */}
                    <button
                      type="button"
                      onClick={() => setEditorMode('standard')}
                      className="group flex cursor-pointer flex-col justify-between rounded-3xl border border-white/12 bg-[#1C1B19]/78 p-8 text-left backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:border-[#F4F2ED]/45 hover:bg-[#1C1B19]/92"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/12 bg-white/[0.04] text-[#F4F2ED] transition-colors group-hover:border-[#E0FF66]/60 group-hover:text-[#E0FF66]">
                            <Sliders className="h-5 w-5" aria-hidden="true" />
                          </span>
                          <span className="font-sans rounded-full border border-white/14 px-3 py-1 text-[11px] font-medium text-[#F4F2ED]/68">
                            Footage optional
                          </span>
                        </div>

                        <h2
                          className="mt-7 text-[34px] font-normal leading-[1.02] tracking-[-0.015em] text-[#F4F2ED]"
                          style={{ fontFamily: '"Instrument Serif", Georgia, serif' }}
                        >
                          Standard LUT Editor
                        </h2>
                        <p className="mt-3 text-[14.5px] leading-relaxed text-[#F4F2ED]/65">
                          Creates a general-purpose LUT that works cleanly on most clips. Preview on your own footage anytime, or tweak strength straight away and download.
                        </p>
                      </div>

                      <div className="mt-8 flex items-center justify-between border-t border-white/10 pt-5">
                        <span className="font-sans text-[12px] font-medium text-[#F4F2ED]/52">
                          Reusable | Simple
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#F4F2ED] transition-colors group-hover:text-[#E0FF66]">
                          Open Editor
                          <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
                        </span>
                      </div>
                    </button>

                    {/* RIGHT: Pro LUT Editor */}
                    <button
                      type="button"
                      onClick={() => setEditorMode('pro')}
                      className="group flex cursor-pointer flex-col justify-between rounded-3xl border border-[#E0FF66]/25 bg-[#1C1B19]/84 p-8 text-left shadow-[inset_0_1px_0_rgba(224,255,102,0.12)] backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:border-[#E0FF66]/80 hover:bg-[#1C1B19]/95"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#E0FF66]/35 bg-[#E0FF66]/10 text-[#E0FF66]">
                            <Sparkles className="h-5 w-5" aria-hidden="true" />
                          </span>
                          <span className="font-sans rounded-full bg-[#E0FF66] px-3 py-1 text-[11px] font-semibold text-[#1C1B19]">
                            Footage required
                          </span>
                        </div>

                        <h2
                          className="mt-7 text-[34px] font-normal leading-[1.02] tracking-[-0.015em] text-[#F4F2ED]"
                          style={{ fontFamily: '"Instrument Serif", Georgia, serif' }}
                        >
                          Pro LUT Editor
                        </h2>
                        <p className="mt-3 text-[14.5px] leading-relaxed text-[#F4F2ED]/65">
                          Builds a detailed LUT tuned specifically to your clip's lighting and color balance. Upload one frame from your footage and unlock full controls.
                        </p>
                      </div>

                      <div className="mt-8 flex items-center justify-between border-t border-white/10 pt-5">
                        <span className="font-sans text-[12px] font-medium text-[#E0FF66]/82">
                          Clip-adapted | Full controls
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#E0FF66]">
                          Open Editor
                          <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
                        </span>
                      </div>
                    </button>
                  </div>
                </motion.div>
              ) : editorMode === 'standard' ? (
                /* ═══════════════════════════════════════════════════════
                   STATE 3A: STANDARD LUT EDITOR (Simple, Footage Optional)
                   ═══════════════════════════════════════════════════════ */
                <motion.div
                  key="state-standard"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.35, ease: EASE_CINEMA }}
                  className="flex w-full max-w-[920px] flex-col gap-4"
                >
                  {sourceSrc ? (
                    <>
                      <div className="font-sans flex flex-wrap items-center justify-between gap-2 text-[11.5px] font-medium text-[#F4F2ED]/68">
                        <span className="flex items-center gap-2">
                          <span
                            className="inline-block h-2.5 w-2.5 rounded-full ring-1 ring-white/20"
                            style={{ backgroundColor: dna?.dominantColor ?? '#E0FF66' }}
                            aria-hidden="true"
                          />
                          <span>
                            {refName} → {sourceName}
                          </span>
                        </span>
                        <span className="tabular-nums">Preview | {strength}%</span>
                      </div>

                      <BeforeAfterWipe
                        src={sourceSrc}
                        afterImageData={graded100Data}
                        afterOpacity={strength / 100}
                        videoSrc={sourceVideoSrc}
                        alt={`${sourceName} graded with ${refName}`}
                        aspectClassName="aspect-[16/10]"
                        initialPosition={48}
                        beforeLabel="Original"
                        afterLabel={`+ ${refName}`}
                        beforeFilter="none"
                      />

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => refInputRef.current?.click()}
                          className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-1.5 text-[11.5px] font-medium text-[#F4F2ED]/85 transition-colors hover:border-white/40 hover:text-[#F4F2ED]"
                        >
                          <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                          Swap inspo
                        </button>
                        <button
                          type="button"
                          onClick={() => sourceInputRef.current?.click()}
                          className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full border border-[#E0FF66]/55 bg-[#E0FF66]/10 px-3.5 py-1.5 text-[11.5px] font-medium text-[#E0FF66] transition-colors hover:bg-[#E0FF66]/18"
                        >
                          <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                          Swap preview clip
                        </button>
                        <button
                          type="button"
                          onClick={clearSource}
                          className="inline-flex min-h-[38px] cursor-pointer items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-medium text-[#F4F2ED]/50 transition-colors hover:text-[#E31B1B]"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                          Remove clip
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      {/* Clean Inspo Frame (no fake washed-out slider!) */}
                      <div className="relative overflow-hidden rounded-2xl bg-[#1C1B19] ring-1 ring-white/10">
                        <div className="aspect-[16/10] w-full overflow-hidden">
                          <img
                            src={refSrc}
                            alt={refName}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="font-sans absolute left-4 top-4 rounded-full bg-[#1C1B19]/75 px-3 py-1 text-[11px] font-semibold text-[#E0FF66] backdrop-blur-md">
                          Inspo | {refName}
                        </div>
                        <button
                          type="button"
                          onClick={() => refInputRef.current?.click()}
                          className="font-sans absolute right-4 top-4 cursor-pointer rounded-full border border-white/20 bg-[#1C1B19]/75 px-3 py-1 text-[11px] font-medium text-[#F4F2ED] backdrop-blur-md transition-colors hover:border-[#E0FF66] hover:text-[#E0FF66]"
                        >
                          Swap inspo
                        </button>
                      </div>

                      {/* Optional Preview Slot */}
                      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-dashed border-white/16 bg-[#1C1B19]/60 p-4 sm:flex-row sm:items-center sm:p-5">
                        <div>
                          <span className="block text-[14px] font-medium text-[#F4F2ED]">
                            Want to preview this on your own clip?
                          </span>
                          <span className="mt-0.5 block text-[12.5px] text-[#F4F2ED]/55">
                            Optional. Upload one frame, or just tweak strength and download straight away.
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => sourceInputRef.current?.click()}
                          className="inline-flex min-h-[42px] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full border border-white/18 bg-white/[0.05] px-4 py-2 text-[11.5px] font-semibold text-[#F4F2ED] transition-colors hover:border-[#E0FF66] hover:text-[#E0FF66]"
                        >
                          <ImagePlus className="h-4 w-4" aria-hidden="true" />
                          Upload clip frame
                        </button>
                      </div>
                    </>
                  )}
                </motion.div>
              ) : (
                /* ═══════════════════════════════════════════════════════
                   STATE 3B: PRO LUT EDITOR (Ref top-left, Footage Mandatory)
                   ═══════════════════════════════════════════════════════ */
                <motion.div
                  key="state-pro"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.35, ease: EASE_CINEMA }}
                  className="flex w-full max-w-[940px] flex-col gap-4"
                >
                  {/* Top Strip: Locked Small Inspo Thumbnail in Top-Left (NO slider over it) */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 rounded-2xl border border-white/12 bg-[#1C1B19] p-2 pr-4">
                      <img
                        src={refSrc}
                        alt={refName}
                        className="h-12 w-20 rounded-xl object-cover ring-1 ring-white/10"
                      />
                      <div>
                        <span className="font-sans block text-[10.5px] font-medium text-[#F4F2ED]/52">
                          Reference
                        </span>
                        <span className="font-condensed block text-[16px] font-semibold uppercase leading-tight text-[#F4F2ED]">
                          {refName}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => refInputRef.current?.click()}
                        className="font-sans ml-1 cursor-pointer rounded-full border border-white/14 px-2.5 py-1 text-[11px] font-medium text-[#F4F2ED]/78 transition-colors hover:border-[#E0FF66] hover:text-[#E0FF66]"
                      >
                        Swap
                      </button>
                    </div>

                    {sourceSrc && (
                      <div className="font-sans tabular-nums text-[11.5px] font-medium text-[#F4F2ED]/65">
                        Matching | {inputProfile} | {lutSize}³ | {strength}%
                      </div>
                    )}
                  </div>

                  {/* Main Pro Stage */}
                  {!sourceSrc ? (
                    <div className="flex flex-col items-center rounded-3xl border border-dashed border-[#E0FF66]/35 bg-[#1C1B19]/65 px-6 py-16 text-center sm:px-10">
                      <span className="font-sans mb-4 rounded-full bg-[#E0FF66] px-3.5 py-1 text-[11.5px] font-semibold text-[#1C1B19]">
                        Required for Pro Match
                      </span>
                      <h2
                        className="max-w-[20ch] text-[clamp(2rem,4vw,2.8rem)] font-normal leading-[1.04] tracking-[-0.02em] text-[#F4F2ED]"
                        style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
                      >
                        Upload a frame from your <em className="italic">footage.</em>
                      </h2>
                      <p className="mt-3 max-w-[44ch] text-[14px] leading-relaxed text-[#F4F2ED]/62">
                        The Pro engine adapts the LUT directly to your clip's exposure and color balance, then unlocks the full before/after slider and controls.
                      </p>

                      <div className="mt-7">
                        <GlareHover
                          borderRadius="999px"
                          glareColor="#1C1B19"
                          glareOpacity={0.18}
                          transitionDuration={480}
                        >
                          <button
                            type="button"
                            onClick={() => sourceInputRef.current?.click()}
                            className="inline-flex min-h-[48px] cursor-pointer items-center gap-2 rounded-full bg-[#E0FF66] px-7 py-3 text-[12px] font-bold uppercase tracking-[0.1em] text-[#1C1B19] transition-colors hover:bg-[#F4F2ED]"
                          >
                            <ImagePlus className="h-4 w-4" aria-hidden="true" />
                            Upload footage frame
                          </button>
                        </GlareHover>
                      </div>

                      <div className="mt-9 w-full max-w-[500px]">
                        <p className="font-sans mb-3 text-[12px] font-medium text-[#F4F2ED]/58">
                          Or test on a sample clip
                        </p>
                        <div className="grid grid-cols-3 gap-2.5">
                          {testFrameOptions.map((shot) => (
                            <button
                              key={shot.id}
                              type="button"
                              onClick={() => loadFootageSample(shot.id)}
                              className="group flex cursor-pointer flex-col overflow-hidden rounded-xl border border-white/10 bg-[#141311] text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[#E0FF66]/70"
                            >
                              <div className="aspect-[16/10] w-full overflow-hidden">
                                <img
                                  src={shot.src}
                                  alt={shot.alt}
                                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                />
                              </div>
                              <span className="font-sans truncate px-2.5 py-1.5 text-[11px] font-medium tracking-[0.02em] text-[#F4F2ED]/82 group-hover:text-[#E0FF66]">
                                {shot.title}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <>
                      <BeforeAfterWipe
                        src={sourceSrc}
                        afterImageData={graded100Data}
                        afterOpacity={strength / 100}
                        videoSrc={sourceVideoSrc}
                        alt={`${sourceName} matched to ${refName}`}
                        aspectClassName="aspect-[16/10]"
                        initialPosition={48}
                        beforeLabel="Original footage"
                        afterLabel={`Pro | + ${refName}`}
                        beforeFilter="none"
                      />

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => sourceInputRef.current?.click()}
                          className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full border border-[#E0FF66]/55 bg-[#E0FF66]/10 px-3.5 py-1.5 text-[11.5px] font-medium text-[#E0FF66] transition-colors hover:bg-[#E0FF66]/18"
                        >
                          <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                          Swap footage
                        </button>
                        <button
                          type="button"
                          onClick={clearSource}
                          className="inline-flex min-h-[38px] cursor-pointer items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-medium text-[#F4F2ED]/50 transition-colors hover:text-[#E31B1B]"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                          Clear footage
                        </button>
                      </div>
                    </>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </section>

          {/* RIGHT CONTROL RAIL (Appears cleanly ONLY inside Standard or Pro Editor) */}
          <AnimatePresence>
            {refSrc && editorMode && (
              <motion.aside
                aria-label="Grade controls"
                initial={{ opacity: 0, x: 32 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 32 }}
                transition={{ duration: 0.38, ease: EASE_CINEMA }}
                className="no-scrollbar flex w-full shrink-0 flex-col justify-between border-t border-white/10 bg-[#1C1B19] lg:w-[360px] lg:overflow-y-auto lg:border-l lg:border-t-0"
              >
                <div className="space-y-6 p-5 sm:p-6">
                  {/* Editor Mode Header */}
                  <div className="flex items-center justify-between border-b border-white/10 pb-4">
                    <span className="font-sans text-[12.5px] font-medium text-[#F4F2ED]/60">
                      Mode
                    </span>
                    <span
                      className={`font-sans inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold ${
                        editorMode === 'pro'
                          ? 'bg-[#E0FF66] text-[#1C1B19]'
                          : 'border border-white/15 bg-white/[0.04] text-[#F4F2ED]'
                      }`}
                    >
                      {editorMode === 'pro' && <Sparkles className="h-3 w-3" aria-hidden="true" />}
                      {editorMode === 'pro' ? 'Pro Editor' : 'Standard'}
                    </span>
                  </div>

                  {/* Strength (Both Editors) */}
                  <div>
                    <div className="mb-2.5 flex items-baseline justify-between">
                      <span className="text-[13px] font-medium text-[#F4F2ED]/90">Strength</span>
                      <span className="font-sans tabular-nums text-[18px] font-semibold text-[#E0FF66]">
                        {strength}%
                      </span>
                    </div>
                    <WakeSlider
                      value={strength}
                      onChange={setStrength}
                      min={0}
                      max={100}
                      step={1}
                      bars={34}
                      height={42}
                      restHeight={10}
                      gap={3}
                      fillColor="#E0FF66"
                      trackColor="#2D2B27"
                      crestColor="#F4F2ED"
                      ariaLabel="LUT strength percentage"
                      className="w-full"
                    />
                  </div>

                  {/* Skin Guard (Both Editors) */}
                  <div className="flex items-center justify-between gap-4 border-t border-white/10 pt-5">
                    <div>
                      <span className="block text-[13px] font-medium text-[#F4F2ED]/90">
                        Skin Guard
                      </span>
                      <span className="mt-0.5 block text-[11.5px] text-[#F4F2ED]/50">
                        Keeps faces natural under heavy grades.
                      </span>
                    </div>
                    <SquishSwitch
                      checked={skinGuard}
                      onChange={setSkinGuard}
                      width={60}
                      height={32}
                      trackColor="#2D2B27"
                      trackOnColor="#E0FF66"
                      thumbColor="#F4F2ED"
                      thumbOnColor="#1C1B19"
                      ariaLabel="Toggle Skin Guard protection"
                    />
                  </div>

                  {/* PRO-ONLY TOOLS (Visible together right away in Pro Editor) */}
                  {editorMode === 'pro' && (
                    <div className="space-y-5 border-t border-white/10 pt-5">
                      <div>
                        <span className="font-sans mb-2 block text-[12px] font-medium text-[#F4F2ED]/68">
                          Input Profile
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {INPUT_PROFILES.map((prof) => {
                            const active = prof === inputProfile
                            return (
                              <button
                                key={prof}
                                type="button"
                                onClick={() => setInputProfile(prof)}
                                className={`font-sans cursor-pointer rounded-full px-3 py-1.5 text-[11px] font-medium transition-colors ${
                                  active
                                    ? 'bg-[#E0FF66] font-semibold text-[#1C1B19]'
                                    : 'border border-white/12 bg-[#141311] text-[#F4F2ED]/75 hover:border-white/35 hover:text-[#F4F2ED]'
                                }`}
                              >
                                {prof}
                              </button>
                            )
                          })}
                        </div>
                      </div>

                      <div>
                        <span className="font-sans mb-2 block text-[12px] font-medium text-[#F4F2ED]/68">
                          LUT Grid Size
                        </span>
                        <RubberSegment
                          items={[
                            { value: '17', label: '17³' },
                            { value: '33', label: '33³' },
                            { value: '65', label: '65³' },
                          ]}
                          value={lutSize}
                          onChange={(v) => setLutSize(v as LutSize)}
                          trackColor="#141311"
                          thumbColor="#E0FF66"
                          textColor="rgba(244,242,237,0.72)"
                          activeTextColor="#1C1B19"
                          size="sm"
                          radius={999}
                          aria-label="LUT grid resolution"
                          className="font-sans tabular-nums w-full border border-white/10 text-[11.5px] font-semibold"
                        />
                      </div>

                      <div>
                        <span className="font-sans mb-2 block text-[12px] font-medium text-[#F4F2ED]/68">
                          DNA Export Scale
                        </span>
                        <RubberSegment
                          items={[
                            { value: '2x', label: '2× PNG' },
                            { value: '4x', label: '4× PNG' },
                          ]}
                          value={exportScale}
                          onChange={(v) => setExportScale(v as ExportScale)}
                          trackColor="#141311"
                          thumbColor="#E0FF66"
                          textColor="rgba(244,242,237,0.72)"
                          activeTextColor="#1C1B19"
                          size="sm"
                          radius={999}
                          aria-label="DNA card export scale"
                          className="font-sans tabular-nums w-full border border-white/10 text-[11.5px] font-semibold"
                        />
                      </div>

                      {sourceSrc && (
                        <RgbScope
                          originalData={srcPreviewData}
                          gradedData={graded100Data}
                          blend={strength / 100}
                        />
                      )}

                      {dna && (
                        <div className="rounded-xl border border-white/10 bg-[#141311] p-3.5">
                          <div className="font-sans tabular-nums flex items-center justify-between text-[11.5px]">
                            <span className="text-[#F4F2ED]/55">Grade ID</span>
                            <span className="font-semibold text-[#F4F2ED]">{dna.gradeId}</span>
                          </div>
                          <div className="font-sans tabular-nums mt-2 flex items-center justify-between text-[11.5px]">
                            <span className="text-[#F4F2ED]/55">Luma Avg</span>
                            <span className="font-semibold text-[#F4F2ED]">{dna.lumaAvg}%</span>
                          </div>
                          <div className="font-sans mt-2 flex items-center justify-between text-[11.5px]">
                            <span className="text-[#F4F2ED]/55">Mood</span>
                            <span className="font-semibold text-[#F4F2ED]/88">
                              {dna.tonalDNA.shadows} | {dna.tonalDNA.highlights}
                            </span>
                          </div>
                          {paletteGradient && (
                            <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full">
                              <div
                                className="h-full w-full scale-110"
                                style={{
                                  background: paletteGradient,
                                  filter: 'blur(0.5px)',
                                }}
                              />
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Actions (Both Editors) */}
                  <div className="space-y-2.5 border-t border-white/10 pt-5">
                    <GlareHover
                      borderRadius="999px"
                      glareColor="#1C1B19"
                      glareOpacity={0.18}
                      transitionDuration={480}
                      className="w-full"
                    >
                      <button
                        type="button"
                        onClick={handleCubeDownload}
                        aria-disabled={proLocked}
                        className={`inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-[12.5px] font-bold uppercase tracking-[0.1em] transition-colors ${
                          proLocked
                            ? 'cursor-not-allowed bg-[#2D2B27] text-[#F4F2ED]/40'
                            : 'cursor-pointer bg-[#E0FF66] text-[#1C1B19] hover:bg-[#F4F2ED]'
                        }`}
                      >
                        <Download className="h-4 w-4" aria-hidden="true" />
                        {isGeneratingCube ? 'Generating .cube…' : 'Download .cube'}
                      </button>
                    </GlareHover>

                    {proLocked && (
                      <p className="text-center text-[11px] text-[#F4F2ED]/48">
                        Upload a footage frame to unlock Pro download.
                      </p>
                    )}

                    <GlareHover
                      borderRadius="999px"
                      glareColor="#E0FF66"
                      glareOpacity={0.28}
                      transitionDuration={480}
                      className="w-full"
                    >
                      <button
                        type="button"
                        onClick={() => setModalReason('preview')}
                        className="inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-white/18 bg-black/25 px-5 py-2.5 text-[12px] font-semibold uppercase tracking-[0.1em] text-[#F4F2ED] transition-colors hover:border-[#E0FF66]/80 hover:text-[#E0FF66]"
                      >
                        View / Export DNA Card
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </GlareHover>

                    <Link
                      to="/guide"
                      className="block pt-1 text-center text-[11.5px] text-[#F4F2ED]/50 transition-colors hover:text-[#F4F2ED]"
                    >
                      First time loading a LUT? See guide →
                    </Link>
                  </div>
                </div>

                <div className="font-sans border-t border-white/10 px-6 py-3.5 text-[11px] font-medium text-[#F4F2ED]/48">
                  100% browser-side | Zero uploads
                </div>
              </motion.aside>
            )}
          </AnimatePresence>
        </main>

        {/* ════════════════════════════════════════════════════════════════
            POST-DOWNLOAD / PREVIEW DNA CARD POPUP MODAL (THE VIRAL MOMENT)
           ════════════════════════════════════════════════════════════════ */}
        <AnimatePresence>
          {modalReason && refSrc && (
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="KROM Color DNA Card"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              onClick={() => setModalReason(null)}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/78 p-4 backdrop-blur-lg sm:p-6"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.92, y: 24 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.94, y: 16 }}
                transition={{ duration: 0.38, ease: EASE_CINEMA }}
                onClick={(e) => e.stopPropagation()}
                className="no-scrollbar relative flex max-h-[94vh] w-full max-w-[920px] flex-col items-center gap-6 overflow-y-auto rounded-3xl border border-white/12 bg-[#181715]/96 p-6 shadow-2xl md:flex-row md:items-center md:justify-center md:gap-10 md:p-10"
              >
                <button
                  type="button"
                  onClick={() => setModalReason(null)}
                  aria-label="Close DNA Card modal"
                  className="absolute right-4 top-4 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-[#F4F2ED]/75 transition-colors hover:border-[#F4F2ED] hover:text-[#F4F2ED]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>

                {/* Hovering Animated DNA Card */}
                <motion.div
                  animate={{ y: [0, -7, 0] }}
                  transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
                  className={`w-full shrink-0 ${modalCardWidth}`}
                >
                  <TiltedCard
                    containerWidth="100%"
                    containerHeight="auto"
                    imageWidth="100%"
                    imageHeight="100%"
                    scaleOnHover={1.03}
                    rotateAmplitude={7}
                    glare={0.2}
                    shadow={0.55}
                    radius={0}
                    showTooltip={false}
                    intro={false}
                    className={
                      cardAspect === '9:16'
                        ? 'aspect-[9/16]'
                        : cardAspect === '4:5'
                          ? 'aspect-[4/5]'
                          : 'aspect-[1414/2000]'
                    }
                  >
                    <DnaCardPreview
                      src={refSrc}
                      title={gradeTitle}
                      strength={strength}
                      inputProfile={editorMode === 'pro' ? inputProfile : 'REC.709'}
                      skinGuard={skinGuard}
                      lutSize={editorMode === 'pro' ? Number(lutSize) : 33}
                      aspectMode={cardAspect}
                      overrideSerifIndex={serifIdx}
                      serifList={FILTER_SERIFS}
                    />
                  </TiltedCard>
                </motion.div>

                {/* Message + Edit & Share Controls */}
                <div className="flex w-full max-w-[360px] flex-col items-start text-left">
                  <span className="font-sans rounded-full bg-[#E0FF66] px-3 py-1 text-[11px] font-semibold text-[#1C1B19]">
                    {modalReason === 'download' ? 'LUT ready' : 'Color DNA Card'}
                  </span>

                  <h2
                    className="mt-4 text-[clamp(2rem,3.6vw,2.8rem)] font-normal leading-[1] tracking-[-0.02em] text-[#F4F2ED]"
                    style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
                  >
                    {modalReason === 'download' ? (
                      <>
                        Yours now. Thanks for using <em className="italic">KROM.</em>
                      </>
                    ) : (
                      <>
                        Your frame's <em className="italic">Color DNA.</em>
                      </>
                    )}
                  </h2>

                  <p className="mt-3 text-balance text-[14px] leading-relaxed text-[#F4F2ED]/65">
                    {modalReason === 'download'
                      ? 'Share this card so people stop asking how you graded it.'
                      : 'Customize the title, serif, and format before exporting.'}
                  </p>

                  {/* Title / Serif / Aspect quick controls */}
                  <div className="mt-6 w-full space-y-3 border-t border-white/10 pt-5">
                    <div>
                      <label
                        htmlFor={titleInputId}
                        className="font-sans mb-1.5 block text-[11.5px] font-medium text-[#F4F2ED]/62"
                      >
                        Card title
                      </label>
                      <div className="flex gap-2">
                        <input
                          id={titleInputId}
                          type="text"
                          maxLength={24}
                          value={gradeTitle}
                          onChange={(e) => setGradeTitle(e.target.value.toUpperCase())}
                          className="font-sans w-full rounded-xl border border-white/12 bg-[#141311] px-3 py-2 text-[12px] font-medium tracking-[0.02em] text-[#F4F2ED] focus:border-[#E0FF66]"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setSerifIdx((prev) =>
                              prev === null ? 0 : (prev + 1) % FILTER_SERIFS.length,
                            )
                          }
                          className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-white/12 bg-[#141311] px-3 py-2 text-[11px] font-medium text-[#F4F2ED]/82 transition-colors hover:border-[#E0FF66]/60 hover:text-[#E0FF66]"
                          title={`Active serif: ${activeSerif.name}`}
                        >
                          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                          Serif
                        </button>
                      </div>
                    </div>

                    <div>
                      <span className="font-sans mb-1.5 block text-[11.5px] font-medium text-[#F4F2ED]/62">
                        Format
                      </span>
                      <RubberSegment
                        items={[
                          { value: '5:7', label: '5:7' },
                          { value: '4:5', label: '4:5' },
                          { value: '9:16', label: '9:16' },
                        ]}
                        value={cardAspect}
                        onChange={(v) => setCardAspect(v as CardAspect)}
                        trackColor="#141311"
                        thumbColor="#E0FF66"
                        textColor="rgba(244,242,237,0.72)"
                        activeTextColor="#1C1B19"
                        size="sm"
                        radius={999}
                        aria-label="DNA Card format"
                        className="font-sans tabular-nums w-full border border-white/10 text-[11.5px] font-semibold"
                      />
                    </div>
                  </div>

                  {/* Export & Share CTAs */}
                  <div className="mt-6 flex w-full flex-col gap-2.5">
                    <GlareHover
                      borderRadius="999px"
                      glareColor="#1C1B19"
                      glareOpacity={0.18}
                      transitionDuration={480}
                      className="w-full"
                    >
                      <button
                        type="button"
                        onClick={handleDnaExport}
                        disabled={isExportingDna}
                        className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#E0FF66] px-5 py-3 text-[12px] font-bold uppercase tracking-[0.1em] text-[#1C1B19] transition-colors hover:bg-[#F4F2ED] disabled:cursor-wait disabled:opacity-70"
                      >
                        <Download className="h-4 w-4" aria-hidden="true" />
                        {isExportingDna ? 'Rendering PNG…' : `Export DNA Card (${exportScale})`}
                      </button>
                    </GlareHover>

                    <button
                      type="button"
                      onClick={handleCopyLink}
                      className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-white/18 bg-white/[0.04] px-5 py-2.5 text-[11.5px] font-semibold uppercase tracking-[0.1em] text-[#F4F2ED] transition-colors hover:border-[#E0FF66]/70 hover:text-[#E0FF66]"
                    >
                      {copiedLink ? (
                        <>
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          Link Copied
                        </>
                      ) : (
                        <>
                          <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Share KROM
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Discreet Toast Notification */}
        <AnimatePresence>
          {toast && (
            <motion.div
              role="status"
              aria-live="polite"
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.96 }}
              transition={{ duration: 0.25, ease: EASE_CINEMA }}
              className="font-sans pointer-events-none fixed bottom-5 left-1/2 z-[60] -translate-x-1/2 rounded-full border border-white/18 bg-[#1C1B19]/92 px-5 py-2.5 text-[12px] font-medium text-[#F4F2ED] shadow-2xl backdrop-blur-md"
            >
              {toast}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  )
}
