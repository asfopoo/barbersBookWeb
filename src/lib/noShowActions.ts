// The owner's actions on the no-show protection review page: what each one
// asks before it runs, which request it sends, and what it says afterwards.
import { adminApi, AdminApiError, type NoShowOverview } from './adminApi';
import { approvalBlockWords, cents, pauseReasonWords, platformPauseWords, type Tone } from './noShowWords';

export type BarberActionKind = 'approve' | 'decline' | 'pause' | 'resume' | 'revoke';

export type Ask =
  | { kind: BarberActionKind; id: string; email: string }
  | { kind: 'platform_pause' | 'platform_resume' }
  /** Let a barber's first payout go out. */
  | { kind: 'first_payout_ok'; id: string; email: string; shareCents: number; charges: number }
  /** Give a barber who ran out of ID check tries another round. */
  | { kind: 'identity_reset'; id: string; email: string; maxTries: number }
  | {
      kind: 'refund';
      id: string;
      email: string;
      amountCents: number;
      /** The barber's part of the charge, and whether it already went to them. */
      shareCents: number;
      sharePaid: boolean;
    };

export type ActionResult = { ok: boolean; changed?: boolean; status?: string; transferStatus?: string };

export type Notice = { tone: Tone; title: string; lines: string[] };

export type ConfirmCopy = {
  title: string;
  lines: string[];
  confirmLabel: string;
  /** Red button: it takes something away. */
  danger: boolean;
  /** There is no way back from this page. */
  final: boolean;
  /** The server keeps a note with approve, decline and revoke. */
  allowNote: boolean;
};

export function askKey(ask: Ask | null): string {
  if (!ask) return '';
  return 'id' in ask ? `${ask.kind}:${ask.id}` : ask.kind;
}

export function runAction(ask: Ask, note: string): Promise<ActionResult> {
  switch (ask.kind) {
    case 'platform_pause':
      return adminApi.noShowPlatformAction('pause');
    case 'platform_resume':
      return adminApi.noShowPlatformAction('resume');
    case 'refund':
      return adminApi.refundNoShowCharge(ask.id);
    case 'first_payout_ok':
      return adminApi.noShowBarberAction(ask.id, 'first-payout-ok');
    case 'identity_reset':
      return adminApi.noShowBarberAction(ask.id, 'identity-reset');
    default:
      return adminApi.noShowBarberAction(ask.id, ask.kind, note.trim() || undefined);
  }
}

