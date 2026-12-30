import { useId, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { Icon, trackStore, useStoreUrl } from '../../components/home/shared'
import { TAX_COPY } from '../../i18n/tax'
import { track } from '../../lib/analytics'
import { STARTING_ANSWERS, calculatorView, type Answers } from '../../tax/calculatorView'
import type { FilingStatus } from '../../tax/federal'
import { stateFacts } from '../../tax/facts'
import { statePage, type TaxLang } from '../../tax/pages'
import type { StateCode } from '../../tax/state'
import JanuaryPaymentNote from './JanuaryPaymentNote'
import { januaryPaymentIsOpen } from './januaryPayment'
import { dollars } from './money'

// The calculator on a state's page: the form, and what the engine makes of
// it. Drawn at build time on the starting answers, so it must render without
// touching window. What is typed stays in the browser: analytics hears that
// the calculator was used and for which state, never an amount.

const CARD = 'card-surface rounded-[28px] p-5 sm:p-6 md:p-8'
const CARD_HEADING = 'font-display text-xl font-bold tracking-[-0.01em] text-white'
const HINT = 'mt-2 text-[13px] leading-relaxed text-zinc-400'
const NOTE = 'mt-5 text-sm leading-relaxed text-zinc-400'

const STATUSES: FilingStatus[] = ['single', 'joint', 'head']

// Nothing to listen for: the day is read once, when the browser draws the page.
const noSubscribe = () => () => {}

// More children than this and the page stops counting up.
const MOST_CHILDREN = 12

function MoneyField({ label, hint, note, value, onChange }: { label: string; hint?: string; note?: string; value: string; onChange: (value: string) => void }) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-zinc-200">
        {label}
      </label>
      <div className="relative mt-2">
        <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-display text-lg font-semibold text-zinc-500" aria-hidden>
          $
        </span>
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-describedby={hint ? `${id}-hint` : undefined}
          className="w-full rounded-xl border border-white/10 bg-white/[0.04] py-3 pl-9 pr-4 font-display text-lg font-semibold tabular-nums text-white outline-none transition focus:border-[#0a84ff] focus:bg-white/[0.07]"
        />
      </div>
      {hint && (
        <p id={`${id}-hint`} className={HINT}>
          {hint}
        </p>
      )}
      {note && <p className={`${HINT} text-[#ffd591]`}>{note}</p>}
    </div>
  )
}

// A count set with two buttons, so nothing is typed.
function CountField({
  label,
  hint,
  value,
  fewer,
  more,
  most = MOST_CHILDREN,
  onChange,
}: {
  label: string
  hint: string
  value: number
  fewer: string
  more: string
  // The count stops here. Without it, at MOST_CHILDREN.
  most?: number
  onChange: (value: number) => void
}) {
  const id = useId()
  const button =
    'flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] font-display text-xl font-semibold text-white transition hover:bg-white/[0.1] disabled:opacity-30 disabled:hover:bg-white/[0.04]'
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <p id={id} className="text-sm font-medium text-zinc-200">
          {label}
        </p>
        <p className="mt-1 text-[13px] leading-relaxed text-zinc-400">{hint}</p>
      </div>
      <div className="flex shrink-0 items-center gap-2" role="group" aria-labelledby={id}>
        <button type="button" className={button} aria-label={fewer} disabled={value <= 0} onClick={() => onChange(value - 1)}>
          {'\u2212'}
        </button>
        <output className="w-7 text-center font-display text-lg font-semibold tabular-nums text-white" aria-live="polite">
          {value}
        </output>
        <button type="button" className={button} aria-label={more} disabled={value >= most} onClick={() => onChange(value + 1)}>
          +
        </button>
      </div>
    </div>
  )
}

function Line({ label, note, amount, minus = false, strong = false }: { label: string; note?: string; amount: number; minus?: boolean; strong?: boolean }) {
  return (
    <li className={`flex items-baseline justify-between gap-4 py-3.5 ${strong ? 'font-semibold text-white' : 'text-zinc-300'}`}>
      <span>
        {label}
        {note && <small className="mt-0.5 block text-[13px] font-normal text-zinc-500">{note}</small>}
      </span>
      <b className={`shrink-0 font-semibold tabular-nums ${minus ? 'text-[#30d158]' : 'text-white'}`}>{(minus ? '\u2212' : '') + dollars(amount)}</b>
    </li>
  )
}

