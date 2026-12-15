import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AdminApiError, adminApi, type OwnerNote } from '../../lib/adminApi';

/** The words for a link value, as the owner reads them. */
const LINK_LABEL: Record<string, string> = {
  'booking-settings': 'Add a button that opens Booking settings (where no-show protection is set up)',
  'holiday-offer': 'Add a button that opens the holiday offer (normal subscription screen when the offer is off)',
};

const when = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

/** Where a note stands, in one line. */
function statusOf(note: OwnerNote): { text: string; tone: string } {
  if (note.withdrawnAt) return { text: `You took it back ${when(note.withdrawnAt)}`, tone: 'text-gray-500' };
  if (note.closedAt) return { text: `They closed it ${when(note.closedAt)}`, tone: 'text-gray-600' };
  if (note.repliedAt) return { text: `Answered ${when(note.repliedAt)}. Still on their Today screen.`, tone: 'text-green-700' };
  if (note.seenAt) return { text: `Seen ${when(note.seenAt)}. Still on their Today screen.`, tone: 'text-green-700' };
  return { text: 'Not seen yet. It shows the next time their app opens Today.', tone: 'text-amber-700' };
}

/** A question answered in the page. Browser dialogs stop automated checks of this page cold. */
function Confirm({
  question,
  yes,
  busy,
  onYes,
  onNo,
}: {
  question: string;
  yes: string;
  busy: boolean;
  onYes: () => void;
  onNo: () => void;
}) {
  return (
    <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-amber-900">{question}</p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onYes}
          disabled={busy}
          className="px-3 py-1 text-sm rounded-lg bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50"
        >
          {yes}
        </button>
        <button
          type="button"
          onClick={onNo}
          className="px-3 py-1 text-sm rounded-lg bg-white border border-gray-300 hover:bg-gray-50 text-gray-800"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

/**
 * Notes to one barber. A note shows as a card on Today in their app until
 * they close it; they can answer it once, and the answer comes back here, to
 * the Feedback page and by email.
 */
export default function OwnerNotes({
  userId,
  firstName,
  language,
  hasPushToken,
}: {
  userId: string;
  firstName: string;
  language: string | null;
  hasPushToken: boolean;
}) {
  const queryClient = useQueryClient();
  const [body, setBody] = useState('');
  const [link, setLink] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  // What the owner is being asked to confirm, in the page and not in a browser dialog.
  const [asking, setAsking] = useState<{ kind: 'send' } | { kind: 'push' | 'withdraw'; id: string } | null>(null);

  const { data, isLoading, error: loadError } = useQuery({
    queryKey: ['admin', 'owner-notes', userId],
    queryFn: () => adminApi.getOwnerNotes(userId),
    retry: false,
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['admin', 'owner-notes', userId] });
  const failed = (err: unknown) => {
    setAsking(null);
    setNotice(null);
    setError(err instanceof Error ? err.message : 'Something went wrong');
  };

  const send = useMutation({
    mutationFn: () => adminApi.createOwnerNote(userId, body.trim(), link),
    onSuccess: () => {
      setAsking(null);
      setBody('');
      setLink(null);
      setError(null);
      setNotice('Saved. It shows on their Today screen the next time their app opens it.');
      refresh();
    },
    onError: failed,
  });
  const push = useMutation({
    mutationFn: (id: string) => adminApi.pushOwnerNote(id),
    onSuccess: () => {
      setAsking(null);
      setError(null);
      setNotice('Push sent.');
      refresh();
    },
    onError: failed,
  });
  const withdraw = useMutation({
    mutationFn: (id: string) => adminApi.withdrawOwnerNote(id),
    onSuccess: () => {
      setAsking(null);
      setError(null);
      setNotice('Taken back. Their app stops showing it.');
      refresh();
    },
    onError: failed,
  });

  const maxLength = data?.maxLength ?? 1500;
  const text = body.trim();
  const busy = send.isPending || push.isPending || withdraw.isPending;

  // An older server has no notes route and answers 404.
  const missing = loadError instanceof AdminApiError && loadError.status === 404;

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <h3 className="text-lg font-semibold text-gray-900">Notes to {firstName}</h3>
      <p className="text-sm text-gray-600 mt-1 mb-4">
        A note shows as a card at the top of Today in their app, exactly as you type it, until they close it. They can
        answer once from the card: the answer lands here, on the Feedback page and in your email. Their app language is{' '}
        <span className="font-medium">{language === 'es' ? 'Spanish' : language === 'en' ? 'English' : 'not set'}</span>
        , so write in that language.
      </p>

      {missing ? (
        <p className="text-sm text-amber-700">The server does not have notes yet. Deploy the server first.</p>
      ) : (
        <>
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={6}
            maxLength={maxLength}
            placeholder={`Write to ${firstName}…`}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
          />
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              {(data?.links ?? []).map((value) => (
                <label key={value} className="flex items-center gap-2 text-sm text-gray-700">
                  <input
                    type="checkbox"
                    checked={link === value}
                    onChange={(e) => setLink(e.target.checked ? value : null)}
                  />
                  {LINK_LABEL[value] ?? `Add a button that opens ${value}`}
                </label>
              ))}
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs text-gray-500">
                {body.length} of {maxLength}
              </span>
              <button
                type="button"
                onClick={() => setAsking({ kind: 'send' })}
                disabled={!text || busy || asking?.kind === 'send'}
                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-lg transition-colors disabled:opacity-50"
              >
                Send note
              </button>
            </div>
          </div>
          {asking?.kind === 'send' && (
            <Confirm
              question={`Send this note to ${firstName}? It stays on their Today screen until they close it.`}
              yes={send.isPending ? 'Sending…' : 'Yes, send it'}
              busy={busy || !text}
              onYes={() => send.mutate()}
              onNo={() => setAsking(null)}
            />
          )}
          {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
          {notice && !error && <p className="mt-2 text-sm text-green-700">{notice}</p>}

          <div className="mt-5 border-t border-gray-100 pt-4 space-y-4">
            {isLoading && <p className="text-sm text-gray-500">Loading…</p>}
            {loadError && !missing && (
              <p className="text-sm text-red-600">Could not load notes: {(loadError as Error).message}</p>
            )}
            {data && data.notes.length === 0 && <p className="text-sm text-gray-500">No notes sent yet.</p>}
            {data?.notes.map((note) => {
              const status = statusOf(note);
              const open = !note.closedAt && !note.withdrawnAt;
              return (
                <div key={note.id} className="rounded-lg border border-gray-200 p-4">
                  <p className="text-sm text-gray-900 whitespace-pre-wrap">{note.body}</p>
                  {note.link && (
                    <p className="mt-2 text-xs text-gray-500">Button: opens {note.link.replace(/-/g, ' ')}</p>
                  )}
                  {note.reply && (
                    <div className="mt-3 bg-gray-50 border-l-4 border-gray-900 rounded-r-lg px-3 py-2">
                      <p className="text-xs text-gray-500 mb-1">Their answer</p>
                      <p className="text-sm text-gray-900 whitespace-pre-wrap">{note.reply}</p>
                    </div>
                  )}
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs">
                      <span className="text-gray-500">Sent {when(note.createdAt)}. </span>
                      <span className={status.tone}>{status.text}</span>
                      {note.pushedAt && <span className="text-gray-500"> Push sent {when(note.pushedAt)}.</span>}
                    </p>
                    {open && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setAsking({ kind: 'push', id: note.id })}
                          disabled={busy || !hasPushToken}
                          title={hasPushToken ? undefined : 'Their phone has no push token.'}
                          className="px-3 py-1 text-sm rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-800 disabled:opacity-50"
                        >
                          Send a push
                        </button>
                        <button
                          type="button"
                          onClick={() => setAsking({ kind: 'withdraw', id: note.id })}
                          disabled={busy}
                          className="px-3 py-1 text-sm rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-800 disabled:opacity-50"
                        >
                          Take it back
                        </button>
                      </div>
                    )}
                  </div>
                  {asking?.kind === 'push' && asking.id === note.id && (
                    <Confirm
                      question={`Send ${firstName} a push about this note? If their app does not have the update with the card yet, the push opens the app and shows nothing.`}
                      yes={push.isPending ? 'Sending…' : 'Yes, send the push'}
                      busy={busy}
                      onYes={() => push.mutate(note.id)}
                      onNo={() => setAsking(null)}
                    />
                  )}
                  {asking?.kind === 'withdraw' && asking.id === note.id && (
                    <Confirm
                      question="Take this note back? Their app stops showing it."
                      yes={withdraw.isPending ? 'Taking it back…' : 'Yes, take it back'}
                      busy={busy}
                      onYes={() => withdraw.mutate(note.id)}
                      onNo={() => setAsking(null)}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
