// Reading the no-show overview: what is running, how each barber stands, and
// the short list of things the owner should look at today.
import type { NoShowBarberFacts, NoShowEnabledBarber, NoShowOverview } from './adminApi';
import {
  cents,
  disputeIsOpen,
  identityWords,
  localDateTime,
  pauseReasonWords,
  pausedByServer,
  platformPauseWords,
  plural,
  type Tone,
} from './noShowWords';

const DAY_MS = 24 * 60 * 60 * 1000;

export function payoutState(b: NoShowBarberFacts): { text: string; ready: boolean } {
  if (b.payoutsEnabled) return { text: 'Ready', ready: true };
  if (b.hasPayoutAccount) return { text: 'Started, not finished', ready: false };
  return { text: 'None yet', ready: false };
}

/** How close a barber is to the limit on charges. */
export function limitState(b: NoShowEnabledBarber, o: NoShowOverview): Tone {
  const { maxChargesPerDay: day, maxChargesPerWeek: week } = o.settings;
  if (b.chargesLastDay >= day || b.chargesLastWeek >= week) return 'bad';
  if (b.chargesLastDay >= day - 1 || b.chargesLastWeek >= week - 2) return 'warn';
  return 'plain';
}

/** Whether cards can be taken and charged at all right now, before looking at any one barber. */
export function runningState(o: NoShowOverview): { label: string; tone: Tone; why: string } {
  if (!o.masterOn) {
    return {
      label: 'Off',
      tone: 'plain',
      why: 'The feature is switched off on the server. No card is taken or charged, whatever else this page shows.',
    };
  }
  if (o.platformPausedAt) {
    return { label: 'Paused for everyone', tone: 'bad', why: platformPauseWords(o.platformPauseReason) };
  }
  if (o.review.state === 'stale') {
    return {
      label: 'Running, payouts held',
      tone: 'bad',
      why: 'Your review is overdue, so the server is holding every payout to barbers. Cards are still taken and charged. Payouts start again when you press "I reviewed this".',
    };
  }
  return { label: 'Running', tone: 'good', why: 'Barbers who have it can take cards and charge no-show fees.' };
}

/** Cards can be taken and charged. An overdue review does not change this: it holds payouts only. */
export function cardsRunning(o: NoShowOverview): boolean {
  return o.masterOn && !o.platformPausedAt;
}

/** How many failed ID checks a barber gets before they need the owner. */
export function maxIdentityTries(o: NoShowOverview): number {
  return o.settings.maxIdentityTries ?? 3;
}

/** This barber failed the ID check as often as allowed and cannot open another. */
export function outOfIdentityTries(b: Pick<NoShowEnabledBarber, 'identity'>, o: NoShowOverview): boolean {
  const identity = b.identity;
  return !!identity && identity.required && identity.state === 'failed' && identity.failures >= maxIdentityTries(o);
}

export function barberStatus(b: NoShowEnabledBarber, o: NoShowOverview): { label: string; tone: Tone; lines: string[] } {
  if (b.pausedAt) {
    return {
      label: 'Paused',
      tone: pausedByServer(b.pauseReason) ? 'bad' : 'warn',
      lines: [pauseReasonWords(b.pauseReason), `Since ${localDateTime(b.pausedAt)}.`],
    };
  }
  const lines: string[] = [];
  // The server says whether it counts them as Premium. An older server does not, so fall back to the plan.
  if (!(b.premium ?? b.subscriptionTier === 'premium')) {
    lines.push('Subscription is not Premium. Protection does not work without it.');
  }
  if (b.block === 'charge_guard') {
    lines.push('Card processing is stopped on this account after unusual activity. No card is taken or charged while that lasts.');
  }
  const identity = b.identity;
  if (identity?.required && identity.state !== 'verified') {
    lines.push(`ID check: ${identityWords(identity, maxIdentityTries(o)).text}. No card is taken until they pass.`);
  }
  const payout = payoutState(b);
  if (!payout.ready) {
    lines.push(
      b.hasPayoutAccount
        ? 'Payout account is not finished. No card is taken until it is.'
        : 'No payout account. No card is taken until they set one up.',
    );
  }
  if (!(b.feeAmount > 0)) lines.push('No fee picked yet, so no card is asked for.');
  // Worth knowing whether or not anything is in the way.
  const notes: string[] = [];
  if (identity?.state === 'verified' && identity.nameMatches === false) {
    notes.push(`The name on their ID is ${identity.idName ?? 'not the one on the account'}.`);
  }
  if (b.firstPayoutReview) {
    notes.push(
      b.allTime.charges > 0 ? 'Their first payout waits for your OK.' : 'Their first payout will wait for your OK.',
    );
  }
  if (lines.length > 0) return { label: 'Not working yet', tone: 'plain', lines: [...lines, ...notes] };
  if (!cardsRunning(o)) {
    return { label: 'Ready', tone: 'plain', lines: ['Waiting on the switch at the top of the page.', ...notes] };
  }
  return { label: 'Active', tone: 'good', lines: notes };
}

