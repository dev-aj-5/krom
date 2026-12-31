import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { KromMark } from '@/components/krom/KromMark'

const EFFECTIVE_DATE = 'December 27, 2026'
const CONTACT_EMAIL = 'creator@krom.works'

interface PolicySection {
  id: string
  number: string
  title: string
  body: string[]
  bullets?: { label: string; text: string }[]
}

const SECTIONS: PolicySection[] = [
  {
    id: 'short-version',
    number: '01',
    title: 'The short version',
    body: [
      'KROM is a client-side web tool. When you drop a movie still, reference image, or footage frame into Studio, it stays on your device. We have no backend server receiving your images, no user accounts, no login wall, no ad network, and no analytics trackers.',
      'This page explains the small amount of technical data that still moves around simply because KROM is a website on the internet.',
    ],
  },
  {
    id: 'your-images',
    number: '02',
    title: 'Your images, frames & exports',
    body: [
      'All color analysis, tone mapping, LUT generation (.cube), live previews, and DNA Card exports happen entirely inside your browser memory using local JavaScript and HTML5 Canvas.',
    ],
    bullets: [
      {
        label: 'No uploads',
        text: 'Your stills and footage frames are never transmitted to KROM servers or any third-party AI service.',
      },
      {
        label: 'No storage',
        text: 'When you close or refresh the tab, your loaded images and generated grades are cleared from memory.',
      },
      {
        label: 'No training',
        text: 'We never inspect, collect, sell, or train any model on your files.',
      },
    ],
  },
  {
    id: 'what-we-do-collect',
    number: '03',
    title: 'What actually touches the network',
    body: [
      'We do not run cookies, tracking pixels, fingerprinting scripts, third-party font CDNs, or product analytics. All fonts are self-hosted directly alongside the app.',
      'The only standard network data involved in loading KROM is:',
    ],
    bullets: [
      {
        label: 'Static hosting logs',
        text: 'Our hosting provider may automatically log basic technical metadata (such as your IP address, browser type, requested URL, and timestamp) for security, DDoS protection, and keeping the site online.',
      },
      {
        label: 'Self-hosted fonts',
        text: 'All typefaces are bundled and served directly from this site. Your browser does not contact Google Fonts or any external CDN to render KROM.',
      },
    ],
  },
  {
    id: 'local-storage',
    number: '04',
    title: 'Browser storage & cookies',
    body: [
      'KROM does not set tracking or advertising cookies. If your browser stores anything locally, it is purely temporary UI state needed to run the app inside your tab. You can clear it at any time through your browser settings.',
    ],
  },
  {
    id: 'your-rights',
    number: '05',
    title: 'Your rights (GDPR, CCPA & India DPDP Act)',
    body: [
      'Because KROM does not maintain user accounts, databases, or marketing lists, we generally do not hold any personal data about you that we could access, export, sell, or delete.',
    ],
    bullets: [
      {
        label: 'GDPR (EU / UK)',
        text: 'The lawful basis for temporary hosting logs is legitimate interest in operating a secure website. You have the right to request access, correction, erasure, or restriction of any personal data a controller holds about you.',
      },
      {
        label: 'CCPA / CPRA (California)',
        text: 'We do not sell or share personal information for cross-context behavioral advertising.',
      },
      {
        label: 'DPDP Act, 2023 (India)',
        text: 'You have the right to know what personal data is processed, request correction or erasure, withdraw consent where applicable, and raise a grievance using the contact email below.',
      },
    ],
  },
  {
    id: 'third-party-links',
    number: '06',
    title: 'External links',
    body: [
      'KROM may link to external sites or resources (for example, documentation, social profiles, or email links). Those sites operate under their own privacy policies, and we are not responsible for how they handle your data.',
    ],
  },
  {
    id: 'children',
    number: '07',
    title: 'Children’s privacy',
    body: [
      'KROM does not knowingly collect personal information from anyone, including children under 13 (or under 18 where applicable under local law). Because no account or personal form is required, there is nothing for us to collect.',
    ],
  },
  {
    id: 'changes',
    number: '08',
    title: 'Changes & contact',
    body: [
      'If KROM ever adds optional accounts, paid features, or analytics in a future version, this policy will be updated before those features go live, with a new effective date at the top of the page.',
      `For privacy questions, data requests, or grievances, email us at ${CONTACT_EMAIL}.`,
    ],
  },
]

export function PrivacyPage() {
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
            Privacy{' '}
            <span
              className="font-normal normal-case italic tracking-normal"
              style={{ fontFamily: "'Cormorant Garamond', serif" }}
            >
              Policy.
            </span>
          </h1>

          <p className="mt-6 max-w-2xl text-base leading-relaxed text-[#1C1B19]/75 sm:text-lg">
            We don’t want your images, your email, or your data. Zero trackers,
            not even third-party fonts. Here’s the breakdown of what actually
            happens when you use KROM.
          </p>

          {/* At-a-glance summary strip */}
          <div className="mt-10 grid grid-cols-2 border border-[#D8D5CD] bg-[#EDEAE2]/60 sm:grid-cols-4">
            {[
              { label: 'Image uploads', value: 'None' },
              { label: 'Accounts / logins', value: 'None' },
              { label: 'Third-party CDNs', value: 'None (self-hosted)' },
              { label: 'Processing', value: 'Local browser' },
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

      {/* Policy sections */}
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
            <Link to="/studio" className="transition-colors hover:text-[#1C1B19]">
              Open Studio
            </Link>
            <Link to="/method" className="transition-colors hover:text-[#1C1B19]">
              Method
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

export default PrivacyPage
