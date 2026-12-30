import type { TaxLang } from '../../tax/pages'

// The last estimated payment for 2026 falls on January 15, 2027: after the
// year the page estimates has ended, and before the first date of the 2027
// plan. The state pages say so until the day a filed return can stand in for
// the payment has passed. 2026 Form 1040-ES: "You don't have to make the
// payment due January 15, 2027, if you file your 2026 tax return by February
// 1, 2027, and pay the entire balance due with your return."
//
// What the note leaves out, on purpose:
//   - A state's date and a state's way to skip the payment. The states differ
//     (Iowa's last payment is due at the end of the month, Hawaii's on the
//     20th), and a state's rule for skipping need not match the federal one.
//     The 2028 row of the plan is no guide either: it says January 18 because
//     January 15, 2028 is a Saturday and the Monday is a holiday.
//   - An amount. The page does not know what was already paid for 2026.
//
// The wording lives here and not in src/i18n/tax.*: those files are copied
// into the server, and this note belongs to the site for a few weeks. After
// February 1, 2027 this file, JanuaryPaymentNote.tsx, their tests and the two
// lines in TaxCalculator.tsx can be deleted.

// The end of February 1, 2027 in US Eastern time, five hours behind UTC in
// winter.
const OPEN_UNTIL = Date.UTC(2027, 1, 2, 5)

export const januaryPaymentIsOpen = (now: number): boolean => now < OPEN_UNTIL

type Copy = {
  lead: string
  federal: string
  state: (state: string) => string
}

export const JANUARY_PAYMENT_COPY: Record<TaxLang, Copy> = {
  en: {
    lead: 'Still open for 2026:',
    federal:
      'the last federal estimated payment is due January 15, 2027. You can skip it if you file your 2026 return by February 1, 2027 and pay everything you owe with it.',
    state: (state) => `${state} may also want a last 2026 payment in January. Check its 2026 estimated tax form for the date.`,
  },
  es: {
    lead: 'Todavía abierto para 2026:',
    federal:
      'el último pago federal estimado vence el 15 de enero de 2027. Puedes omitirlo si presentas tu declaración de 2026 a más tardar el 1 de febrero de 2027 y pagas con ella todo lo que debes.',
    state: (state) => `${state} también puede pedir un último pago de 2026 en enero. Revisa la fecha en su formulario de impuestos estimados de 2026.`,
  },
}
