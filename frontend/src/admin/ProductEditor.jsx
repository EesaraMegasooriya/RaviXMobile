import { useMemo, useRef, useState } from "react";
import { X } from "lucide-react";
import ImageUpload from "../components/ImageUpload";
import ProductImage from "../components/ProductImage";
import ProductPrice, { Availability } from "../components/ProductPrice";
import { getProductImageUrl } from "../lib/api";
import { formatRating, pricing } from "../lib/products";
import { errorMessage } from "./api";
import { BTN_PRIMARY, BTN_SECONDARY, Dialog, INPUT, LABEL, Switch, useConfirm } from "./ui";

const EMPTY_PRODUCT = {
  brand: "",
  name: "",
  category: "",
  price: "",
  salePrice: "",
  availability: "in_stock",
  description: "",
  rating: "",
  badge: "",
  img: "",
  isActive: true,
};

const toForm = (product) => ({
  brand: product.brand || "",
  name: product.name || "",
  category: product.category || "",
  price: product.price ?? "",
  salePrice: product.salePrice ?? "",
  availability: product.availability || "in_stock",
  description: product.description || "",
  rating: product.rating ?? "",
  badge: product.badge || "",
  img: product.img || "",
  isActive: product.isActive ?? true,
});

const AVAILABILITY = [
  ["in_stock", "In stock"],
  ["out_of_stock", "Out of stock"],
  ["pre_order", "Pre-order"],
];
const BADGES = ["", "New", "Sale", "Hot", "Best Seller"];
const isNumber = (value) => String(value).trim() !== "" && Number.isFinite(Number(value));

// Mirrors the server rules so problems show next to the field before saving.
function validate(form) {
  const errors = {};
  if (!form.name.trim()) errors.name = "Enter the product name.";
  if (!form.brand.trim()) errors.brand = "Enter the brand.";
  if (!form.category) errors.category = "Choose a category.";
  if (!isNumber(form.price) || Number(form.price) < 0) errors.price = "Enter a price of 0 or more.";
  if (String(form.salePrice).trim() !== "") {
    if (!isNumber(form.salePrice) || Number(form.salePrice) < 0) errors.salePrice = "Enter a sale price of 0 or more, or leave it empty.";
    else if (isNumber(form.price) && Number(form.salePrice) >= Number(form.price)) errors.salePrice = "The sale price must be lower than the regular price.";
  }
  if (String(form.rating).trim() !== "" && (!isNumber(form.rating) || Number(form.rating) < 0 || Number(form.rating) > 5)) errors.rating = "Rating must be between 0 and 5.";
  if (!getProductImageUrl(form.img.trim())) errors.img = "Upload an image or paste an http(s) image link.";
  if (form.description.length > 3000) errors.description = "Keep the description under 3000 characters.";
  return errors;
}

/**
 * mode: "create" | "edit" | "duplicate". `product` is the starting data.
 * onSaved(savedProduct, mode) is called after a successful save.
 */
