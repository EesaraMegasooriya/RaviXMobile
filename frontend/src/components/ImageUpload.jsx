import { useId, useState } from "react";
import { Upload } from "lucide-react";

const MAX_BYTES = 8 * 1024 * 1024;
const MAX_SIDE = 1600;
const TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];

const readAsDataUrl = (blob) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

// Large phone photos are scaled down before upload so the shop stays fast.
// GIFs are sent untouched to keep animation.
async function prepareImage(file) {
  const original = await readAsDataUrl(file);
  if (file.type === "image/gif") return original;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size < 1.5 * 1024 * 1024) return original;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const webp = canvas.toDataURL("image/webp", 0.85);
    if (webp.startsWith("data:image/webp")) return webp;
    // Older browsers cannot encode WebP; JPEG is safe only for photos without transparency.
    return file.type === "image/jpeg" ? canvas.toDataURL("image/jpeg", 0.85) : original;
  } catch {
    return original;
  }
}

// `api` is the admin axios instance (it carries the session and handles 401s).
export default function ImageUpload({ api, onUploaded, disabled = false, label = "Upload image" }) {
  const inputId = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleFile(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setError("");
    if (!TYPES.includes(file.type)) return setError("Choose a PNG, JPG, WEBP or GIF image.");
    if (file.size > MAX_BYTES * 2) return setError("Images must be 8 MB or smaller.");
    setBusy(true);
    try {
      const image = await prepareImage(file);
      if (image.length * 0.75 > MAX_BYTES) throw Object.assign(new Error(), { tooLarge: true });
      const { data } = await api.post("/uploads", { image, name: file.name }, { timeout: 60000 });
      onUploaded(data.url);
    } catch (error) {
      setError(error.tooLarge ? "Images must be 8 MB or smaller." : error.response?.data?.message || "Upload failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    // relative: keeps the visually hidden file input inside this box, so it
    // cannot stretch a scrolling parent such as the editor drawer.
    <div className="relative">
      <label
        htmlFor={inputId}
        aria-disabled={disabled || busy}
        className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-line bg-raised px-4 py-2.5 text-sm font-semibold text-secondary transition hover:border-accent/40 hover:text-accent ${disabled || busy ? "pointer-events-none opacity-50" : ""}`}
      >
        <Upload size={16} />
        {busy ? "Uploading…" : label}
      </label>
      <input id={inputId} type="file" accept={TYPES.join(",")} onChange={handleFile} disabled={disabled || busy} className="sr-only" />
      {error && <p role="alert" className="mt-2 text-xs font-medium text-danger">{error}</p>}
    </div>
  );
}
