'use client'

import Link from 'next/link'

export function LuminaryFooter() {
  return (
    <section className="luminary-footer-cta" id="contact" aria-labelledby="contact-title">
      <div className="luminary-container">
        <p className="luminary-section-tag luminary-reveal">Ready to Start</p>
        <h2
          id="contact-title"
          className="luminary-section-title luminary-reveal luminary-reveal-d1"
        >
          Your business's best work
          <br />
          <strong>starts here</strong>
        </h2>
        <p className="luminary-section-body luminary-reveal luminary-reveal-d2 luminary-footer-body">
          Free audit. Clear roadmap. No pressure. 14-day trial on any product.
        </p>
        <div className="luminary-footer-ctas luminary-reveal luminary-reveal-d3">
          <Link href="mailto:hello@kaosnet.org" className="luminary-btn-primary">
            Request Free Consultation
          </Link>
          <Link href="#features" className="luminary-btn-secondary">
            See Products
          </Link>
        </div>

        <div className="luminary-footer-bar luminary-reveal luminary-reveal-d4 luminary-footer-bar-spaced">
          <div className="luminary-footer-brand">Kaos Digital &mdash; 2026</div>
          <div className="luminary-footer-links">
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
            <a href="https://github.com/KingKaonix" target="_blank" rel="noopener noreferrer">
              GitHub
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
