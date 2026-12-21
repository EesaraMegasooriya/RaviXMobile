import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import axios from "axios";
import { Eye, EyeOff, LayoutDashboard, LogOut, MessageSquare, Package, Settings, Store, Tags } from "lucide-react";
import Logo from "../assets/logo.webp";
import ThemeToggle from "../components/ThemeToggle";
import { API_BASE_URL } from "../lib/api";
import { TOKEN_KEY, clearStoredToken, createAdminApi, errorMessage, storedToken, tokenPayload } from "../admin/api";
import { BTN_PRIMARY, CARD, ConfirmProvider, INPUT, LABEL, ToastProvider, useToast } from "../admin/ui";
import Dashboard from "../admin/Dashboard";
import ProductsSection from "../admin/ProductsSection";
import CategoriesSection from "../admin/CategoriesSection";
import ReviewsSection from "../admin/ReviewsSection";
import SettingsSection from "../admin/SettingsSection";

const SECTIONS = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "products", label: "Products", icon: Package },
  { id: "categories", label: "Categories", icon: Tags },
  { id: "reviews", label: "Reviews", icon: MessageSquare },
  { id: "settings", label: "Settings", icon: Settings },
];
// setTimeout overflows above ~24.8 days.
const MAX_TIMER = 2 ** 31 - 1;

export default function AdminPanel() {
  const [token, setToken] = useState(storedToken);
  const [notice, setNotice] = useState("");

  const logout = useCallback((message = "") => {
    clearStoredToken();
    setToken("");
    setNotice(message);
  }, []);

  // End the session in the browser as soon as the token expires.
  useEffect(() => {
    const exp = tokenPayload(token)?.exp;
    if (!token || !exp) return;
    const timer = window.setTimeout(
      () => logout("Your session expired. Please log in again."),
      Math.min(MAX_TIMER, Math.max(0, exp * 1000 - Date.now()))
    );
    return () => window.clearTimeout(timer);
  }, [token, logout]);

  useEffect(() => {
    const previous = document.title;
    document.title = "Admin | RaviX Mobile";
    return () => {
      document.title = previous;
    };
  }, []);

  if (!token) {
    return (
      <AdminLogin
        notice={notice}
        onLogin={(newToken) => {
          setNotice("");
          setToken(newToken);
        }}
      />
    );
  }

  return (
    <ToastProvider>
      <ConfirmProvider>
        <AdminWorkspace key={token} token={token} onLogout={logout} />
      </ConfirmProvider>
    </ToastProvider>
  );
}

/* ------------------------------------------------------------------- Login */

