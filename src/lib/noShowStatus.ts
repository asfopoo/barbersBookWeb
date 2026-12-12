// Reading the no-show overview: what is running, how each barber stands, and
// the short list of things the owner should look at today.
import type { NoShowBarberFacts, NoShowEnabledBarber, NoShowOverview } from './adminApi';
import {
  disputeIsOpen,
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
      label: 'Stopped',
      tone: 'bad',
      why: 'Your review is overdue, so the server stopped taking and charging cards. It starts again when you press "I reviewed this".',
    };
  }
  return { label: 'Running', tone: 'good', why: 'Approved barbers can take cards and charge no-show fees.' };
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
  const payout = payoutState(b);
  if (!payout.ready) {
    lines.push(
      b.hasPayoutAccount
        ? 'Payout account is not finished. No card is taken until it is.'
        : 'No payout account. No card is taken until they set one up.',
    );
  }
  if (!(b.feeAmount > 0)) lines.push('No fee picked yet, so no card is asked for.');
  if (lines.length > 0) return { label: 'Not working yet', tone: 'plain', lines };
  if (runningState(o).tone !== 'good') return { label: 'Ready', tone: 'plain', lines: ['Waiting on the switch at the top of the page.'] };
  return { label: 'Active', tone: 'good', lines: [] };
}

export type Attention = { tone: Tone; text: string; href: string };

/** The short list at the top: only what the owner should look at today. */
export function attentionList(o: NoShowOverview, now: number): Attention[] {
  const items: Attention[] = [];
  if (o.masterOn && o.review.state === 'stale') {
    items.push({
      tone: 'bad',
      text: 'Your review is overdue. No card is being taken or charged until you press "I reviewed this".',
      href: '#review',
    });
  } else if (o.review.state === 'due_soon') {
    items.push({
      tone: 'warn',
      text: `Your review is due in ${plural(o.review.daysLeft, 'day', 'days')}. After that, cards stop on their own.`,
      href: '#review',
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