/** What the owner is about to do, in plain words, before they confirm. */
export function confirmCopy(ask: Ask, o: NoShowOverview): ConfirmCopy {
  const base = { danger: false, final: false, allowNote: false };
  switch (ask.kind) {
    case 'approve':
      return {
        ...base,
        title: `Approve ${ask.email} for no-show protection?`,
        lines: [
          'They will be able to pick a fee in the app. Once they do, clients who book with them are asked to save a card, and the barber can charge the fee for a no-show.',
          o.masterOn
            ? 'Their fee starts at zero, so no card is asked for until they pick one.'
            : 'The feature is switched off on the server, so nothing changes for them until it is switched on.',
        ],
        confirmLabel: 'Approve',
        allowNote: true,
      };
    case 'decline':
      return {
        ...base,
        title: `Decline ${ask.email}?`,
        lines: [
          'They move to the "Declined or turned off" list on this page. They are not told.',
          'Asking again in the app does not put them back. You can approve them from that list later.',
        ],
        confirmLabel: 'Decline',
        danger: true,
        allowNote: true,
      };
    case 'pause':
      return {
        ...base,
        title: `Pause ${ask.email}?`,
        lines: [
          'Their open card links are closed. New bookings on their page go through without a card, and they cannot charge a no-show fee.',
          'Their share of past charges stays with the platform while they are paused. You can resume them here at any time.',
        ],
        confirmLabel: 'Pause this barber',
      };
    case 'resume': {
      const reason = o.barbers.find((b) => b.id === ask.id)?.pauseReason ?? null;
      return {
        ...base,
        title: `Resume ${ask.email}?`,
        lines: [
          `Why they were paused: ${pauseReasonWords(reason)}`,
          'After you resume, they can take cards and charge no-show fees again, and their held share can be paid.',
        ],
        confirmLabel: 'Resume this barber',
      };
    }
    case 'revoke':
      return {
        ...base,
        title: `Turn off no-show protection for ${ask.email}?`,
        lines: [
          'Their fee goes back to zero and their open card links are closed. While it is off, cards their clients already saved cannot be charged, and their share of past charges stays with the platform.',
          'They move to the "Declined or turned off" list on this page, where you can approve them again later.',
        ],
        confirmLabel: 'Turn it off',
        danger: true,
        allowNote: true,
      };
    case 'first_payout_ok':
      return {
        ...base,
        title: `OK the first payout to ${ask.email}?`,
        lines: [
          `${cents(ask.shareCents)} from ${ask.charges === 1 ? '1 charge' : `${ask.charges} charges`} is waiting. Each share goes out once its ${o.settings.transferHoldDays} days are up, with the nightly run.`,
          'From then on their payouts go out without asking you. Look at their charges, the ID check and any signs first: this is the one time the server asks.',
        ],
        confirmLabel: 'OK first payout',
        final: true,
      };
    case 'identity_reset':
      return {
        ...base,
        title: `Let ${ask.email} try the ID check again?`,
        lines: [
          `They failed it ${ask.maxTries} times and cannot open another. This gives them ${ask.maxTries} more tries.`,
          'They are paying for Premium Protect and cannot take a card until they pass. Each try is billed to you by Stripe.',
        ],
        confirmLabel: 'Allow another ID check',
      };
    case 'refund':
      return {
        ...base,
        title: `Refund ${cents(ask.amountCents)} to the client?`,
        lines: [
          `This is a no-show fee charged by ${ask.email}. The client gets the full amount back on their card.`,
          ask.sharePaid
            ? `The barber was already paid their share (${cents(ask.shareCents)}). Stripe is asked to take it back. If it will not, the platform is out that amount.`
            : `The barber's share (${cents(ask.shareCents)}) has not been paid to them and will not be.`,
        ],
        confirmLabel: `Refund ${cents(ask.amountCents)}`,
        danger: true,
        final: true,
      };
    case 'platform_pause':
      return {
        ...base,
        title: 'Pause no-show protection for everyone?',
        lines: [
          'No client can save a card and no barber can charge a fee until you resume. Every open card link is closed.',
          "Bookings still go through, without a card. Barbers' shares stay with the platform while everything is paused.",
        ],
        confirmLabel: 'Pause everything',
        danger: true,
      };
    case 'platform_resume':
      return {
        ...base,
        title: 'Resume no-show protection for everyone?',
        lines: [
          `Why it was paused: ${platformPauseWords(o.platformPauseReason)}`,
          'After you resume, approved barbers who are not paused themselves can take cards and charge fees again.',
        ],
        confirmLabel: 'Resume everything',
      };
  }
}

