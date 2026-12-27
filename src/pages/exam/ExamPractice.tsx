import { useEffect, useReducer, useRef } from 'react'
import { Icon, StoreBadges } from '../../components/home/shared'
import { EXAM_COPY, type ExamCopy } from '../../i18n/exam'
import { track } from '../../lib/analytics'
import { loadKept, loadRound, saveKept, saveRound, storeFrom } from '../../exam/kept'
import type { ExamCode, ExamLang } from '../../exam/pages'
import { START, type Practice, type Round } from '../../exam/practice'
import { ROUNDS, TOPICS, paceMinutes, passLine, scoreRound, type Question, type RoundMode } from '../../exam/round'
import { OPENING, step } from '../../exam/steps'

// The practice itself: pick a round, answer, see why, see the score. Drawn at
// build time on the start, so it must render without touching window. The
// questions are their own files, fetched once the page is on screen.
//
// Nothing here leaves the browser. Analytics hears that a round was started
// or finished, for which state, language and round: never an answer or a score.

const LOAD: Record<ExamCode, Record<ExamLang, () => Promise<{ QUESTIONS: Question[] }>>> = {
  TX: {
    en: () => import('../../exam/questions/tx.en'),
    es: () => import('../../exam/questions/tx.es'),
  },
}

const CARD = 'card-surface rounded-[28px] p-5 sm:p-6 md:p-8'
const HEADING = 'font-display text-xl font-bold tracking-[-0.01em] text-white outline-none sm:text-2xl'
const LABEL = 'text-xs font-semibold uppercase tracking-[0.08em] text-zinc-400'
const PRIMARY = 'rounded-xl bg-[#0a84ff] px-6 py-3.5 font-semibold text-white transition hover:bg-[#2b95ff]'
const SECONDARY = 'rounded-xl border border-white/15 px-6 py-3.5 font-semibold text-zinc-100 transition hover:border-white/30 hover:bg-white/[0.04]'
const LETTERS = ['A', 'B', 'C', 'D']

function Cross({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className={className} aria-hidden>
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  )
}

function Start({
  t,
  missed,
  failed,
  heading,
  onStart,
}: {
  t: ExamCopy
  missed: number
  failed: boolean
  heading: React.Ref<HTMLHeadingElement>
  onStart: (mode: RoundMode) => void
}) {
  const total = (mode: 'quick' | 'full') => ROUNDS[mode].lr + ROUNDS[mode].ic
  const options: { mode: RoundMode; name: string; body: string }[] = [
    { mode: 'quick', name: t.pick.quick.name, body: t.pick.quick.body(paceMinutes(total('quick'))) },
    { mode: 'full', name: t.pick.full.name, body: t.pick.full.body(paceMinutes(total('full'))) },
    ...(missed > 0 ? [{ mode: 'missed' as const, name: t.pick.missed.name(missed), body: t.pick.missed.body }] : []),
  ]

  return (
    <>
      <h2 ref={heading} tabIndex={-1} className={HEADING}>
        {t.pick.heading}
      </h2>
      <ul className="mt-5 space-y-3">
        {options.map(({ mode, name, body }) => (
          <li key={mode} className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="min-w-0">
              <h3 className="font-display text-lg font-semibold tracking-[-0.01em] text-white">{name}</h3>
              <p className="mt-1.5 text-[15px] leading-relaxed text-zinc-400">{body}</p>
            </div>
            <button type="button" onClick={() => onStart(mode)} aria-label={`${t.pick.start}: ${name}`} className={`${PRIMARY} shrink-0`}>
              {t.pick.start}
            </button>
          </li>
        ))}
      </ul>
      {failed && (
        <p role="alert" className="mt-5 rounded-xl border border-[#ff9f0a]/30 bg-[#ff9f0a]/[0.08] px-4 py-3 text-[15px] leading-relaxed text-[#ffe2b0]">
          {t.pick.loadFailed}
        </p>
      )}
      <p className="mt-5 text-sm leading-relaxed text-zinc-400">{t.pick.coverage}</p>
    </>
  )
}

