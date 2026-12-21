import { useCallback, useEffect, useState } from "react";
import { Check, EyeOff, Inbox, RotateCcw, Trash2 } from "lucide-react";
import ReviewReplyEditor from "../components/ReviewReplyEditor";
import { formatRating } from "../lib/products";
import { errorMessage } from "./api";
import { BTN, BTN_DANGER, BTN_PRIMARY, BTN_SECONDARY, CARD, EmptyState, SectionHeader, Spinner, useConfirm } from "./ui";

const TABS = [
  ["all", "All"],
  ["pending", "Pending"],
  ["approved", "Published"],
  ["hidden", "Hidden"],
];
const STATUS_STYLE = {
  approved: ["Published", "bg-success/10 text-success"],
  pending: ["Pending approval", "bg-warning/10 text-warning"],
  hidden: ["Hidden", "bg-line/40 text-muted"],
};
const statusOf = (review) => (review.status === "pending" || review.status === "hidden" ? review.status : "approved");

export default function ReviewsSection({ api, toast, onSummary }) {
  const confirm = useConfirm();
  const [tab, setTab] = useState("all");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [revision, setRevision] = useState(0);

  const reload = useCallback(() => setRevision((value) => value + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    api
      .get("/reviews", { params: { status: tab, page }, signal: controller.signal })
      .then(({ data }) => {
        // Deleting the last review on a page: step back a page.
        if (data.reviews.length === 0 && page > 1) return setPage((value) => value - 1);
        setResult(data);
        setError("");
        onSummary({ counts: data.counts, average: data.average });
      })
      .catch((requestError) => {
        if (controller.signal.aborted || requestError.response?.status === 401) return;
        setError(errorMessage(requestError, "Unable to load reviews."));
      });
    return () => controller.abort();
  }, [api, tab, page, revision, onSummary]);

  async function setStatus(review, status) {
    setBusyId(review._id);
    try {
      await api.patch(`/reviews/${review._id}/status`, { status });
      toast(status === "approved" ? "Review published." : status === "hidden" ? "Review hidden from the shop." : "Review moved to pending.");
      reload();
    } catch (requestError) {
      if (requestError.response?.status !== 401) toast(errorMessage(requestError, "Unable to update the review."), "error");
    } finally {
      setBusyId(null);
    }
  }

  async function remove(review) {
    const ok = await confirm({ title: `Delete the review by ${review.name}?`, message: "This cannot be undone. To take it down temporarily, hide it instead.", confirmLabel: "Delete", danger: true });
    if (!ok) return;
    setBusyId(review._id);
    try {
      await api.delete(`/reviews/${review._id}`);
      toast("Review deleted.");
      reload();
    } catch (requestError) {
      if (requestError.response?.status !== 401) toast(errorMessage(requestError, "Unable to delete the review."), "error");
    } finally {
      setBusyId(null);
    }
  }

  const counts = result?.counts;

  return (
    <>
      <SectionHeader
        title="Reviews"
        description={counts ? `${counts.approved} published${counts.approved ? ` · average ${formatRating(result.average)} ★` : ""}` : "Customer feedback about your shop."}
      />

      <div role="tablist" aria-label="Review status" className="no-scrollbar mb-5 flex gap-2 overflow-x-auto">
        {TABS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => {
              setTab(id);
              setPage(1);
            }}
            className={`flex shrink-0 items-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition ${
              tab === id ? "border-accent bg-accent/10 text-accent" : "border-line text-secondary hover:border-accent/40"
            }`}
          >
            {label}
            {counts && (
              <span className={`rounded-full px-1.5 text-xs font-bold ${id === "pending" && counts.pending > 0 ? "bg-warning/15 text-warning" : "bg-raised text-muted"}`}>
                {counts[id]}
              </span>
            )}
          </button>
        ))}
      </div>

      {error ? (
        <div role="alert" className={`${CARD} border-danger/30 p-6`}>
          <p className="font-semibold text-danger">{error}</p>
          <button type="button" className={`${BTN_PRIMARY} mt-4`} onClick={reload}>Try again</button>
        </div>
      ) : !result ? (
        <Spinner label="Loading reviews…" />
      ) : result.reviews.length === 0 ? (
        <EmptyState icon={Inbox} title={tab === "pending" ? "Nothing waiting for approval" : "No reviews here"}>
          {tab === "pending" ? "New reviews appear here when approval is turned on in Settings." : "Customer reviews will appear here."}
        </EmptyState>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {result.reviews.map((review) => {
            const status = statusOf(review);
            const [statusLabel, statusClass] = STATUS_STYLE[status];
            const busy = busyId === review._id;
            return (
              <article key={review._id} className={`${CARD} flex min-w-0 flex-col p-5 ${status === "pending" ? "border-warning/40" : ""}`}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-bold [overflow-wrap:anywhere]">{review.name}</h3>
                    <p className="mt-0.5 text-xs text-muted">
                      <span aria-label={`${review.rating} out of 5 stars`} className="text-warning">{"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}</span>
                      {" · "}
                      <time dateTime={review.createdAt}>{new Date(review.createdAt).toLocaleDateString()}</time>
                    </p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${statusClass}`}>{statusLabel}</span>
                </div>
                <p className="mt-3 flex-1 whitespace-pre-wrap text-sm leading-6 text-secondary [overflow-wrap:anywhere]">{review.comment}</p>

                <div className="mt-4 border-t border-line pt-4">
                  <ReviewReplyEditor
                    key={`${review._id}-${review.repliedAt || ""}`}
                    review={review}
                    api={api}
                    confirm={confirm}
                    onSaved={(updated) => {
                      setResult((current) => ({ ...current, reviews: current.reviews.map((item) => (item._id === updated._id ? updated : item)) }));
                      toast(updated.reply ? "Reply published." : "Reply removed.");
                    }}
                  />
                </div>

                <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
                  {status !== "approved" && (
                    <button type="button" className={`${BTN} bg-success/10 text-success hover:bg-success/20`} disabled={busy} onClick={() => setStatus(review, "approved")}>
                      <Check size={15} /> {status === "pending" ? "Approve" : "Publish again"}
                    </button>
                  )}
                  {status !== "hidden" && (
                    <button type="button" className={BTN_SECONDARY} disabled={busy} onClick={() => setStatus(review, "hidden")}>
                      <EyeOff size={15} /> Hide
                    </button>
                  )}
                  {status === "hidden" && (
                    <button type="button" className={BTN_SECONDARY} disabled={busy} onClick={() => setStatus(review, "pending")}>
                      <RotateCcw size={15} /> Move to pending
                    </button>
                  )}
                  <button type="button" className={`${BTN_DANGER} ml-auto`} disabled={busy} onClick={() => remove(review)}>
                    <Trash2 size={15} /> Delete
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {result?.pages > 1 && (
        <nav aria-label="Review pages" className="mt-6 flex items-center justify-between gap-3">
          <button type="button" className={BTN_SECONDARY} disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</button>
          <span className="text-sm text-muted">Page {page} of {result.pages}</span>
          <button type="button" className={BTN_SECONDARY} disabled={page >= result.pages} onClick={() => setPage((value) => value + 1)}>Next</button>
        </nav>
      )}
    </>
  );
}
