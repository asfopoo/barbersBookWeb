import { useEffect, useSyncExternalStore } from 'react'
import { Link, useLocation } from 'react-router-dom'
import Nav from '../components/home/Nav'
import Footer from '../components/home/Footer'
import { Eyebrow, Icon, PageContext, StoreBadges } from '../components/home/shared'
import { DICTS, GUIDES, LangContext, type Lang } from '../i18n'
import { GUIDE_IDS } from '../i18n/guides'
import { notFoundLang } from '../lib/lang'
import { pageInAnotherCase } from '../seo'

// Shown for any address that does not exist. The build also writes it to
// 404.html, which the host serves with a real 404 status. That one file holds
// the page in both languages, and a few lines in it show the Spanish one
// before this script arrives (lib/notFoundSwap.ts), so this takes the page
// over in whichever language it finds.
const noSubscribe = () => () => {}

function useNotFoundLang(): Lang {
  const { pathname } = useLocation()
  return useSyncExternalStore<Lang>(
    noSubscribe,
    () => notFoundLang(pathname, navigator.language),
    // At build time the address decides. In the browser, taking over the
    // served page, the language it was switched to decides.
    () => (typeof document === 'undefined' ? notFoundLang(pathname, undefined) : document.documentElement.lang === 'es' ? 'es' : 'en'),
  )
}

export default function NotFound() {
  const lang = useNotFoundLang()
  const { pathname } = useLocation()

  // /FAQ is a wrong address, but it is plain which page was meant.
  useEffect(() => {
    const meant = pageInAnotherCase(pathname)
    if (meant) window.location.replace(meant + window.location.search + window.location.hash)
  }, [pathname])
  const t = DICTS[lang].notFound
  const guides = GUIDES[lang]

  useEffect(() => {
    document.title = t.metaTitle
    document.documentElement.lang = lang
  }, [t.metaTitle, lang])

  return (
    <LangContext.Provider value={lang}>
      <PageContext.Provider value="not-found">
        <div className="relative overflow-x-clip bg-ink font-sans text-zinc-100 selection:bg-[#0a84ff]/40">
          <Nav subpage />
          <main className="pb-10 pt-32 md:pt-40">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(ellipse_60%_60%_at_50%_0%,rgba(10,132,255,0.13),transparent)]" aria-hidden />

            <div className="relative mx-auto max-w-3xl px-5">
              <Eyebrow>{t.eyebrow}</Eyebrow>
              <h1 className="mt-5 font-display text-[clamp(2.1rem,5vw,3.4rem)] font-bold leading-[1.05] tracking-[-0.03em] text-white">
                {t.title}
              </h1>
              <p className="mt-6 text-lg leading-relaxed text-zinc-200 md:text-xl">{t.body}</p>

              <StoreBadges placement="not_found" className="mt-9" />

              <p className="mt-9">
                <Link
                  to={lang === 'es' ? '/es' : '/'}
                  className="group inline-flex items-center gap-2 font-semibold text-[#4da3ff] transition hover:text-white"
                >
                  {t.home}
                  <Icon name="arrow" className="h-4 w-4 transition group-hover:translate-x-0.5" />
                </Link>
              </p>

              <nav aria-label={guides.moreHeading} className="mt-16">
                <h2 className="text-sm font-semibold uppercase tracking-[0.16em] text-zinc-500">{guides.moreHeading}</h2>
                <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                  {GUIDE_IDS.map((id) => (
                    <li key={id}>
                      <Link
                        to={guides.guides[id].path}
                        className="card-surface group flex items-center justify-between gap-3 rounded-2xl px-5 py-4 font-medium text-zinc-200 transition hover:text-white"
                      >
                        {guides.guides[id].navLabel}
                        <Icon name="arrow" className="h-4 w-4 shrink-0 text-zinc-500 transition group-hover:translate-x-0.5 group-hover:text-white" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            </div>
          </main>
          <Footer subpage />
        </div>
      </PageContext.Provider>
    </LangContext.Provider>
  )
}