/** What happened, once the server said yes. */
export function resultNotice(ask: Ask, result: ActionResult): Notice {
  const unchanged = result.changed === false;
  switch (ask.kind) {
    case 'approve':
      return {
        tone: 'good',
        title: `${ask.email} is approved.`,
        lines: ['They are now under "Barbers with no-show protection". It starts working when they pick a fee.'],
      };
    case 'decline':
      return {
        tone: 'good',
        title: `${ask.email} was declined.`,
        lines: ['They are on the "Declined or turned off" list, where you can approve them later.'],
      };
    case 'pause':
      return unchanged
        ? { tone: 'warn', title: `${ask.email} was already paused.`, lines: ['Nothing changed.'] }
        : {
            tone: 'good',
            title: `${ask.email} is paused.`,
            lines: ['Their open card links were closed. They cannot take cards or charge fees until you resume them.'],
          };
    case 'resume':
      return unchanged
        ? { tone: 'warn', title: `${ask.email} was not paused.`, lines: ['Nothing changed.'] }
        : { tone: 'good', title: `${ask.email} is resumed.`, lines: ['They can take cards and charge fees again.'] };
    case 'revoke':
      return {
        tone: 'good',
        title: `No-show protection is off for ${ask.email}.`,
        lines: [
          'Their fee is back to zero and the cards their clients saved cannot be charged while it is off.',
          'They are on the "Declined or turned off" list, where you can approve them again.',
        ],
      };
    case 'platform_pause':
      return unchanged
        ? { tone: 'warn', title: 'Everything was already paused.', lines: ['Nothing changed.'] }
        : {
            tone: 'good',
            title: 'Everything is paused.',
            lines: ['No card can be saved or charged until you resume. Open card links were closed.'],
          };
    case 'platform_resume':
      return {
        tone: 'good',
        title: 'The pause for everyone is lifted.',
        lines: ['Approved barbers who are not paused themselves can take cards and charge fees again.'],
      };
    case 'first_payout_ok':
      return unchanged
        ? { tone: 'warn', title: `The first payout to ${ask.email} was already OK'd.`, lines: ['Nothing changed.'] }
        : {
            tone: 'good',
            title: `The first payout to ${ask.email} is OK'd.`,
            lines: ['Shares that have finished their hold go out with the next nightly run. Later payouts will not ask you.'],
          };
    case 'identity_reset':
      return unchanged
        ? { tone: 'warn', title: `${ask.email} had no failed ID checks to clear.`, lines: ['Nothing changed.'] }
        : {
            tone: 'good',
            title: `${ask.email} can try the ID check again.`,
            lines: ['They start it from Booking settings in the app. They are not told, so let them know.'],
          };
    case 'refund': {
      const title = `Refunded ${cents(ask.amountCents)} to the client.`;
      if (result.transferStatus === 'paid') {
        return {
          tone: 'warn',
          title,
          lines: [
            "The barber's share had already been paid and Stripe would not take it back. The platform is out that amount unless you recover it from the barber.",
          ],
        };
      }
      return {
        tone: 'good',
        title,
        lines: [
          result.transferStatus === 'reversed'
            ? "The barber's share was taken back from them."
            : "The barber's share had not been paid and will not be.",
        ],
      };
    }
  }
}

function failedTitle(ask: Ask): string {
  switch (ask.kind) {
    case 'approve':
      return `Could not approve ${ask.email}.`;
    case 'decline':
      return `Could not decline ${ask.email}.`;
    case 'pause':
      return `Could not pause ${ask.email}.`;
    case 'resume':
      return `Could not resume ${ask.email}.`;
    case 'revoke':
      return `Could not turn off no-show protection for ${ask.email}.`;
    case 'first_payout_ok':
      return `Could not OK the first payout to ${ask.email}.`;
    case 'identity_reset':
      return `Could not allow another ID check for ${ask.email}.`;
    case 'refund':
      return `Could not refund ${cents(ask.amountCents)}.`;
    case 'platform_pause':
      return 'Could not pause everything.';
    case 'platform_resume':
      return 'Could not resume everything.';
  }
}

/** What went wrong, using the server's own message and its reasons when it gave any. */
export function errorNotice(ask: Ask, err: unknown, o: NoShowOverview | undefined): Notice {
  const title = failedTitle(ask);
  if (!(err instanceof AdminApiError)) {
    const why = err instanceof Error && err.message ? ` (${err.message})` : '';
    return {
      tone: 'bad',
      title,
      lines: [
        `The request did not get an answer from the server${why}.`,
        'It may or may not have gone through. The page was reloaded: check it before you try again.',
      ],
    };
  }
  // A route the server does not have answers with a status and no message.
  const lines = [
    Object.keys(err.body).length === 0
      ? `The server answered with an error and no message (HTTP ${err.status}).`
      : `The server said: ${err.message}`,
  ];
  if (err.code === 'NO_SHOW_NOT_ELIGIBLE' && Array.isArray(err.body.blocks)) {
    const row = 'id' in ask ? o?.requests.find((r) => r.id === ask.id) : undefined;
    for (const block of err.body.blocks) {
      lines.push(
        approvalBlockWords(String(block), {
          daysOnApp: row?.daysOnApp,
          minTenureDays: o?.settings.minTenureDays ?? 30,
        }),
      );
    }
  }
  return { tone: 'bad', title, lines };
}
