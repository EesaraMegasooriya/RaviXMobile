import { BadgePercent, ChevronRight, CircleCheck, Clock, EyeOff, FileText, MessageSquare, Package, Plus, Tags, TriangleAlert } from "lucide-react";
import ProductImage from "../components/ProductImage";
import { availabilityOf, formatPrice, formatRating, pricing } from "../lib/products";
import { BTN_PRIMARY, BTN_SECONDARY, CARD, SectionHeader, StatCard } from "./ui";

export default function Dashboard({ products, categories, reviewSummary, goTo }) {
  const visible = products.filter((product) => product.isActive);
  const hidden = products.length - visible.length;
  const outOfStock = products.filter((product) => availabilityOf(product) === "out_of_stock");
  const visibleOutOfStock = outOfStock.filter((product) => product.isActive);
  const onSale = products.filter((product) => pricing(product).discounted);
  const noDescription = products.filter((product) => !product.description?.trim());
  const emptyCategories = categories.filter((category) => !category.productCount);
  const { counts, average } = reviewSummary;

  const attention = [
    visibleOutOfStock.length > 0 && {
      icon: TriangleAlert,
      tone: "text-warning",
      text: `${visibleOutOfStock.length} visible product${visibleOutOfStock.length === 1 ? " is" : "s are"} out of stock`,
      action: () => goTo("products", { status: "out_of_stock" }),
    },
    counts.pending > 0 && {
      icon: Clock,
      tone: "text-warning",
      text: `${counts.pending} review${counts.pending === 1 ? "" : "s"} waiting for approval`,
      action: () => goTo("reviews"),
    },
    noDescription.length > 0 && {
      icon: FileText,
      tone: "text-muted",
      text: `${noDescription.length} product${noDescription.length === 1 ? " has" : "s have"} no description`,
      action: () => goTo("products", { status: "no_description" }),
    },
    emptyCategories.length > 0 && {
      icon: Tags,
      tone: "text-muted",
      text: `${emptyCategories.length} empty categor${emptyCategories.length === 1 ? "y" : "ies"}: ${emptyCategories.map((c) => c.name).join(", ")}`,
      action: () => goTo("categories"),
    },
  ].filter(Boolean);

  const recent = products.slice(0, 5);

  return (
    <>
      <SectionHeader
        title="Dashboard"
        description="An overview of your shop."
        actions={
          <button type="button" className={BTN_PRIMARY} onClick={() => goTo("products", { create: true })}>
            <Plus size={16} /> Add product
          </button>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard icon={Package} label="Products" value={products.length} hint={`${visible.length} visible · ${hidden} hidden`} onClick={() => goTo("products")} />
        <StatCard
          icon={TriangleAlert}
          tone={outOfStock.length ? "warning" : "success"}
          label="Out of stock"
          value={outOfStock.length}
          onClick={() => goTo("products", { status: "out_of_stock" })}
        />
        <StatCard icon={BadgePercent} tone="success" label="On sale" value={onSale.length} onClick={() => goTo("products", { status: "on_sale" })} />
        <StatCard
          icon={MessageSquare}
          label="Published reviews"
          value={counts.approved}
          hint={counts.approved ? `Average ${formatRating(average)} ★` : "No reviews yet"}
          onClick={() => goTo("reviews")}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <section className={`${CARD} p-5 sm:p-6`} aria-labelledby="attention-title">
          <h2 id="attention-title" className="text-lg font-bold">Needs attention</h2>
          {attention.length === 0 ? (
            <p className="mt-4 flex items-center gap-2 text-sm text-success">
              <CircleCheck size={17} /> Everything looks good.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-line">
              {attention.map(({ icon: Icon, tone, text, action }) => (
                <li key={text}>
                  <button type="button" onClick={action} className="flex w-full items-center gap-3 py-3 text-left text-sm hover:text-accent">
                    <Icon size={17} className={`shrink-0 ${tone}`} />
                    <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{text}</span>
                    <ChevronRight size={16} className="shrink-0 text-muted" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-5 grid grid-cols-2 gap-3 border-t border-line pt-5 text-sm">
            <div>
              <p className="text-muted">Categories</p>
              <p className="text-lg font-bold">{categories.length}</p>
            </div>
            <div>
              <p className="text-muted">Hidden products</p>
              <p className="flex items-center gap-1.5 text-lg font-bold">
                {hidden > 0 && <EyeOff size={15} className="text-muted" />}
                {hidden}
              </p>
            </div>
          </div>
        </section>

        <section className={`${CARD} p-5 sm:p-6`} aria-labelledby="recent-title">
          <div className="flex items-center justify-between gap-3">
            <h2 id="recent-title" className="text-lg font-bold">Latest products</h2>
            <button type="button" onClick={() => goTo("products")} className="text-sm font-medium text-accent hover:underline">View all</button>
          </div>
          {recent.length === 0 ? (
            <div className="mt-6 text-center">
              <p className="text-sm text-muted">No products yet.</p>
              <button type="button" className={`${BTN_SECONDARY} mt-4`} onClick={() => goTo(categories.length ? "products" : "categories", categories.length ? { create: true } : null)}>
                {categories.length ? "Add your first product" : "Add a category first"}
              </button>
            </div>
          ) : (
            <ul className="mt-3 divide-y divide-line">
              {recent.map((product) => (
                <li key={product._id}>
                  <button
                    type="button"
                    onClick={() => goTo("products", { edit: product._id })}
                    className="flex w-full items-center gap-3 py-3 text-left hover:text-accent"
                  >
                    <ProductImage src={product.img} alt={product.name} className="h-11 w-11 shrink-0 rounded-lg object-cover" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{product.name}</span>
                      <span className="block truncate text-xs text-muted">{product.brand} · {product.category}</span>
                    </span>
                    <span className="shrink-0 text-right text-sm font-semibold">
                      {formatPrice(pricing(product).current)}
                      {!product.isActive && <span className="block text-xs font-medium text-muted">Hidden</span>}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
