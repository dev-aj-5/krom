import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'

export function MethodPlaceholder() {
  return (
    <main id="main-content" className="krom-paper-grid flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-20">
      <div className="w-full max-w-[640px] border border-[#1C1B19] bg-[#F4F2ED] p-8 sm:p-12">
        <span className="tabular-mono inline-block bg-[#1C1B19] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#F4F2ED]">
          ROUTE | /METHOD
        </span>
        <h1 className="font-display mt-4 text-[clamp(2.4rem,5vw,3.6rem)] uppercase leading-[0.94] text-[#1C1B19]">
          The Honest Spec
        </h1>
        <p className="mt-4 text-[15px] leading-relaxed text-[#1C1B19]/75">
          Dedicated manifesto route for <code className="tabular-mono">COLOR_ENGINE_SPEC.md</code> — Oklab math, regularized MKL Scene Match, 3-gate Skin Guard, Log gamut matrices, and honest LUT limits.
        </p>
        <Link
          to="/"
          className="tabular-mono mt-8 inline-flex min-h-[46px] items-center gap-2 border border-[#1C1B19] px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1C1B19] transition-colors hover:bg-[#1C1B19] hover:text-[#F4F2ED]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Cover
        </Link>
      </div>
    </main>
  )
}
