import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'

export function StudioPlaceholder() {
  return (
    <main id="main-content" className="krom-paper-grid flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-20">
      <div className="w-full max-w-[640px] border border-[#1C1B19] bg-[#F4F2ED] p-8 sm:p-12">
        <span className="tabular-mono inline-block bg-[#E0FF66] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#1C1B19]">
          ROUTE | /STUDIO
        </span>
        <h1 className="font-display mt-4 text-[clamp(2.4rem,5vw,3.6rem)] uppercase leading-[0.94] text-[#1C1B19]">
          Grade Studio — Next Up
        </h1>
        <p className="mt-4 text-[15px] leading-relaxed text-[#1C1B19]/75">
          Landing cover <code className="tabular-mono">/</code> is live first so you can judge the look and feel. Next step wires in the full upload cockpit, Oklab engine, Skin Guard toggle, Log profile matrix switch, and <code className="tabular-mono">.cube</code> + PNG canvas exporter.
        </p>
        <Link
          to="/"
          className="tabular-mono mt-8 inline-flex min-h-[46px] items-center gap-2 bg-[#1C1B19] px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F4F2ED] transition-colors hover:bg-[#E0FF66] hover:text-[#1C1B19]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Cover
        </Link>
      </div>
    </main>
  )
}