function Asked({
  t,
  lang,
  round,
  question,
  heading,
  onChoose,
  onNext,
  onLeave,
}: {
  t: ExamCopy
  lang: ExamLang
  round: Round
  question: Question
  heading: React.Ref<HTMLHeadingElement>
  onChoose: (choice: number) => void
  onNext: () => void
  onLeave: () => void
}) {
  const q = t.question
  const total = round.ids.length
  const picked: number | undefined = round.answers[question.id]
  const answered = picked !== undefined
  const last = round.at + 1 >= total

  // The choice just pressed is switched off, which would drop the keyboard's
  // place on the page. It moves to the way forward.
  const forward = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (answered) forward.current?.focus({ preventScroll: true })
  }, [answered])

  const look = (choice: number) => {
    if (!answered) return 'border-white/10 bg-white/[0.03] text-zinc-100 hover:border-white/25 hover:bg-white/[0.06]'
    if (choice === question.answer) return 'border-[#30d158]/50 bg-[#30d158]/[0.1] text-white'
    if (choice === picked) return 'border-[#ff453a]/50 bg-[#ff453a]/[0.1] text-white'
    return 'border-white/[0.06] text-zinc-500'
  }

  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <p className={LABEL}>{q.of(round.at + 1, total)}</p>
        <button type="button" onClick={onLeave} className="shrink-0 text-sm text-zinc-400 underline decoration-white/20 underline-offset-4 transition hover:text-white">
          {q.leave}
        </button>
      </div>
      <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/[0.07]" aria-hidden>
        <div className="h-full rounded-full bg-[#0a84ff]" style={{ width: `${((round.at + (answered ? 1 : 0)) / total) * 100}%` }} />
      </div>

      <p className="mt-6 text-[13px] font-semibold text-[#6cb6ff]">{t.topics[question.t]}</p>
      <h2 ref={heading} tabIndex={-1} className={`${HEADING} mt-2 leading-snug`}>
        {question.stem}
      </h2>

      <ul className="mt-5 space-y-2.5">
        {round.orders[question.id].map((choice, place) => (
          <li key={choice}>
            <button
              type="button"
              data-choice=""
              disabled={answered}
              onClick={() => onChoose(choice)}
              className={`flex w-full items-start gap-3 rounded-xl border px-4 py-3.5 text-left text-[16px] leading-relaxed transition ${look(choice)}`}
            >
              <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-md border border-current/30 text-xs font-bold opacity-80" aria-hidden>
                {LETTERS[place]}
              </span>
              <span className="min-w-0 flex-1">{question.choices[choice]}</span>
              {answered && choice === question.answer && <Icon name="check" className="mt-1 h-4 w-4 shrink-0 text-[#30d158]" />}
              {answered && choice === picked && choice !== question.answer && <Cross className="mt-1 h-4 w-4 shrink-0 text-[#ff453a]" />}
            </button>
          </li>
        ))}
      </ul>

      <div aria-live="polite">
        {answered && (
          <div className="mt-6">
            {picked === question.answer ? (
              <p className="text-lg font-semibold text-[#30d158]">{q.right}</p>
            ) : (
              <p className="text-[17px] leading-relaxed text-zinc-100">
                <strong className="font-semibold text-[#ff6961]">{q.wrong}</strong> {q.answerIs} <strong className="font-semibold text-white">{question.choices[question.answer]}</strong>
              </p>
            )}

            <h3 className={`${LABEL} mt-6`}>{q.why}</h3>
            <p className="mt-2 text-[16px] leading-relaxed text-zinc-200">{question.why}</p>

            <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5">
              <h3 className={LABEL}>{q.law}</h3>
              <p className="mt-2 font-semibold text-white">{question.cite}</p>
              <p className="mt-4 text-[13px] text-zinc-400">{q.lawWords}</p>
              <blockquote className="mt-1.5 border-l-2 border-[#0a84ff]/60 pl-4 text-[15px] leading-relaxed text-zinc-200">{question.quote}</blockquote>
              {question.quoteEn && (
                <details className="mt-4 text-[14px] leading-relaxed text-zinc-400">
                  <summary className="cursor-pointer text-zinc-300 underline decoration-white/20 underline-offset-4">{q.official}</summary>
                  <p lang={lang === 'es' ? 'en' : undefined} className="mt-2 border-l-2 border-white/15 pl-4">
                    {question.quoteEn}
                  </p>
                </details>
              )}
            </div>

            <button ref={forward} type="button" onClick={onNext} className={`${PRIMARY} mt-6 w-full sm:w-auto`}>
              {last ? q.finish : q.next}
            </button>
          </div>
        )}
      </div>
    </>
  )
}

