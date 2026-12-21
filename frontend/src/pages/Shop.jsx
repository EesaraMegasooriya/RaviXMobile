import ServiceError from "../components/ServiceError";
import ProductPrice, { Availability } from "../components/ProductPrice";
import { pricing, availabilityOf, purchaseLabel, whatsappProductUrl, formatRating, whatsappChatUrl } from "../lib/products";
import ProductImage from "../components/ProductImage";
import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { Link, useSearchParams } from "react-router-dom";
import { API_BASE_URL, WHATSAPP_NUMBER } from "../lib/api";
import {
  Search,
  SlidersHorizontal,
  X,
  ArrowRight,
  Package,
  MessageCircle,
  Star,
} from "lucide-react";

const SURFACE = "border border-line bg-surface";
const RADIUS = "rounded-2xl";

/* -------------------------------------------------------------------------- */
/*                              Product Card                                  */
/* -------------------------------------------------------------------------- */

// The image and title form one real link; the buttons are siblings, not
// nested inside it, so keyboard and screen-reader users get one action each.
function ProductCard({ product }) {
  const productHref = `/products/${product._id}`;

  return (
    <article
      className={`group flex h-full min-w-0 flex-col overflow-hidden ${RADIUS} ${SURFACE} transition hover:border-accent/30`}
    >
      <Link
        to={productHref}
        className="flex min-w-0 flex-1 flex-col focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
      >
        <div className="relative aspect-square shrink-0 bg-inset">
          <ProductImage
            src={product.img}
            alt={product.name}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
          />

          {product.badge && (
            <span className="absolute left-1 top-1 max-w-[calc(100%-0.5rem)] rounded-full bg-accent px-1.5 py-1 text-[10px] sm:left-3 sm:top-3 sm:px-3 sm:text-xs font-bold text-on-accent">
              {product.badge}
            </span>
          )}

          <span className="absolute bottom-1 right-1 sm:bottom-3 sm:right-3 flex items-center gap-1 rounded-full border border-line bg-surface/95 px-1.5 py-1 text-[10px] sm:px-2.5 sm:text-xs font-medium text-secondary backdrop-blur-sm">
            <Star size={12} className="fill-accent text-accent" />
            {formatRating(product.rating)}
          </span>
        </div>

        <div className="flex min-w-0 flex-col gap-2 p-3 pb-0 sm:gap-3 sm:p-5 sm:pb-0">
          <div className="flex flex-wrap items-center gap-1 text-xs text-muted sm:gap-2 sm:text-sm">
            <span className="min-w-0 truncate font-medium text-secondary">{product.brand}</span>
            {product.category && (
              <>
                <span className="h-1 w-1 shrink-0 rounded-full bg-line" />
                <span className="truncate">{product.category}</span>
              </>
            )}
          </div>

          <h3 className="line-clamp-2 min-h-10 text-sm font-semibold leading-5 sm:min-h-11 sm:text-base sm:leading-6 group-hover:text-accent">
            {product.name}
          </h3>

          <Availability compact product={product} />
        </div>
      </Link>

      <div className="space-y-3 p-3 pt-3 sm:p-5 sm:pt-3">
        <ProductPrice compact product={product} />
        <a
          href={whatsappProductUrl(product, { phone: WHATSAPP_NUMBER, origin: window.location.origin })}
          target="_blank"
          rel="noreferrer"
          className="flex items-center justify-center gap-1 rounded-lg bg-whatsapp px-1 min-h-11 py-2.5 text-xs sm:gap-1.5 sm:text-sm font-semibold text-[#052e16] transition hover:brightness-105"
        >
          <MessageCircle size={15} />
          {purchaseLabel(product)}
        </a>
      </div>
    </article>
  );
}

/* -------------------------------------------------------------------------- */
/*                                   Shop                                     */
/* -------------------------------------------------------------------------- */

