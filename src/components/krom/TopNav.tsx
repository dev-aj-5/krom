import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { KromMark } from '@/components/krom/KromMark'
import GlareHover from '@/components/effects/GlareHover'

export function TopNav() {
  const { pathname } = useLocation()
  const isScrollAdaptive = pathname === '/guide' || pathname === '/method'
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    if (!isScrollAdaptive) {
      setScrolled(false)
      return
    }
    const onScroll = () => setScrolled(window.scrollY > (pathname === '/method' ? 540 : 340))
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [isScrollAdaptive, pathname])

  const isHome = pathname === '/' || (isScrollAdaptive && !scrolled)
  const isOverlay = pathname === '/' || isScrollAdaptive

  return (
    <header
      className={`z-40 w-full transition-colors duration-300 ${
        isOverlay
          ? isHome
            ? 'fixed inset-x-0 top-0 pointer-events-none'
            : 'fixed inset-x-0 top-0 border-b border-[#D8D5CD]/80 bg-[#F4F2ED]/90 backdrop-blur-md'
          : 'sticky top-0 border-b border-[#D8D5CD]/70 bg-[#F4F2ED]/88 backdrop-blur-md'
      }`}
    >
      <div className="mx-auto flex h-20 max-w-[1440px] items-center justify-between px-5 sm:px-8">
        {/* Ultra-Transparent Smoked-Glass Brand Capsule */}
        <div className="pointer-events-auto">
          <GlareHover
            borderRadius="999px"
            glareColor="#E0FF66"
            glareOpacity={0.34}
            transitionDuration={480}
          >
            <Link
              to="/"
              className={`group inline-flex min-h-[42px] items-center gap-2.5 rounded-full px-4 py-2 no-underline transition-all duration-300 ${
                isHome
                  ? 'border border-white/18 bg-black/18 text-[#F4F2ED] shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] backdrop-blur-md hover:border-[#E0FF66]/80 hover:bg-black/38 hover:text-[#E0FF66]'
                  : 'text-[#1C1B19] hover:text-[#1C1B19]'
              }`}
            >
              <KromMark
                className={`h-6 w-6 transition-colors duration-300 ${
                  isHome ? 'text-[#F4F2ED] group-hover:text-[#E0FF66]' : 'text-[#1C1B19]'
                }`}
              />
              <span className="font-sans text-[14px] font-black tracking-[0.24em]">KROM</span>
            </Link>
          </GlareHover>
        </div>

        {/* Center Ultra-Transparent Glass Navigation Capsule */}
        <nav
          aria-label="Primary"
          className={`pointer-events-auto hidden items-center gap-1 rounded-full px-2 py-1.5 md:flex ${
            isHome
              ? 'border border-white/18 bg-black/18 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] backdrop-blur-md'
              : ''
          }`}
        >
          <a
            href="/#showcase"
            className={`rounded-full px-4 py-1.5 text-[12.5px] font-medium transition-colors ${
              isHome
                ? 'text-[#F4F2ED]/85 hover:bg-white/10 hover:text-[#F4F2ED]'
                : 'text-[#1C1B19]/80 hover:bg-[#1C1B19]/8 hover:text-[#1C1B19]'
            }`}
          >
            Color DNA
          </a>
          <a
            href="/#why"
            className={`rounded-full px-4 py-1.5 text-[12.5px] font-medium transition-colors ${
              isHome
                ? 'text-[#F4F2ED]/85 hover:bg-white/10 hover:text-[#F4F2ED]'
                : 'text-[#1C1B19]/80 hover:bg-[#1C1B19]/8 hover:text-[#1C1B19]'
            }`}
          >
            Why KROM
          </a>
          <NavLink
            to="/method"
            className={({ isActive }) =>
              `rounded-full px-4 py-1.5 text-[12.5px] font-medium transition-colors ${
                isHome
                  ? isActive
                    ? 'bg-white/18 text-[#F4F2ED]'
                    : 'text-[#F4F2ED]/85 hover:bg-white/10 hover:text-[#F4F2ED]'
                  : isActive
                    ? 'bg-[#1C1B19] text-[#F4F2ED]'
                    : 'text-[#1C1B19]/80 hover:bg-[#1C1B19]/8 hover:text-[#1C1B19]'
              }`
            }
          >
            Method
          </NavLink>
          <NavLink
            to="/guide"
            className={({ isActive }) =>
              `rounded-full px-4 py-1.5 text-[12.5px] font-medium transition-colors ${
                isHome
                  ? isActive
                    ? 'bg-white/18 text-[#F4F2ED]'
                    : 'text-[#F4F2ED]/85 hover:bg-white/10 hover:text-[#F4F2ED]'
                  : isActive
                    ? 'bg-[#1C1B19] text-[#F4F2ED]'
                    : 'text-[#1C1B19]/80 hover:bg-[#1C1B19]/8 hover:text-[#1C1B19]'
              }`
            }
          >
            Guide
          </NavLink>
        </nav>

        {/* Primary Action Glass Capsule */}
        <div className="pointer-events-auto">
          <GlareHover
            borderRadius="999px"
            glareColor="#E0FF66"
            glareOpacity={0.32}
            transitionDuration={480}
          >
            <Link
              to="/studio"
              className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-full px-5 py-2 text-[12px] font-semibold tracking-[0.04em] transition-all duration-200 ${
                isHome
                  ? 'border border-white/22 bg-black/22 text-[#F4F2ED] shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] backdrop-blur-md hover:border-[#E0FF66] hover:bg-[#E0FF66] hover:text-[#1C1B19]'
                  : 'bg-[#1C1B19] text-[#F4F2ED] hover:bg-[#E0FF66] hover:text-[#1C1B19]'
              }`}
            >
              Open Studio
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </GlareHover>
        </div>
      </div>
    </header>
  )
}
