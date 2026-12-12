import { Fragment, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  adminApi,
  AdminApiError,
  barberBookingUrl,
  posthogPersonUrl,
  type NoShowBarberFacts,
  type NoShowCharge,
  type NoShowDeclinedRow,
  type NoShowEnabledBarber,
  type NoShowEvent,
  type NoShowFirstPayoutRow,
  type NoShowOverview,
  type NoShowRequestRow,
} from '../../lib/adminApi';
import AdminLayout from '../../components/admin/AdminLayout';
import { INPUT } from '../../lib/affiliateFormat';
import {
  askKey,
  confirmCopy,
  errorNotice,
  resultNotice,
  runAction,
  type Ask,
  type BarberActionKind,
  type ConfirmCopy,
  type Notice,
} from '../../lib/noShowActions';
import {
  attentionList,
  barberStatus,
  limitState,
  maxIdentityTries,
  outOfIdentityTries,
  payoutState,
  runningState,
} from '../../lib/noShowStatus';
import {
  actorWords,
  appointmentWhen,
  approvalBlockWords,
  cardCost,
  cents,
  chargeStatusWords,
  describeEvent,
  disputeIsOpen,
  disputeStatusWords,
  feeDollars,
  identityWords,
  localDate,
  localDateTime,
  payoutWords,
  platformPauseWords,
  plural,
  relativeTime,
  requestImpactWords,
  requestSourceWords,
  reviewDueAt,
  riskSignsLine,
  type Tone,
} from '../../lib/noShowWords';

const OVERVIEW_KEY = ['admin-no-show', 'overview'] as const;

// Pressing "I reviewed this" on a page that has sat open says nothing about
// today. Past this age the press reloads the page and asks again.
const STALE_PAGE_MS = 30 * 60 * 1000;

// A 4xx is an answer, not a hiccup: asking again will not change it.
function retryUnlessAnswered(failures: number, err: Error): boolean {
  return !(err instanceof AdminApiError && err.status < 500) && failures < 2;
}

// Small pieces

const BADGE: Record<Tone, string> = {
  good: 'bg-green-100 text-green-800',
  warn: 'bg-amber-100 text-amber-800',
  bad: 'bg-red-100 text-red-800',
  plain: 'bg-gray-100 text-gray-700',
};

const TEXT: Record<Tone, string> = {
  good: 'text-green-700',
  warn: 'text-amber-700',
  bad: 'text-red-700',
  plain: 'text-gray-600',
};

const DOT: Record<Tone, string> = {
  good: 'bg-green-500',
  warn: 'bg-amber-500',
  bad: 'bg-red-500',
  plain: 'bg-gray-300',
};

const BTN = 'px-3 py-1.5 text-sm font-medium rounded-lg disabled:opacity-40 whitespace-nowrap';
const BTN_DARK = `${BTN} bg-gray-900 hover:bg-gray-700 text-white`;
const BTN_LIGHT = `${BTN} border border-gray-300 text-gray-700 hover:bg-gray-50`;
const BTN_RED = `${BTN} bg-red-600 hover:bg-red-700 text-white`;
const BTN_LINK = 'text-sm text-blue-600 hover:underline whitespace-nowrap';
const TH = 'px-4 py-3';
const TD = 'px-4 py-3';
// Number columns in the barbers table are narrow, so the whole table fits a laptop screen.
const NUM = 'px-3 py-3 text-right';
// The actions stay in view when a wide table is scrolled sideways on a small screen.
const TH_ACTIONS = `${TH} sticky right-0 bg-gray-50`;
const TD_ACTIONS = `${TD} sticky right-0 bg-white`;
const ACTIONS = 'flex flex-col items-end gap-1.5';
// A panel inside a full-width table row: pinned to the visible part of the table and never wider than the screen.
const ROW_PANEL = 'sticky left-6 w-[calc(100vw-8rem)] max-w-[72rem] whitespace-normal';

