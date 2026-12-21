import { useEffect, useState } from "react";
import { LogOut } from "lucide-react";
import ImageUpload from "../components/ImageUpload";
import ProductImage from "../components/ProductImage";
import defaultHero from "../assets/hero.webp";
import { getProductImageUrl } from "../lib/api";
import { errorMessage, tokenPayload } from "./api";
import { BTN_PRIMARY, BTN_SECONDARY, CARD, INPUT, LABEL, SectionHeader, Spinner, Switch } from "./ui";

export default function SettingsSection({ api, toast, token, onLogout }) {
  const [settings, setSettings] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [heroUrl, setHeroUrl] = useState("");
  const [heroError, setHeroError] = useState("");
  const [savingHero, setSavingHero] = useState(false);
  const [savingModeration, setSavingModeration] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    api
      .get("/settings", { signal: controller.signal })
      .then(({ data }) => {
        setSettings(data.settings);
        setHeroUrl(data.settings.heroImageUrl);
        setLoadError("");
      })
      .catch((error) => {
        if (controller.signal.aborted || error.response?.status === 401) return;
        setLoadError(errorMessage(error, "Unable to load settings."));
      });
    return () => controller.abort();
  }, [api, attempt]);

  async function save(changes) {
    const { data } = await api.put("/settings", changes);
    setSettings(data.settings);
    return data.settings;
  }

  async function saveHero(event) {
    event.preventDefault();
    const value = heroUrl.trim();
    if (value && !getProductImageUrl(value)) return setHeroError("Enter an http(s) image link, or leave it empty for the default image.");
    setSavingHero(true);
    setHeroError("");
    try {
      const saved = await save({ heroImageUrl: value });
      setHeroUrl(saved.heroImageUrl);
      toast(value ? "Homepage image saved." : "Homepage image reset to the default.");
    } catch (error) {
      if (error.response?.status !== 401) setHeroError(errorMessage(error, "Unable to save the homepage image."));
    } finally {
      setSavingHero(false);
    }
  }

  async function toggleModeration(value) {
    setSavingModeration(true);
    try {
      await save({ reviewModeration: value });
      toast(value ? "New reviews now wait for your approval." : "New reviews are published straight away.");
    } catch (error) {
      if (error.response?.status !== 401) toast(errorMessage(error, "Unable to change the review setting."), "error");
    } finally {
      setSavingModeration(false);
    }
  }

  const payload = tokenPayload(token);
  const expires = payload?.exp ? new Date(payload.exp * 1000) : null;
  const heroChanged = settings && heroUrl.trim() !== settings.heroImageUrl;

  if (loadError) {
    return (
      <>
        <SectionHeader title="Settings" />
        <div role="alert" className={`${CARD} border-danger/30 p-6`}>
          <p className="font-semibold text-danger">{loadError}</p>
          <button type="button" className={`${BTN_PRIMARY} mt-4`} onClick={() => { setLoadError(""); setAttempt((n) => n + 1); }}>Try again</button>
        </div>
      </>
    );
  }
  if (!settings) return <><SectionHeader title="Settings" /><Spinner label="Loading settings…" /></>;

  return (
    <>
      <SectionHeader title="Settings" description="Homepage, reviews and your admin session." />

      <div className="space-y-6">
        <section className={`${CARD} p-5 sm:p-6`} aria-labelledby="hero-title">
          <h2 id="hero-title" className="text-lg font-bold">Homepage image</h2>
          <p className="mt-1 text-sm text-muted">The large banner at the top of the homepage. A wide image (about 1600×900) works best.</p>
          <form onSubmit={saveHero} className="mt-5 grid gap-6 md:grid-cols-2">
            <div className="space-y-4">
              <ImageUpload api={api} disabled={savingHero} label="Upload new image" onUploaded={(url) => { setHeroUrl(url); setHeroError(""); }} />
              <div>
                <label htmlFor="hero-url" className={LABEL}>Or paste an image link</label>
                <input id="hero-url" type="url" inputMode="url" maxLength={4096} value={heroUrl} disabled={savingHero} onChange={(e) => { setHeroUrl(e.target.value); setHeroError(""); }} placeholder="Leave empty for the default image" className={INPUT} />
              </div>
              {heroError && <p role="alert" className="text-sm text-danger">{heroError}</p>}
              <div className="flex flex-wrap gap-2">
                <button type="submit" className={BTN_PRIMARY} disabled={savingHero || !heroChanged}>{savingHero ? "Saving…" : "Save image"}</button>
                {heroUrl && <button type="button" className={BTN_SECONDARY} disabled={savingHero} onClick={() => setHeroUrl("")}>Use default image</button>}
                {heroChanged && <button type="button" className={BTN_SECONDARY} disabled={savingHero} onClick={() => { setHeroUrl(settings.heroImageUrl); setHeroError(""); }}>Undo</button>}
              </div>
              {heroChanged && <p className="text-xs text-warning">Not saved yet. The preview shows how it will look.</p>}
            </div>
            <div className="overflow-hidden rounded-xl border border-line bg-inset">
              {heroUrl.trim() ? (
                <ProductImage src={heroUrl.trim()} alt="Homepage image preview" className="aspect-video w-full object-cover" />
              ) : (
                <img src={defaultHero} alt="Default homepage image" className="aspect-video w-full object-cover" />
              )}
            </div>
          </form>
        </section>

        <section className={`${CARD} p-5 sm:p-6`} aria-labelledby="moderation-title">
          <div className="flex items-start justify-between gap-6">
            <div>
              <h2 id="moderation-title" className="text-lg font-bold">Approve reviews before they're published</h2>
              <p className="mt-1 max-w-xl text-sm text-muted">
                When on, new customer reviews wait in Reviews → Pending until you approve them. Reviews that are already published are not affected.
              </p>
            </div>
            <Switch checked={settings.reviewModeration} disabled={savingModeration} onChange={toggleModeration} label="Approve reviews before they're published" />
          </div>
        </section>

        <section className={`${CARD} p-5 sm:p-6`} aria-labelledby="session-title">
          <h2 id="session-title" className="text-lg font-bold">Session</h2>
          <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted">Signed in as</dt>
              <dd className="mt-0.5 font-medium [overflow-wrap:anywhere]">{payload?.email || "Administrator"}</dd>
            </div>
            <div>
              <dt className="text-muted">Session ends</dt>
              <dd className="mt-0.5 font-medium">{expires ? expires.toLocaleString() : "Unknown"}</dd>
            </div>
          </dl>
          <button type="button" className={`${BTN_SECONDARY} mt-5`} onClick={onLogout}>
            <LogOut size={16} /> Log out
          </button>
        </section>
      </div>
    </>
  );
}