export type Attention = { tone: Tone; text: string; href: string };

/** The short list at the top: only what the owner should look at today. */
export function attentionList(o: NoShowOverview, now: number): Attention[] {
  const items: Attention[] = [];
  if (o.masterOn && o.review.state === 'stale') {
    items.push({
      tone: 'bad',
      text: 'Your review is overdue. Payouts to barbers are held until you press "I reviewed this".',
      href: '#review',
    });
  } else if (o.review.state === 'due_soon') {
    items.push({
      tone: 'warn',
      text: `Your review is due in ${plural(o.review.daysLeft, 'day', 'days')}. After that, payouts to barbers are held.`,
      href: '#review',
    });
  }
  const firstPayouts = o.firstPayouts ?? [];
  if (firstPayouts.length > 0) {
    const waiting = firstPayouts.reduce((sum, f) => sum + f.shareCents, 0);
    items.push({
      tone: 'warn',
      text: `${plural(firstPayouts.length, 'first payout is', 'first payouts are')} waiting for your OK (${cents(waiting)} in all).`,
      href: '#first-payouts',
    });
  }
  if (o.platformPausedAt) {
    items.push({ tone: 'bad', text: `Everything is paused. ${platformPauseWords(o.platformPauseReason)}`, href: '#status' });
  }
  const openDisputes = o.charges.filter(disputeIsOpen).length;
  if (openDisputes > 0) {
    items.push({
      tone: 'bad',
      text: `${plural(openDisputes, 'dispute is', 'disputes are')} open. Disputes are answered in the Stripe dashboard.`,
      href: '#charges',
    });
  }
  // The server emails about each of these once. Here it stays on the list for a month.
  const shareLost = o.charges.filter(
    (c) =>
      (c.status === 'refunded' || c.status === 'disputed') &&
      c.transferStatus === 'paid' &&
      now - new Date(c.createdAt).getTime() < 30 * DAY_MS,
  ).length;
  if (shareLost > 0) {
    items.push({
      tone: 'bad',
      text: `${plural(shareLost, 'charge from the last 30 days was', 'charges from the last 30 days were')} refunded or disputed after the barber had been paid their share.`,
      href: '#charges',
    });
  }
  const paused = o.barbers.filter((b) => b.pausedAt);
  const pausedByTheServer = paused.filter((b) => pausedByServer(b.pauseReason)).length;
  if (paused.length > 0) {
    items.push({
      tone: pausedByTheServer > 0 ? 'bad' : 'warn',
      text:
        `${plural(paused.length, 'barber is', 'barbers are')} paused` +
        (pausedByTheServer > 0 ? `, ${pausedByTheServer} of them by the server.` : '.'),
      href: '#barbers',
    });
  }
  // The server emails about each of these once. Here it stays until it is dealt with.
  for (const b of o.barbers) {
    if (outOfIdentityTries(b, o)) {
      items.push({
        tone: 'warn',
        text: `${b.email} failed the ID check ${b.identity!.failures} times and cannot try again unless you allow it.`,
        href: '#barbers',
      });
    } else if (b.identity?.state === 'verified' && b.identity.nameMatches === false) {
      items.push({
        tone: 'warn',
        text: `${b.email} passed the ID check with a name that is not the one on the account.`,
        href: '#barbers',
      });
    }
  }
  const withSigns = o.charges.filter(
    (c) => (c.riskSigns?.length ?? 0) > 0 && c.status === 'succeeded' && c.transferStatus === 'held',
  ).length;
  if (withSigns > 0) {
    items.push({
      tone: 'warn',
      text: `${plural(withSigns, 'charge whose share has not been paid carries', 'charges whose shares have not been paid carry')} signs of a barber paying themselves.`,
      href: '#charges',
    });
  }
  for (const b of o.barbers) {
    const state = limitState(b, o);
    if (state === 'plain') continue;
    items.push({
      tone: 'warn',
      text:
        `${b.email} is ${state === 'bad' ? 'at' : 'close to'} the limit on charges: ` +
        `${b.chargesLastDay} of ${o.settings.maxChargesPerDay} in 24 hours, ${b.chargesLastWeek} of ${o.settings.maxChargesPerWeek} in 7 days.`,
      href: '#barbers',
    });
  }
  if (o.requests.length > 0) {
    items.push({
      tone: 'plain',
      text: `${plural(o.requests.length, 'barber is', 'barbers are')} waiting for your decision.`,
      href: '#requests',
    });
  }
  return items;
}
