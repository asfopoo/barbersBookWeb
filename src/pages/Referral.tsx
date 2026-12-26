import { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { DICTS, LANGS, type Lang } from '../i18n'
import { track } from '../lib/analytics'
import { browserLang } from '../lib/lang'
import { inviteLinks } from '../lib/storeLinks'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'
// The app deep link only does anything on a phone.
const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent)

// Each language under its own name, so a reader finds theirs whatever the
// page is showing.
const LANG_NAME: Record<Lang, string> = { en: 'English', es: 'Español' }

const fill = (text: string, values: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in values ? String(values[key]) : whole))

// Landing page for barber-to-barber invites: thebarbersbook.com/r/CODE.
// The code follows the visitor into the app two ways. On Android the Play
// link below carries it in the install referrer, which the app reads. On
// both platforms the lookup call notes this visit on the server, and the
// signup screen asks for the code when it opens on the same network (server
// referralVisitService). Neither is certain, so the code is still shown big
// with one tap to copy, and the signup screen keeps its field.
//
// /es/r/CODE is the same page in Spanish, with a Spanish share preview. The
// plain address follows the phone's language, because that is the address
// the app shares today. Either way the reader can change the language on the
// page: the barber who sent the link may not read the same one.
export default function Referral({ lang: fixedLang }: { lang?: Lang }) {
  const [lang, setLang] = useState<Lang>(() => fixedLang ?? browserLang(navigator.language))
  // The language the page opened in, for the one view event.
  const openedIn = useRef(lang)
  const t = DICTS[lang].referral
  const badges = DICTS[lang].badges
  const { code: rawCode = '' } = useParams()
  const code = rawCode.toUpperCase().replace(/[^A-Z0-9]/g, '')
  const [referrerName, setReferrerName] = useState<string | null>(null)
  // Affiliate codes (an educator, an expo) only reward the barber signing up.
  const [isAffiliate, setIsAffiliate] = useState(false)
  // An affiliate's code can be worth more than the one month an invite gives.
  const [rewardMonths, setRewardMonths] = useState(1)
  const [valid, setValid] = useState<boolean | null>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    document.title = t.shareTitle
    document.documentElement.lang = lang
  }, [t.shareTitle, lang])

  useEffect(() => {
    let cancelled = false
    fetch(`${API_URL}/api/referrals/lookup/${encodeURIComponent(code)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((body) => {
        if (cancelled) return
        setValid(!!body)
        setReferrerName(body?.firstName ?? null)
        setIsAffiliate(body?.kind === 'affiliate')
        const months = Number(body?.rewardMonths) >= 1 ? Math.round(Number(body.rewardMonths)) : 1
        setRewardMonths(months)
        track('referral_landing_viewed', {
          valid: !!body,
          kind: body?.kind ?? null,
          reward_months: months,
          lang: openedIn.current,
        })
      })
      .catch(() => {
        if (!cancelled) setValid(null)
      })
    return () => {
      cancelled = true
    }
  }, [code])

  const chooseLang = (next: Lang) => {
    if (next === lang) return
    setLang(next)
    track('referral_language_changed', { lang: next })
  }

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      track('referral_code_copied')
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard blocked; the code is still selectable on the page.
    }
  }

  const stores = inviteLinks(code)
  const reward = rewardMonths === 1 ? t.rewardOne : fill(t.rewardMany, { months: rewardMonths })
  const heading = referrerName ? fill(t.heading, { name: referrerName }) : t.headingNoName

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-blue-950 text-white">
      <nav className="container mx-auto px-4 sm:px-6 py-6 flex flex-wrap items-center justify-between gap-x-3 gap-y-3">
        <a href={lang === 'es' ? '/es' : '/'} className="text-lg sm:text-2xl font-bold whitespace-nowrap">
          ✂️ Barber's Book
        </a>
        <div
          role="group"
          aria-label={t.language}
          className="flex shrink-0 rounded-full bg-white/10 p-1 text-[13px] sm:text-sm font-semibold"
        >
          {LANGS.map((l) => (
            <button
              key={l}
              type="button"
              lang={l}
              aria-pressed={l === lang}
              onClick={() => chooseLang(l)}
              className={`rounded-full px-2.5 sm:px-3 py-2 transition ${
                l === lang ? 'bg-white text-gray-900' : 'text-gray-300 hover:text-white'
              }`}
            >
              {LANG_NAME[l]}
            </button>
          ))}
        </div>
      </nav>

      <main className="container mx-auto px-4 sm:px-6 pb-20 pt-6 max-w-xl">
        <h1 className="text-3xl sm:text-4xl font-bold leading-tight mb-4">{heading}</h1>
        <p className="text-lg text-gray-300 leading-relaxed mb-8">
          {t.intro}
          {valid !== false && (
            <>
              {' '}{isAffiliate ? t.offerYou : t.offerBoth}{' '}
              <strong className="text-white">{reward}</strong>.
            </>
          )}
        </p>

        {valid !== false && (
          <div className="bg-white/5 border border-white/10 rounded-2xl p-6 text-center mb-8">
            <p className="text-sm uppercase tracking-wide text-gray-400 font-semibold">{t.codeLabel}</p>
            <p className="text-4xl font-extrabold tracking-widest my-3 select-all break-all">{code}</p>
            <button
              onClick={copyCode}
              className="bg-blue-600 hover:bg-blue-500 text-white font-semibold px-6 py-3 rounded-full transition w-full sm:w-auto"
            >
              {copied ? t.copied : t.copy}
            </button>
            <p className="text-sm text-gray-400 mt-4">
              {t.codeHelpBefore}{' '}
              <span className="text-white">{t.codeHelpField}</span> {t.codeHelpAfter}
            </p>
          </div>
        )}
        {valid === false && (
          <p className="bg-yellow-500/10 border border-yellow-500/30 text-yellow-200 rounded-xl p-4 mb-8">
            {t.invalid}
          </p>
        )}

        {valid !== false && (
          <ol className="space-y-3 mb-10 text-gray-200">
            <li>
              <span className="text-blue-400 font-bold mr-2">1.</span>
              {t.step1}
            </li>
            <li>
              <span className="text-blue-400 font-bold mr-2">2.</span>
              {t.step2}
            </li>
            <li>
              <span className="text-blue-400 font-bold mr-2">3.</span>
              {fill(isAffiliate ? t.step3You : t.step3Both, { reward })}
            </li>
          </ol>
        )}

        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center mb-6">
          <a href={stores.appStore} onClick={() => track('referral_store_clicked', { store: 'ios' })}>
            <img src={badges.appStoreImg} alt={badges.appStoreAlt} className="h-[52px]" />
          </a>
          <a href={stores.play} onClick={() => track('referral_store_clicked', { store: 'android' })}>
            <img src={badges.playImg} alt={badges.playAlt} className="h-[70px]" />
          </a>
        </div>
        {isMobile && (
          <a
            href={`barbersbook://register?ref=${encodeURIComponent(code)}`}
            className="text-sm text-gray-400 underline"
          >
            {t.openApp}
          </a>
        )}
      </main>
    </div>
  )
}
