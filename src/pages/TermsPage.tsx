import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { KromMark } from '@/components/krom/KromMark'

const EFFECTIVE_DATE = 'December 27, 2026'
const CONTACT_EMAIL = 'creator@krom.works'

interface TermsSection {
  id: string
  number: string
  title: string
  body: string[]
  bullets?: { label: string; text: string }[]
}

const SECTIONS: TermsSection[] = [
  {
    id: 'short-version',
    number: '01',
    title: 'The short version',
    body: [
      'KROM is a free, browser-based tool that extracts .cube 3D LUTs and Color DNA Cards directly on your device. By using KROM, you agree to these terms.',
      'Use it for personal or commercial edits, keep your original footage backed up, and don’t try to pass off the app itself as your own.',
    ],
  },
  {
    id: 'what-krom-is',
    number: '02',
    title: 'Scope of the tool',
    body: [
      'KROM runs entirely client-side inside your web browser. We grant you a free, non-exclusive, non-transferable, revocable right to access and use KROM for personal or commercial creative projects.',
      'Because the current version is offered free of charge with no accounts or subscriptions, we have no obligation to provide ongoing updates, bug fixes, custom support, or guaranteed uptime.',
    ],
  },
  {
    id: 'ownership',
    number: '03',
    title: 'Ownership & intellectual property',
    body: [
      'We keep ownership of the tool. You keep ownership of your work.',
    ],
    bullets: [
      {
        label: 'Your files & exports',
        text: 'You retain all rights to the images and footage frames you load locally, as well as the custom .cube LUT files you generate and export with KROM. You are free to use those generated LUTs in personal and commercial video or photo projects.',
      },
      {
        label: 'KROM’s app & brand',
        text: 'KROM retains all rights to the web application, source code, color-extraction engine, interface design, copy, bundled sample stills, logo, and wordmark. You may not copy, clone, rebrand, or redistribute the app itself without permission.',
      },
      {
        label: 'DNA Cards',
        text: 'When you export a Color DNA Card that displays a reference image you supplied, you are solely responsible for ensuring you have the right to display, post, or share that image.',
      },
    ],
  },
  {
    id: 'your-responsibility',
    number: '04',
    title: 'Acceptable use & backups',
    body: [
      'Because heavy client-side processing (such as 65×65×65 LUT generation or high-resolution PNG exports) uses your device’s local CPU, GPU, and RAM, large files can occasionally slow down or crash a browser tab.',
    ],
    bullets: [
      {
        label: 'Keep backups',
        text: 'You are solely responsible for backing up your original images, footage, and editing projects. Never treat a generated LUT as a substitute for your raw source files.',
      },
      {
        label: 'No abuse',
        text: 'Do not use KROM to infringe copyright, distribute unlawful content, reverse-engineer or scrape the site at scale, or interfere with hosting infrastructure.',
      },
      {
        label: 'Reference stills',
        text: 'Loading a copyrighted movie still or frame to analyze its colors does not grant you rights to redistribute that still publicly as your own work.',
      },
    ],
  },
  {
    id: 'no-warranty',
    number: '05',
    title: 'As-is & color accuracy disclaimer',
    body: [
      'KROM is provided “as is” and “as available,” without warranties of any kind, express or implied.',
      'A 3D LUT is a mathematical starting point, not a magic one-click film grade. Color output varies depending on exposure, lighting, white balance, camera profile (such as Rec.709, S-Log3, C-Log, or V-Log), and monitor calibration. We do not guarantee exact color matching, skin-tone accuracy on every clip, or compatibility with every third-party editing suite.',
    ],
  },
  {
    id: 'liability',
    number: '06',
    title: 'Limitation of liability',
    body: [
      'To the maximum extent permitted by applicable law, KROM and its creator(s) shall not be liable for any indirect, incidental, special, consequential, or punitive damages—including lost footage, corrupted exports, browser crashes, missed client deadlines, or lost profits—arising from your use of, or inability to use, this tool.',
      'Because KROM is provided free of charge, our total aggregate liability for any claim related to the tool is zero (or the minimum amount permitted by law).',
    ],
  },
  {
    id: 'external-links',
    number: '07',
    title: 'Third-party software & links',
    body: [
      'KROM exports standard .cube files intended for use in third-party editing tools (such as DaVinci Resolve, Adobe Premiere Pro, Final Cut Pro, CapCut, and After Effects). All third-party product names and trademarks belong to their respective owners. KROM is not affiliated with, endorsed by, or sponsored by any of those companies.',
    ],
  },
  {
    id: 'changes',
    number: '08',
    title: 'Changes, availability & contact',
    body: [
      'We may modify, pause, or discontinue any part of KROM—or update these terms—at any time. If KROM introduces paid features or optional accounts in the future, updated terms will be posted here before those features launch.',
      `Continued use of KROM after an update means you accept the revised terms. For questions about these terms, email us at ${CONTACT_EMAIL}.`,
    ],
  },
]

