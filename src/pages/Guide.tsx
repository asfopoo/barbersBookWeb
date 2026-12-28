import { Link } from 'react-router-dom'
import Nav from '../components/home/Nav'
import Footer from '../components/home/Footer'
import { CalculatorCard } from '../components/home/Calculator'
import { Eyebrow, Icon, PageContext, StoreBadges } from '../components/home/shared'
import { GUIDES, LangContext, type Lang } from '../i18n'
import { track } from '../lib/analytics'
import { GUIDE_IDS, type Block, type GuideId } from '../i18n/guides'
import { TAX_HUB_PATH } from '../tax/pages'

// A guide page: one plain question answered at the top, then the detail.
// Prerendered at build time like the home page, so it must render without
// touching window. Copy lives in src/i18n/guides.<lang>.ts.

const H2 = 'mt-14 font-display text-2xl font-bold tracking-[-0.02em] text-white md:text-3xl'
const BODY = 'mt-5 text-[17px] leading-relaxed text-zinc-300'

const SUPPORT_EMAIL = 'support@thebarbersbook.com'

function BlockView({ block, lang, guide }: { block: Block; lang: Lang; guide: GuideId }) {
  switch (block.type) {
    case 'p':
      return <p className={BODY}>{block.text}</p>
    case 'note':
      return <p className="mt-4 text-sm leading-relaxed text-zinc-500">{block.text}</p>
    case 'ul':
      return (
        <ul className={`${BODY} list-disc space-y-2.5 pl-5 marker:text-zinc-600`}>
          {block.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      )
    case 'ol':
      return (
        <ol className={`${BODY} list-decimal space-y-2.5 pl-5 marker:font-semibold marker:text-zinc-500`}>
          {block.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ol>
      )
    case 'table':
      return (
        <div className="card-surface mt-6 overflow-x-auto rounded-2xl">
          <table className="w-full text-left text-sm sm:text-[15px]">
            <thead>
              <tr>
                {block.head.map((cell, i) => (
                  <th key={i} scope="col" className="px-2.5 py-3.5 align-bottom text-[13px] font-semibold text-zinc-400 first:pl-4 last:pr-4 sm:px-4 sm:text-sm sm:first:pl-5 sm:last:pr-5">
                    {cell}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row) => (
                <tr key={row[0]} className={`border-t border-white/[0.07] ${block.total ? 'last:font-semibold [&:last-child>*]:text-white' : ''}`}>
                  {row.map((cell, i) =>
                    i === 0 ? (
                      <th key={i} scope="row" className="py-3.5 pl-4 pr-2.5 font-medium text-zinc-200 sm:pl-5 sm:pr-4">
                        {cell}
                      </th>
                    ) : (
                      <td key={i} className="px-2.5 py-3.5 tabular-nums text-zinc-300 last:pr-4 sm:px-4 sm:last:pr-5">
                        {cell}
                      </td>
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )
    case 'ask':
      return (
        <>
          <p className={BODY}>{block.text}</p>
          <p className="mt-5">
            <a
              href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(block.subject)}`}
              onClick={() => track(block.event, { placement: guide, lang })}
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-5 py-3 font-semibold text-white transition hover:bg-white/5"
            >
              {block.label}
              <Icon name="arrow" className="h-4 w-4" />
            </a>
          </p>
        </>
      )
    case 'link':
      return (
        <p className="mt-5">
          <Link
            to={block.to === 'taxCalculator' ? TAX_HUB_PATH[lang] : GUIDES[lang].guides[block.to].path}
            className="group inline-flex items-center gap-2 font-semibold text-[#4da3ff] transition hover:text-white"
          >
            {block.label}
            <Icon name="arrow" className="h-4 w-4 transition group-hover:translate-x-0.5" />
          </Link>
        </p>
      )
  }
}

export default function GuidePage({ id, lang = 'en' }: { id: GuideId; lang?: Lang }) {
  const dict = GUIDES[lang]
  const guide = dict.guides[id]
  const otherLang: Lang = lang === 'es' ? 'en' : 'es'
  const others = GUIDE_IDS.filter((other) => other !== id)

  // Store links name the guide by its English address in both languages.
  const page = GUIDES.en.guides[id].path.slice(1)

  return (
    <LangContext.Provider value={lang}>
      <PageContext.Provider value={page}>
        <div className="relative overflow-x-clip bg-ink font-sans text-zinc-100 selection:bg-[#0a84ff]/40">
          <Nav subpage altPath={GUIDES[otherLang].guides[id].path} />
          <main className="pb-10 pt-32 md:pt-40">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(ellipse_60%_60%_at_50%_0%,rgba(10,132,255,0.13),transparent)]" aria-hidden />

            <article className="relative">
              <header className="mx-auto max-w-3xl px-5">
                <Eyebrow>{guide.eyebrow}</Eyebrow>
                <h1 className="mt-5 font-display text-[clamp(2.1rem,5vw,3.4rem)] font-bold leading-[1.05] tracking-[-0.03em] text-white">
                  {guide.title}
                </h1>
                <p className="mt-6 text-lg leading-relaxed text-zinc-200 md:text-xl">{guide.lede}</p>
                <p className="mt-4 text-sm text-zinc-500">
                  <time dateTime={dict.updatedIso}>{dict.updated}</time>
                </p>
              </header>

              {guide.calculator && (
                <div className="mx-auto mt-12 max-w-6xl px-5">
                  <CalculatorCard placement="calculator_page" />
                </div>
              )}

              <div className="mx-auto max-w-3xl px-5">
                {guide.sections.map((section) => (
                  <section key={section.heading}>
                    <h2 className={H2}>{section.heading}</h2>
                    {section.blocks.map((block, i) => (
                      <BlockView key={i} block={block} lang={lang} guide={id} />
                    ))}
                  </section>
                ))}

                {guide.faq && (
                  <section>
                    {guide.sections.length > 0 && <h2 className={H2}>{dict.faqHeading}</h2>}
                    <div className={guide.sections.length > 0 ? 'mt-2' : 'mt-4'}>
                      {guide.faq.map((item) => (
                        <div key={item.q} className="border-b border-white/[0.07] py-7 last:border-b-0">
                          <h3 className="font-display text-xl font-semibold tracking-[-0.01em] text-white">{item.q}</h3>
                          <p className="mt-3 text-[17px] leading-relaxed text-zinc-300">{item.a}</p>
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </div>
            </article>

            <div className="mx-auto mt-16 max-w-3xl px-5">
              <div className="card-surface rounded-[28px] p-8 md:p-10">
                <h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-white md:text-3xl">{guide.cta?.title ?? dict.ctaTitle}</h2>
                <p className="mt-3 text-[17px] leading-relaxed text-zinc-400">{guide.cta?.body ?? dict.ctaBody}</p>
                <StoreBadges placement={`guide_${id}`} className="mt-7" />
              </div>

              <nav aria-label={dict.moreHeading} className="mt-14">
                <h2 className="text-sm font-semibold uppercase tracking-[0.16em] text-zinc-500">{dict.moreHeading}</h2>
                <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                  {others.map((other) => (
                    <li key={other}>
                      <Link
                        to={dict.guides[other].path}
                        className="card-surface group flex items-center justify-between gap-3 rounded-2xl px-5 py-4 font-medium text-zinc-200 transition hover:text-white"
                      >
                        {dict.guides[other].navLabel}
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