function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${BADGE[tone]}`}>{children}</span>;
}

/** A count that only stands out when it is not zero. */
function Count({ value, tone = 'plain' }: { value: number; tone?: Tone }) {
  if (!value) return <span className="text-gray-400">0</span>;
  return <span className={tone === 'plain' ? 'text-gray-900' : `font-semibold ${TEXT[tone]}`}>{value}</span>;
}

function When({ iso, now }: { iso: string | null; now: number }) {
  if (!iso) return null;
  return (
    <>
      <div className="text-gray-700 whitespace-nowrap">{localDateTime(iso)}</div>
      <div className="text-xs text-gray-500">{relativeTime(iso, now)}</div>
    </>
  );
}

function Section({ id, title, intro, children }: { id: string; title: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} className="space-y-3 scroll-mt-32">
      <div>
        <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
        {intro && <p className="text-sm text-gray-600 mt-0.5 max-w-3xl">{intro}</p>}
      </div>
      {children}
    </section>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return <div className="bg-white rounded-lg border border-gray-200 p-6 text-center text-sm text-gray-500">{children}</div>;
}

function StatCard({ label, value, hint, tone = 'plain' }: { label: string; value: string; hint?: string; tone?: Tone }) {
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4">
      <div className="text-xs uppercase tracking-wide text-gray-500">{label}</div>
      <div className={`text-xl font-bold mt-1 ${tone === 'plain' ? 'text-gray-900' : TEXT[tone]}`}>{value}</div>
      {hint && <div className="text-xs text-gray-500 mt-1">{hint}</div>}
    </div>
  );
}

/** The step between pressing an action and it happening. */
function ConfirmPanel({
  copy,
  note,
  onNote,
  pending,
  onConfirm,
  onCancel,
}: {
  copy: ConfirmCopy;
  note: string;
  onNote: (value: string) => void;
  pending: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="text-left whitespace-normal max-w-3xl">
      <p className="text-sm font-semibold text-gray-900">{copy.title}</p>
      {copy.lines.map((line) => (
        <p key={line} className="text-sm text-gray-700 mt-1">
          {line}
        </p>
      ))}
      {copy.final && <p className="text-sm font-medium text-red-700 mt-1">This cannot be undone from this page.</p>}
      {copy.allowNote && (
        <input
          value={note}
          onChange={(e) => onNote(e.target.value)}
          maxLength={500}
          placeholder="Note for your own records (optional)"
          className={`${INPUT} mt-3 max-w-md bg-white`}
        />
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <button onClick={onConfirm} disabled={pending} className={copy.danger ? BTN_RED : BTN_DARK}>
          {pending ? 'Working…' : copy.confirmLabel}
        </button>
        <button onClick={onCancel} disabled={pending} className={`${BTN_LIGHT} bg-white`}>
          Cancel
        </button>
      </div>
    </div>
  );
}

/** The outcome of the last action. Stays on screen, wherever the page is scrolled, until dismissed. */
function ResultBar({ notice, onDismiss }: { notice: Notice; onDismiss: () => void }) {
  const style =
    notice.tone === 'bad'
      ? 'bg-red-50 border-red-200'
      : notice.tone === 'warn'
        ? 'bg-amber-50 border-amber-200'
        : 'bg-green-50 border-green-200';
  const heading = notice.tone === 'bad' ? 'text-red-800' : notice.tone === 'warn' ? 'text-amber-800' : 'text-green-800';
  return (
    <div className="fixed bottom-4 inset-x-4 z-50 flex justify-center pointer-events-none">
      <div
        role="status"
        aria-live="polite"
        className={`pointer-events-auto w-full max-w-2xl rounded-lg border shadow-lg p-4 flex items-start justify-between gap-4 ${style}`}
      >
        <div>
          <p className={`text-sm font-semibold ${heading}`}>{notice.title}</p>
          {notice.lines.map((line) => (
            <p key={line} className="text-sm text-gray-700 mt-1">
              {line}
            </p>
          ))}
        </div>
        <button
          onClick={onDismiss}
          aria-label="Dismiss"
          className="text-gray-400 hover:text-gray-600 text-lg leading-none flex-shrink-0"
        >
          ×
        </button>
      </div>
    </div>
  );
}

// The event log

function detailValue(value: unknown): string {
  if (value === null || value === undefined) return 'none';
  return typeof value === 'object' ? JSON.stringify(value) : String(value);
}

/** Events, newest first, one plain sentence each. The raw record is behind "Details". */
function EventList({ events, now, showBarber }: { events: NoShowEvent[]; now: number; showBarber: boolean }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const sorted = [...events].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());

  return (
    <div className="bg-white rounded-lg border border-gray-200 divide-y divide-gray-100 max-h-[32rem] overflow-y-auto text-sm">
      {sorted.map((event) => {
        const { text, tone } = describeEvent(event);
        const open = openId === event.id;
        const detail = Object.entries(event.detail ?? {});
        return (
          <div key={event.id} className="px-4 py-2.5">
            <div className="flex items-start gap-3">
              <span className={`mt-1.5 h-2 w-2 rounded-full flex-shrink-0 ${DOT[tone]}`} />
              <div className="min-w-0 flex-1">
                <p className={tone === 'bad' ? 'text-red-800 font-medium' : 'text-gray-900'}>{text}</p>
                <p className="text-xs text-gray-500 mt-0.5">
                  {showBarber && event.barberId && (
                    <>
                      <Link to={`/admin/users/${event.barberId}`} className="hover:underline">
                        {event.barberEmail ?? 'A barber whose account is gone'}
                      </Link>
                      {' · '}
                    </>
                  )}
                  {showBarber && !event.barberId && 'Everyone · '}
                  {actorWords(event.actor)} · {localDateTime(event.at)} · {relativeTime(event.at, now)}
                </p>
              </div>
              <button onClick={() => setOpenId(open ? null : event.id)} className="text-xs text-blue-600 hover:underline flex-shrink-0">
                {open ? 'Hide details' : 'Details'}
              </button>
            </div>
            {open && (
              <dl className="mt-2 ml-5 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-xs font-mono text-gray-600 bg-gray-50 rounded p-2 overflow-x-auto">
                <dt className="text-gray-400">event</dt>
                <dd>{event.type}</dd>
                <dt className="text-gray-400">actor</dt>
                <dd>{event.actor}</dd>
                {detail.map(([key, value]) => (
                  <Fragment key={key}>
                    <dt className="text-gray-400">{key}</dt>
                    <dd className="break-all">{detailValue(value)}</dd>
                  </Fragment>
                ))}
              </dl>
            )}
          </div>
        );
      })}
    </div>
  );
}

// One barber, opened up

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <p className="text-xs text-gray-500 uppercase tracking-wide font-semibold mb-0.5">{label}</p>
      <div className="text-sm text-gray-900">{children}</div>
    </div>
  );
}

/** The row that opens under a barber: their facts, their request, and everything that ever happened. */
function BarberDetailRow({
  barber,
  enabled,
  colSpan,
  now,
}: {
  barber: NoShowBarberFacts;
  enabled: NoShowEnabledBarber | null;
  colSpan: number;
  now: number;
}) {
  const { data, isLoading, error } = useQuery({
    queryKey: ['admin-no-show', 'barber', barber.id],
    queryFn: () => adminApi.getNoShowBarber(barber.id),
    staleTime: 0,
    retry: retryUnlessAnswered,
  });
  const bookingUrl = barberBookingUrl(barber.bookingSlug);
  const request = data?.request ?? null;

  return (
    <tr>
      <td colSpan={colSpan} className="px-6 py-4 bg-gray-50 border-b border-gray-200">
        <div className={`${ROW_PANEL} space-y-4`}>
          <div className="flex flex-wrap gap-x-8 gap-y-3">
            <Fact label="Account">
              <Link to={`/admin/users/${barber.id}`} className="text-blue-600 hover:underline">
                Open in Users
              </Link>
              {' · '}
              <a href={posthogPersonUrl(barber.email)} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline">
                PostHog
              </a>
            </Fact>
            <Fact label="Booking page">
              {bookingUrl ? (
                <a href={bookingUrl} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline">
                  {barber.bookingSlug}
                </a>
              ) : (
                'None'
              )}
            </Fact>
            <Fact label="Timezone">{barber.timezone ?? 'Not set'}</Fact>
            <Fact label="Language">{barber.language === 'es' ? 'Spanish' : barber.language === 'en' ? 'English' : barber.language}</Fact>
            <Fact label="Sign-up IP">{barber.signupIp ?? 'Not recorded'}</Fact>
            {data?.identity?.required && (
              <Fact label="ID check">
                {data.identity.state === 'verified'
                  ? `Passed${data.identity.idName ? `. Name on the ID: ${data.identity.idName}` : ''}`
                  : `${data.identity.state.replace(/_/g, ' ')}, ${data.identity.failures} failed`}
              </Fact>
            )}
            {data?.firstPayoutOkAt && <Fact label="First payout OK'd">{localDate(data.firstPayoutOkAt)}</Fact>}
            {enabled && (
              <>
                <Fact label="Held for them">{cents(enabled.allTime.heldCents)}</Fact>
                <Fact label="Card pages opened, 30 days">{enabled.last30Days.pagesOpened}</Fact>
                <Fact label="Card links that ran out, 30 days">{enabled.last30Days.linksExpired}</Fact>
                <Fact label="Charges refused, 30 days">
                  <Count value={enabled.last30Days.chargesBlocked} tone="warn" />
                </Fact>
                <Fact label="Charges failed, 30 days">
                  <Count value={enabled.last30Days.chargesFailed} tone="warn" />
                </Fact>
              </>
            )}
          </div>

          {isLoading && <p className="text-sm text-gray-500">Loading their history…</p>}
          {error && <p className="text-sm text-red-600">Could not load their history: {(error as Error).message}</p>}

          {data && (
            <>
              <div className="text-sm text-gray-700 space-y-1">
                {request ? (
                  <>
                    <p>
                      {requestSourceWords(request.source)} on {localDate(request.createdAt)}.
                      {request.source !== 'owner' && ` ${requestImpactWords(request.impact)}.`}
                    </p>
                    {request.decision && (
                      <p>
                        {request.decision === 'approved' ? 'Approved' : 'Declined or turned off'}
                        {request.decidedAt && ` on ${localDate(request.decidedAt)}`}.
                      </p>
                    )}
                    {request.note && <p>Your note: {request.note}</p>}
                  </>
                ) : (
                  <p>No request on file.</p>
                )}
                {data.blocks.length > 0 && (
                  <p className="text-amber-700">
                    {data.enabled ? 'Would not pass approval today: ' : 'Cannot be approved yet: '}
                    {data.blocks
                      .map((block) => approvalBlockWords(block, { daysOnApp: barber.daysOnApp, minTenureDays: data.minTenureDays }))
                      .join(' ')}
                  </p>
                )}
              </div>

              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wide font-semibold mb-1">
                  Their history ({data.events.length}
                  {data.events.length >= 300 ? ', newest 300' : ''})
                </p>
                {data.events.length === 0 ? (
                  <p className="text-sm text-gray-500">Nothing has happened for this barber yet.</p>
                ) : (
                  <EventList
                    now={now}
                    showBarber={false}
                    events={data.events.map((e) => ({
                      id: e.id,
                      at: e.createdAt,
                      type: e.type,
                      actor: e.actor,
                      barberId: e.barberId,
                      barberEmail: barber.email,
                      detail: e.detail,
                    }))}
                  />
                )}
              </div>
            </>
          )}
        </div>
      </td>
    </tr>
  );
}

// The page

const REQUEST_COLS = 8;
const FIRST_PAYOUT_COLS = 7;
const BARBER_COLS = 12;
const CHARGE_COLS = 7;

export default function AdminNoShow() {
  const queryClient = useQueryClient();
  const [asking, setAsking] = useState<Ask | null>(null);
  const [note, setNote] = useState('');
  const [notice, setNotice] = useState<Notice | null>(null);
  const [openBarberId, setOpenBarberId] = useState<string | null>(null);
  const [reviewHint, setReviewHint] = useState<string | null>(null);

  const { data, error, isLoading, isFetching, dataUpdatedAt, refetch } = useQuery({
    queryKey: OVERVIEW_KEY,
    queryFn: () => adminApi.getNoShowOverview(),
    staleTime: 0,
    retry: retryUnlessAnswered,
  });

  // The server release with these routes may not be out yet.
  const notDeployed = error instanceof AdminApiError && error.status === 404;

  const act = useMutation({
    mutationFn: (v: { ask: Ask; note: string }) => runAction(v.ask, v.note),
    onSuccess: (result, v) => setNotice(resultNotice(v.ask, result)),
    onError: (err, v) => setNotice(errorNotice(v.ask, err, data)),
    onSettled: () => {
      setAsking(null);
      setNote('');
      // Whatever the answer, show what the server holds now.
      queryClient.invalidateQueries({ queryKey: ['admin-no-show'] });
    },
  });

  // Only this button tells the server the owner looked. Loading the page never does.
  const review = useMutation({
    mutationFn: () => adminApi.markNoShowReviewed(),
    onSuccess: (fresh) => queryClient.setQueryData(OVERVIEW_KEY, fresh),
  });

  const onReviewed = () => {
    if (Date.now() - dataUpdatedAt > STALE_PAGE_MS) {
      review.reset();
      setReviewHint(
        'This page had been open for more than 30 minutes, so it was reloaded just now. Look it over, then press the button again.',
      );
      void refetch();
      return;
    }
    setReviewHint(null);
    review.mutate();
  };

  const ask = (next: Ask) => {
    setAsking(next);
    setNote('');
    setNotice(null);
  };
  const cancel = () => {
    setAsking(null);
    setNote('');
  };
  const busy = act.isPending;
  const asked = askKey(asking);
  const now = dataUpdatedAt;

  const confirmPanel = (o: NoShowOverview) =>
    asking && (
      <ConfirmPanel
        copy={confirmCopy(asking, o)}
        note={note}
        onNote={setNote}
        pending={busy}
        onConfirm={() => act.mutate({ ask: asking, note })}
        onCancel={cancel}
      />
    );

  const confirmRow = (o: NoShowOverview, colSpan: number) => (
    <tr>
      <td colSpan={colSpan} className="px-6 py-4 bg-amber-50 border-b border-amber-100">
        <div className={ROW_PANEL}>{confirmPanel(o)}</div>
      </td>
    </tr>
  );

  const detailsButton = (id: string) => (
    <button onClick={() => setOpenBarberId(openBarberId === id ? null : id)} className={BTN_LINK}>
      {openBarberId === id ? 'Hide details' : 'Details'}
    </button>
  );

  // One row for a barber waiting on a decision, or (with `declined`) for one
  // who was declined or turned off and can be approved again.
  const requestRow = (r: NoShowRequestRow, o: NoShowOverview, declined?: NoShowDeclinedRow) => {
    const premium = !r.blocks.includes('not_premium');
    const payout = payoutState(r);
    const asksFor = (kind: BarberActionKind) => asked === `${kind}:${r.id}`;
    return (
      <Fragment key={r.id}>
        <tr className="align-top">
          <td className={TD}>
            <Link to={`/admin/users/${r.id}`} className="font-medium text-gray-900 hover:underline">
              {r.name || r.email}
            </Link>
            <div className="text-xs text-gray-500">{r.email}</div>
          </td>
          <td className={TD}>
            <div className="text-gray-700 whitespace-nowrap">{localDate(r.requestedAt)}</div>
            <div className="text-xs text-gray-500">{relativeTime(r.requestedAt, now)}</div>
            <div className="text-xs text-gray-500 mt-1">{requestSourceWords(r.source)}</div>
            <div className="text-xs text-gray-500">{requestImpactWords(r.impact)}</div>
            {declined && (
              <div className="text-xs text-gray-700 mt-1">
                Declined or turned off {declined.decidedAt ? localDate(declined.decidedAt) : ''}
                {declined.note ? `. Your note: ${declined.note}` : ''}
              </div>
            )}
          </td>
          <td className={TD}>
            <div className={r.blocks.includes('too_new') ? 'text-amber-700 font-medium' : 'text-gray-700'}>
              {plural(r.daysOnApp, 'day', 'days')}
            </div>
            <div className="text-xs text-gray-500">{plural(r.cutsLogged, 'cut', 'cuts')} logged</div>
            <div className="text-xs text-gray-500">{plural(r.appointments, 'appointment', 'appointments')}</div>
          </td>
          <td className={TD}>{premium ? <Badge tone="good">Premium</Badge> : <Badge tone="warn">Not Premium</Badge>}</td>
          <td className={TD}>
            <div className={payout.ready ? 'text-gray-700' : 'text-amber-700'}>{payout.text}</div>
            {!payout.ready && <div className="text-xs text-gray-500">Needed before any card is taken, not for approval.</div>}
          </td>
          <td className={TD}>
            <div className="font-mono text-xs text-gray-700">{r.signupIp ?? 'Not recorded'}</div>
            {r.otherAccountsOnSignupIp > 0 && (
              <div className="text-xs text-amber-700 font-medium mt-0.5">
                {plural(r.otherAccountsOnSignupIp, 'other account', 'other accounts')} signed up from this IP
              </div>
            )}
          </td>
          <td className={TD}>
            {r.blocks.length === 0 ? (
              <span className="text-green-700 font-medium">Yes</span>
            ) : (
              <>
                <div className="text-gray-900 font-medium">Not yet</div>
                {r.blocks.map((block) => (
                  <div key={block} className="text-xs text-amber-700">
                    {approvalBlockWords(block, { daysOnApp: r.daysOnApp, minTenureDays: o.settings.minTenureDays })}
                  </div>
                ))}
              </>
            )}
          </td>
          <td className={TD_ACTIONS}>
            <div className={ACTIONS}>
              <button
                onClick={() => ask({ kind: 'approve', id: r.id, email: r.email })}
                disabled={busy || r.blocks.length > 0}
                title={r.blocks.length > 0 ? 'The server will not approve this barber yet. See the reasons in this row.' : undefined}
                className={BTN_DARK}
              >
                Approve
              </button>
              {!declined && (
                <button onClick={() => ask({ kind: 'decline', id: r.id, email: r.email })} disabled={busy} className={BTN_LIGHT}>
                  Decline
                </button>
              )}
              {detailsButton(r.id)}
            </div>
          </td>
        </tr>
        {(asksFor('approve') || asksFor('decline')) && confirmRow(o, REQUEST_COLS)}
        {openBarberId === r.id && <BarberDetailRow barber={r} enabled={null} colSpan={REQUEST_COLS} now={now} />}
      </Fragment>
    );
  };

  // One barber whose first payout waits for the owner's OK.
  const firstPayoutRow = (f: NoShowFirstPayoutRow, o: NoShowOverview) => {
    const id = identityWords(f.identity, maxIdentityTries(o));
    const signs = o.charges.filter((c) => c.barberId === f.id && (c.riskSigns?.length ?? 0) > 0).length;
    return (
      <Fragment key={f.id}>
        <tr className="align-top">
          <td className={TD}>
            <Link to={`/admin/users/${f.id}`} className="font-medium text-gray-900 hover:underline">
              {f.name || f.email}
            </Link>
            <div className="text-xs text-gray-500">{f.email}</div>
            <div className="text-xs text-gray-500">{plural(f.daysOnApp, 'day', 'days')} on the app</div>
            {!f.hasProtection && <div className="text-xs text-amber-700">Their Premium Protect subscription has ended.</div>}
            {f.pausedAt && <div className="text-xs text-amber-700">Paused since {localDate(f.pausedAt)}.</div>}
          </td>
          <td className={TD}>
            <span className={id.tone === 'plain' ? 'text-gray-700' : TEXT[id.tone]}>{id.text}</span>
            {f.identity.state === 'verified' && f.identity.nameMatches !== false && f.identity.idName && (
              <div className="text-xs text-gray-500">Name on the ID: {f.identity.idName}</div>
            )}
          </td>
          <td className={TD}>
            <div className="text-gray-700">{plural(f.charges, 'charge', 'charges')}</div>
            {signs > 0 && (
              <div className="text-xs text-amber-700">
                {plural(signs, 'charge carries', 'charges carry')} signs of paying themselves. See Recent charges.
              </div>
            )}
          </td>
          <td className={`${TD} whitespace-nowrap text-gray-900 font-medium`}>{cents(f.shareCents)}</td>
          <td className={TD}>
            <When iso={f.firstChargedAt} now={now} />
          </td>
          <td className={`${TD} whitespace-nowrap text-gray-700`}>{f.nextDueAt ? localDate(f.nextDueAt) : 'Not set'}</td>
          <td className={TD_ACTIONS}>
            <div className={ACTIONS}>
              <button
                onClick={() => ask({ kind: 'first_payout_ok', id: f.id, email: f.email, shareCents: f.shareCents, charges: f.charges })}
                disabled={busy}
                className={BTN_DARK}
              >
                OK first payout
              </button>
              {/* Its own key, so opening the details here does not also open them in the barbers table. */}
              {detailsButton(`first-payout:${f.id}`)}
            </div>
          </td>
        </tr>
        {asked === `first_payout_ok:${f.id}` && confirmRow(o, FIRST_PAYOUT_COLS)}
        {openBarberId === `first-payout:${f.id}` && (
          <BarberDetailRow
            barber={f}
            enabled={o.barbers.find((b) => b.id === f.id) ?? null}
            colSpan={FIRST_PAYOUT_COLS}
            now={now}
          />
        )}
      </Fragment>
    );
  };

  const barberRow = (b: NoShowEnabledBarber, o: NoShowOverview) => {
    const status = barberStatus(b, o);
    const limit = limitState(b, o);
    const asksFor = (kind: BarberActionKind) => asked === `${kind}:${b.id}`;
    const manyDeclines = b.last30Days.cardsDeclined >= 3 && b.last30Days.cardsDeclined > b.last30Days.cardsSaved;
    return (
      <Fragment key={b.id}>
        <tr className="align-top">
          <td className={TD}>
            <Link to={`/admin/users/${b.id}`} className="font-medium text-gray-900 hover:underline">
              {b.name || b.email}
            </Link>
            <div className="text-xs text-gray-500">{b.email}</div>
            {b.source === 'plan' ? (
              <div className="text-xs text-gray-500">
                On Premium Protect{b.planStartedAt ? ` since ${localDate(b.planStartedAt)}` : ''}
                {b.planActive === false ? ' (ended)' : ''}
              </div>
            ) : (
              b.enabledAt && <div className="text-xs text-gray-500">Granted by you {localDate(b.enabledAt)}</div>
            )}
          </td>
          <td className={`${TD} min-w-44`}>
            <Badge tone={status.tone}>{status.label}</Badge>
            {status.lines.map((line) => (
              <div key={line} className={`text-xs mt-1 ${b.pausedAt ? 'text-gray-700' : 'text-gray-500'}`}>
                {line}
              </div>
            ))}
          </td>
          <td className={`${TD} whitespace-nowrap`}>
            {b.feeAmount > 0 ? <span className="text-gray-900">{feeDollars(b.feeAmount)}</span> : <span className="text-gray-400">Not set</span>}
          </td>
          <td className={`${NUM} border-l border-gray-100`}>
            <Count value={b.last30Days.linksSent} />
          </td>
          <td className={NUM}>
            <Count value={b.last30Days.cardsSaved} />
          </td>
          <td className={NUM} title={manyDeclines ? 'More cards were declined than saved in the last 30 days.' : undefined}>
            <Count value={b.last30Days.cardsDeclined} tone={manyDeclines ? 'warn' : 'plain'} />
          </td>
          <td className={`${NUM} border-l border-gray-100`}>
            <Count value={b.allTime.charges} />
          </td>
          <td className={`${NUM} whitespace-nowrap`} title="Charges that went through and were not refunded or disputed.">
            {b.allTime.chargedCents ? cents(b.allTime.chargedCents) : <span className="text-gray-400">$0</span>}
          </td>
          <td className={NUM}>
            <Count value={b.allTime.disputes} tone="bad" />
          </td>
          <td className={NUM}>
            <Count value={b.allTime.refunds} tone="warn" />
          </td>
          <td
            className={`px-3 py-3 whitespace-nowrap text-xs border-l border-gray-100 ${limit === 'plain' ? 'text-gray-500' : `font-semibold ${TEXT[limit]}`}`}
          >
            <div>
              24 hours: {b.chargesLastDay} of {o.settings.maxChargesPerDay}
            </div>
            <div>
              7 days: {b.chargesLastWeek} of {o.settings.maxChargesPerWeek}
            </div>
          </td>
          <td className={TD_ACTIONS}>
            <div className={ACTIONS}>
              {b.pausedAt ? (
                <button onClick={() => ask({ kind: 'resume', id: b.id, email: b.email })} disabled={busy} className={BTN_DARK}>
                  Resume
                </button>
              ) : (
                <button onClick={() => ask({ kind: 'pause', id: b.id, email: b.email })} disabled={busy} className={BTN_LIGHT}>
                  Pause
                </button>
              )}
              {outOfIdentityTries(b, o) && (
                <button
                  onClick={() => ask({ kind: 'identity_reset', id: b.id, email: b.email, maxTries: maxIdentityTries(o) })}
                  disabled={busy}
                  className={BTN_LIGHT}
                >
                  Allow another ID check
                </button>
              )}
              {/* A barber on Premium Protect has it from the stores. Pause is how you stop them. */}
              {b.source !== 'plan' && (
                <button
                  onClick={() => ask({ kind: 'revoke', id: b.id, email: b.email })}
                  disabled={busy}
                  className={`${BTN} border border-red-200 text-red-700 hover:bg-red-50`}
                >
                  Turn off
                </button>
              )}
              {detailsButton(b.id)}
            </div>
          </td>
        </tr>
        {(asksFor('pause') || asksFor('resume') || asksFor('revoke') || asked === `identity_reset:${b.id}`) &&
          confirmRow(o, BARBER_COLS)}
        {openBarberId === b.id && <BarberDetailRow barber={b} enabled={b} colSpan={BARBER_COLS} now={now} />}
      </Fragment>
    );
  };

  const chargeRow = (c: NoShowCharge, o: NoShowOverview) => {
    const open = disputeIsOpen(c);
    // A dispute that is over stays "disputed" on the server. Only an open one is red.
    const status = c.status === 'disputed' && !open ? { label: 'Disputed', tone: 'plain' as Tone } : chargeStatusWords(c.status);
    const payout = payoutWords(
      c,
      o.firstPayouts?.some((f) => f.id === c.barberId) ? 'first_payout' : o.masterOn && o.review.state === 'stale' ? 'review' : null,
    );
    const share = c.amountCents - c.platformFeeCents;
    const signs = riskSignsLine(c.riskSigns);
    return (
      <Fragment key={c.id}>
        <tr className="align-top">
          <td className={TD}>
            <When iso={c.createdAt} now={now} />
          </td>
          <td className={TD}>
            <Link to={`/admin/users/${c.barberId}`} className="text-gray-900 hover:underline">
              {c.barberEmail}
            </Link>
          </td>
          <td className={TD}>
            <div className="text-gray-700">{appointmentWhen(c.appointmentDate, c.appointmentStart)}</div>
            {c.serviceName && <div className="text-xs text-gray-500">{c.serviceName}</div>}
          </td>
          <td className={`${TD} text-right whitespace-nowrap`}>
            <div className="text-gray-900 font-medium">{cents(c.amountCents)}</div>
            <div className="text-xs text-gray-500">Barber {cents(share)}</div>
            <div className="text-xs text-gray-500">Card costs {cents(c.platformFeeCents)}</div>
          </td>
          <td className={TD}>
            <Badge tone={status.tone}>{status.label}</Badge>
            {c.status === 'disputed' && (
              <div className={`text-xs mt-1 ${open ? 'text-red-700' : 'text-gray-500'}`}>{disputeStatusWords(c.disputeStatus)}</div>
            )}
            {c.status === 'failed' && c.failureCode && (
              <div className="text-xs text-gray-500 mt-1">{c.failureCode.replace(/_/g, ' ')}</div>
            )}
            {c.attempts > 1 && <div className="text-xs text-gray-500 mt-1">{c.attempts} tries</div>}
            {signs && <div className="text-xs text-amber-700 mt-1 max-w-56 whitespace-normal">Signs to look at: {signs}.</div>}
          </td>
          <td className={`${TD} text-sm ${payout.tone === 'plain' ? 'text-gray-700' : TEXT[payout.tone]}`}>{payout.text}</td>
          <td className={TD_ACTIONS}>
            {c.status === 'succeeded' && (
              <button
                onClick={() =>
                  ask({
                    kind: 'refund',
                    id: c.id,
                    email: c.barberEmail,
                    amountCents: c.amountCents,
                    shareCents: share,
                    sharePaid: c.transferStatus === 'paid',
                  })
                }
                disabled={busy}
                className={BTN_LIGHT}
              >
                Refund
              </button>
            )}
          </td>
        </tr>
        {asked === `refund:${c.id}` && confirmRow(o, CHARGE_COLS)}
      </Fragment>
    );
  };

  const page = (o: NoShowOverview) => {
    const running = runningState(o);
    const attention = attentionList(o, now);
    const dueAt = o.review.dueAt ?? reviewDueAt(o.review.lastReviewedAt, o.settings.reviewMaxAgeDays);
    const openDisputes = o.charges.filter(disputeIsOpen).length;
    const firstPayouts = o.firstPayouts ?? [];
    // Overdue only matters while cards could be taken. With the switch off it is just a fact.
    const reviewTone: Tone =
      o.review.state === 'fresh' ? 'good' : o.review.state === 'due_soon' ? 'warn' : o.masterOn ? 'bad' : 'plain';
    const reviewLabel =
      o.review.state === 'fresh'
        ? 'Fresh'
        : o.review.state === 'due_soon'
          ? 'Due soon'
          : o.review.lastReviewedAt
            ? 'Overdue'
            : 'Never reviewed';

    return (
      <>
        {/* At a glance */}
        <section id="status" className="space-y-3 scroll-mt-32">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="bg-white rounded-lg border border-gray-200 p-5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-semibold text-gray-900">Right now</h3>
                <Badge tone={running.tone}>{running.label}</Badge>
              </div>
              <p className="text-sm text-gray-600">{running.why}</p>
              <p className="text-xs text-gray-500">
                Server switch: <span className="font-medium text-gray-700">{o.masterOn ? 'on' : 'off'}</span>. It is set in the
                server's environment (NO_SHOW_PROTECTION) and cannot be changed from this page.
              </p>
            </div>

            <div className="bg-white rounded-lg border border-gray-200 p-5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-semibold text-gray-900">Pause for everyone</h3>
                <Badge tone={o.platformPausedAt ? 'bad' : 'plain'}>{o.platformPausedAt ? 'Paused' : 'Not paused'}</Badge>
              </div>
              {o.platformPausedAt ? (
                <p className="text-sm text-gray-600">
                  {platformPauseWords(o.platformPauseReason)} Since {localDateTime(o.platformPausedAt)} (
                  {relativeTime(o.platformPausedAt, now)}).
                </p>
              ) : (
                <p className="text-sm text-gray-600">
                  Stops every card link and every charge at once. The server also does this on its own if too many cards are
                  declined in one hour.
                </p>
              )}
              {o.platformPausedAt ? (
                <button onClick={() => ask({ kind: 'platform_resume' })} disabled={busy} className={BTN_DARK}>
                  Resume everything
                </button>
              ) : (
                <button onClick={() => ask({ kind: 'platform_pause' })} disabled={busy} className={BTN_LIGHT}>
                  Pause everything
                </button>
              )}
            </div>

            <div className="bg-white rounded-lg border border-gray-200 p-5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-semibold text-gray-900">Your review</h3>
                <Badge tone={reviewTone}>{reviewLabel}</Badge>
              </div>
              <p className="text-sm text-gray-600">
                {o.review.lastReviewedAt
                  ? `Last reviewed ${localDateTime(o.review.lastReviewedAt)} (${relativeTime(o.review.lastReviewedAt, now)}).`
                  : 'Nobody has pressed "I reviewed this" yet.'}{' '}
                {o.review.state === 'stale'
                  ? o.masterOn
                    ? 'Payouts to barbers are held until the next review. Cards are still taken and charged.'
                    : 'Nothing is affected while the feature is off.'
                  : `${plural(o.review.daysLeft, 'day', 'days')} left${dueAt ? `, until ${localDateTime(dueAt)}` : ''}.`}
              </p>
              <a href="#review" className="block text-sm text-blue-600 hover:underline">
                The button is at the bottom, after everything it covers
              </a>
            </div>
          </div>

          {(asked === 'platform_pause' || asked === 'platform_resume') && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg px-6 py-4">{confirmPanel(o)}</div>
          )}

          <div className="bg-white rounded-lg border border-gray-200 p-5">
            <h3 className="font-semibold text-gray-900">Needs your attention</h3>
            {attention.length === 0 ? (
              <p className="text-sm text-gray-500 mt-1">Nothing right now.</p>
            ) : (
              <ul className="mt-2 space-y-1.5">
                {attention.map((item) => (
                  <li key={item.text} className="flex items-start gap-2 text-sm">
                    <span className={`mt-1.5 h-2 w-2 rounded-full flex-shrink-0 ${DOT[item.tone]}`} />
                    <a href={item.href} className={`hover:underline ${item.tone === 'bad' ? 'text-red-800 font-medium' : 'text-gray-800'}`}>
                      {item.text}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
            <StatCard label="Held for barbers" value={cents(o.totals.heldCents)} hint="Their share of charges, not paid to them yet" />
            <StatCard label="Charged, last 30 days" value={cents(o.totals.chargedLast30DaysCents)} hint="Not counting refunds and disputes" />
            <StatCard label="Kept for card costs, last 30 days" value={cents(o.totals.platformLast30DaysCents)} hint={`${cardCost(o.settings)} of each fee`} />
            <StatCard
              label="Disputed charges"
              value={String(o.totals.disputes ?? o.totals.openDisputes)}
              tone={openDisputes > 0 ? 'bad' : 'plain'}
              hint={openDisputes > 0 ? `${openDisputes} still open. Answer them in the Stripe dashboard.` : 'All time, open or closed'}
            />
          </div>
        </section>

        {/* Money waiting on the owner */}
        {firstPayouts.length > 0 && (
          <Section
            id="first-payouts"
            title={`First payouts waiting for your OK (${firstPayouts.length})`}
            intro="A barber on Premium Protect needed no approval to start, so their first payout is where you look at them. Check the charges, the ID check and any signs, then press OK. Nothing is sent to them until you do, and after that their payouts go out on their own."
          >
            <div className="bg-white rounded-lg border border-gray-200 overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-gray-50 text-left text-xs font-medium uppercase tracking-wide text-gray-500">
                  <tr>
                    <th className={TH}>Barber</th>
                    <th className={TH}>ID check</th>
                    <th className={TH}>Charges</th>
                    <th className={TH}>Share waiting</th>
                    <th className={TH}>First charged</th>
                    <th className={TH}>Earliest it can go out</th>
                    <th className={TH_ACTIONS} />
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">{firstPayouts.map((f) => firstPayoutRow(f, o))}</tbody>
              </table>
            </div>
          </Section>
        )}

        {/* Decide */}
        <Section
          id="requests"
          title={`Requests (${o.requests.length})`}
          intro={`Barbers who asked for no-show protection before it was sold as Premium Protect, oldest first. Nobody needs your approval to subscribe. You can still grant it by hand here, after ${o.settings.minTenureDays} days on the app, with Premium.`}
        >
          {o.requests.length === 0 ? (
            <Empty>No requests waiting. A barber shows up here when they ask for no-show protection in the app.</Empty>
          ) : (
            <div className="bg-white rounded-lg border border-gray-200 overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-gray-50 text-left text-xs font-medium uppercase tracking-wide text-gray-500">
                  <tr>
                    <th className={TH}>Barber</th>
                    <th className={TH}>Asked</th>
                    <th className={TH}>On the app</th>
                    <th className={TH}>Premium</th>
                    <th className={TH}>Payout account</th>
                    <th className={TH}>Sign-up IP</th>
                    <th className={TH}>Can be approved</th>
                    <th className={TH_ACTIONS} />
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">{o.requests.map((r) => requestRow(r, o))}</tbody>
              </table>
            </div>
          )}
        </Section>

        {/* Decisions that can be undone */}
        {(o.declined?.length ?? 0) > 0 && (
          <Section
            id="declined"
            title={`Declined or turned off (${o.declined!.length})`}
            intro="Barbers you declined, or turned protection off for, newest first. Approving one here puts them back: their fee starts at zero again."
          >
            <div className="bg-white rounded-lg border border-gray-200 overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-gray-50 text-left text-xs font-medium uppercase tracking-wide text-gray-500">
                  <tr>
                    <th className={TH}>Barber</th>
                    <th className={TH}>Asked</th>
                    <th className={TH}>On the app</th>
                    <th className={TH}>Premium</th>
                    <th className={TH}>Payout account</th>
                    <th className={TH}>Sign-up IP</th>
                    <th className={TH}>Can be approved</th>
                    <th className={TH_ACTIONS} />
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">{o.declined!.map((r) => requestRow(r, o, r))}</tbody>
              </table>
            </div>
          </Section>
        )}

        {/* Watch */}
        <Section
          id="barbers"
          title={`Barbers with no-show protection (${o.barbers.length})`}
          intro="Everyone who has it, newest first: barbers on Premium Protect, who needed no approval, and barbers you granted it to by hand. Pause anyone who looks wrong. The charge limit counts charges in the last 24 hours and the last 7 days."
        >
          {o.barbers.length === 0 ? (
            <Empty>No barber has no-show protection yet. They show up here when they subscribe to Premium Protect, or when you grant it.</Empty>
          ) : (
            <div className="bg-white rounded-lg border border-gray-200 overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-gray-50 text-left text-xs font-medium uppercase tracking-wide text-gray-500">
                  <tr>
                    <th rowSpan={2} className={`${TH} align-bottom`}>
                      Barber
                    </th>
                    <th rowSpan={2} className={`${TH} align-bottom`}>
                      Status
                    </th>
                    <th rowSpan={2} className={`${TH} align-bottom`}>
                      Fee
                    </th>
                    <th colSpan={3} className="px-3 pt-3 pb-1 text-center border-l border-gray-200">
                      Cards, last 30 days
                    </th>
                    <th colSpan={4} className="px-3 pt-3 pb-1 text-center border-l border-gray-200">
                      Charges, all time
                    </th>
                    <th rowSpan={2} className="px-3 py-3 align-bottom border-l border-gray-200">
                      Charge limit
                    </th>
                    <th rowSpan={2} className={TH_ACTIONS} />
                  </tr>
                  <tr>
                    <th className="px-3 pb-3 text-right border-l border-gray-200">Links sent</th>
                    <th className="px-3 pb-3 text-right">Saved</th>
                    <th className="px-3 pb-3 text-right">Declined</th>
                    <th className="px-3 pb-3 text-right border-l border-gray-200">Count</th>
                    <th className="px-3 pb-3 text-right">Charged</th>
                    <th className="px-3 pb-3 text-right">Disputes</th>
                    <th className="px-3 pb-3 text-right">Refunds</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">{o.barbers.map((b) => barberRow(b, o))}</tbody>
              </table>
            </div>
          )}
        </Section>

        <Section
          id="charges"
          title={`Recent charges (${o.charges.length})`}
          intro={`The newest ${o.charges.length >= 100 ? '100 ' : ''}no-show charges. The barber's share is held ${o.settings.transferHoldDays} days before it is paid to them.`}
        >
          {o.charges.length === 0 ? (
            <Empty>No no-show fee has been charged yet.</Empty>
          ) : (
            <div className="bg-white rounded-lg border border-gray-200 overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-gray-50 text-left text-xs font-medium uppercase tracking-wide text-gray-500">
                  <tr>
                    <th className={TH}>Charged</th>
                    <th className={TH}>Barber</th>
                    <th className={TH}>Appointment</th>
                    <th className={`${TH} text-right`}>Amount</th>
                    <th className={TH}>Status</th>
                    <th className={TH}>Barber's share</th>
                    <th className={TH_ACTIONS} />
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">{o.charges.map((c) => chargeRow(c, o))}</tbody>
              </table>
            </div>
          )}
        </Section>

        <Section
          id="log"
          title="What happened"
          intro={`The newest ${o.events.length >= 150 ? '150 ' : ''}events across all barbers, newest first. Red and amber dots are the ones worth a look.`}
        >
          {o.events.length === 0 ? (
            <Empty>Nothing has happened yet. Requests, approvals, card links and charges are all listed here.</Empty>
          ) : (
            <EventList events={o.events} now={now} showBarber />
          )}
        </Section>

        <Section id="rules" title="The rules the server is using">
          <ul className="bg-white rounded-lg border border-gray-200 p-5 text-sm text-gray-700 space-y-1 list-disc list-inside">
            <li>
              A barber picks one of these fees: {o.settings.feeOptions.map((fee) => feeDollars(fee)).join(', ')}. A client is never
              charged more than the price of the service they booked.
            </li>
            <li>
              Card processing of {cardCost(o.settings)} is kept from each fee. The barber gets the rest{' '}
              {o.settings.transferHoldDays} days after the charge, unless it is refunded or disputed first.
            </li>
            <li>
              One barber can make {o.settings.maxChargesPerDay} charges in 24 hours and {o.settings.maxChargesPerWeek} in 7 days.
            </li>
            <li>
              If this page goes {o.settings.reviewMaxAgeDays} days without a review, the server holds every payout to barbers
              until you review it. Cards are still taken and charged.
            </li>
            <li>
              {o.settings.identityCheckOn === false
                ? 'The photo ID check is switched off on the server (NO_SHOW_IDENTITY_CHECK), so a barber on Premium Protect can take cards without one.'
                : `A barber on Premium Protect shows a photo ID and a selfie to Stripe once before any card is taken. After ${maxIdentityTries(o)} failed tries they need you to allow more.`}
            </li>
            <li>
              The first payout to a barber on Premium Protect waits for your OK. Barbers you granted protection by hand skip
              the ID check and this OK.
            </li>
            <li>
              A charge that looks like a barber paying themselves pauses the barber before the card is touched: the client's
              phone or email is their own, or two other signs together (the card was typed in on a network their app uses,
              the same card sits under several of their clients).
            </li>
            <li>
              Alerts and the daily email go to {plural(o.settings.alertRecipients, 'address', 'addresses')}.
            </li>
          </ul>
        </Section>

        {/* Attest: last on the page, after everything it covers. */}
        <section id="review" className="scroll-mt-32">
          <div className={`bg-white rounded-lg border p-5 space-y-3 ${reviewTone === 'bad' ? 'border-red-300' : 'border-gray-300'}`}>
            <div>
              <h3 className="text-lg font-semibold text-gray-900">Done looking?</h3>
              <p className="text-sm text-gray-600 mt-1 max-w-3xl">
                Press the button only after you have looked over the first payouts, the barbers, the charges and the log above.
                It tells the server someone is watching and restarts the {o.settings.reviewMaxAgeDays}-day clock. Opening this
                page does not count.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button onClick={onReviewed} disabled={review.isPending || isFetching || !!error} className={`${BTN_DARK} px-4 py-2`}>
                {review.isPending ? 'Saving…' : 'I reviewed this'}
              </button>
              <span className="text-sm text-gray-600">
                {o.review.lastReviewedAt
                  ? `Last pressed ${localDateTime(o.review.lastReviewedAt)}.`
                  : 'Never pressed.'}
                {dueAt && o.review.state !== 'stale' && ` Next review due by ${localDateTime(dueAt)}.`}
              </span>
            </div>
            {review.isSuccess && !reviewHint && (
              <p className="text-sm text-green-700">
                Recorded. The clock restarted{dueAt ? `, and the next review is due by ${localDateTime(dueAt)}` : ''}.
              </p>
            )}
            {reviewHint && <p className="text-sm text-amber-700">{reviewHint}</p>}
            {review.error && (
              <p className="text-sm text-red-600">Could not record the review. The server said: {(review.error as Error).message}</p>
            )}
            {!!error && <p className="text-sm text-red-600">The page could not be reloaded, so reload it before you press this.</p>}
          </div>
        </section>
      </>
    );
  };

  return (
    <AdminLayout>
      <div className="space-y-8 pb-28">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">No-show protection</h2>
            <p className="text-gray-600 mt-1 max-w-3xl">
              A client saves a card when they book, and the barber can charge a fee if the client does not show up. A barber
              gets it by subscribing to Premium Protect, with no approval from you, so this page is where you watch, OK
              first payouts and pause. Look it over often: the server holds every payout to barbers when nobody has reviewed
              it for {data?.settings.reviewMaxAgeDays ?? 7} days.
            </p>
          </div>
          {data && (
            <div className="flex items-center gap-3">
              <span className="text-xs text-gray-500">Loaded {localDateTime(new Date(dataUpdatedAt).toISOString())}</span>
              <button onClick={() => void refetch()} disabled={isFetching} className={BTN_LIGHT}>
                {isFetching ? 'Loading…' : 'Reload'}
              </button>
            </div>
          )}
        </div>

        {isLoading && <p className="text-gray-500">Loading…</p>}
        {notDeployed ? (
          <div className="bg-white rounded-lg border border-gray-200 p-10 text-center">
            <p className="font-medium text-gray-900">Not available on this server yet.</p>
            <p className="text-sm text-gray-500 mt-1">
              The server release with no-show protection has not been deployed. Nothing is being taken or charged, and this page
              fills in once it is out.
            </p>
          </div>
        ) : (
          error && <p className="text-red-600">{(error as Error).message}</p>
        )}
        {data && !notDeployed && page(data)}
      </div>

      {notice && <ResultBar notice={notice} onDismiss={() => setNotice(null)} />}
    </AdminLayout>
  );
}
