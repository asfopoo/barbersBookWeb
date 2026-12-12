// Plain words for the no-show protection review page: money, dates, and what
// the server's codes (blocks, pause reasons, event types) mean to a person.
import { usd } from './affiliateFormat';

export type Tone = 'plain' | 'good' | 'warn' | 'bad';

const DAY_MS = 24 * 60 * 60 * 1000;

// Money and dates

/** Cents from the API, shown as dollars. */
export function cents(value: number | null | undefined): string {
  return usd((Number(value) || 0) / 100);
}

/** Card processing kept from each fee, as "3.5% + $0.50", or "3.5%" when nothing is fixed. */
export function cardCost(settings: { cardFeePercent: number; cardFeeFixedCents: number }): string {
  const percent = `${Number(settings.cardFeePercent) || 0}%`;
  return settings.cardFeeFixedCents > 0 ? `${percent} + ${cents(settings.cardFeeFixedCents)}` : percent;
}

/** A barber's fee, which the API sends in whole dollars. */
export function feeDollars(value: number): string {
  return Number.isInteger(value) ? `$${value}` : usd(value);
}

/** Date and time in the browser's own timezone. */
export function localDateTime(iso: string | null | undefined): string {
  if (!iso) return '';
  return new Date(iso).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function localDate(iso: string | null | undefined): string {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

/** "5 min ago", "3 hours ago", "in 2 days". `now` is when the page loaded its data. */
export function relativeTime(iso: string | null | undefined, now: number): string {
  if (!iso) return '';
  const ms = now - new Date(iso).getTime();
  const mins = Math.round(Math.abs(ms) / 60000);
  if (mins < 1) return 'just now';
  let text: string;
  if (mins < 60) {
    text = `${mins} min`;
  } else if (mins < 36 * 60) {
    const hours = Math.round(mins / 60);
    text = `${hours} ${hours === 1 ? 'hour' : 'hours'}`;
  } else {
    const days = Math.round(mins / (24 * 60));
    text = `${days} days`;
  }
  return ms < 0 ? `in ${text}` : `${text} ago`;
}

/** An appointment's own calendar date ("2026-12-14") and start ("14:30"), as the barber sees them. */
export function appointmentWhen(date: string | null, start: string | null): string {
  if (!date) return 'Appointment no longer exists';
  const [y, m, d] = date.split('-').map(Number);
  const day = new Date(y, (m || 1) - 1, d || 1).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
  if (!start) return day;
  const [h, min] = start.split(':').map(Number);
  const time = new Date(2000, 0, 1, h || 0, min || 0).toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
  return `${day}, ${time}`;
}

/** When the review clock runs out: the last review plus the allowed days. */
export function reviewDueAt(lastReviewedAt: string | null, maxAgeDays: number): string | null {
  if (!lastReviewedAt) return null;
  return new Date(new Date(lastReviewedAt).getTime() + maxAgeDays * DAY_MS).toISOString();
}

export function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** "card_failures" to "card failures", for a code this page has no words for. */
function spaced(code: unknown): string {
  return String(code ?? '').replace(/_/g, ' ');
}

function sentence(code: unknown): string {
  const text = spaced(code);
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : '';
}

// Why a barber cannot be approved yet

export function approvalBlockWords(block: string, facts: { daysOnApp?: number; minTenureDays: number }): string {
  switch (block) {
    case 'deleted':
      return 'This account was deleted.';
    case 'not_premium':
      return 'Not on Premium.';
    case 'too_new':
      return facts.daysOnApp == null
        ? `On the app less than ${facts.minTenureDays} days.`
        : `On the app ${plural(facts.daysOnApp, 'day', 'days')}. Needs ${facts.minTenureDays}.`;
    case 'charge_guard':
      return 'Card processing is stopped on this account after unusual card activity.';
    default:
      return `${sentence(block)}.`;
  }
}

// Why something is paused

export function pauseReasonWords(reason: string | null): string {
  switch (reason) {
    case 'owner':
      return 'You paused this barber.';
    case 'card_failures':
      return 'Too many cards were declined on their booking page in one hour. That is what card testing looks like.';
    case 'dispute':
      return 'A client disputed a no-show charge.';
    case 'charge_limit':
      return 'They hit the limit on no-show charges.';
    case 'card_passed_around':
      return 'The same card was saved with several barbers in one day.';
    case 'self_payment':
      return 'A no-show charge looked like the barber paying themselves. Nothing was charged. If you resume them, that charge can go through.';
    case null:
      return 'No reason was recorded.';
    default:
      return `${sentence(reason)}.`;
  }
}

/** One sign that a barber may be paying themselves. */
export function riskSignWords(sign: string): string {
  switch (sign) {
    case 'own_contact':
      return "the client's phone or email is the barber's own";
    case 'same_network':
      return "the card was typed in on a network the barber's app uses";
    case 'card_on_several_clients':
      return 'the same card is saved under several of their clients';
    default:
      return spaced(sign);
  }
}

/** The signs on a pause or a charge, as one line. Empty when there are none. The server sends a list or a comma-joined string. */
export function riskSignsLine(signs: unknown): string {
  const list = Array.isArray(signs)
    ? signs.map(String)
    : typeof signs === 'string'
      ? signs.split(',').map((s) => s.trim())
      : [];
  return list
    .filter(Boolean)
    .map(riskSignWords)
    .join('; ');
}

/** Where a barber's ID check stands, in a few words. */
export function identityWords(
  identity: { required: boolean; state: string; failures: number; idName?: string | null; nameMatches?: boolean | null },
  maxTries: number,
): { text: string; tone: Tone } {
  if (identity.state === 'verified') {
    if (identity.nameMatches === false) {
      return { text: `Passed, but the name on the ID is ${identity.idName ?? 'different'}`, tone: 'warn' };
    }
    return { text: 'Passed', tone: 'good' };
  }
  if (!identity.required) return { text: 'Not needed', tone: 'plain' };
  const tries = identity.failures > 0 ? `, failed ${identity.failures} of ${maxTries}` : '';
  switch (identity.state) {
    case 'processing':
      return { text: 'Being checked by Stripe', tone: 'plain' };
    case 'failed':
      return identity.failures >= maxTries
        ? { text: `Failed ${identity.failures} times, out of tries`, tone: 'bad' }
        : { text: `Failed ${identity.failures} of ${maxTries} tries`, tone: 'warn' };
    case 'started':
      return { text: `Opened, not finished${tries}`, tone: 'plain' };
    default:
      return { text: `Not started${tries}`, tone: 'plain' };
  }
}

export function platformPauseWords(reason: string | null): string {
  switch (reason) {
    case 'owner':
      return 'You paused everything.';
    case 'card_failures':
      return 'Too many cards were declined across all booking pages in one hour.';
    case null:
      return 'No reason was recorded.';
    default:
      return `${sentence(reason)}.`;
  }
}

/** The server paused it on its own, so it deserves a closer look than a pause the owner chose. */
export function pausedByServer(reason: string | null): boolean {
  return reason !== 'owner';
}

// Charges

const DISPUTE_CLOSED = new Set(['won', 'lost', 'warning_closed', 'closed']);

export function disputeIsOpen(charge: { status: string; disputeStatus: string | null }): boolean {
  return charge.status === 'disputed' && !DISPUTE_CLOSED.has(charge.disputeStatus ?? '');
}

export function disputeStatusWords(status: string | null): string {
  switch (status) {
    case 'needs_response':
    case 'warning_needs_response':
      return 'Needs your answer in Stripe';
    case 'under_review':
    case 'warning_under_review':
      return 'The bank is reviewing it';
    case 'won':
      return 'You won';
    case 'lost':
      return 'You lost';
    case 'warning_closed':
    case 'closed':
      return 'Closed';
    case null:
      return 'Open';
    default:
      return sentence(status);
  }
}

export function chargeStatusWords(status: string): { label: string; tone: Tone } {
  switch (status) {
    case 'pending':
      return { label: 'In progress', tone: 'plain' };
    case 'succeeded':
      return { label: 'Charged', tone: 'good' };
    case 'failed':
      return { label: 'Failed', tone: 'plain' };
    case 'refunded':
      return { label: 'Refunded', tone: 'plain' };
    case 'disputed':
      return { label: 'Disputed', tone: 'bad' };
    default:
      return { label: sentence(status), tone: 'plain' };
  }
}

/**
 * Where the barber's share of a charge stands. `waiting` says what a held
 * share is waiting on besides its date, when it is waiting on the owner.
 */
export function payoutWords(
  charge: {
    status: string
    transferStatus: string
    transferDueAt: string | null
    transferredAt: string | null
  },
  waiting?: 'first_payout' | 'review' | null,
): { text: string; tone: Tone } {
  if (charge.status === 'failed') return { text: 'Nothing to pay', tone: 'plain' };
  if (charge.status === 'pending') return { text: 'Waiting on the charge', tone: 'plain' };
  const takenBack = charge.status === 'refunded' || charge.status === 'disputed';
  switch (charge.transferStatus) {
    case 'held':
      if (!takenBack && waiting === 'first_payout') {
        return { text: "Held: waiting for your OK on this barber's first payout", tone: 'warn' };
      }
      if (!takenBack && waiting === 'review') {
        return { text: 'Held: your review is overdue', tone: 'warn' };
      }
      return {
        text: charge.transferDueAt ? `Held until ${localDate(charge.transferDueAt)}` : 'Held',
        tone: 'plain',
      };
    case 'sending':
      return { text: 'Being sent to the barber now', tone: 'plain' };
    case 'paid':
      return takenBack
        ? { text: 'Already paid to the barber and not taken back. The platform is out this amount.', tone: 'bad' }
        : { text: `Paid to the barber ${localDate(charge.transferredAt)}`.trim(), tone: 'good' };
    case 'cancelled':
      return { text: 'Not paid. It stays with the platform.', tone: 'plain' };
    case 'reversed':
      return { text: 'Taken back from the barber', tone: 'plain' };
    default:
      return { text: sentence(charge.transferStatus), tone: 'plain' };
  }
}

/** Why a charge was refused, from the server's gate and charge rules. */
function chargeBlockWords(reason: unknown): string {
  switch (reason) {
    case 'master_off':
      return 'the feature is switched off';
    case 'not_approved':
      return 'the barber is not approved';
    case 'barber_missing':
      return 'the barber account is gone';
    case 'paused':
      return 'the barber is paused';
    case 'platform_paused':
      return 'everything is paused';
    case 'owner_review_stale':
      return 'your review is overdue';
    case 'first_payout_review':
      return 'their first payout is waiting for your OK';
    case 'identity_unverified':
      return 'the barber has not passed the ID check';
    case 'not_premium':
      return 'the barber is not on Premium';
    case 'no_payout_account':
      return 'the barber has no working payout account';
    case 'charge_guard':
      return 'card processing is stopped on the account';
    case 'already_charged':
      return 'the appointment was already charged';
    case 'no_card':
      return 'there is no card on file';
    case 'no_fee':
      return 'no fee applies';
    case 'cancelled':
      return 'the appointment was cancelled at some point, which ends the fee for good';
    case 'completed':
      return 'the appointment was completed';
    case 'not_confirmed':
      return 'the booking was not confirmed before its start time';
    case 'time_changed':
      return 'the appointment was moved after the card was saved, which ends the fee for good';
    case 'too_early':
      return 'it was too soon after the start time';
    case 'too_late':
      return 'the appointment was too long ago';
    case 'too_many_attempts':
      return 'the card was already declined twice';
    case 'daily_limit':
      return 'the barber hit the daily limit';
    case 'weekly_limit':
      return 'the barber hit the weekly limit';
    default:
      return spaced(reason) || 'no reason recorded';
  }
}

// Requests

export function requestSourceWords(source: string): string {
  switch (source) {
    case 'today_card':
      return 'Asked from the Today card';
    case 'booking_settings':
      return 'Asked from booking settings';
    case 'paywall':
      return 'Asked from the Premium screen';
    case 'app_backfill':
      return 'Asked in an older version of the app';
    case 'owner':
      return 'You decided without a request';
    case 'other':
      return 'Asked from the app';
    default:
      return `Asked from ${spaced(source)}`;
  }
}

export function requestImpactWords(impact: string | null): string {
  switch (impact) {
    case 'often':
      return 'No-shows cost them money often';
    case 'sometimes':
      return 'No-shows cost them money sometimes';
    case 'rarely':
      return 'No-shows rarely cost them money';
    case 'walkIns':
      return 'Mostly takes walk-ins';
    case null:
      return 'Was not asked how often no-shows cost them';
    default:
      return `No-shows cost them money: ${spaced(impact)}`;
  }
}

// The event log

export function actorWords(actor: string): string {
  switch (actor) {
    case 'owner':
      return 'You';
    case 'barber':
      return 'The barber';
    case 'client':
      return 'A client';
    case 'stripe':
      return 'Stripe';
    case 'system':
      return 'The server';
    default:
      return sentence(actor);
  }
}

function money(detail: Record<string, unknown>, key: string): string {
  const value = Number(detail[key]);
  return Number.isFinite(value) && detail[key] != null ? cents(value) : '';
}

/** "visa credit, US" from what Stripe told us about a card. Never the number. */
function cardWords(detail: Record<string, unknown>): string {
  const kind = [detail.brand, detail.funding].filter(Boolean).map(String).join(' ');
  return [kind, detail.country].filter(Boolean).map(String).join(', ');
}

function withExtra(text: string, extra: string): string {
  return extra ? `${text} (${extra})` : text;
}

/** One event as a short plain sentence, and how much attention it deserves. */
export function describeEvent(event: {
  type: string
  actor: string
  detail: Record<string, unknown> | null
}): { text: string; tone: Tone } {
  const d = event.detail ?? {};
  const byOwner = event.actor === 'owner';
  switch (event.type) {
    // Requests and approval
    case 'request_recorded':
      return { text: 'Asked for no-show protection', tone: 'plain' };
    case 'approved':
      return { text: 'Granted no-show protection by you', tone: 'good' };
    case 'plan_started':
      return {
        text: d.firstTime === false
          ? 'Subscribed to Premium Protect again'
          : 'Subscribed to Premium Protect. Nobody approved this.',
        tone: 'good',
      };
    case 'plan_ended':
      return {
        text: d.keptByOwnerGrant === true
          ? 'Their Premium Protect subscription ended. They keep protection because you granted it.'
          : 'Their Premium Protect subscription ended, and no-show protection with it',
        tone: 'plain',
      };
    case 'declined':
      return { text: 'Request declined', tone: 'plain' };
    case 'revoked':
      return { text: 'No-show protection turned off for this barber', tone: 'warn' };
    case 'paused': {
      const signs = riskSignsLine(d.signs);
      return {
        text: byOwner
          ? 'Paused by you'
          : `Paused by the server. ${pauseReasonWords((d.reason as string) ?? null)}${signs ? ` What it saw: ${signs}.` : ''}`,
        tone: byOwner ? 'plain' : 'bad',
      };
    }

    // The checks on a barber who has the level
    case 'identity_started':
      return {
        text: withExtra('Opened the ID check', Number(d.earlierFailures) > 0 ? `after ${d.earlierFailures} failed` : ''),
        tone: 'plain',
      };
    case 'identity_verified':
      return d.nameMatches === false
        ? { text: 'Passed the ID check, but the name on the ID is not the name on the account', tone: 'warn' }
        : { text: 'Passed the ID check', tone: 'good' };
    case 'identity_failed':
      return {
        text: withExtra(
          d.outOfTries === true ? 'Failed the ID check and is out of tries' : 'Failed the ID check',
          [spaced(d.code), Number(d.failures) > 0 ? `${d.failures} failed so far` : ''].filter(Boolean).join(', '),
        ),
        tone: d.outOfTries === true ? 'bad' : 'warn',
      };
    case 'identity_error':
      return { text: withExtra('The ID check could not be opened with Stripe', spaced(d.code)), tone: 'bad' };
    case 'identity_reset':
      return { text: 'You allowed another round of ID check tries', tone: 'plain' };
    case 'first_payout_ok':
      return { text: 'You OK\'d their first payout', tone: 'good' };
    case 'resumed':
      return { text: 'Resumed', tone: 'good' };
    case 'fee_changed': {
      const to = Number(d.to);
      const from = Number(d.from);
      if (!Number.isFinite(to)) return { text: 'Changed their fee', tone: 'plain' };
      if (to <= 0) return { text: 'Turned their fee off', tone: 'plain' };
      return {
        text:
          Number.isFinite(from) && from > 0
            ? `Changed their fee from ${feeDollars(from)} to ${feeDollars(to)}`
            : `Set their fee to ${feeDollars(to)}`,
        tone: 'plain',
      };
    }

    // The owner's review and the stop for everyone
    case 'owner_reviewed':
      return { text: 'You pressed "I reviewed this"', tone: 'good' };
    case 'owner_review_due':
      return {
        text: withExtra('Review due soon. A reminder was emailed.', d.daysLeft != null ? `${d.daysLeft} days left` : ''),
        tone: 'warn',
      };
    case 'owner_review_stale':
      return { text: 'Review overdue. Payouts to barbers are held until the next review.', tone: 'bad' };
    case 'platform_paused':
      return {
        text: byOwner
          ? 'Everything paused by you'
          : `Everything paused by the server. ${platformPauseWords((d.reason as string) ?? null)}`,
        tone: byOwner ? 'warn' : 'bad',
      };
    case 'platform_resumed':
      return { text: 'Everything resumed', tone: 'good' };

    // Saving a card
    case 'card_link_sent':
      return { text: withExtra('Card link texted to a client', d.feeCents != null ? `fee ${money(d, 'feeCents')}` : ''), tone: 'plain' };
    case 'card_link_refused':
      return {
        text:
          d.reason === 'phone_limit'
            ? 'Card link refused: that phone asked for too many links in a day'
            : d.reason === 'barber_limit'
              ? "Card link refused: too many links from this barber's page in an hour"
              : withExtra('Card link refused', spaced(d.reason)),
        tone: 'warn',
      };
    case 'card_link_undeliverable':
      return {
        text: d.optedOut
          ? 'Card link not sent: the number has opted out of our texts'
          : 'Card link could not be texted to the client',
        tone: 'warn',
      };
    case 'card_page_opened':
      return { text: 'Client opened the card page', tone: 'plain' };
    case 'card_action_required':
      return { text: "The client's bank asked them to approve the card", tone: 'plain' };
    case 'card_attempt_failed':
      return {
        text: withExtra(
          // More than one try on a single card setup can only be made straight at Stripe, around the card page.
          d.offScript ? 'Card declined in a try made straight at Stripe, not through the card page' : 'Card declined while saving',
          [declineWords(d.declineCode ?? d.code), cardWords(d)].filter(Boolean).join(', '),
        ),
        tone: d.offScript ? 'bad' : 'warn',
      };
    case 'card_saved':
      return { text: withExtra('Card saved and booking confirmed', cardWords(d)), tone: 'good' };
    case 'card_refused':
      return {
        text:
          d.reason === 'card_passed_around'
            ? 'Card refused: it was already saved with other barbers that day'
            : withExtra('Card refused', spaced(d.reason)),
        tone: 'bad',
      };
    case 'card_hold_failed':
      return { text: withExtra('Card link closed without a card', holdFailureWords(d.reason)), tone: 'plain' };
    case 'card_hold_expired':
      return {
        text: d.cardTried
          ? 'Card link ran out. The client tried a card, but none was saved in time and none was kept.'
          : d.pageOpened
            ? 'Card link ran out. The client opened it but saved no card.'
            : 'Card link ran out. The client never opened it.',
        tone: 'plain',
      };

    // Charging
    case 'charge_blocked': {
      const signs = riskSignsLine(d.signs);
      return { text: `Charge refused: ${chargeBlockWords(d.reason)}${signs ? ` (${signs})` : ''}`, tone: 'warn' };
    }
    case 'charge_attempted':
      return { text: withExtra(`Tried to charge ${money(d, 'amountCents')}`.trim(), Number(d.attempt) > 1 ? `try ${d.attempt}` : ''), tone: 'plain' };
    case 'charge_succeeded': {
      const signs = riskSignsLine(d.signs);
      return {
        text: withExtra(
          `Charged a no-show fee of ${money(d, 'amountCents')}`.trim(),
          [d.firstCharge ? "this barber's first charge" : '', signs ? `signs to look at: ${signs}` : ''].filter(Boolean).join(', '),
        ),
        tone: d.firstCharge || signs ? 'warn' : 'good',
      };
    }
    case 'charge_failed':
      return { text: withExtra('Charge failed', spaced(d.declineCode ?? d.code)), tone: 'warn' };
    case 'charge_no_answer':
      return {
        text: 'A charge got no answer from Stripe. The server asks Stripe what happened before anything else is tried.',
        tone: 'warn',
      };
    case 'fee_voided':
      return {
        text:
          d.reason === 'cancelled'
            ? 'No-show fee ended for good: the appointment was cancelled'
            : 'No-show fee ended for good: the appointment was moved to another time',
        tone: 'plain',
      };
    case 'charge_notice_failed':
      return { text: 'The client was charged, but the text telling them could not be sent', tone: 'warn' };
    case 'refunded':
      return {
        text:
          `Refunded ${money(d, 'amountCents')}`.trim() +
          (d.source === 'stripe' ? ' from the Stripe dashboard' : byOwner ? ' by you' : '') +
          (d.transferStatus === 'paid' ? ". The barber's share had already been paid and was not taken back." : ''),
        tone: d.transferStatus === 'paid' ? 'bad' : 'plain',
      };
    case 'dispute_opened':
      return {
        text: withExtra(`A client disputed a charge of ${money(d, 'amountCents')}`.trim(), d.reason ? `reason: ${spaced(d.reason)}` : ''),
        tone: 'bad',
      };
    case 'dispute_closed':
      return {
        text: `Dispute closed: ${disputeStatusWords((d.outcome as string) ?? 'closed').toLowerCase()}`,
        tone: d.outcome === 'won' ? 'good' : 'warn',
      };

    // Paying the barber
    case 'transfer_paid':
      return { text: `Paid the barber their share: ${money(d, 'amountCents')}`, tone: 'good' };
    case 'transfer_failed':
      return { text: withExtra(`Paying the barber ${money(d, 'amountCents')} failed. It is tried again the next day.`, spaced(d.code)), tone: 'bad' };
    case 'transfer_held_back':
      return { text: `Barber's share held back another day: ${holdBackWords(d.reason)}`, tone: 'warn' };
    case 'transfer_reversed':
      return d.reversed === false
        ? {
            text: `Barber's share (${money(d, 'amountCents')}) went out as the charge was disputed or refunded, and Stripe would not take it back. The platform is out this amount.`,
            tone: 'bad',
          }
        : { text: `Barber's share taken back after a dispute or refund: ${money(d, 'amountCents')}`, tone: 'warn' };

    default:
      return { text: sentence(event.type), tone: 'plain' };
  }
}

/** Stripe's code for why a card was not accepted, in plain words where the code alone would not say. */
function declineWords(code: unknown): string {
  if (code === 'setup_intent_authentication_failure') return "the bank's approval step was not passed";
  return spaced(code);
}

function holdFailureWords(reason: unknown): string {
  switch (reason) {
    case 'too_many_attempts':
      return 'too many declined cards';
    case 'setup_cancelled':
      return 'the card step was cancelled';
    case 'slot_taken':
      return 'the time was taken by someone else';
    case 'card_refused':
      return 'the card was refused';
    case 'protection_unavailable':
      return 'protection was not available';
    case 'sms_failed':
      return 'the text could not be sent';
    case 'client_cancelled':
      return 'the client started over to send the link again';
    case 'paused':
      return 'the barber was paused';
    case 'platform_paused':
      return 'everything was paused';
    case 'revoked':
      return 'the barber was turned off';
    default:
      return spaced(reason);
  }
}

/** A share is held back for the same reasons a charge would be refused, apart from Premium. */
function holdBackWords(reason: unknown): string {
  return chargeBlockWords(reason);
}
