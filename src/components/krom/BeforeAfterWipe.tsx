import { useEffect, useId, useRef, useState, type CSSProperties } from 'react'
import { motion, useMotionTemplate, useMotionValue, useSpring } from 'motion/react'

interface BeforeAfterWipeProps {
  src: string
  afterImageSrc?: string
  afterImageData?: ImageData | null
  /** Opacity (0..1) of the graded canvas layer over the base image (enables 0ms GPU strength blend!) */
  afterOpacity?: number
  videoSrc?: string
  alt: string
  aspectClassName?: string
  initialPosition?: number
  beforeLabel?: string
  afterLabel?: string
  beforeFilter?: string
  afterFilter?: string
  afterOverlay?: {
    color: string
    opacity: number
    blendMode?: CSSProperties['mixBlendMode']
  }
  className?: string
  hint?: string
}

/**
 * Minimalist cinema-monitor Before/After wipe supporting both stills and frame-locked looping video.
 * Rounded corners, subtle depth hover lift, and spring-damped motion slider.
 * Preserves native <input type="range"> for keyboard & screen-reader accessibility.
 */
export function BeforeAfterWipe({
  src,
  afterImageSrc,
  afterImageData,
  afterOpacity = 1,
  videoSrc,
  alt,
  aspectClassName = 'aspect-[16/10]',
  initialPosition = 48,
  beforeLabel = 'BEFORE',
  afterLabel = 'AFTER',
  beforeFilter = 'saturate(0.32) contrast(0.76) brightness(1.06) sepia(0.06)',
  afterFilter,
  afterOverlay,
  className = '',
  hint,
}: BeforeAfterWipeProps) {
  const [position, setPosition] = useState(initialPosition)
  const [dragging, setDragging] = useState(false)
  const sliderId = useId()
  const afterVideoRef = useRef<HTMLVideoElement>(null)
  const beforeVideoRef = useRef<HTMLVideoElement>(null)
  const afterCanvasRef = useRef<HTMLCanvasElement>(null)

  // Paint lossless real LUT preview pixels directly to canvas (zero JPEG blur/encode lag)
  useEffect(() => {
    if (!afterImageData) return
    const canvas = afterCanvasRef.current
    if (!canvas) return
    if (canvas.width !== afterImageData.width || canvas.height !== afterImageData.height) {
      canvas.width = afterImageData.width
      canvas.height = afterImageData.height
    }
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.putImageData(afterImageData, 0, 0)
  }, [afterImageData])

  const hasLiveAfter = Boolean(afterImageData || afterImageSrc)

  // Spring-damped slider motion value for buttery physical glide
  const rawPos = useMotionValue(initialPosition)
  const smoothPos = useSpring(rawPos, { stiffness: 280, damping: 30, mass: 0.45 })
  const clipInset = useMotionTemplate`inset(0 calc(100% - ${smoothPos}%) 0 0)`
  const lineLeft = useMotionTemplate`${smoothPos}%`

  // Keep dual <video> layers frame-locked when showing moving footage
  useEffect(() => {
    if (!videoSrc) return
    const afterV = afterVideoRef.current
    const beforeV = beforeVideoRef.current
    if (!afterV || !beforeV) return

    const sync = () => {
      if (Math.abs(afterV.currentTime - beforeV.currentTime) > 0.06) {
        beforeV.currentTime = afterV.currentTime
      }
      if (afterV.paused !== beforeV.paused) {
        if (afterV.paused) beforeV.pause()
        else beforeV.play().catch(() => {})
      }
    }

    const id = window.setInterval(sync, 250)
    afterV.addEventListener('seeked', sync)
    afterV.addEventListener('play', sync)
    return () => {
      window.clearInterval(id)
      afterV.removeEventListener('seeked', sync)
      afterV.removeEventListener('play', sync)
    }
  }, [videoSrc])

  const updatePos = (next: number) => {
    setPosition(next)
    rawPos.set(next)
  }

  return (
    <motion.div
      whileHover={{ y: -3, scale: 1.006 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className={`group relative w-full overflow-hidden rounded-2xl bg-[#161513] ring-1 ring-white/12 shadow-[0_28px_72px_-20px_rgba(0,0,0,0.68)] transition-shadow duration-500 select-none hover:ring-white/22 hover:shadow-[0_38px_90px_-22px_rgba(0,0,0,0.82)] ${aspectClassName} ${className}`}
    >
      {/* Graded (Right / Base Layer) */}
      {afterImageData ? (
        <>
          <img
            src={src}
            alt=""
            draggable={false}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.015]"
          />
          <canvas
            ref={afterCanvasRef}
            role="img"
            aria-label={alt}
            style={{ opacity: afterOpacity }}
            className="pointer-events-none absolute inset-0 h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.015] will-change-[opacity]"
          />
        </>
      ) : afterImageSrc ? (
        <img
          src={afterImageSrc}
          alt={alt}
          draggable={false}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.015]"
        />
      ) : videoSrc ? (
        <video
          ref={afterVideoRef}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          poster={src}
          aria-label={alt}
          style={afterFilter ? { filter: afterFilter } : undefined}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover transition-[transform,filter] duration-300 ease-out group-hover:scale-[1.015]"
        >
          <source src={videoSrc} type="video/mp4" />
        </video>
      ) : (
        <img
          src={src}
          alt={alt}
          draggable={false}
          style={afterFilter ? { filter: afterFilter } : undefined}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover transition-[transform,filter] duration-300 ease-out group-hover:scale-[1.015]"
        />
      )}

      {/* Optional dynamic inspo tint overlay on graded side only */}
      {!hasLiveAfter && afterOverlay && afterOverlay.opacity > 0 && (
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            backgroundColor: afterOverlay.color,
            opacity: afterOverlay.opacity,
            mixBlendMode: afterOverlay.blendMode ?? 'soft-light',
          }}
          aria-hidden="true"
        />
      )}

      {/* Simulated Flat/Raw (Left / Spring-Clipped Layer) */}
      <motion.div
        className="pointer-events-none absolute inset-0 overflow-hidden"
        style={{ clipPath: clipInset }}
        aria-hidden="true"
      >
        {!hasLiveAfter && videoSrc ? (
          <video
            ref={beforeVideoRef}
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            poster={src}
            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.015]"
            style={{ filter: beforeFilter }}
          >
            <source src={videoSrc} type="video/mp4" />
          </video>
        ) : (
          <img
            src={src}
            alt=""
            draggable={false}
            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.015]"
            style={{ filter: beforeFilter }}
          />
        )}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(220,218,212,0.11) 0%, rgba(160,158,152,0.07) 100%)',
          }}
        />
      </motion.div>

      {/* Subtle inner glass edge sheen for box depth */}
      <div
        className="pointer-events-none absolute inset-0 z-[2] rounded-2xl shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]"
        aria-hidden="true"
      />

      {/* Quiet Floating Labels */}
      <span
        className="font-sans pointer-events-none absolute left-4 top-4 z-[2] rounded-full bg-[#1C1B19]/70 px-3 py-1 text-[10.5px] font-medium text-[#F4F2ED]/95 backdrop-blur-md transition-opacity duration-300 group-hover:bg-[#1C1B19]/82"
        aria-hidden="true"
      >
        {beforeLabel}
      </span>
      <span
        className="font-sans pointer-events-none absolute right-4 top-4 z-[2] rounded-full bg-[#F4F2ED]/92 px-3 py-1 text-[10.5px] font-semibold text-[#1C1B19] backdrop-blur-md"
        aria-hidden="true"
      >
        {afterLabel}
      </span>

      {/* Spring-Animated Hairline + Sleek Vertical Capsule Grip */}
      <motion.div
        className={`pointer-events-none absolute inset-y-0 z-[3] w-px transition-colors duration-200 ${
          dragging
            ? 'bg-[#E0FF66] shadow-[0_0_14px_rgba(224,255,102,0.55)]'
            : 'bg-[#F4F2ED]/90 shadow-[0_0_10px_rgba(0,0,0,0.45)]'
        }`}
        style={{ left: lineLeft }}
        aria-hidden="true"
      >
        <motion.div
          animate={{
            scale: dragging ? 1.08 : 1,
            scaleY: dragging ? 1.12 : 1,
          }}
          transition={{ type: 'spring', stiffness: 420, damping: 24 }}
          className={`absolute left-1/2 top-1/2 flex h-11 w-4 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border bg-[#1C1B19]/68 backdrop-blur-md transition-colors duration-200 ${
            dragging ? 'border-[#E0FF66]' : 'border-[#F4F2ED]/75 group-hover:border-[#F4F2ED]'
          }`}
        >
          <span className="flex items-center gap-[3px]">
            <span className="block h-3.5 w-[1.5px] rounded-full bg-[#F4F2ED]/92" />
            <span className="block h-3.5 w-[1.5px] rounded-full bg-[#F4F2ED]/92" />
          </span>
        </motion.div>
      </motion.div>

      {/* Accessible Native Range Input */}
      <label htmlFor={sliderId} className="visually-hidden">
        Compare flat input and KROM graded output for {alt}
      </label>
      <input
        id={sliderId}
        type="range"
        min={4}
        max={96}
        step={1}
        value={position}
        onChange={(e) => updatePos(Number(e.target.value))}
        onPointerDown={() => setDragging(true)}
        onPointerUp={() => setDragging(false)}
        onPointerCancel={() => setDragging(false)}
        onBlur={() => setDragging(false)}
        aria-valuetext={`${position}% flat comparison`}
        className="krom-wipe-input absolute inset-0 z-[4] h-full w-full"
      />

      {hint && (
        <span
          className="font-sans pointer-events-none absolute bottom-3.5 left-4 z-[2] text-[10.5px] font-medium text-[#F4F2ED]/88 drop-shadow-[0_1px_4px_rgba(0,0,0,0.65)]"
          aria-hidden="true"
        >
          {hint}
        </span>
      )}
    </motion.div>
  )
}
