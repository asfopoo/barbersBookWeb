import { Link } from 'react-router-dom'
import { useGuides, useLang, useT } from '../../i18n'
import { GUIDE_IDS } from '../../i18n/guides'
import { EXAM_PATH } from '../../exam/pages'
import { TAX_HUB_PATH } from '../../tax/pages'
import { LEGAL_PATH } from '../../legal/pages'
import { Logo, StoreBadges } from './shared'

const SOCIAL = [
  {
    href: 'https://www.instagram.com/barbers_book/',
    label: 'Instagram',
    d: 'M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z',
  },
  {
    href: 'https://www.tiktok.com/@barbers_book',
    label: 'TikTok',
    d: 'M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.17 8.17 0 0 0 4.78 1.52V6.76a4.85 4.85 0 0 1-1.01-.07z',
  },
  {
    href: 'https://discord.gg/eFEzYY2XF',
    label: 'Discord',
    d: 'M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z',
  },
]

export default function Footer({ subpage = false }: { subpage?: boolean }) {
  const f = useT().footer
  const g = useGuides()
  const lang = useLang()
  const base = subpage ? (lang === 'es' ? '/es' : '/') : ''
  return (
    <footer className="relative pb-10 pt-20 text-white">
      <div className="mx-auto max-w-6xl px-5">
        <div className="grid gap-12 md:grid-cols-[1.2fr_1.7fr_0.9fr]">
          <div>
            <Logo />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-zinc-500">{f.tagline}</p>
            <div className="mt-6 flex gap-2">
              {SOCIAL.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.label}
                  className="grid h-10 w-10 place-items-center rounded-full bg-white/[0.05] text-zinc-400 ring-1 ring-white/10 transition hover:bg-white/10 hover:text-white"
                >
                  <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="currentColor" aria-hidden>
                    <path d={s.d} />
                  </svg>
                </a>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-[0.8fr_1.4fr_1fr]">
            <div>
              <h3 className="text-sm font-semibold text-zinc-300">{f.product}</h3>
              <ul className="mt-4 space-y-2.5 text-sm text-zinc-500">
                <li><a href={`${base}#features`} className="transition hover:text-white">{f.features}</a></li>
                <li><a href={`${base}#calculator`} className="transition hover:text-white">{f.calculator}</a></li>
                <li><a href={`${base}#pricing`} className="transition hover:text-white">{f.pricing}</a></li>
              </ul>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-zinc-300">{g.footerHeading}</h3>
              <ul className="mt-4 space-y-2.5 text-sm text-zinc-500">
                {GUIDE_IDS.map((id) => (
                  <li key={id}>
                    <Link to={g.guides[id].path} className="transition hover:text-white">{g.guides[id].navLabel}</Link>
                  </li>
                ))}
                <li>
                  <Link to={TAX_HUB_PATH[lang]} className="transition hover:text-white">{f.taxCalculator}</Link>
                </li>
                <li>
                  <Link to={EXAM_PATH[lang]} className="transition hover:text-white">{f.examPractice}</Link>
                </li>
              </ul>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-zinc-300">{f.legal}</h3>
              <ul className="mt-4 space-y-2.5 text-sm text-zinc-500">
                <li><Link to={LEGAL_PATH.privacy[lang]} className="transition hover:text-white">{f.privacy}</Link></li>
                <li><Link to={LEGAL_PATH.terms[lang]} className="transition hover:text-white">{f.terms}</Link></li>
                <li><Link to={LEGAL_PATH.cookies[lang]} className="transition hover:text-white">{f.cookies}</Link></li>
              </ul>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-zinc-300">{f.downloadHeading}</h3>
            <StoreBadges placement="footer" className="mt-4" />
          </div>
        </div>

        <div className="mt-14 flex flex-col items-center justify-between gap-3 border-t border-white/[0.07] pt-8 text-sm text-zinc-600 md:flex-row">
          <p>{f.rights}</p>
          <a href={`mailto:${f.contact}`} className="transition hover:text-zinc-300">{f.contact}</a>
        </div>
      </div>
    </footer>
  )
}
