import { useState } from 'react';
import { errorMessage } from '../admin/api';

// `api` is the admin axios instance; `confirm` is the admin confirm dialog.
export default function ReviewReplyEditor({ review, api, confirm, onSaved }) {
  const [reply, setReply] = useState(review.reply || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function save(event, remove = false) {
    event.preventDefault();
    if (remove && !(await confirm({ title: 'Remove this reply?', confirmLabel: 'Remove', danger: true }))) return;
    setBusy(true); setError('');
    try {
      const url = `/reviews/${review._id}/reply`;
      const { data } = remove ? await api.delete(url) : await api.put(url, { reply: reply.trim() });
      setReply(data.review.reply || '');
      onSaved(data.review);
    } catch (error) {
      if (error.response?.status !== 401) setError(errorMessage(error, 'Unable to save your reply.'));
    } finally { setBusy(false); }
  }
  const unchanged = reply.trim() === (review.reply || '');
  return <form onSubmit={save} className="min-w-0 space-y-2.5">
    <label className="block text-sm font-semibold [overflow-wrap:anywhere]">{review.reply ? 'Your reply' : `Reply to ${review.name}`}<textarea required maxLength={2000} rows={2} value={reply} onChange={e => setReply(e.target.value)} disabled={busy} placeholder="Thank the customer or answer their question…" className="mt-2 min-h-20 w-full min-w-0 resize-y rounded-xl border border-line p-3 text-sm font-normal leading-6 text-ink outline-none focus:border-accent focus:ring-2 focus:ring-accent/20" /></label>
    {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    <div className="flex flex-wrap items-center gap-2">
      <button type="submit" disabled={busy || !reply.trim() || unchanged} className="min-h-9 rounded-lg bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent-hover disabled:opacity-50">{busy ? 'Saving…' : review.reply ? 'Update reply' : 'Post reply'}</button>
      {review.reply && <button type="button" disabled={busy} onClick={event => save(event, true)} className="min-h-9 rounded-lg border border-line px-3 py-1.5 text-sm font-medium text-secondary hover:bg-raised disabled:opacity-50">Remove reply</button>}
      <span className="text-xs text-muted">Shown publicly as “RaviX Mobile”.</span>
    </div>
  </form>;
}