function AdminLogin({ notice, onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    if (!email.trim() || !password) return setError("Enter the admin email and password.");
    setBusy(true);
    setError("");
    try {
      const { data } = await axios.post(`${API_BASE_URL}/admin/login`, { email: email.trim(), password }, { timeout: 30000 });
      try {
        localStorage.setItem(TOKEN_KEY, data.token);
      } catch {
        /* The session still works until the tab is closed. */
      }
      onLogin(data.token);
    } catch (requestError) {
      setError(errorMessage(requestError, "Unable to log in. Check your connection and try again."));
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-page px-4 py-10 text-ink">
      <div className={`w-full max-w-sm p-7 sm:p-8 ${CARD}`}>
        <div className="mb-7 flex flex-col items-center text-center">
          <img src={Logo} alt="" className="h-14 w-14 rounded-xl" />
          <h1 className="mt-4 text-2xl font-bold">Admin login</h1>
          <p className="mt-1.5 text-sm text-muted">Manage your RaviX Mobile shop.</p>
        </div>

        {notice && !error && (
          <p role="status" className="mb-5 rounded-xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-warning">{notice}</p>
        )}
        {error && (
          <p role="alert" className="mb-5 rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">{error}</p>
        )}

        <form onSubmit={submit} className="space-y-4" noValidate>
          <div>
            <label htmlFor="admin-email" className={LABEL}>Email</label>
            <input id="admin-email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className={INPUT} />
          </div>
          <div>
            <label htmlFor="admin-password" className={LABEL}>Password</label>
            <div className="relative">
              <input
                id="admin-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`${INPUT} pr-11`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted hover:text-ink"
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>
          <button type="submit" disabled={busy} className={`${BTN_PRIMARY} w-full py-3`}>
            {busy ? "Logging in…" : "Log in"}
          </button>
        </form>

        <Link to="/" className="mt-6 block text-center text-sm text-muted hover:text-accent">← Back to the shop</Link>
      </div>
    </main>
  );
}

/* --------------------------------------------------------------- Workspace */

function AdminWorkspace({ token, onLogout }) {
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const section = SECTIONS.some((item) => item.id === searchParams.get("section")) ? searchParams.get("section") : "dashboard";

  const api = useMemo(() => createAdminApi(token, () => onLogout("Your session expired. Please log in again.")), [token, onLogout]);

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [reviewSummary, setReviewSummary] = useState({ counts: { all: 0, approved: 0, pending: 0, hidden: 0 }, average: 0 });
  const [catalogState, setCatalogState] = useState({ loading: true, error: "" });
  // Products filter state for the dashboard → products shortcuts.
  const [productFilter, setProductFilter] = useState(null);

  const loadCatalog = useCallback(async () => {
    try {
      const [productsResponse, categoriesResponse] = await Promise.all([api.get("/products"), api.get("/categories")]);
      setProducts(productsResponse.data.products || []);
      setCategories(categoriesResponse.data.categories || []);
      setCatalogState({ loading: false, error: "" });
    } catch (error) {
      if (error.response?.status === 401) return;
      setCatalogState({ loading: false, error: errorMessage(error, "Unable to load the catalog.") });
    }
  }, [api]);

  // Category product counts change whenever products change.
  const refreshCategories = useCallback(async () => {
    try {
      const { data } = await api.get("/categories");
      setCategories(data.categories || []);
    } catch {
      /* Counts refresh on the next full load. */
    }
  }, [api]);

  const loadReviewSummary = useCallback(async () => {
    try {
      const { data } = await api.get("/reviews");
      setReviewSummary({ counts: data.counts, average: data.average });
    } catch {
      /* The dashboard shows zeros until the next load. */
    }
  }, [api]);

  useEffect(() => {
    // Initial load also clears the loading flags.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadCatalog();
    loadReviewSummary();
  }, [loadCatalog, loadReviewSummary]);

  const goTo = useCallback(
    (id, filter = null) => {
      setProductFilter(filter);
      setSearchParams(id === "dashboard" ? {} : { section: id });
      window.scrollTo({ top: 0 });
    },
    [setSearchParams]
  );

  const email = tokenPayload(token)?.email;
  const shared = { api, toast, products, setProducts, categories, setCategories, refreshCategories, loadCatalog, goTo };

  let content;
  if (catalogState.loading && section !== "settings" && section !== "reviews") {
    content = <div className="py-24 text-center text-muted" role="status">Loading your shop…</div>;
  } else if (catalogState.error && section !== "settings" && section !== "reviews") {
    content = (
      <div role="alert" className={`${CARD} border-danger/30 p-6`}>
        <p className="font-semibold text-danger">{catalogState.error}</p>
        <button
          type="button"
          className={`${BTN_PRIMARY} mt-4`}
          onClick={() => {
            setCatalogState({ loading: true, error: "" });
            loadCatalog();
          }}
        >
          Try again
        </button>
      </div>
    );
  } else if (section === "products") {
    content = <ProductsSection key={JSON.stringify(productFilter)} {...shared} initialFilter={productFilter} />;
  } else if (section === "categories") {
    content = <CategoriesSection {...shared} />;
  } else if (section === "reviews") {
    content = <ReviewsSection api={api} toast={toast} onSummary={setReviewSummary} />;
  } else if (section === "settings") {
    content = <SettingsSection api={api} toast={toast} token={token} onLogout={() => onLogout()} />;
  } else {
    content = <Dashboard {...shared} reviewSummary={reviewSummary} />;
  }

  const badge = (id) => (id === "reviews" && reviewSummary.counts.pending > 0 ? reviewSummary.counts.pending : null);

  return (
    <div className="min-h-screen bg-page text-ink lg:flex">
      {/* Sidebar (desktop) */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-line bg-surface lg:flex">
        <Link to="/" className="flex items-center gap-3 px-6 py-6">
          <img src={Logo} alt="" className="h-9 w-9 rounded-lg" />
          <span>
            <span className="block font-bold leading-none">Ravi<span className="text-accent">X</span> Admin</span>
            <span className="mt-1 block text-xs text-muted">Shop manager</span>
          </span>
        </Link>
        <nav aria-label="Admin sections" className="flex-1 space-y-1 px-3">
          {SECTIONS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => goTo(id)}
              aria-current={section === id ? "page" : undefined}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                section === id ? "bg-accent/10 text-accent" : "text-secondary hover:bg-raised hover:text-ink"
              }`}
            >
              <Icon size={18} />
              <span className="flex-1 text-left">{label}</span>
              {badge(id) && <span className="rounded-full bg-warning/15 px-2 py-0.5 text-xs font-bold text-warning">{badge(id)}</span>}
            </button>
          ))}
        </nav>
        <div className="space-y-1 border-t border-line p-3">
          <a href="/" target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-secondary hover:bg-raised hover:text-ink">
            <Store size={18} /> View shop
          </a>
          <button type="button" onClick={() => onLogout()} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-secondary hover:bg-danger/10 hover:text-danger">
            <LogOut size={18} /> Log out
          </button>
          <div className="flex items-center justify-between gap-3 px-3 pt-2">
            <span className="min-w-0 truncate text-xs text-muted" title={email}>{email}</span>
            <ThemeToggle />
          </div>
        </div>
      </aside>

      {/* Top bar (mobile/tablet) */}
      <div className="sticky top-0 z-40 border-b border-line bg-surface/95 backdrop-blur lg:hidden">
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <Link to="/" className="flex items-center gap-2.5">
            <img src={Logo} alt="" className="h-8 w-8 rounded-lg" />
            <span className="font-bold">Ravi<span className="text-accent">X</span> Admin</span>
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <button type="button" onClick={() => onLogout()} aria-label="Log out" className="flex h-11 w-11 items-center justify-center rounded-full border border-line text-secondary hover:text-danger">
              <LogOut size={18} />
            </button>
          </div>
        </div>
        <nav aria-label="Admin sections" className="no-scrollbar flex gap-1 overflow-x-auto px-3 pb-2">
          {SECTIONS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => goTo(id)}
              aria-current={section === id ? "page" : undefined}
              className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${
                section === id ? "bg-accent/10 text-accent" : "text-secondary"
              }`}
            >
              <Icon size={16} />
              {label}
              {badge(id) && <span className="rounded-full bg-warning/15 px-1.5 text-xs font-bold text-warning">{badge(id)}</span>}
            </button>
          ))}
        </nav>
      </div>

      <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
        <div className="mx-auto max-w-6xl">{content}</div>
      </main>
    </div>
  );
}
