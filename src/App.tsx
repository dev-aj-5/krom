import { lazy, Suspense, useEffect, useRef } from 'react'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom'
import Lenis from 'lenis'
import { TopNav } from '@/components/krom/TopNav'
import { LandingPage } from '@/pages/LandingPage'

const StudioPage = lazy(() =>
  import('@/pages/StudioPage').then((m) => ({ default: m.StudioPage })),
)
const GuidePage = lazy(() =>
  import('@/pages/GuidePage').then((m) => ({ default: m.GuidePage })),
)
const MethodPage = lazy(() =>
  import('@/pages/MethodPage').then((m) => ({ default: m.MethodPage })),
)
const PrivacyPage = lazy(() =>
  import('@/pages/PrivacyPage').then((m) => ({ default: m.PrivacyPage })),
)
const TermsPage = lazy(() =>
  import('@/pages/TermsPage').then((m) => ({ default: m.TermsPage })),
)

const ROUTE_TITLES: Record<string, string> = {
  '/': 'KROM | Everything else is a filter.',
  '/studio': 'Studio | KROM',
  '/guide': 'How to Load | KROM',
  '/method': 'Method | KROM',
  '/privacy': 'Privacy Policy | KROM',
  '/terms': 'Terms & Conditions | KROM',
}

function AppShell() {
  const { pathname, hash } = useLocation()
  const isStudio = pathname === '/studio'
  const lenisRef = useRef<Lenis | null>(null)

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced || isStudio) return

    const lenis = new Lenis({
      duration: 1.25,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 0.92,
      touchMultiplier: 1.2,
      anchors: true,
    })
    lenisRef.current = lenis

    let rafId = 0
    const raf = (time: number) => {
      lenis.raf(time)
      rafId = requestAnimationFrame(raf)
    }
    rafId = requestAnimationFrame(raf)

    return () => {
      cancelAnimationFrame(rafId)
      lenis.destroy()
      lenisRef.current = null
    }
  }, [isStudio])

  useEffect(() => {
    document.title = ROUTE_TITLES[pathname] ?? 'KROM | Everything else is a filter.'
    if (hash) {
      const target = document.querySelector(hash)
      if (target instanceof HTMLElement) {
        if (lenisRef.current) lenisRef.current.scrollTo(target, { offset: 0 })
        else target.scrollIntoView()
        return
      }
    }
    if (lenisRef.current) lenisRef.current.scrollTo(0, { immediate: true })
    else window.scrollTo(0, 0)
  }, [pathname, hash])

  return (
    <>
      <a
        href="#main-content"
        className="visually-hidden fixed left-3 top-3 z-50 bg-[#1C1B19] px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-[#E0FF66]"
      >
        Skip to main content
      </a>
      {!isStudio && <TopNav />}
      <Suspense fallback={null}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/studio" element={<StudioPage />} />
          <Route path="/guide" element={<GuidePage />} />
          <Route path="/method" element={<MethodPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/terms" element={<TermsPage />} />
        </Routes>
      </Suspense>
    </>
  )
}

export function App() {
  return (
    <BrowserRouter>
      <AppShell />
    </BrowserRouter>
  )
}

export default App
