import { Link } from "react-router-dom";
import ProductPrice, { Availability } from "../components/ProductPrice";
import { purchaseLabel, whatsappProductUrl, formatRating } from "../lib/products";
import Reviews from "../components/Reviews";
import ServiceError from "../components/ServiceError";
import ProductImage from "../components/ProductImage";
import HomeLoader from "../components/HomeLoader";
import { lazy, Suspense, useEffect, useState } from "react";
import axios from "axios";
import { API_BASE_URL, WHATSAPP_NUMBER, getProductImageUrl } from "../lib/api";
import {
  ArrowRight,
  Truck,
  ShieldCheck,
  Headphones,
  Sparkles,
  Star,
  Smartphone,
} from "lucide-react";
// The chat widget bundles a notification sound (~230 KB), so load it
// separately instead of making the whole page wait for it.
const ThemeWhatsApp = lazy(() => import("../components/ThemeWhatsApp"));
import Logo from "../assets/logo.webp";
import Image from "../assets/hero.webp";

// Shared tokens so spacing/radius/border stay consistent across every section.
// Same palette as the reference file - bg-page/#0B0F16 + cyan-400 accent.
const SURFACE = "bg-surface border border-line";
const RADIUS = "rounded-2xl";

function Home() {
  const [heroImageUrl, setHeroImageUrl] = useState("");
  const [failedHeroUrl, setFailedHeroUrl] = useState(null);
  const [settingsLoading, setSettingsLoading] = useState(true);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  useEffect(() => {
    const controller = new AbortController();
    axios
      .get(`${API_BASE_URL}/settings`, { signal: controller.signal, timeout: 20000 })
      .then(({ data }) => setHeroImageUrl(getProductImageUrl(data.settings.heroImageUrl)))
      .catch(() => {
        /* Keep the bundled hero when settings are unavailable. */
      })
      .finally(() => {
        if (!controller.signal.aborted) setSettingsLoading(false);
      });
    return () => controller.abort();
  }, []);

  const [products, setProducts] = useState([]);
  const [productTotal, setProductTotal] = useState(0);
  const [reviewSummary, setReviewSummary] = useState(null);
  const [catalogCategories, setCatalogCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      axios.get(`${API_BASE_URL}/products`, { signal: controller.signal, timeout: 20000 }),
      axios.get(`${API_BASE_URL}/categories`, { signal: controller.signal, timeout: 20000 }),
    ])
      .then(([productsResult, categoriesResult]) => {
        setProducts(productsResult.data.products.slice(0, 8));
        setProductTotal(productsResult.data.products.length);
        setCatalogCategories(categoriesResult.data.categories);
      })
      .catch((error) => {
        if (!axios.isCancel(error))
          setError("Something went wrong. Please try again in a moment, or contact RaviX Mobile for help.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  const features = [
    [Truck, "Free shipping", "On orders over 10,000 LKR"],
    [ShieldCheck, "2-year warranty", "On every RaviX product"],
    [Headphones, "24/7 support", "Real humans, real fast"],
    [Sparkles, "Trusted brands", "Apple, Samsung, Anker"],
  ];

  const categories = catalogCategories.map((category) => [
    Smartphone,
    category.name,
    category.productCount,
  ]);

  const heroSrc = heroImageUrl && failedHeroUrl !== heroImageUrl ? heroImageUrl : Image;

  return (
    <main className="min-h-screen bg-page text-ink">
      <HomeLoader dataLoading={loading || settingsLoading || reviewsLoading} />
      {/* HERO - full-bleed banner, image fills the section edge-to-edge ---- */}
      <section data-theme="dark" className="relative flex min-h-[max(560px,86svh)] w-full flex-col overflow-hidden text-ink">
        <img
          src={heroSrc}
          onError={() => setFailedHeroUrl(heroImageUrl)}
          alt="Premium RaviX mobile accessories including earbuds, chargers, power banks, and smart wearables"
          loading="eager"
          fetchPriority="high"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        {/* Scrim: dark on the left for legible text, opens up toward the image on the right */}
        <div className="absolute inset-0 bg-gradient-to-r from-page via-page/80 to-page/10" />
        <div className="absolute inset-0 bg-gradient-to-t from-page via-transparent to-transparent" />

        {/* Let the banner grow with its content and clear the fixed header. */}
        <div className="relative mx-auto flex w-full max-w-[1360px] flex-1 items-center px-6 pb-12 pt-32 md:px-10 md:pb-16 md:pt-40">
          <div>
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/5 px-4 py-1.5 text-sm text-accent">
              <Sparkles size={14} />
              New this season
            </div>

            <h1 className="max-w-xl text-[2.75rem] font-bold leading-[1.08] tracking-tight md:text-6xl">
              Gear built for how you actually use your phone.
            </h1>

            <p className="mt-6 max-w-md text-lg leading-relaxed text-secondary">
              Wireless audio, fast charging and wearables from brands people
              already trust - picked for daily use, not just the spec sheet.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-4">
              <Link
                to="/shop"
                className="inline-flex items-center gap-2.5 rounded-full bg-accent px-7 py-3.5 font-semibold text-on-accent transition hover:bg-accent-hover"
              >
                Shop now <ArrowRight size={17} />
              </Link>
              <Link
                to="/categories"
                className="inline-flex items-center rounded-full px-7 py-3.5 font-semibold text-secondary transition hover:text-accent"
              >
                Browse categories
              </Link>
            </div>
          </div>
        </div>

        {/* Keep stats in normal flow so they cannot cover the actions. */}
        <div className="relative w-full shrink-0">
          <dl className="mx-auto flex max-w-[1360px] flex-wrap gap-8 border-t border-line bg-page/70 px-6 py-6 backdrop-blur-sm md:px-10">
            {/* Real figures from the catalog and reviews, never hard-coded. */}
            {[
              productTotal > 0 && [productTotal, productTotal === 1 ? "Product" : "Products"],
              catalogCategories.length > 0 && [catalogCategories.length, catalogCategories.length === 1 ? "Category" : "Categories"],
              reviewSummary?.total > 0 && reviewSummary.average > 0 && [
                `${formatRating(reviewSummary.average)} ★`,
                `Average from ${reviewSummary.total} ${reviewSummary.total === 1 ? "review" : "reviews"}`,
              ],
            ].filter(Boolean).map(([num, label]) => (
              <div key={label}>
                <dt className="sr-only">{label}</dt>
                <dd className="text-2xl font-bold text-accent">{num}</dd>
                <dd className="mt-1 text-sm text-muted">{label}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* FEATURE STRIP ---------------------------------------------------- */}
      <section className="mx-auto max-w-[1360px] px-6 pt-16 md:px-10">
        <div className={`grid divide-y divide-line sm:grid-cols-2 sm:divide-y-0 sm:divide-x lg:grid-cols-4 ${SURFACE} ${RADIUS}`}>
          {features.map(([Icon, title, desc]) => (
            <div key={title} className="flex items-center gap-4 px-7 py-6">
              <Icon size={20} className="shrink-0 text-accent" />
              <div>
                <p className="font-semibold">{title}</p>
                <p className="text-sm text-muted">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* LATEST PRODUCTS --------------------------------------------------- */}
      <section className="mx-auto max-w-[1360px] py-14 md:px-10 md:py-28">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-6 px-4 sm:px-6 md:mb-12 md:px-0">
          <div>
            <h2 className="text-2xl font-bold sm:text-4xl md:text-5xl">Latest products</h2>
            <p className="mt-2 max-w-md text-sm text-muted sm:mt-4 sm:text-lg">
              Fresh arrivals from our shop, updated regularly.
            </p>
          </div>
          <Link to="/shop" className="inline-flex items-center gap-2 font-semibold text-accent hover:text-accent">
            View all <ArrowRight size={17} />
          </Link>
        </div>

        {loading && <p role="status" className="mb-6 px-4 text-muted sm:px-6 md:px-0">Loading products…</p>}
        {error && (
          <div className="mb-6 px-4 sm:px-6 md:px-0">
            <ServiceError message={error} onRetry={() => window.location.reload()} />
          </div>
        )}
        {!loading && !error && products.length === 0 && (
          <p className="px-4 text-muted sm:px-6 md:px-0">Our collection is being updated. Please check back soon.</p>
        )}

        <div className="grid grid-cols-2 gap-3 px-3 sm:gap-6 sm:px-6 md:px-0 lg:grid-cols-4">
          {products.map((p) => {
            const productHref = `/products/${p._id}`;
            return (
              <article
                key={p._id}
                className={`group flex h-full min-w-0 flex-col overflow-hidden ${RADIUS} bg-surface border border-line transition hover:border-accent/30`}
              >
                {/* Whole visual + title is one real link - avoids the
                    div[role=link]-wrapping-real-links pattern from the
                    reference file, which double-exposes navigation to
                    screen readers and keyboard users. */}
                <Link
                  to={productHref}
                  className="flex min-w-0 flex-1 flex-col focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
                >
                  <div className="relative aspect-square shrink-0 bg-inset">
                    <ProductImage
                      loading="eager"
                      src={getProductImageUrl(p.img)}
                      alt={p.name}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                    />
                    {p.badge && (
                      <span className="absolute left-2 top-2 rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-on-accent sm:left-3 sm:top-3 sm:px-3 sm:py-1 sm:text-xs">
                        {p.badge}
                      </span>
                    )}
                  </div>

                  <div className="flex min-w-0 flex-col gap-2 p-3 pb-0 sm:gap-3 sm:p-5">
                    <div className="flex flex-wrap items-start justify-between gap-1 text-xs text-muted sm:gap-3 sm:text-sm">
                      <span className="min-w-0 truncate">{p.brand}</span>
                      <span className="flex shrink-0 items-center gap-1 text-secondary">
                        <Star size={12} className="fill-accent text-accent sm:h-[13px] sm:w-[13px]" />
                        {formatRating(p.rating)}
                      </span>
                    </div>

                    <h3 className="line-clamp-2 min-h-10 text-sm font-semibold leading-5 group-hover:text-accent sm:min-h-11 sm:text-base sm:leading-6">
                      {p.name}
                    </h3>

                    <Availability compact product={p} />
                  </div>
                </Link>

                {/* Sibling action, not nested inside the link above */}
                <div className="mt-2 space-y-2 p-3 pt-0 sm:mt-3 sm:space-y-3 sm:p-5">
                  <ProductPrice compact product={p} />
                  <a
                    href={whatsappProductUrl(p, { phone: WHATSAPP_NUMBER, origin: window.location.origin })}
                    target="_blank"
                    rel="noreferrer"
                    className="block min-h-11 rounded-lg bg-accent px-1 py-2 text-center text-xs font-semibold text-on-accent transition hover:bg-accent-hover sm:py-2.5 sm:text-sm"
                  >
                    {purchaseLabel(p)}
                  </a>
                </div>
              </article>
            );
          })}
        </div>

      </section>

      {/* PROMO -------------------------------------------------------------- */}
      <section className="mx-auto max-w-[1360px] px-6 md:px-10">
        <div className="relative overflow-hidden rounded-[28px] border border-accent/20 bg-raised px-8 py-14 md:px-16 md:py-20">
          <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-accent/15 blur-[110px]" />
          <div className="relative max-w-xl">
            <span className="inline-block rounded-full bg-accent px-4 py-1.5 text-xs font-bold text-on-accent">
              Current offers
            </span>
            <h2 className="mt-6 text-3xl font-bold leading-tight md:text-4xl">
              Save on select accessories, no code needed.
            </h2>
            <p className="mt-5 text-lg text-muted">
              Discounts are applied automatically and shown on each product page.
            </p>
            <Link
              to="/shop?sale=true"
              className="mt-8 inline-flex items-center gap-2.5 rounded-full bg-accent px-7 py-3.5 font-semibold text-on-accent transition hover:bg-accent-hover"
            >
              View discounted products <ArrowRight size={17} />
            </Link>
          </div>
        </div>
      </section>

      {/* CATEGORIES ----------------------------------------------------------- */}
      <section className="mx-auto max-w-[1360px] px-3 py-28 sm:px-6 md:px-10">
        <div className="mb-12">
          <h2 className="text-4xl font-bold md:text-5xl">Shop by category</h2>
          <p className="mt-4 max-w-md text-lg text-muted">
            Find exactly what you need across our curated collections.
          </p>
        </div>

        <div className={`grid grid-cols-2 gap-3 sm:block sm:divide-y sm:divide-line ${SURFACE} ${RADIUS}`}>
          {categories.map(([Icon, title, count]) => (
            <Link
              key={title}
              to={`/shop?category=${encodeURIComponent(title)}`}
              className="group flex min-w-0 flex-col items-center justify-between gap-3 px-3 py-5 text-center sm:flex-row sm:gap-6 sm:px-7 sm:py-6 sm:text-left transition hover:bg-tint/[0.02]"
            >
              <div className="flex min-w-0 flex-col items-center gap-2 sm:flex-row sm:gap-5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-accent/25 bg-accent/5 text-accent">
                  <Icon size={22} />
                </div>
                <div>
                  <h3 className="break-words text-sm font-semibold group-hover:text-accent sm:text-lg">{title}</h3>
                  <p className="text-xs text-muted sm:text-sm">{count} products</p>
                </div>
              </div>
              <ArrowRight size={18} className="shrink-0 text-muted transition group-hover:translate-x-1 group-hover:text-accent" />
            </Link>
          ))}
        </div>
      </section>

      <Reviews showForm={false} onInitialLoad={setReviewsLoading} onSummary={setReviewSummary} />

      <Suspense fallback={null}>
        <ThemeWhatsApp
          phoneNumber={WHATSAPP_NUMBER}
          accountName="RavixMobile"
          chatMessage="Hello there! 🤝 How can I help?"
          avatar={Logo}
          statusMessage="Online"
        />
      </Suspense>
    </main>
  );
}

export default Home;