export default function TaxCalculator({ code, lang, initial = STARTING_ANSWERS }: { code: StateCode; lang: TaxLang; initial?: Answers }) {
  const t = TAX_COPY[lang]
  const name = statePage(code).name[lang]
  const storeUrl = useStoreUrl('tax_put_away')
  const [answers, setAnswers] = useState(initial)
  const used = useRef(false)
  // Read in the browser only. The built page never carries the note, so no
  // stored copy of it says the payment is open after the day has passed.
  const januaryOpen = useSyncExternalStore(
    noSubscribe,
    () => januaryPaymentIsOpen(Date.now()),
    () => false,
  )
  const filingId = useId()
  const jobId = useId()

  const set =
    <K extends keyof Answers>(key: K) =>
    (value: Answers[K]) => {
      setAnswers((before) => ({ ...before, [key]: value }))
      if (!used.current) {
        used.current = true
        track('marketing_tax_calculator_used', { placement: 'tax_calculator', state: code, lang })
      }
    }

  const view = calculatorView(code, answers)
  const joint = answers.filingStatus === 'joint'
  const back = view.totalTax < -0.5
  // Who is owed what is spelled out when paychecks covered part of the tax,
  // and when the IRS part or the state part comes back, with or without tax
  // owed to the other.
  const comesBack = view.leftToPay.federal < -0.5 || view.leftToPay.state < -0.5
  const saysWhatIsLeft = view.withheld > 0 || comesBack
  // Nothing to put away, and the reason is money the paychecks alone would
  // have brought back. Without a paycheck the reason is the credits.
  const paychecksPaidIt = view.nothingLeftToPay && answers.hasJob
  const { creditsCounted, creditsLeftOut } = stateFacts(code, lang)

  const planNotes: string[] = [t.plan.federal[view.plan.federal]]
  if (view.incomeTaxState) planNotes.push(t.plan.state[view.plan.state](name))
  if (view.plan.rows.length > 0) planNotes.push(t.plan.roundedUp)
  if (view.withheld > 0) planNotes.push(t.plan.withheld)
  planNotes.push(t.plan.readAgain)

  const part = (amount: number) => ({ amount: dollars(amount), back: amount < 0 })
  const paid = (amount: number): ReactNode => (amount > 0 ? '$' + amount.toLocaleString('en-US') : t.plan.none)

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-start">
      <form className={`${CARD} min-w-0 space-y-7`} autoComplete="off" onSubmit={(e) => e.preventDefault()}>
        <h2 className={CARD_HEADING}>{t.form.heading}</h2>

        <div>
          <p id={filingId} className="text-sm font-medium text-zinc-200">
            {t.form.filing}
          </p>
          <div className="mt-2 grid grid-cols-3 gap-1 rounded-xl bg-white/[0.05] p-1" role="radiogroup" aria-labelledby={filingId}>
            {STATUSES.map((status) => (
              <button
                key={status}
                type="button"
                role="radio"
                aria-checked={answers.filingStatus === status}
                onClick={() => set('filingStatus')(status)}
                className={`rounded-lg px-1.5 py-2.5 text-[13px] font-semibold leading-tight transition sm:text-sm ${
                  answers.filingStatus === status ? 'bg-white/[0.14] text-white shadow' : 'text-zinc-400 hover:text-white'
                }`}
              >
                {t.form.status[status]}
              </button>
            ))}
          </div>
        </div>

        <MoneyField label={t.form.profit} hint={t.form.profitHint} value={answers.profit} onChange={set('profit')} />
        <MoneyField
          label={t.form.tips}
          hint={t.form.tipsHint}
          note={view.tipsHeldToProfit ? t.form.tipsHeld : undefined}
          value={answers.tips}
          onChange={set('tips')}
        />

        <div className="space-y-6 border-t border-white/[0.07] pt-6">
          <CountField
            label={t.form.children}
            hint={t.form.childrenHint}
            value={answers.children}
            fewer={t.form.oneFewer(t.form.children)}
            more={t.form.oneMore(t.form.children)}
            onChange={set('children')}
          />
          {view.youngChildUnder !== null && answers.children > 0 && (
            <CountField
              label={t.form.youngChildren(view.youngChildUnder)}
              hint={t.form.youngChildrenHint(name)}
              value={view.youngChildren}
              fewer={t.form.oneFewer(t.form.youngChildren(view.youngChildUnder))}
              more={t.form.oneMore(t.form.youngChildren(view.youngChildUnder))}
              most={answers.children}
              onChange={set('youngChildren')}
            />
          )}
          <CountField
            label={t.form.olderChildren}
            hint={t.form.olderChildrenHint}
            value={answers.olderChildren}
            fewer={t.form.oneFewer(t.form.olderChildren)}
            more={t.form.oneMore(t.form.olderChildren)}
            onChange={set('olderChildren')}
          />
          {answers.filingStatus === 'single' && view.dependents > 0 && <p className="text-[13px] leading-relaxed text-[#ffd591]">{t.form.singleParent}</p>}
        </div>

        <div className="border-t border-white/[0.07] pt-6">
          <label htmlFor={jobId} className="flex cursor-pointer items-start gap-3">
            <input
              id={jobId}
              type="checkbox"
              checked={answers.hasJob}
              onChange={(e) => set('hasJob')(e.target.checked)}
              className="mt-0.5 h-5 w-5 shrink-0 accent-[#0a84ff]"
            />
            <span className="text-sm font-medium text-zinc-200">
              {t.form.hasJob}
              <span className="mt-1 block text-[13px] font-normal text-zinc-400">{t.form.hasJobHint}</span>
            </span>
          </label>
        </div>

        {answers.hasJob && (
          <div className="space-y-7">
            <MoneyField label={t.form.wages} hint={t.form.wagesHint} value={answers.wages} onChange={set('wages')} />
            {joint && <MoneyField label={t.form.spouseWages} value={answers.spouseWages} onChange={set('spouseWages')} />}
            <MoneyField label={t.form.federalWithheld} hint={t.form.federalWithheldHint} value={answers.federalWithheld} onChange={set('federalWithheld')} />
            {view.incomeTaxState && (
              <MoneyField label={t.form.stateWithheld} hint={t.form.stateWithheldHint} value={answers.stateWithheld} onChange={set('stateWithheld')} />
            )}
          </div>
        )}
      </form>

      <div className="min-w-0 space-y-6" aria-live="polite">
        <div className={CARD}>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">{back ? t.result.totalBack : t.result.total}</p>
          <p
            className={`mt-3 font-display text-[clamp(3rem,8vw,4.5rem)] font-extrabold leading-none tracking-[-0.04em] tabular-nums ${back ? 'text-[#30d158]' : 'text-white'}`}
          >
            {dollars(view.totalTax)}
          </p>
          {back && <p className="mt-4 text-[15px] leading-relaxed text-zinc-300">{t.result.backNote}</p>}
          <ul className="mt-6 divide-y divide-white/[0.07] border-t border-white/[0.07]">
            <Line label={t.result.selfEmployment} note={t.result.selfEmploymentNote} amount={view.selfEmploymentTax} />
            <Line label={t.result.federalIncome} amount={view.federalIncomeTax} />
            {view.childTaxCredit > 0 && <Line label={t.result.childTaxCredit} note={t.result.childTaxCreditNote} amount={view.childTaxCredit} minus />}
            {view.earnedIncomeCredit > 0 && (
              <Line label={t.result.earnedIncomeCredit} note={t.result.earnedIncomeCreditNote} amount={view.earnedIncomeCredit} minus />
            )}
            {view.additionalMedicareTax > 0 && <Line label={t.result.additionalMedicare} note={t.result.additionalMedicareNote} amount={view.additionalMedicareTax} />}
            <Line label={t.result.stateIncome(name)} note={view.incomeTaxState ? undefined : t.result.noIncomeTax(name)} amount={view.stateIncomeTax} />
            {view.stateCredits > 0 && (
              <Line
                label={t.result.stateCredits(name)}
                note={creditsCounted ? t.result.stateCreditsNote(creditsCounted) : undefined}
                amount={view.stateCredits}
                minus
              />
            )}
            {view.withheld > 0 && (
              <>
                <Line label={t.result.sum} amount={view.totalTax} minus={back} strong />
                <Line label={t.result.withheld} amount={view.withheld} minus />
              </>
            )}
          </ul>
          {saysWhatIsLeft && (
            <p className={NOTE}>
              {t.result.left(part(view.leftToPay.federal), view.incomeTaxState && Math.abs(view.leftToPay.state) >= 0.5 ? { name, ...part(view.leftToPay.state) } : null)}
            </p>
          )}
        </div>

        {view.putAway && (
          <div className="rounded-[28px] border border-[#0a84ff]/35 bg-[#0a84ff]/[0.09] p-6 md:p-8">
            <h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-white md:text-[1.7rem]">{t.putAway.title(view.putAway.percent)}</h2>
            <p className="mt-3 leading-relaxed text-zinc-200">
              {!answers.hasJob
                ? (view.putAway.byWhatIsLeft && comesBack ? t.putAway.plainLeft : t.putAway.plain)(
                    dollars(view.putAway.tax),
                    dollars(view.profit),
                    view.putAway.percent,
                  )
                : view.putAway.byWhatIsLeft
                  ? t.putAway.withJobLeft(dollars(view.putAway.tax), dollars(view.profit))
                  : t.putAway.withJob(dollars(view.putAway.tax), dollars(view.profit))}
            </p>
            <p className="mt-3 leading-relaxed text-zinc-300">
              {t.putAway.appBefore}
              <b className="font-semibold text-white">{view.putAway.percent}%</b>
              {t.putAway.appAfter}
            </p>
            <a
              href={storeUrl}
              onClick={() => trackStore('tax_put_away', 'auto')}
              className="group mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-[#0a84ff] px-6 py-3.5 font-semibold text-white transition hover:bg-[#2b95ff]"
            >
              {t.putAway.cta}
              <Icon name="arrow" className="h-4 w-4 transition group-hover:translate-x-0.5" />
            </a>
          </div>
        )}

        {paychecksPaidIt && (
          <p className="rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-4 text-[15px] leading-relaxed text-zinc-300">{t.putAway.noneLeft}</p>
        )}

        {!view.putAway && !paychecksPaidIt && view.dependents > 0 && view.profit > 0 && (
          <p className="rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-4 text-[15px] leading-relaxed text-zinc-300">{t.putAway.noneWithChildren}</p>
        )}

        {view.tipsDeduction > 0 && (
          <p className="rounded-2xl border border-[#30d158]/30 bg-[#30d158]/[0.08] px-5 py-4 text-[15px] leading-relaxed text-[#c9f7d4]">
            {t.tipsLine(dollars(view.tipsDeduction))}
          </p>
        )}

        {januaryOpen && <JanuaryPaymentNote code={code} lang={lang} />}

        <div className={CARD}>
          <h2 className={CARD_HEADING}>{t.plan.heading}</h2>
          {view.plan.rows.length > 0 && (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-[13px] sm:text-[15px]">
                <thead>
                  <tr className="text-xs text-zinc-400 sm:text-[13px]">
                    <th scope="col" className="py-2.5 pr-1.5 sm:pr-3 font-semibold">
                      {t.plan.due}
                    </th>
                    <th scope="col" className="px-1.5 sm:px-3 py-2.5 text-right font-semibold">
                      {t.plan.irs}
                    </th>
                    {view.incomeTaxState && (
                      <th scope="col" className="px-1.5 sm:px-3 py-2.5 text-right font-semibold">
                        {name}
                      </th>
                    )}
                    <th scope="col" className="py-2.5 pl-1.5 sm:pl-3 text-right font-semibold">
                      {t.plan.together}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {view.plan.rows.map((row) => (
                    <tr key={row.due} className="border-t border-white/[0.07]">
                      <th scope="row" className="whitespace-nowrap py-3 pr-1.5 sm:pr-3 font-medium text-zinc-200">
                        {t.date(row.due)}
                      </th>
                      <td className="px-1.5 sm:px-3 py-3 text-right tabular-nums text-zinc-300">{paid(row.federal)}</td>
                      {view.incomeTaxState && <td className="px-1.5 sm:px-3 py-3 text-right tabular-nums text-zinc-300">{paid(row.state)}</td>}
                      <td className="py-3 pl-1.5 sm:pl-3 text-right font-semibold tabular-nums text-white">{'$' + row.together.toLocaleString('en-US')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className={NOTE}>{planNotes.join(' ')}</p>
        </div>

        <div className={CARD}>
          <h2 className={CARD_HEADING}>{t.notIn.heading}</h2>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-[15px] leading-relaxed text-zinc-400 marker:text-zinc-600">
            <li>{view.dependents > 0 ? t.notIn.withChildren : view.incomeTaxState ? t.notIn.noChildrenWithState : t.notIn.noChildren}</li>
            {creditsLeftOut && <li>{t.notIn.stateCreditsLeftOut(creditsLeftOut, name)}</li>}
            <li>{t.notIn.otherDependents}</li>
            <li>{t.notIn.itemized}</li>
            {view.notInThisEstimate.map((tax) => (
              <li key={tax}>{t.notIn.other[tax]}</li>
            ))}
            <li>{t.notIn.penalty}</li>
            <li>{t.notIn.payments}</li>
          </ul>
        </div>
      </div>
    </div>
  )
}
