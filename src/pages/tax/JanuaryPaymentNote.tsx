import { statePage, type TaxLang } from '../../tax/pages'
import type { StateCode } from '../../tax/state'
import { JANUARY_PAYMENT_COPY } from './januaryPayment'

// The note above the 2027 payment plan while the last payment for 2026 is
// still to come. The state line is for the states that take estimated
// payments, which are the states with an income tax.
export default function JanuaryPaymentNote({ code, lang }: { code: StateCode; lang: TaxLang }) {
  const t = JANUARY_PAYMENT_COPY[lang]
  const page = statePage(code)
  return (
    <div className="rounded-2xl border border-[#ffd591]/30 bg-[#ffd591]/[0.08] px-5 py-4 text-[15px] leading-relaxed text-[#ffe9c4]">
      <p>
        <b className="font-semibold text-white">{t.lead}</b> {t.federal}
      </p>
      {page.incomeTax && <p className="mt-2">{t.state(page.name[lang])}</p>}
    </div>
  )
}
