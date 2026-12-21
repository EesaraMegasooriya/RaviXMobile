/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { CircleAlert, CircleCheck, X } from "lucide-react";

export const BTN = "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50";
export const BTN_PRIMARY = `${BTN} bg-accent text-on-accent hover:bg-accent-hover`;
export const BTN_SECONDARY = `${BTN} border border-line bg-surface text-secondary hover:border-accent/40 hover:text-accent`;
export const BTN_DANGER = `${BTN} border border-danger/30 bg-danger/10 text-danger hover:bg-danger/20`;
export const BTN_ICON = "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted transition hover:bg-raised hover:text-ink disabled:cursor-not-allowed disabled:opacity-40";
export const INPUT = "w-full min-w-0 rounded-xl border border-line px-3.5 py-2.5 text-sm text-ink outline-none transition placeholder:text-muted focus:border-accent focus:ring-2 focus:ring-accent/20 disabled:opacity-60";
export const LABEL = "mb-1.5 block text-sm font-medium text-secondary";
export const CARD = "rounded-2xl border border-line bg-surface";

/* ------------------------------------------------------------------ Dialog */

// Native <dialog>: focus trapping, Escape and the backdrop come for free.
export function Dialog({ open, onClose, children, labelledBy, variant = "center" }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  const position =
    variant === "drawer"
      ? "fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-2xl overflow-hidden rounded-none sm:rounded-l-2xl"
      : "w-[calc(100%-2rem)] max-w-md rounded-2xl";
  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onMouseDown={(event) => {
        if (event.target === ref.current) onClose();
      }}
      className={`${position} border border-line bg-surface p-0 text-ink shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-[2px]`}
    >
      {open && children}
    </dialog>
  );
}

/* ----------------------------------------------------------------- Confirm */

const ConfirmContext = createContext(null);

export function ConfirmProvider({ children }) {
  const [request, setRequest] = useState(null);
  const confirm = useCallback(
    (options) => new Promise((resolve) => setRequest({ confirmLabel: "Confirm", danger: false, ...options, resolve })),
    []
  );
  const settle = (value) => {
    request?.resolve(value);
    setRequest(null);
  };
  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <Dialog open={Boolean(request)} onClose={() => settle(false)} labelledBy="confirm-title">
        {request && (
          <div className="p-6">
            <h2 id="confirm-title" className="text-lg font-bold">{request.title}</h2>
            {request.message && <p className="mt-2 text-sm leading-6 text-muted">{request.message}</p>}
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" className={BTN_SECONDARY} onClick={() => settle(false)}>Cancel</button>
              <button type="button" autoFocus className={request.danger ? `${BTN} bg-danger text-page hover:brightness-110` : BTN_PRIMARY} onClick={() => settle(true)}>
                {request.confirmLabel}
              </button>
            </div>
          </div>
        )}
      </Dialog>
    </ConfirmContext.Provider>
  );
}

export const useConfirm = () => useContext(ConfirmContext);

/* ------------------------------------------------------------------- Toast */

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(0);
  const dismiss = useCallback((id) => setToasts((list) => list.filter((toast) => toast.id !== id)), []);
  const show = useCallback(
    (message, type = "success") => {
      const id = ++nextId.current;
      setToasts((list) => [...list.slice(-3), { id, message, type }]);
      window.setTimeout(() => dismiss(id), type === "error" ? 7000 : 4000);
    },
    [dismiss]
  );
  return (
    <ToastContext.Provider value={show}>
      {children}
      <div className="pointer-events-none fixed bottom-4 right-4 z-[100] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2" aria-live="polite">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role={toast.type === "error" ? "alert" : "status"}
            className={`pointer-events-auto flex items-start gap-3 rounded-xl border bg-surface p-3.5 text-sm shadow-lg ${toast.type === "error" ? "border-danger/40" : "border-success/40"}`}
          >
            {toast.type === "error" ? <CircleAlert size={18} className="mt-0.5 shrink-0 text-danger" /> : <CircleCheck size={18} className="mt-0.5 shrink-0 text-success" />}
            <p className="min-w-0 flex-1 leading-6 [overflow-wrap:anywhere]">{toast.message}</p>
            <button type="button" aria-label="Dismiss" onClick={() => dismiss(toast.id)} className="text-muted hover:text-ink">
              <X size={16} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);

/* ------------------------------------------------------------ Small pieces */

export function Switch({ checked, onChange, label, disabled = false, size = "md" }) {
  const track = size === "sm" ? "h-5 w-9" : "h-6 w-11";
  const knob = size === "sm" ? "h-4 w-4" : "h-5 w-5";
  const shift = size === "sm" ? "translate-x-4" : "translate-x-5";
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex shrink-0 items-center rounded-full p-0.5 transition disabled:cursor-not-allowed disabled:opacity-50 ${track} ${checked ? "bg-accent" : "bg-line"}`}
    >
      <span className={`${knob} rounded-full bg-white shadow transition ${checked ? shift : "translate-x-0"}`} />
    </button>
  );
}

export function StatCard({ icon: Icon, label, value, hint, tone = "accent", onClick }) {
  const tones = {
    accent: "bg-accent/10 text-accent",
    success: "bg-success/10 text-success",
    warning: "bg-warning/10 text-warning",
    danger: "bg-danger/10 text-danger",
  };
  const body = (
    <>
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tones[tone]}`}>
        <Icon size={19} />
      </span>
      <span className="min-w-0">
        <span className="block text-2xl font-bold leading-tight">{value}</span>
        <span className="block text-sm text-muted">{label}</span>
        {hint && <span className="mt-0.5 block text-xs text-muted">{hint}</span>}
      </span>
    </>
  );
  const className = `${CARD} flex flex-col items-start gap-3 p-4 text-left sm:flex-row sm:gap-4 sm:p-5`;
  return onClick ? (
    <button type="button" onClick={onClick} className={`${className} transition hover:border-accent/40`}>{body}</button>
  ) : (
    <div className={className}>{body}</div>
  );
}

export function SectionHeader({ title, description, actions }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
        {description && <p className="mt-1.5 text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, children, action }) {
  return (
    <div className={`${CARD} flex flex-col items-center px-6 py-14 text-center`}>
      {Icon && (
        <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-line text-muted">
          <Icon size={22} />
        </span>
      )}
      <h3 className="font-semibold">{title}</h3>
      {children && <p className="mt-1.5 max-w-sm text-sm text-muted">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Spinner({ label = "Loading…" }) {
  return (
    <div role="status" className="flex flex-col items-center justify-center py-16 text-muted">
      <span className="h-8 w-8 animate-spin rounded-full border-2 border-line border-t-accent" />
      <span className="mt-3 text-sm">{label}</span>
    </div>
  );
}
