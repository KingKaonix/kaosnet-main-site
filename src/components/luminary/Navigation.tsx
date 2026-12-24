'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'

import { headerAction } from '@/content/navigation'

export function LuminaryNavigation() {
  const [scrolled, setScrolled] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 60)
    window.addEventListener('scroll', handleScroll, { passive: true })
    handleScroll()
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const closeMobile = () => setMobileOpen(false)

  const navItems = [
    { href: '#features', label: 'Products' },
    { href: '#how-it-works', label: 'How It Works' },
    { href: '#pricing', label: 'Pricing' },
    { href: '#template-generator', label: 'Template Generator' },
    { href: '#faq', label: 'FAQ' },
  ]

  const mobileItems = [
    { href: '#', label: 'Home', index: '01' },
    { href: '#features', label: 'Products', index: '02' },
    { href: '#how-it-works', label: 'How It Works', index: '03' },
    { href: '#pricing', label: 'Pricing', index: '04' },
    { href: '#template-generator', label: 'Template Generator', index: '05' },
    { href: '#faq', label: 'FAQ', index: '06' },
    { href: '#contact', label: 'Contact', index: '07' },
  ]

  return (
    <>
      <nav
        className={`luminary-nav ${scrolled ? 'scrolled' : ''}`}
        id="topNav"
        role="navigation"
        aria-label="Main navigation"
      >
        <Link href="/" className="luminary-nav-brand" aria-label="Kaos Digital home">
          Kaos Digital<span>Platform</span>
        </Link>

        <ul className="luminary-nav-links" role="menubar">
          {navItems.map((item) => (
            <li key={item.href} role="none">
              <a
                href={item.href}
                className="luminary-nav-link"
                role="menuitem"
                onClick={closeMobile}
              >
                {item.label}
              </a>
            </li>
          ))}
        </ul>

        <a href={headerAction.href} className="luminary-nav-cta" onClick={closeMobile}>
          {headerAction.label}
        </a>

        <button
          className={`luminary-nav-toggle ${mobileOpen ? 'active' : ''}`}
          id="navToggle"
          aria-label="Toggle menu"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen(!mobileOpen)}
          type="button"
        >
          <span className="luminary-toggle-bar" aria-hidden="true" />
          <span className="luminary-toggle-bar" aria-hidden="true" />
        </button>
      </nav>

      <div
        className={`luminary-mobile-menu ${mobileOpen ? 'open' : ''}`}
        id="mobileMenu"
        role="dialog"
        aria-modal={mobileOpen}
        aria-label="Mobile menu"
      >
        <div className="luminary-mobile-menu-inner">
          <nav className="luminary-mobile-menu-links" role="navigation">
            {mobileItems.map((item) => (
              <a
                key={item.href}
                href={item.href === '#' ? '/' : item.href}
                className="luminary-mobile-menu-link"
                data-index={item.index}
                onClick={closeMobile}
              >
                {item.label}
              </a>
            ))}
          </nav>
          <div className="luminary-mobile-menu-footer">
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
            <a href="mailto:hello@kaosnet.org">Contact</a>
          </div>
        </div>
      </div>

      {/* Side Panels - Scroll & Status Indicators */}
      <nav className="luminary-side-panel left" aria-label="Scroll progress">
        <span className="luminary-side-label">Scroll</span>
        <div className="luminary-side-track">
          <div className="luminary-side-track-fill" id="leftTrack" />
        </div>
        <div className="luminary-side-dot active" />
        <div className="luminary-side-dot" />
        <div className="luminary-side-dot" />
        <div className="luminary-side-dot" />
        <div className="luminary-side-dot" />
        <div className="luminary-side-dot" />
        <div className="luminary-side-readout" id="scrollPct">
          00
        </div>
      </nav>

      <nav className="luminary-side-panel right" aria-label="Section status">
        <span className="luminary-side-label">Status</span>
        <div className="luminary-side-track">
          <div className="luminary-side-track-fill" id="rightTrack" />
        </div>
        <div className="luminary-side-dot" />
        <div className="luminary-side-dot" />
        <div className="luminary-side-dot active" />
        <div className="luminary-side-dot" />
        <div className="luminary-side-dot" />
        <div className="luminary-side-dot" />
        <div className="luminary-side-readout">KSD</div>
      </nav>
    </>
  )
}
