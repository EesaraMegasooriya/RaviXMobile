import { Link } from "react-router-dom";
import { WHATSAPP_NUMBER } from "../lib/api";

const SERVICE_ERROR_MESSAGE =
  "Something went wrong. Please try again in a moment, or contact RaviX Mobile for help.";
export function ContactSupport({ light = false }) {
  const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER.replace(/\D/g, "")}?text=${encodeURIComponent("Hello RaviX Mobile, I need help using your website. Can you please assist me?")}`;
  return (
    <div className="mt-4 flex flex-wrap items-center gap-3 text-sm font-semibold">
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noreferrer"
        className={`rounded-xl border px-4 py-2.5 ${light ? "border-line text-secondary hover:bg-raised" : "border-line text-ink hover:bg-tint/5"}`}
      >
        Contact us on WhatsApp
      </a>
      <Link
        to="/contact"
        className={`px-2 py-2.5 underline ${light ? "text-accent" : "text-accent"}`}
      >
        Other contact options
      </Link>
    </div>
  );
}
export default function ServiceError({
  onRetry,
  message = SERVICE_ERROR_MESSAGE,
  light = false,
}) {
  return (
    <div
      role="alert"
      className={`rounded-2xl border p-5 sm:p-6 ${light ? "border-danger bg-danger/10 text-danger" : "border-danger/20 bg-danger/5 text-danger"}`}
    >
      <h3 className="text-lg font-bold">Something went wrong</h3>
      <p className="mt-2 text-sm leading-6">{message}</p>
      <ContactSupport light={light} />
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 min-h-11 rounded-xl bg-accent px-5 py-2.5 text-sm font-bold text-on-accent hover:bg-accent-hover"
        >
          Try again
        </button>
      )}
    </div>
  );
}