export default function ProductEditor({ open, mode, product, categories, api, onClose, onSaved }) {
  const confirm = useConfirm();
  const initial = useMemo(() => (product ? toForm(product) : EMPTY_PRODUCT), [product]);
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [saving, setSaving] = useState(false);
  const formRef = useRef(null);

  const dirty = JSON.stringify(form) !== JSON.stringify(initial);
  const title = mode === "edit" ? "Edit product" : mode === "duplicate" ? "Duplicate product" : "Add product";
  const set = (name, value) => {
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => (current[name] ? { ...current, [name]: undefined } : current));
    setServerError("");
  };

  async function requestClose() {
    if (saving) return;
    if (dirty && !(await confirm({ title: "Discard changes?", message: "Your changes to this product have not been saved.", confirmLabel: "Discard", danger: true }))) return;
    onClose();
  }

  async function submit(event) {
    event.preventDefault();
    const found = validate(form);
    setErrors(found);
    const firstInvalid = Object.keys(found).find((key) => found[key]);
    if (firstInvalid) {
      formRef.current?.querySelector(`[name="${firstInvalid}"]`)?.focus();
      return;
    }
    const payload = {
      ...form,
      brand: form.brand.trim(),
      name: form.name.trim(),
      img: form.img.trim(),
      description: form.description.trim(),
      price: Number(form.price),
      salePrice: String(form.salePrice).trim() === "" ? null : Number(form.salePrice),
      rating: String(form.rating).trim() === "" ? 0 : Number(form.rating),
    };
    setSaving(true);
    setServerError("");
    try {
      const { data } = mode === "edit" ? await api.put(`/products/${product._id}`, payload) : await api.post("/products", payload);
      onSaved(data.product, mode);
    } catch (error) {
      if (error.response?.status !== 401) setServerError(errorMessage(error, "Unable to save the product."));
      setSaving(false);
    }
  }

  const preview = {
    ...form,
    _id: "preview",
    name: form.name || "Product name",
    brand: form.brand || "Brand",
    price: isNumber(form.price) ? Number(form.price) : 0,
    salePrice: isNumber(form.salePrice) ? Number(form.salePrice) : null,
  };
  const discount = pricing(preview);
  const field = (name) => ({
    id: `product-${name}`,
    name,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `product-${name}-error` : undefined,
  });
  const fieldError = (name) =>
    errors[name] && <p id={`product-${name}-error`} className="mt-1.5 text-xs font-medium text-danger">{errors[name]}</p>;

  return (
    <Dialog open={open} onClose={requestClose} labelledBy="product-editor-title" variant="drawer">
      <form ref={formRef} onSubmit={submit} noValidate className="flex h-full flex-col">
        <header className="flex items-center justify-between gap-4 border-b border-line px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2 id="product-editor-title" className="text-lg font-bold">{title}</h2>
            {mode === "duplicate" && <p className="text-xs text-muted">The copy starts hidden so you can check it before it goes live.</p>}
          </div>
          <button type="button" onClick={requestClose} aria-label="Close" className="flex h-9 w-9 items-center justify-center rounded-lg text-muted hover:bg-raised hover:text-ink">
            <X size={18} />
          </button>
        </header>

        <div className="relative min-h-0 flex-1 space-y-7 overflow-y-auto px-5 py-6 sm:px-6">
          {/* Live preview of the shop card */}
          <div className="flex gap-4 rounded-2xl border border-line bg-raised/60 p-3">
            <ProductImage src={form.img.trim()} alt={form.name || "Product preview"} className="h-28 w-28 shrink-0 rounded-xl bg-inset object-cover" />
            <div className="min-w-0 flex-1 space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">Shop preview</p>
              <p className="truncate text-xs text-muted">{preview.brand} · {form.category || "Category"} · ★ {formatRating(form.rating)}</p>
              <p className="line-clamp-2 text-sm font-semibold">{preview.name}</p>
              <div className="flex flex-wrap items-center gap-2">
                <Availability compact product={preview} />
                {form.badge && <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold text-on-accent">{form.badge}</span>}
                {!form.isActive && <span className="rounded-full bg-line/40 px-2 py-0.5 text-[10px] font-bold text-muted">Hidden</span>}
              </div>
              <ProductPrice compact product={preview} />
            </div>
          </div>

          <fieldset className="space-y-4">
            <legend className="mb-3 text-sm font-bold uppercase tracking-wide text-muted">Details</legend>
            <div>
              <label htmlFor="product-name" className={LABEL}>Product name</label>
              <input {...field("name")} value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="ASPOR A628 TWS Wireless Earbuds" className={INPUT} />
              {fieldError("name")}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="product-brand" className={LABEL}>Brand</label>
                <input {...field("brand")} value={form.brand} onChange={(e) => set("brand", e.target.value)} placeholder="ASPOR" className={INPUT} />
                {fieldError("brand")}
              </div>
              <div>
                <label htmlFor="product-category" className={LABEL}>Category</label>
                <select {...field("category")} value={form.category} onChange={(e) => set("category", e.target.value)} className={INPUT}>
                  <option value="">Choose a category</option>
                  {/* Keep a category that was renamed or removed selectable. */}
                  {form.category && !categories.some((c) => c.name === form.category) && <option value={form.category}>{form.category}</option>}
                  {categories.map((category) => (
                    <option key={category._id} value={category.name}>{category.name}</option>
                  ))}
                </select>
                {fieldError("category")}
              </div>
            </div>
            <div>
              <div className="flex items-baseline justify-between">
                <label htmlFor="product-description" className={LABEL}>Description / specifications</label>
                <span className="text-xs text-muted">{form.description.length}/3000</span>
              </div>
              <textarea
                {...field("description")}
                rows={5}
                maxLength={3000}
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
                placeholder="Features, compatibility, what's in the box…"
                className={`${INPUT} resize-y`}
              />
              {fieldError("description")}
            </div>
          </fieldset>

          <fieldset className="space-y-4">
            <legend className="mb-3 text-sm font-bold uppercase tracking-wide text-muted">Pricing</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="product-price" className={LABEL}>Regular price (LKR)</label>
                <input {...field("price")} type="number" inputMode="decimal" min="0" step="0.01" value={form.price} onChange={(e) => set("price", e.target.value)} placeholder="3700" className={INPUT} />
                {fieldError("price")}
              </div>
              <div>
                <label htmlFor="product-salePrice" className={LABEL}>Sale price (optional)</label>
                <input {...field("salePrice")} type="number" inputMode="decimal" min="0" step="0.01" value={form.salePrice} onChange={(e) => set("salePrice", e.target.value)} placeholder="No discount" className={INPUT} />
                {fieldError("salePrice") || (discount.discounted && <p className="mt-1.5 text-xs font-medium text-success">{discount.percent}% off</p>)}
              </div>
            </div>
          </fieldset>

          <fieldset className="space-y-4">
            <legend className="mb-3 text-sm font-bold uppercase tracking-wide text-muted">Stock & display</legend>
            <div>
              <span className={LABEL} id="availability-label">Availability</span>
              <div role="radiogroup" aria-labelledby="availability-label" className="grid grid-cols-3 gap-2">
                {AVAILABILITY.map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={form.availability === value}
                    onClick={() => set("availability", value)}
                    className={`min-h-10 rounded-xl border px-2 text-sm font-medium transition ${
                      form.availability === value ? "border-accent bg-accent/10 text-accent" : "border-line text-secondary hover:border-accent/40"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="product-badge" className={LABEL}>Badge</label>
                <select {...field("badge")} value={form.badge} onChange={(e) => set("badge", e.target.value)} className={INPUT}>
                  {BADGES.map((badge) => (
                    <option key={badge} value={badge}>{badge || "No badge"}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="product-rating" className={LABEL}>Rating (0–5, optional)</label>
                <input {...field("rating")} type="number" inputMode="decimal" min="0" max="5" step="0.1" value={form.rating} onChange={(e) => set("rating", e.target.value)} placeholder="4.6" className={INPUT} />
                {fieldError("rating")}
              </div>
            </div>
            <div className="flex items-center justify-between gap-4 rounded-xl border border-line p-4">
              <div>
                <p className="text-sm font-semibold">Show in the shop</p>
                <p className="text-xs text-muted">Hidden products stay saved but customers can't see them.</p>
              </div>
              <Switch checked={form.isActive} onChange={(value) => set("isActive", value)} label="Show in the shop" />
            </div>
          </fieldset>

          <fieldset className="space-y-3">
            <legend className="mb-3 text-sm font-bold uppercase tracking-wide text-muted">Image</legend>
            <ImageUpload api={api} disabled={saving} label={form.img ? "Replace image" : "Upload image"} onUploaded={(url) => set("img", url)} />
            <div>
              <label htmlFor="product-img" className="mb-1.5 block text-xs text-muted">Or paste an image link</label>
              <input {...field("img")} type="url" inputMode="url" value={form.img} onChange={(e) => set("img", e.target.value)} placeholder="https://…" className={INPUT} />
              {fieldError("img")}
            </div>
          </fieldset>
        </div>

        <footer className="border-t border-line px-5 py-4 sm:px-6">
          {serverError && <p role="alert" className="mb-3 text-sm font-medium text-danger">{serverError}</p>}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" className={BTN_SECONDARY} onClick={requestClose} disabled={saving}>Cancel</button>
            <button type="submit" className={BTN_PRIMARY} disabled={saving}>
              {saving ? "Saving…" : mode === "edit" ? "Save changes" : "Add product"}
            </button>
          </div>
        </footer>
      </form>
    </Dialog>
  );
}
