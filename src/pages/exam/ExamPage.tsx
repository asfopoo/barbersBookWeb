import Nav from '../../components/home/Nav'
import Footer from '../../components/home/Footer'
import { Eyebrow, PageContext } from '../../components/home/shared'
import { LangContext } from '../../i18n'
import { EXAM_COPY } from '../../i18n/exam'
import { EXAM, READ_BY_LICENSED_BARBERS } from '../../exam/facts'
import { EXAM_PATH, examCampaign, examPageMeta, type ExamCode, type ExamLang } from '../../exam/pages'
import ExamPractice from './ExamPractice'

// An exam practice page: the practice, then what the page knows about the
// real exam and where its questions come from. Prerendered at build time, so
// it must render without touching window. On the site this file and its copy
// are fetched only when an exam page is opened (see App.tsx).

const H1 = 'mt-5 max-w-4xl font-display text-[clamp(2.1rem,5vw,3.4rem)] font-bold leading-[1.05] tracking-[-0.03em] text-white'
const LEDE = 'mt-6 max-w-3xl text-lg leading-relaxed text-zinc-200 md:text-xl'
const H2 = 'font-display text-2xl font-bold tracking-[-0.02em] text-white md:text-3xl'
const H3 = 'font-display text-lg font-semibold tracking-[-0.01em] text-white'
const BODY = 'text-[16px] leading-relaxed text-zinc-300'
const NOTE = 'mt-4 text-sm leading-relaxed text-zinc-400'
const TH = 'px-3 py-2.5 font-semibold sm:px-4'
const TD = 'px-3 py-3 sm:px-4'

const count = (n: number) => n.toLocaleString('en-US')

