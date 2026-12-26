import { Link } from 'react-router-dom'
import Nav from '../../components/home/Nav'
import Footer from '../../components/home/Footer'
import { Eyebrow, Icon, PageContext, StoreBadges } from '../../components/home/shared'
import { GUIDES, LangContext } from '../../i18n'
import { TAX_COPY } from '../../i18n/tax'
import { STARTING_ANSWERS, calculatorView } from '../../tax/calculatorView'
import { stateFacts } from '../../tax/facts'
import { COMING, STATE_PAGES, TAX_HUB_PATH, statePage, taxCampaign, taxPageMeta, taxPagePath, type TaxLang } from '../../tax/pages'
import type { StateCode } from '../../tax/state'
import TaxCalculator from './TaxCalculator'
import { dollars } from './money'

// A tax calculator page: a state's own, or the one that lists the states
// (no code). Prerendered at build time, so it must render without touching
// window. On the site this file, the engine and the copy are fetched only
// when a tax page is opened (see App.tsx).

const H1 = 'mt-5 max-w-4xl font-display text-[clamp(2.1rem,5vw,3.4rem)] font-bold leading-[1.05] tracking-[-0.03em] text-white'
const LEDE = 'mt-6 max-w-3xl text-lg leading-relaxed text-zinc-200 md:text-xl'
const H2 = 'font-display text-2xl font-bold tracking-[-0.02em] text-white md:text-3xl'
const H3 = 'font-display text-lg font-semibold tracking-[-0.01em] text-white'

// The tax at three incomes, from the same engine as the calculator above it.
const EXAMPLE_PROFITS = ['30,000', '60,000', '100,000']

// The second table: a head of household with two children under 17.
const PARENT = { filingStatus: 'head', children: 2 } as const

