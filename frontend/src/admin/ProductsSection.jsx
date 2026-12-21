import { useMemo, useState } from "react";
import { Copy, ExternalLink, Package, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import ProductImage from "../components/ProductImage";
import ProductPrice from "../components/ProductPrice";
import { availabilityLabels, availabilityOf, pricing } from "../lib/products";
import { errorMessage } from "./api";
import ProductEditor from "./ProductEditor";
import { BTN_DANGER, BTN_ICON, BTN_PRIMARY, BTN_SECONDARY, CARD, EmptyState, INPUT, SectionHeader, Switch, useConfirm } from "./ui";

const STATUS_FILTERS = [
  ["all", "All products"],
  ["visible", "Visible in shop"],
  ["hidden", "Hidden"],
  ["in_stock", "In stock"],
  ["out_of_stock", "Out of stock"],
  ["pre_order", "Pre-order"],
  ["on_sale", "On sale"],
  ["no_description", "No description"],
];
const SORTS = [
  ["newest", "Newest first"],
  ["oldest", "Oldest first"],
  ["name", "Name A–Z"],
  ["price_low", "Price: low to high"],
  ["price_high", "Price: high to low"],
];

function matchesStatus(product, status) {
  switch (status) {
    case "visible": return product.isActive;
    case "hidden": return !product.isActive;
    case "in_stock":
    case "out_of_stock":
    case "pre_order": return availabilityOf(product) === status;
    case "on_sale": return pricing(product).discounted;
    case "no_description": return !product.description?.trim();
    default: return true;
  }
}

export default function ProductsSection({ api, toast, products, setProducts, categories, refreshCategories, initialFilter }) {
  const confirm = useConfirm();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState(initialFilter?.category || "");
  const [status, setStatus] = useState(STATUS_FILTERS.some(([id]) => id === initialFilter?.status) ? initialFilter.status : "all");
  const [sort, setSort] = useState("newest");
  const [selected, setSelected] = useState(() => new Set());
  const [busyIds, setBusyIds] = useState(() => new Set());
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkAvailability, setBulkAvailability] = useState("");
  // { mode, product, key }. Dashboard shortcuts open the editor straight away;
  // the section remounts for each shortcut, so this only runs once per visit.
  const [editor, setEditor] = useState(() => {
    if (initialFilter?.create) return { mode: "create", product: null, key: 0 };
    const product = initialFilter?.edit && products.find((item) => item._id === initialFilter.edit);
    return product ? { mode: "edit", product, key: 0 } : null;
  });


  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const list = products.filter((product) => {
      if (category && product.category !== category) return false;
      if (!matchesStatus(product, status)) return false;
      if (!term) return true;
      return [product.name, product.brand, product.category, product.badge, product.description]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(term);
    });
    const time = (product) => new Date(product.createdAt || 0).getTime();
    return list.sort((a, b) => {
      switch (sort) {
        case "oldest": return time(a) - time(b);
        case "name": return String(a.name).localeCompare(String(b.name));
        case "price_low": return pricing(a).current - pricing(b).current;
        case "price_high": return pricing(b).current - pricing(a).current;
        default: return time(b) - time(a);
      }
    });
  }, [products, search, category, status, sort]);

  // Only act on selected products that still exist.
  const selectedIds = products.filter((product) => selected.has(product._id)).map((product) => product._id);
  const allFilteredSelected = filtered.length > 0 && filtered.every((product) => selected.has(product._id));
  const filtersActive = search || category || status !== "all";

  const toggleSelected = (id) =>
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const toggleAll = () =>
    setSelected((current) => {
      const next = new Set(current);
      for (const product of filtered) {
        if (allFilteredSelected) next.delete(product._id);
        else next.add(product._id);
      }
      return next;
    });
  const setBusy = (id, busy) =>
    setBusyIds((current) => {
      const next = new Set(current);
      if (busy) next.add(id);
      else next.delete(id);
      return next;
    });
  const replaceProduct = (updated) => setProducts((list) => list.map((item) => (item._id === updated._id ? updated : item)));

  async function quickUpdate(product, changes, successMessage) {
    setBusy(product._id, true);
    try {
      const { data } = await api.put(`/products/${product._id}`, changes);
      replaceProduct(data.product);
      toast(successMessage);
      if ("isActive" in changes) refreshCategories();
    } catch (error) {
      if (error.response?.status !== 401) toast(errorMessage(error, "Unable to update the product."), "error");
    } finally {
      setBusy(product._id, false);
    }
  }

  async function deleteProduct(product) {
    const ok = await confirm({ title: `Delete "${product.name}"?`, message: "This removes the product from the shop permanently. To take it down temporarily, hide it instead.", confirmLabel: "Delete", danger: true });
    if (!ok) return;
    setBusy(product._id, true);
    try {
      await api.delete(`/products/${product._id}`);
      setProducts((list) => list.filter((item) => item._id !== product._id));
      setSelected((current) => {
        const next = new Set(current);
        next.delete(product._id);
        return next;
      });
      refreshCategories();
      toast("Product deleted.");
    } catch (error) {
      if (error.response?.status !== 401) toast(errorMessage(error, "Unable to delete the product."), "error");
    } finally {
      setBusy(product._id, false);
    }
  }

  async function runBulk(action, availability) {
    const ids = selectedIds;
    if (ids.length === 0) return;
    if (action === "delete") {
      const ok = await confirm({
        title: `Delete ${ids.length} product${ids.length === 1 ? "" : "s"}?`,
        message: "This cannot be undone. To take products down temporarily, hide them instead.",
        confirmLabel: "Delete",
        danger: true,
      });
      if (!ok) return;
    }
    setBulkBusy(true);
    try {
      const { data } = await api.post("/products/bulk", { ids, action, availability });
      const idSet = new Set(ids);
      setProducts((list) => {
        if (action === "delete") return list.filter((item) => !idSet.has(item._id));
        const changes = action === "availability" ? { availability } : { isActive: action === "show" };
        return list.map((item) => (idSet.has(item._id) ? { ...item, ...changes } : item));
      });
      setSelected(new Set());
      setBulkAvailability("");
      refreshCategories();
      toast(data.message || "Products updated.");
    } catch (error) {
      if (error.response?.status !== 401) toast(errorMessage(error, "Unable to update the selected products."), "error");
    } finally {
      setBulkBusy(false);
    }
  }

  function handleSaved(product, mode) {
    if (mode === "edit") replaceProduct(product);
    else setProducts((list) => [product, ...list]);
    setEditor(null);
    refreshCategories();
    toast(mode === "edit" ? "Product saved." : mode === "duplicate" ? "Copy created. It's hidden until you show it." : "Product added.");
  }

  const openCreate = () => setEditor({ mode: "create", product: null, key: Date.now() });
  const openEdit = (product) => setEditor({ mode: "edit", product, key: Date.now() });
  const openDuplicate = (product) =>
    setEditor({ mode: "duplicate", product: { ...product, name: `${product.name} (copy)`.slice(0, 200), isActive: false }, key: Date.now() });

  return (
    <>
      <SectionHeader
        title="Products"
        description={`${products.length} product${products.length === 1 ? "" : "s"} · ${products.filter((p) => p.isActive).length} visible in the shop`}
        actions={
          <button type="button" className={BTN_PRIMARY} onClick={openCreate} disabled={categories.length === 0} title={categories.length === 0 ? "Add a category first" : undefined}>
            <Plus size={16} /> Add product
          </button>
        }
      />

      {categories.length === 0 && (
        <p className="mb-5 rounded-xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-warning">Add a category before adding products.</p>
      )}

      {/* Filters */}
      <div className={`${CARD} mb-4 grid gap-3 p-4 md:grid-cols-[minmax(0,1fr)_180px_180px_180px]`}>
        <div className="relative">
          <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
          <input type="search" aria-label="Search products" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, brand, description…" className={`${INPUT} pl-10`} />
        </div>
        <select aria-label="Filter by category" value={category} onChange={(e) => setCategory(e.target.value)} className={INPUT}>
          <option value="">All categories</option>
          {categories.map((item) => <option key={item._id} value={item.name}>{item.name}</option>)}
        </select>
        <select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)} className={INPUT}>
          {STATUS_FILTERS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <select aria-label="Sort products" value={sort} onChange={(e) => setSort(e.target.value)} className={INPUT}>
          {SORTS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </div>

      <div className="mb-3 flex min-h-10 flex-wrap items-center justify-between gap-3 px-1 text-sm">
        <label className="flex items-center gap-2.5 text-secondary">
          <input type="checkbox" checked={allFilteredSelected} onChange={toggleAll} disabled={filtered.length === 0} className="h-4 w-4" />
          {filtered.length} shown{filtersActive ? ` of ${products.length}` : ""}
        </label>
        {filtersActive && (
          <button type="button" onClick={() => { setSearch(""); setCategory(""); setStatus("all"); }} className="inline-flex items-center gap-1 text-muted hover:text-accent">
            <X size={14} /> Clear filters
          </button>
        )}
      </div>

      {/* Bulk actions */}
      {selectedIds.length > 0 && (
        <div className="sticky top-[7.5rem] z-30 mb-4 flex flex-wrap items-center gap-2 rounded-2xl border border-accent/40 bg-surface p-3 shadow-lg lg:top-4" role="region" aria-label="Bulk actions">
          <span className="mr-1 px-1 text-sm font-semibold">{selectedIds.length} selected</span>
          <button type="button" className={BTN_SECONDARY} disabled={bulkBusy} onClick={() => runBulk("show")}>Show</button>
          <button type="button" className={BTN_SECONDARY} disabled={bulkBusy} onClick={() => runBulk("hide")}>Hide</button>
          <select aria-label="Set availability for selected products" value={bulkAvailability} disabled={bulkBusy} onChange={(e) => { setBulkAvailability(e.target.value); if (e.target.value) runBulk("availability", e.target.value); }} className={`${INPUT.replace("w-full", "w-auto").replace("py-2.5", "py-2")}`}>
            <option value="">Set availability…</option>
            {Object.entries(availabilityLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          <button type="button" className={BTN_DANGER} disabled={bulkBusy} onClick={() => runBulk("delete")}>
            <Trash2 size={15} /> Delete
          </button>
          <button type="button" className="ml-auto text-sm text-muted hover:text-ink" onClick={() => setSelected(new Set())}>Clear selection</button>
        </div>
      )}

      {products.length === 0 ? (
        <EmptyState icon={Package} title="No products yet" action={categories.length > 0 && <button type="button" className={BTN_PRIMARY} onClick={openCreate}><Plus size={16} /> Add your first product</button>}>
          Products you add appear in the shop straight away.
        </EmptyState>
      ) : filtered.length === 0 ? (
        <EmptyState icon={Search} title="No products match these filters">Try a different search or clear the filters.</EmptyState>
      ) : (
        <ul className={`${CARD} divide-y divide-line overflow-hidden`}>
          {filtered.map((product) => {
            const busy = busyIds.has(product._id) || bulkBusy;
            return (
              <li key={product._id} className={`flex flex-col gap-3 p-3 sm:p-4 md:flex-row md:items-center ${selected.has(product._id) ? "bg-accent/5" : ""}`}>
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <input type="checkbox" aria-label={`Select ${product.name}`} checked={selected.has(product._id)} onChange={() => toggleSelected(product._id)} className="h-4 w-4 shrink-0" />
                  <ProductImage src={product.img} alt={product.name} className={`h-14 w-14 shrink-0 rounded-xl bg-inset object-cover ${product.isActive ? "" : "opacity-50"}`} />
                  <button type="button" onClick={() => openEdit(product)} className="min-w-0 flex-1 text-left">
                    <span className="block truncate font-semibold hover:text-accent">{product.name}</span>
                    <span className="block truncate text-xs text-muted">
                      {product.brand} · {product.category}
                      {product.badge ? ` · ${product.badge}` : ""}
                      {!product.isActive && " · Hidden"}
                    </span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-3 pl-7 md:flex-nowrap md:pl-0">
                  <div className="w-32 shrink-0 text-sm"><ProductPrice compact product={product} /></div>
                  <select
                    aria-label={`Availability of ${product.name}`}
                    value={availabilityOf(product)}
                    disabled={busy}
                    onChange={(e) => quickUpdate(product, { availability: e.target.value }, `Marked as ${availabilityLabels[e.target.value].toLowerCase()}.`)}
                    className={`${INPUT.replace("w-full", "w-36").replace("py-2.5", "py-2").replace("text-sm", "text-xs")}`}
                  >
                    {Object.entries(availabilityLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                  <Switch
                    size="sm"
                    checked={product.isActive}
                    disabled={busy}
                    label={product.isActive ? `Hide ${product.name} from the shop` : `Show ${product.name} in the shop`}
                    onChange={(value) => quickUpdate(product, { isActive: value }, value ? "Product is now visible in the shop." : "Product hidden from the shop.")}
                  />
                  <div className="flex items-center">
                    <button type="button" className={BTN_ICON} onClick={() => openEdit(product)} disabled={busy} aria-label={`Edit ${product.name}`} title="Edit"><Pencil size={16} /></button>
                    <button type="button" className={BTN_ICON} onClick={() => openDuplicate(product)} disabled={busy} aria-label={`Duplicate ${product.name}`} title="Duplicate"><Copy size={16} /></button>
                    {product.isActive ? (
                      <a href={`/products/${product._id}`} target="_blank" rel="noreferrer" className={BTN_ICON} aria-label={`View ${product.name} in the shop`} title="View in shop"><ExternalLink size={16} /></a>
                    ) : (
                      <span className={`${BTN_ICON} cursor-not-allowed opacity-40`} title="Hidden products can't be viewed in the shop"><ExternalLink size={16} /></span>
                    )}
                    <button type="button" className={`${BTN_ICON} hover:bg-danger/10 hover:text-danger`} onClick={() => deleteProduct(product)} disabled={busy} aria-label={`Delete ${product.name}`} title="Delete"><Trash2 size={16} /></button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {editor && (
        <ProductEditor
          key={editor.key}
          open
          mode={editor.mode}
          product={editor.product}
          categories={categories}
          api={api}
          onClose={() => setEditor(null)}
          onSaved={handleSaved}
        />
      )}
    </>
  );
}
