import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowUpRight } from 'lucide-react'

const APPS = [
  'DaVinci Resolve',
  'Premiere Pro',
  'Final Cut Pro',
  'CapCut',
  'After Effects',
]

export function GuidePlaceholder() {
  return (
    <main id="main-content" className="min-h-[calc(100vh-5rem)] bg-[#F4F2ED] px-6 py-20 text-[#1C1B19] sm:px-10">
      <div className="mx-auto max-w-[760px] rounded-2xl border border-[#D8D5CD] bg-[#EDEAE2]/60 p-8 sm:p-12">
        <span className="tabular-mono inline-block rounded-full bg-[#1C1B19] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#E0FF66]">
          ROUTE | /GUIDE
        </span>
        <h1
          className="mt-5 text-[clamp(2.6rem,5.5vw,4.2rem)] font-normal leading-[0.96] tracking-[-0.02em]"
          style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
        >
          Loading your <em className="italic">grade.</em>
        </h1>
        <p className="mt-4 max-w-[52ch] text-[15px] leading-relaxed text-[#1C1B19]/75">
          Step-by-step guides for dropping a KROM <code className="tabular-mono rounded bg-[#1C1B19]/8 px-1.5 py-0.5 text-[13px]">.cube</code> file onto every major timeline are queued up next.
        </p>

        <div className="mt-8 flex flex-wrap gap-2">
          {APPS.map((app) => (
            <span
              key={app}
              className="tabular-mono rounded-full border border-[#D8D5CD] bg-[#F4F2ED] px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-[#1C1B19]/75"
            >
              {app}
            </span>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap items-center gap-4">
          <Link
            to="/studio"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#1C1B19] px-5 py-2.5 text-[12px] font-semibold tracking-[0.04em] text-[#F4F2ED] transition-colors hover:bg-[#E0FF66] hover:text-[#1C1B19]"
          >
            Open Studio
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#1C1B19]/25 px-5 py-2.5 text-[12px] font-medium text-[#1C1B19]/80 transition-colors hover:border-[#1C1B19] hover:text-[#1C1B19]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Cover
          </Link>
        </div>
      </div>
    </main>
  )
}