function Examples({ code, lang, parent = false }: { code: StateCode; lang: TaxLang; parent?: boolean }) {
  const t = TAX_COPY[lang].facts
  const page = statePage(code)
  const name = page.name[lang]
  // An amount that can be below zero: money that comes back.
  const signed = (amount: number) => (amount < -0.5 ? t.examples.back(dollars(amount)) : dollars(amount))
  const cell = 'px-1.5 sm:px-3 py-3 text-right tabular-nums text-zinc-300'
  const head = 'px-1.5 sm:px-3 py-2.5 text-right font-semibold'

  return (
    <div className="mt-10">
      <h3 className={H3}>{parent ? t.parentExamplesHeading(name) : t.examplesHeading(name)}</h3>
      <div className="card-surface mt-4 overflow-x-auto rounded-2xl">
        <table className="w-full text-left text-[13px] sm:text-[15px]">
          <thead>
            <tr className="text-xs text-zinc-400 sm:text-[13px]">
              <th scope="col" className="py-2.5 pl-3 sm:pl-4 pr-1.5 sm:pr-3 font-semibold">
                {t.examples.kept}
              </th>
              <th scope="col" className={head}>
                {t.examples.federal}
              </th>
              {page.incomeTax && (
                <th scope="col" className={head}>
                  {name}
                </th>
              )}
              <th scope="col" className={head}>
                {t.examples.total}
              </th>
              <th scope="col" className="py-2.5 pl-1.5 sm:pl-3 pr-3 sm:pr-4 text-right font-semibold">
                {t.examples.putAway}
              </th>
            </tr>
          </thead>
          <tbody>
            {EXAMPLE_PROFITS.map((profit) => {
              const view = calculatorView(code, { ...STARTING_ANSWERS, ...(parent ? PARENT : {}), profit })
              // The state's part after its own credits: below zero when it
              // pays out more than its tax.
              const stateTax = view.stateIncomeTax - view.stateCredits
              return (
                <tr key={profit} className="border-t border-white/[0.07]">
                  <th scope="row" className="py-3 pl-3 sm:pl-4 pr-1.5 sm:pr-3 font-medium tabular-nums text-zinc-200">
                    {dollars(view.profit)}
                  </th>
                  <td className={cell}>{signed(view.totalTax - stateTax)}</td>
                  {page.incomeTax && <td className={cell}>{signed(stateTax)}</td>}
                  <td className="px-1.5 sm:px-3 py-3 text-right font-semibold tabular-nums text-white">{signed(view.totalTax)}</td>
                  <td className="py-3 pl-1.5 sm:pl-3 pr-3 sm:pr-4 text-right tabular-nums text-zinc-300">{`${view.putAway?.percent ?? 0}%`}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function StateBody({ code, lang }: { code: StateCode; lang: TaxLang }) {
  const t = TAX_COPY[lang]
  const page = statePage(code)
  const name = page.name[lang]
  const facts = stateFacts(code, lang)

  return (
    <article className="relative">
      <header className="mx-auto max-w-6xl px-5">
        <Eyebrow>{t.eyebrow}</Eyebrow>
        <h1 className={H1}>{taxPageMeta({ lang, code }).heading}</h1>
        <p className={LEDE}>{t.lede(name, page.incomeTax)}</p>
        <p className="mt-5">
          <Link to={TAX_HUB_PATH[lang]} className="group inline-flex items-center gap-2 text-sm font-semibold text-[#4da3ff] transition hover:text-white">
            {t.otherStates}
            <Icon name="arrow" className="h-4 w-4 transition group-hover:translate-x-0.5" />
          </Link>
        </p>
      </header>

      <div className="mx-auto mt-12 max-w-6xl px-5">
        <TaxCalculator code={code} lang={lang} />
      </div>

      <section className="mx-auto mt-20 max-w-6xl border-t border-white/[0.07] px-5 pt-14">
        <h2 className={H2}>{t.facts.heading(name)}</h2>
        {/* min-w-0: a grid column is never narrower than its widest child, and
            the table of examples is wider than a phone. With it the table
            scrolls inside its card and the text beside it stays on screen. */}
        <div className="mt-6 grid grid-cols-1 gap-12 lg:grid-cols-2">
          <div className="min-w-0">
            <div className="space-y-4 text-[17px] leading-relaxed text-zinc-300">
              {facts.how.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
            <Examples code={code} lang={lang} />
            <Examples code={code} lang={lang} parent />
          </div>
          <div className="min-w-0">
            <h3 className={H3}>{t.facts.sourcesHeading}</h3>
            <ul className="mt-4 list-disc space-y-2.5 pl-5 text-[15px] leading-relaxed text-zinc-300 marker:text-zinc-600">
              {[...t.facts.federalSources, ...facts.sources].map((source) => (
                <li key={source}>{source}</li>
              ))}
            </ul>
            <p className="mt-6 text-sm leading-relaxed text-zinc-400">{facts.checked}</p>
          </div>
        </div>
        <p className="mt-14 border-t border-white/[0.07] pt-6 text-sm leading-relaxed text-zinc-500">{t.disclaimer}</p>
      </section>
    </article>
  )
}

function HubBody({ lang }: { lang: TaxLang }) {
  const t = TAX_COPY[lang]
  const guides = GUIDES[lang]
  // By name in the page's language. The address is the name without accents,
  // so sorting on it is the same in every browser.
  const states = [...STATE_PAGES].sort((a, b) => (a.slug[lang] < b.slug[lang] ? -1 : 1))

  return (
    <div className="relative">
      <header className="mx-auto max-w-6xl px-5">
        <Eyebrow>{t.eyebrow}</Eyebrow>
        <h1 className={H1}>{taxPageMeta({ lang, code: null }).heading}</h1>
        <p className={LEDE}>{t.hub.lede}</p>
      </header>

      <div className="mx-auto mt-12 max-w-6xl px-5">
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {states.map((state) => (
            <li key={state.code}>
              <Link
                to={taxPagePath(lang, state.code)}
                className="card-surface group flex h-full items-center justify-between gap-3 rounded-2xl px-5 py-4 font-medium text-zinc-200 transition hover:text-white"
              >
                <span>
                  {state.name[lang]}
                  {!state.incomeTax && <small className="mt-0.5 block text-[13px] font-normal text-zinc-500">{t.hub.noIncomeTax}</small>}
                </span>
                <Icon name="arrow" className="h-4 w-4 shrink-0 text-zinc-500 transition group-hover:translate-x-0.5 group-hover:text-white" />
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-8 text-sm leading-relaxed text-zinc-400">{t.hub.coming(COMING[lang])}</p>

        <div className="card-surface mt-14 max-w-3xl rounded-[28px] p-8 md:p-10">
          <h2 className={H2}>{guides.ctaTitle}</h2>
          <p className="mt-3 text-[17px] leading-relaxed text-zinc-400">{guides.ctaBody}</p>
          <StoreBadges placement="tax_hub" className="mt-7" />
        </div>
        <p className="mt-14 border-t border-white/[0.07] pt-6 text-sm leading-relaxed text-zinc-500">{t.disclaimer}</p>
      </div>
    </div>
  )
}

export default function TaxPage({ lang, code }: { lang: TaxLang; code: StateCode | null }) {
  const otherLang: TaxLang = lang === 'es' ? 'en' : 'es'

  return (
    <LangContext.Provider value={lang}>
      <PageContext.Provider value={taxCampaign(code)}>
        <div className="relative overflow-x-clip bg-ink font-sans text-zinc-100 selection:bg-[#0a84ff]/40">
          <Nav subpage altPath={taxPageMeta({ lang, code }).alternates[otherLang]} />
          <main className="pb-10 pt-32 md:pt-40">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(ellipse_60%_60%_at_50%_0%,rgba(10,132,255,0.13),transparent)]" aria-hidden />
            {code ? <StateBody code={code} lang={lang} /> : <HubBody lang={lang} />}
          </main>
          <Footer subpage />
        </div>
      </PageContext.Provider>
    </LangContext.Provider>
  )
}
