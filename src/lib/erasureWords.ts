// Plain words for a deleted account on the admin console: where it stands
// with the job that erases its data, and what the owner can do about it.
import { localDate } from './noShowWords';

/** Days the erasure job waits after a deletion. The server's src/config/accountErasure.ts. */
export const ERASE_AFTER_DAYS = 25;

const DAY_MS = 24 * 60 * 60 * 1000;

/** The fields of a user the server sends about its deletion. Older servers send only the first. */
export interface ErasureFacts {
  deletedAt: string | null;
  deletedBy?: 'barber' | 'admin' | null;
  erasureApprovedAt?: string | null;
  /** From server 2.42.1: when the erasure job began on the account. */
  erasureStartedAt?: string | null;
  erasedAt?: string | null;
}

/** When the job takes the account, and whether that day has come. */
interface Due {
  dueAt: string;
  due: boolean;
}

export type ErasureState =
  | { kind: 'not_deleted' }
  | { kind: 'erased'; erasedAt: string }
  /** The job has begun and not finished: no restore, no change of approval. */
  | { kind: 'started'; startedAt: string }
  /** The barber deleted it in the app: the job erases it without anyone's say. */
  | ({ kind: 'by_barber' } & Due)
  /** Closed from the admin console, or before who closed it was recorded: it waits. */
  | ({ kind: 'needs_approval'; closedBy: 'admin' | 'unknown' } & Due)
  | ({ kind: 'approved'; approvedAt: string } & Due);

export function erasureState(user: ErasureFacts, now: Date = new Date()): ErasureState {
  if (!user.deletedAt) return { kind: 'not_deleted' };
  if (user.erasedAt) return { kind: 'erased', erasedAt: user.erasedAt };
  if (user.erasureStartedAt) return { kind: 'started', startedAt: user.erasureStartedAt };

  const dueTime = new Date(user.deletedAt).getTime() + ERASE_AFTER_DAYS * DAY_MS;
  const due: Due = { dueAt: new Date(dueTime).toISOString(), due: now.getTime() >= dueTime };

  if (user.deletedBy === 'barber') return { kind: 'by_barber', ...due };
  if (user.erasureApprovedAt) return { kind: 'approved', approvedAt: user.erasureApprovedAt, ...due };
  return { kind: 'needs_approval', closedBy: user.deletedBy === 'admin' ? 'admin' : 'unknown', ...due };
}

/** "on or after Dec 22, 2026", or "on its next daily run" once that day has come. */
export function erasureWhen(due: Due): string {
  return due.due ? 'on its next daily run' : `on or after ${localDate(due.dueAt)}`;
}

/** What the card says about the account. */
export function erasureWords(state: ErasureState): string {
  switch (state.kind) {
    case 'not_deleted':
      return '';
    case 'erased':
      return `Erased on ${localDate(state.erasedAt)}. The account's data is gone. It cannot be restored. The record of card payments made through the app is kept.`;
    case 'started':
      return `The erasure job started on this account on ${localDate(state.startedAt)}. Its photos and saved cards may already be gone, so it cannot be restored and the approval cannot be changed. The job finishes it on a later daily run; its email says what is holding it up.`;
    case 'by_barber':
      return `The barber deleted this account in the app. The erasure job takes it ${erasureWhen(state)}. No approval is needed. The job's email says so if the account has to wait, for example for a no-show fee a client can still dispute.`;
    case 'approved':
      return `Erasure approved on ${localDate(state.approvedAt)}. The erasure job takes it ${erasureWhen(state)}.`;
    case 'needs_approval': {
      const why =
        state.closedBy === 'admin'
          ? 'This account was closed from the admin console'
          : 'This account was deleted before the app recorded who closed it';
      return `${why}, so its data stays until the erasure is approved. Approve it when the barber asked for the deletion. Leave it as it is for an account closed for fraud or abuse.`;
    }
  }
}