function Shop() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);

  // Filters live in the URL so they can be shared, survive a refresh, and
  // follow the Back button. Clicking "Shop" in the header resets them.
  const [searchParams, setSearchParams] = useSearchParams();
  const searchTerm = searchParams.get("q") || "";
  const selectedCategory = searchParams.get("category") || "";
  const onSaleOnly = searchParams.get("sale") === "true";
  const inStockOnly = searchParams.get("stock") === "true";
  const sortBy = searchParams.get("sort") || "newest";

  const updateFilters = (changes, { replace = false } = {}) =>
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);
        for (const [key, value] of Object.entries(changes)) {
          if (value && !(key === "sort" && value === "newest")) next.set(key, value === true ? "true" : value);
          else next.delete(key);
        }
        return next;
      },
      { replace }
    );
  // Typing should not add a history entry per keystroke.
  const setSearchTerm = (value) => updateFilters({ q: value }, { replace: true });
  const setSelectedCategory = (value) => updateFilters({ category: value });
  const setOnSaleOnly = (value) => updateFilters({ sale: value });
  const setInStockOnly = (value) => updateFilters({ stock: value });
  const setSortBy = (value) => updateFilters({ sort: value }, { replace: true });

  const [showMobileFilters, setShowMobileFilters] = useState(false);

  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  const fetchShopData = async () => {
    try {
      setLoading(true);
      setErrorMessage("");

      const [productsResponse, categoriesResponse] = await Promise.all([
        axios.get(`${API_BASE_URL}/products`),
        axios.get(`${API_BASE_URL}/categories`),
      ]);

      setProducts(productsResponse.data.products || []);
      setCategories(categoriesResponse.data.categories || []);
    } catch (error) {
      console.error("Unable to load shop:", error);
      setErrorMessage("Something went wrong. Please contact RaviX Mobile for help.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Initial API synchronization also sets the loading indicators.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchShopData();
  }, []);

  const filteredProducts = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();

    const filtered = products.filter((product) => {
      if (onSaleOnly && !pricing(product).discounted) return false;
      if (inStockOnly && availabilityOf(product) !== "in_stock") return false;

      const matchesCategory = !selectedCategory || product.category === selectedCategory;
      if (!matchesCategory) return false;

      if (!normalizedSearch) return true;

      const searchableContent = [product.brand, product.name, product.category, product.badge, product.description]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchableContent.includes(normalizedSearch);
    });

    return [...filtered].sort((firstProduct, secondProduct) => {
      switch (sortBy) {
        case "price-low":
          return pricing(firstProduct).current - pricing(secondProduct).current;
        case "price-high":
          return pricing(secondProduct).current - pricing(firstProduct).current;
        case "rating":
          return Number(secondProduct.rating || 0) - Number(firstProduct.rating || 0);
        case "name":
          return String(firstProduct.name || "").localeCompare(String(secondProduct.name || ""));
        case "newest":
        default:
          return new Date(secondProduct.createdAt || 0).getTime() - new Date(firstProduct.createdAt || 0).getTime();
      }
    });
  }, [products, searchTerm, selectedCategory, sortBy, onSaleOnly, inStockOnly]);

  const clearFilters = () => setSearchParams({});

  const hasActiveFilters = searchTerm || onSaleOnly || inStockOnly || selectedCategory || sortBy !== "newest";

  const sortOptions = [
    ["newest", "Newest first"],
    ["price-low", "Price: low to high"],
    ["price-high", "Price: high to low"],
    ["rating", "Highest rated"],
    ["name", "Product name"],
  ];

  return (
    <main className="min-h-screen bg-page text-ink">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-line pt-32 pb-16 md:pt-40">
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgb(var(--ink)/0.035)_1px,transparent_1px),linear-gradient(90deg,rgb(var(--ink)/0.035)_1px,transparent_1px)] bg-[size:56px_56px]" />
        <div className="pointer-events-none absolute -top-32 left-1/3 h-[420px] w-[560px] rounded-full bg-accent/10 blur-[150px]" />

        <div className="relative mx-auto max-w-[1360px] px-6 md:px-10">
          <h1 className="max-w-2xl text-4xl font-bold leading-tight tracking-tight md:text-5xl">
            Every RaviX accessory, in one place.
          </h1>
          <p className="mt-5 max-w-xl text-lg text-muted">
            Wireless earbuds, chargers, cables and power banks from trusted
            brands - filter by category or search for exactly what you need.
          </p>
          <p className="mt-5 text-sm text-muted">
            <span className="font-semibold text-ink">{products.length}</span> products in the catalog
          </p>
        </div>
      </section>

      {/* Shop content */}
      <section className="mx-auto max-w-[1360px] px-3 py-14 sm:px-6 md:px-10">
        {/* Search and sort */}
        <div className={`${RADIUS} ${SURFACE} p-4 sm:p-5`}>
          <div className="flex flex-col gap-3 lg:flex-row">
            <div className="relative min-w-0 flex-1">
              <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
              <input
                type="search"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search products, brands or categories…"
                className="w-full rounded-xl border border-line bg-inset/30 py-3.5 pl-11 pr-11 text-sm text-ink outline-none transition placeholder:text-muted focus:border-accent/50"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm("")}
                  aria-label="Clear search"
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-muted transition hover:text-ink"
                >
                  <X size={16} />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowMobileFilters((v) => !v)}
              className="flex items-center justify-center gap-2 rounded-xl border border-line bg-inset/30 px-5 py-3.5 text-sm font-medium text-secondary lg:hidden"
            >
              <SlidersHorizontal size={16} />
              Filters
            </button>

            <select
              aria-label="Sort products"
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value)}
              className="hidden min-w-[200px] rounded-xl border border-line bg-inset/30 px-4 py-3.5 text-sm font-medium text-secondary outline-none focus:border-accent/50 lg:block"
            >
              {sortOptions.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-4 flex flex-wrap gap-6 text-sm text-secondary">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={onSaleOnly} onChange={(e) => setOnSaleOnly(e.target.checked)} />
              On sale
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={inStockOnly} onChange={(e) => setInStockOnly(e.target.checked)} />
              In stock only
            </label>
          </div>

          {showMobileFilters && (
            <div className="mt-4 border-t border-line pt-4 lg:hidden">
              <label className="mb-2 block text-xs font-medium text-muted">Sort products</label>
              <select
                aria-label="Sort products"
                value={sortBy}
                onChange={(event) => setSortBy(event.target.value)}
                className="w-full rounded-xl border border-line bg-inset/30 px-4 py-3.5 text-sm font-medium text-secondary outline-none"
              >
                {sortOptions.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Categories */}
        <div className="mt-8">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-xl font-bold">Categories</h2>
            {hasActiveFilters && (
              <button type="button" onClick={clearFilters} className="text-sm font-medium text-muted hover:text-accent">
                Clear filters
              </button>
            )}
          </div>

          <div className="mt-4 flex gap-2.5 overflow-x-auto pb-2">
            <button
              type="button"
              onClick={() => setSelectedCategory("")}
              className={`shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition ${
                !selectedCategory
                  ? "border-accent bg-accent text-on-accent"
                  : "border-line text-secondary hover:border-accent/40 hover:text-accent"
              }`}
            >
              All products <span className="opacity-70">{products.length}</span>
            </button>

            {categories.map((category) => (
              <button
                key={category._id}
                type="button"
                onClick={() => setSelectedCategory(category.name)}
                className={`shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition ${
                  selectedCategory === category.name
                    ? "border-accent bg-accent text-on-accent"
                    : "border-line text-secondary hover:border-accent/40 hover:text-accent"
                }`}
              >
                {category.name} <span className="opacity-70">{category.productCount ?? ""}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Results */}
        <div className="mt-10 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-bold">{selectedCategory || "All products"}</h2>
            <p className="mt-1.5 text-sm text-muted">
              {filteredProducts.length} product{filteredProducts.length === 1 ? "" : "s"} found
              {searchTerm ? ` for "${searchTerm}"` : ""}
            </p>
          </div>

          {selectedCategory && (
            <button
              type="button"
              onClick={() => setSelectedCategory("")}
              className="inline-flex items-center gap-1.5 self-start text-sm font-medium text-accent hover:text-accent sm:self-auto"
            >
              View all products <ArrowRight size={14} />
            </button>
          )}
        </div>

        {loading ? (
          <div className="flex min-h-[300px] flex-col items-center justify-center">
            <div className="h-9 w-9 animate-spin rounded-full border-2 border-line border-t-accent" />
            <p className="mt-4 text-sm text-muted">Loading RaviX products…</p>
          </div>
        ) : errorMessage ? (
          <div className="mt-8">
            <ServiceError message={errorMessage} onRetry={fetchShopData} />
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className={`mt-8 flex min-h-[300px] flex-col items-center justify-center px-6 text-center ${RADIUS} ${SURFACE}`}>
            <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-line text-muted">
              <Package size={24} />
            </div>
            <h3 className="mt-5 text-lg font-semibold">No products found</h3>
            <p className="mt-2 max-w-md text-sm text-muted">
              No products match your current search and category filters.
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="mt-6 rounded-full border border-accent/30 bg-accent/10 px-5 py-2.5 text-sm font-semibold text-accent transition hover:bg-accent hover:text-on-accent"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="mt-7 grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4">
            {filteredProducts.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* Floating WhatsApp */}
      <a
        href={whatsappChatUrl(WHATSAPP_NUMBER, "Hello RaviXMobile, I would like to know more about your products.")}
        target="_blank"
        rel="noreferrer"
        aria-label="Contact RaviXMobile on WhatsApp"
        className="fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-whatsapp text-[#052e16] transition hover:brightness-105"
      >
        <MessageCircle size={26} />
      </a>
    </main>
  );
}

export default Shop;