function Scored({
  t,
  round,
  byId,
  missedKept,
  heading,
  onStart,
  onHome,
}: {
  t: ExamCopy
  round: Round
  byId: Record<string, Question>
  missedKept: number
  heading: React.Ref<HTMLHeadingElement>
  onStart: (mode: RoundMode) => void
  onHome: () => void
}) {
  const r = t.result
  const score = scoreRound(round.ids, round.answers, byId)
  const percent = score.total > 0 ? Math.round((score.right / score.total) * 100) : 0
  // The 70% line and the time only mean something for a round answered to
  // the end, and not for one made of the questions missed before.
  const whole = round.mode !== 'missed' && score.total === round.ids.length
  const took = Math.max(1, Math.round(((round.endedAt ?? round.startedAt) - round.startedAt) / 60000))
  const passed = score.right >= passLine(score.total)

  return (
    <>
      <h2 ref={heading} tabIndex={-1} className="font-display text-3xl font-bold tracking-[-0.02em] text-white outline-none md:text-4xl">
        {r.title(score.right, score.total)}
      </h2>
      <div className="relative mt-5 h-2.5 rounded-full bg-white/[0.08]" aria-hidden>
        <div className={`h-full rounded-full ${passed ? 'bg-[#30d158]' : 'bg-[#ff9f0a]'}`} style={{ width: `${percent}%` }} />
        <div className="absolute -top-1 h-[18px] w-0.5 rounded-full bg-white/70" style={{ left: '70%' }} />
      </div>
      <p className="mt-4 text-[17px] leading-relaxed text-zinc-100">{r.percent(percent)}</p>
      {whole && (
        <>
          <p className="mt-1.5 text-[15px] leading-relaxed text-zinc-400">{r.line(score.total, passLine(score.total))}</p>
          <p className="mt-1.5 text-[15px] leading-relaxed text-zinc-400">{r.time(took, paceMinutes(score.total), score.total)}</p>
        </>
      )}
      <p className="mt-4 text-sm leading-relaxed text-zinc-400">{r.caution}</p>

      <h3 className={`${LABEL} mt-8`}>{r.byTopic}</h3>
      <dl className="mt-3 divide-y divide-white/[0.07] rounded-2xl border border-white/10 bg-white/[0.03]">
        {TOPICS.filter((topic) => score.byTopic[topic].total > 0).map((topic) => (
          <div key={topic} className="flex items-center justify-between gap-4 px-4 py-3 sm:px-5">
            <dt className="min-w-0 text-[15px] text-zinc-200">{t.topics[topic]}</dt>
            <dd className="shrink-0 font-semibold tabular-nums text-white">{r.ofTotal(score.byTopic[topic].right, score.byTopic[topic].total)}</dd>
          </div>
        ))}
      </dl>

      {score.missed.length === 0 ? (
        <p className="mt-8 rounded-xl border border-[#30d158]/30 bg-[#30d158]/[0.08] px-4 py-3 text-[15px] leading-relaxed text-[#c9f7d4]">{r.allRight}</p>
      ) : (
        <>
          <h3 className={`${LABEL} mt-8`}>{r.again}</h3>
          <ul className="mt-3 space-y-3">
            {score.missed.map((id) => (
              <li key={id} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5">
                <p className="text-[15px] leading-relaxed text-zinc-200">{byId[id].stem}</p>
                <p className="mt-2.5 text-[15px] leading-relaxed text-white">
                  <span className="text-zinc-400">{r.answer}</span> {byId[id].choices[byId[id].answer]}
                </p>
                <p className="mt-1.5 text-[13px] text-zinc-400">{byId[id].cite}</p>
              </li>
            ))}
          </ul>
        </>
      )}

      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        {missedKept > 0 && (
          <button type="button" onClick={() => onStart('missed')} className={PRIMARY}>
            {r.practiceMissed}
          </button>
        )}
        <button type="button" onClick={onHome} className={missedKept > 0 ? SECONDARY : PRIMARY}>
          {r.another}
        </button>
      </div>

      <div className="mt-10 border-t border-white/[0.07] pt-8">
        <h3 className="font-display text-lg font-semibold tracking-[-0.01em] text-white">{t.app.title}</h3>
        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-zinc-400">{t.app.body}</p>
        <StoreBadges placement="exam_result" className="mt-5" />
      </div>
    </>
  )
}

