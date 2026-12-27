import { useEffect, useRef } from 'react'
import type { RGB } from '@/lib/kromPalette'

interface FilmBarcodeProps {
  columns: RGB[]
  className?: string
  /** Subtle top/bottom film-gate vignette matching classic movie barcodes */
  vignette?: boolean
}

/**
 * Renders a dense, seamlessly blurred movie-barcode ribbon on <canvas>
 * (tight slivers blended organically with zero harsh blocky boundaries).
 */
export function FilmBarcode({ columns, className = '', vignette = true }: FilmBarcodeProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || columns.length === 0) return

    const W = 512
    const H = 96
    canvas.width = W
    canvas.height = H
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // Pass 1: Draw dense 1px slivers stretched seamlessly across full width
    const off = document.createElement('canvas')
    off.width = columns.length
    off.height = 1
    const octx = off.getContext('2d')
    if (!octx) return

    const imgData = octx.createImageData(columns.length, 1)
    for (let x = 0; x < columns.length; x++) {
      const c = columns[x]
      const i = x * 4
      imgData.data[i] = c.r
      imgData.data[i + 1] = c.g
      imgData.data[i + 2] = c.b
      imgData.data[i + 3] = 255
    }
    octx.putImageData(imgData, 0, 0)

    // Pass 2: High-smooth bilinear upscale + tiny horizontal optical bleed
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    ctx.filter = 'blur(0.9px) saturate(1.18) contrast(1.06)'
    ctx.drawImage(off, -4, 0, W + 8, H)
    ctx.filter = 'none'

    // Subtle secondary sharp film-slice overlay so it retains dense vertical rhythm without hard boxes
    ctx.globalAlpha = 0.34
    ctx.drawImage(off, 0, 0, W, H)
    ctx.globalAlpha = 1

    // Soft top/bottom film-gate shadow matching reference barcode
    if (vignette) {
      const grad = ctx.createLinearGradient(0, 0, 0, H)
      grad.addColorStop(0, 'rgba(0,0,0,0.42)')
      grad.addColorStop(0.18, 'rgba(0,0,0,0.06)')
      grad.addColorStop(0.5, 'rgba(255,255,255,0.07)')
      grad.addColorStop(0.82, 'rgba(0,0,0,0.08)')
      grad.addColorStop(1, 'rgba(0,0,0,0.45)')
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, W, H)
    }
  }, [columns, vignette])

  return (
    <canvas
      ref={canvasRef}
      className={`block w-full ${className}`}
      aria-hidden="true"
    />
  )
}