export function TermsPage() {
  return (
    <main
      id="main-content"
      className="min-h-screen bg-[#F4F2ED] text-[#1C1B19]"
    >
      {/* Top editorial header */}
      <header className="border-b border-[#D8D5CD] px-6 pb-16 pt-32 sm:px-10 md:pb-20 md:pt-40">
        <div className="mx-auto max-w-4xl">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4 text-xs font-medium text-[#1C1B19]/60">
            <Link
              to="/"
              className="inline-flex items-center gap-2 transition-colors hover:text-[#1C1B19]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to home
            </Link>
            <span>Legal | Effective {EFFECTIVE_DATE}</span>
          </div>

          <h1
            className="text-5xl font-bold uppercase leading-[0.95] tracking-tight text-[#1C1B19] sm:text-7xl md:text-8xl"
            style={{ fontFamily: "'Anton', sans-serif" }}
          >
            Terms &amp;{' '}
            <span
              className="font-normal normal-case italic tracking-normal"
              style={{ fontFamily: "'Cormorant Garamond', serif" }}
            >
              Conditions.
            </span>
          </h1>

          <p className="mt-6 max-w-2xl text-base leading-relaxed text-[#1C1B19]/75 sm:text-lg">
            Plain rules for a free, client-side tool. Use what you generate,
            back up your own footage, and respect everyone else’s work.
          </p>

          {/* At-a-glance summary strip */}
          <div className="mt-10 grid grid-cols-2 border border-[#D8D5CD] bg-[#EDEAE2]/60 sm:grid-cols-4">
            {[
              { label: 'Commercial use', value: 'Allowed (LUTs)' },
              { label: 'Your files', value: '100% yours' },
              { label: 'Warranty', value: 'As-is (free tool)' },
              { label: 'Source ownership', value: 'Your responsibility' },
            ].map((item, idx) => (
              <div
                key={item.label}
                className={`p-4 sm:p-5 ${
                  idx % 2 === 1 ? 'border-l border-[#D8D5CD]' : ''
                } ${
                  idx >= 2
                    ? 'border-t border-[#D8D5CD] sm:border-t-0'
                    : ''
                } ${idx === 2 ? 'sm:border-l' : ''}`}
              >
                <div className="text-[11px] font-medium uppercase tracking-wider text-[#1C1B19]/50">
                  {item.label}
                </div>
                <div className="mt-1 text-sm font-semibold text-[#1C1B19]">
                  {item.value}
                </div>
              </div>
            ))}
          </div>
        </div>
      </header>

      {/* Terms sections */}
      <div className="mx-auto max-w-4xl px-6 py-16 sm:px-10 md:py-20">
        <div className="divide-y divide-[#D8D5CD]">
          {SECTIONS.map((section) => (
            <section
              key={section.id}
              id={section.id}
              className="grid gap-6 py-10 md:grid-cols-[220px_1fr] md:gap-12 md:py-12"
            >
              <div>
                <span className="text-xs font-semibold tabular-nums text-[#1C1B19]/45">
                  {section.number}
                </span>
                <h2 className="mt-1 text-xl font-semibold tracking-tight text-[#1C1B19]">
                  {section.title}
                </h2>
              </div>

              <div className="space-y-4 text-[15px] leading-relaxed text-[#1C1B19]/80">
                {section.body.map((paragraph, i) => (
                  <p key={i}>{paragraph}</p>
                ))}

                {section.bullets && (
                  <ul className="space-y-3 pt-2">
                    {section.bullets.map((bullet) => (
                      <li
                        key={bullet.label}
                        className="border-l-2 border-[#1C1B19] pl-4"
                      >
                        <span className="font-semibold text-[#1C1B19]">
                          {bullet.label}:{' '}
                        </span>
                        <span>{bullet.text}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          ))}
        </div>

        {/* Bottom sign-off strip */}
        <footer className="mt-12 flex flex-col items-start justify-between gap-6 border-t border-[#D8D5CD] pt-10 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3 text-xs text-[#1C1B19]/60">
            <KromMark className="h-6 w-6 text-[#1C1B19]" />
            <span>KROM | Everything else is a filter.</span>
          </div>
          <div className="flex items-center gap-6 text-xs font-medium text-[#1C1B19]/70">
            <Link to="/privacy" className="transition-colors hover:text-[#1C1B19]">
              Privacy Policy
            </Link>
            <Link to="/studio" className="transition-colors hover:text-[#1C1B19]">
              Open Studio
            </Link>
            <Link to="/guide" className="transition-colors hover:text-[#1C1B19]">
              How to Load
            </Link>
          </div>
        </footer>
      </div>
    </main>
  )
}

export default TermsPage