export default function ExamPractice({
  code,
  lang,
  initial = START,
  questions: given,
}: {
  code: ExamCode
  lang: ExamLang
  // Tests draw a step by handing it over, with the questions it needs.
  initial?: Practice
  questions?: Question[]
}) {
  const t = EXAM_COPY[lang]
  const [state, send] = useReducer(step, { ...OPENING, practice: initial, questions: given ?? null })
  const { practice, questions, failed, restored } = state
  const { view, round, kept } = practice
  const card = useRef<HTMLDivElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)

  // The questions, and with them what this browser kept from earlier visits.
  useEffect(() => {
    if (given) return
    let live = true
    LOAD[code][lang]().then(
      ({ QUESTIONS }) => {
        if (!live) return
        const known = new Set(QUESTIONS.map((q) => q.id))
        send({
          type: 'loaded',
          questions: QUESTIONS,
          kept: loadKept(storeFrom(() => window.localStorage)),
          open: loadRound(
            storeFrom(() => window.sessionStorage),
            (id) => known.has(id),
          ),
        })
      },
      () => live && send({ type: 'failed' }),
    )
    return () => {
      live = false
    }
  }, [code, lang, given])

  useEffect(() => {
    if (!restored) return
    saveKept(
      storeFrom(() => window.localStorage),
      practice.kept,
    )
    saveRound(
      storeFrom(() => window.sessionStorage),
      practice,
    )
  }, [practice, restored])

  // A new step starts at its top, for the eye and for a screen reader.
  const at = round?.at ?? -1
  const shown = useRef({ view, at })
  useEffect(() => {
    if (shown.current.view === view && shown.current.at === at) return
    shown.current = { view, at }
    const top = card.current?.getBoundingClientRect().top ?? 0
    if (top < 0 || top > window.innerHeight * 0.6) card.current?.scrollIntoView({ block: 'start' })
    heading.current?.focus({ preventScroll: true })
  }, [view, at])

  const byId = Object.fromEntries((questions ?? []).map((q) => [q.id, q]))
  const missedKept = kept.missed.filter((id) => id in byId).length
  const question = round ? byId[round.ids[round.at]] : undefined
  const told = { state: code, lang }

  const onStart = (mode: RoundMode) => {
    track('marketing_exam_round_started', { ...told, mode })
    send({ type: 'start', mode, seed: Math.floor(Math.random() * 4294967296), now: Date.now() })
  }
  const onNext = () => {
    if (round && round.at + 1 >= round.ids.length) track('marketing_exam_round_finished', { ...told, mode: round.mode })
    send({ type: 'next', now: Date.now() })
  }

  return (
    <div ref={card} className={`${CARD} scroll-mt-4`}>
      {view === 'question' && round && question ? (
        <Asked
          t={t}
          lang={lang}
          round={round}
          question={question}
          heading={heading}
          onChoose={(choice) => send({ type: 'choose', choice })}
          onNext={onNext}
          onLeave={() => send({ type: 'leave', now: Date.now() })}
        />
      ) : view === 'result' && round && questions ? (
        <Scored t={t} round={round} byId={byId} missedKept={missedKept} heading={heading} onStart={onStart} onHome={() => send({ type: 'home' })} />
      ) : (
        <Start t={t} missed={missedKept} failed={failed} heading={heading} onStart={onStart} />
      )}
    </div>
  )
}