function Body({ lang, code }: { lang: ExamLang; code: ExamCode }) {
  const t = EXAM_COPY[lang]
  const f = t.facts
  const exam = EXAM[code]
  const latest = exam.passRows[0]
  const strip = [
    [String(exam.scored), t.strip.scored],
    [String(exam.minutes), t.strip.minutes],
    [`${exam.passPercent}%`, t.strip.toPass],
    [`${latest.share}%`, t.strip.passed(latest.year)],
  ]

  return (
    <article className="relative">
      <header className="mx-auto max-w-6xl px-5">
        <Eyebrow>{t.eyebrow}</Eyebrow>
        <h1 className={H1}>{examPageMeta({ lang, code }).heading}</h1>
        <p className={LEDE}>{t.lede}</p>
        <ul className="mt-8 grid max-w-4xl grid-cols-2 gap-3 md:grid-cols-4">
          {strip.map(([figure, label]) => (
            <li key={label} className="card-surface rounded-2xl px-4 py-4">
              <span className="block font-display text-3xl font-bold tracking-[-0.02em] text-white">{figure}</span>{' '}
              <span className="mt-1 block text-[13px] leading-snug text-zinc-400">{label}</span>
            </li>
          ))}
        </ul>
      </header>

      <section id="practice" className="mx-auto mt-10 max-w-3xl px-5 md:mt-12 lg:max-w-6xl">
        <div className="lg:max-w-3xl">
          <ExamPractice code={code} lang={lang} />
        </div>
      </section>

      <section className="mx-auto mt-20 max-w-6xl px-5 md:mt-24">
        <div className="grid gap-12 lg:grid-cols-2">
          <div className="min-w-0">
            <h2 className={H2}>{f.onExam.heading}</h2>
            <p className={`${BODY} mt-4`}>{f.onExam.intro}</p>
            <div className="card-surface mt-6 overflow-x-auto rounded-2xl">
              <table className="w-full text-left text-[14px] sm:text-[15px]">
                <thead>
                  <tr className="text-xs text-zinc-400 sm:text-[13px]">
                    <th scope="col" className={TH}>
                      {f.onExam.topic}
                    </th>
                    <th scope="col" className={`${TH} text-right`}>
                      {f.onExam.count}
                    </th>
                    <th scope="col" className={TH}>
                      {f.onExam.here}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.07] border-t border-white/[0.07]">
                  {exam.topics.map((topic) => (
                    <tr key={topic.key}>
                      <th scope="row" className={`${TD} font-medium text-zinc-100`}>
                        {t.topics[topic.key]}
                      </th>
                      <td className={`${TD} text-right tabular-nums text-zinc-300`}>{topic.count}</td>
                      <td className={`${TD} ${topic.here === 'no' ? 'text-zinc-500' : 'text-[#7ee29a]'}`}>{f.onExam.hereWords[topic.here]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className={NOTE}>{f.onExam.note}</p>
          </div>

          <div className="min-w-0">
            <h2 className={H2}>{f.how.heading}</h2>
            <ul className="mt-5 list-disc space-y-3 pl-5 text-[16px] leading-relaxed text-zinc-300 marker:text-zinc-600">
              {f.how.lines(exam).map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>

          <div className="min-w-0">
            <h2 className={H2}>{f.pass.heading}</h2>
            <p className={`${BODY} mt-4`}>{f.pass.intro}</p>
            <div className="card-surface mt-6 overflow-x-auto rounded-2xl">
              <table className="w-full text-left text-[14px] sm:text-[15px]">
                <thead>
                  <tr className="text-xs text-zinc-400 sm:text-[13px]">
                    <th scope="col" className={TH}>
                      {f.pass.year}
                    </th>
                    <th scope="col" className={`${TH} text-right`}>
                      {f.pass.passed}
                    </th>
                    <th scope="col" className={`${TH} text-right`}>
                      {f.pass.taken}
                    </th>
                    <th scope="col" className={`${TH} text-right`}>
                      {f.pass.share}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.07] border-t border-white/[0.07]">
                  {exam.passRows.map((row) => (
                    <tr key={row.year}>
                      <th scope="row" className={`${TD} font-medium text-zinc-100`}>
                        {row.year}
                      </th>
                      <td className={`${TD} text-right tabular-nums text-zinc-300`}>{count(row.passed)}</td>
                      <td className={`${TD} text-right tabular-nums text-zinc-300`}>{count(row.taken)}</td>
                      <td className={`${TD} text-right font-semibold tabular-nums text-white`}>{row.share}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className={NOTE}>{f.pass.note}</p>
          </div>

          <div className="min-w-0">
            <h2 className={H2}>{f.from.heading}</h2>
            <div className={`${BODY} mt-4 space-y-4`}>
              {f.from.paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
              {READ_BY_LICENSED_BARBERS && <p>{f.from.readers}</p>}
            </div>
            <h3 className={`${H3} mt-8`}>{f.from.sourcesHeading}</h3>
            <ul className="mt-4 list-disc space-y-2.5 pl-5 text-[15px] leading-relaxed text-zinc-300 marker:text-zinc-600">
              {exam.sources.map((source) => (
                <li key={source.key}>
                  <a
                    href={source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline decoration-white/25 underline-offset-4 transition hover:text-white hover:decoration-white/60"
                  >
                    {f.from.sources[source.key]}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <p className="mt-14 border-t border-white/[0.07] pt-6 text-sm leading-relaxed text-zinc-500">{t.notPartOf}</p>
      </section>
    </article>
  )
}

export default function ExamPage({ lang, code }: { lang: ExamLang; code: ExamCode }) {
  const other = lang === 'es' ? 'en' : 'es'

  return (
    <LangContext.Provider value={lang}>
      <PageContext.Provider value={examCampaign(code)}>
        <div className="relative overflow-x-clip bg-ink font-sans text-zinc-100 selection:bg-[#0a84ff]/40">
          <Nav subpage altPath={EXAM_PATH[other]} />
          <main className="pb-10 pt-32 md:pt-40">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(ellipse_60%_60%_at_50%_0%,rgba(10,132,255,0.13),transparent)]" aria-hidden />
            <Body lang={lang} code={code} />
          </main>
          <Footer subpage />
        </div>
      </PageContext.Provider>
    </LangContext.Provider>
  )
}
