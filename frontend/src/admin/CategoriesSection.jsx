import { useState } from "react";
import { Check, ExternalLink, Pencil, Plus, Tags, Trash2, X } from "lucide-react";
import { errorMessage } from "./api";
import { BTN_ICON, BTN_PRIMARY, CARD, EmptyState, INPUT, SectionHeader, useConfirm } from "./ui";

const MAX_NAME = 50;

export default function CategoriesSection({ api, toast, categories, setCategories, loadCatalog, goTo }) {
  const confirm = useConfirm();
  const [newName, setNewName] = useState("");
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState(null); // { id, name }
  const [busyId, setBusyId] = useState(null);

  const sortByName = (list) => [...list].sort((a, b) => a.name.localeCompare(b.name));

  async function addCategory(event) {
    event.preventDefault();
    const name = newName.trim();
    if (!name) return toast("Enter a category name.", "error");
    setAdding(true);
    try {
      const { data } = await api.post("/categories", { name });
      setCategories((list) => sortByName([...list, { ...data.category, productCount: 0 }]));
      setNewName("");
      toast(`Category "${data.category.name}" added.`);
    } catch (error) {
      if (error.response?.status !== 401) toast(errorMessage(error, "Unable to add the category."), "error");
    } finally {
      setAdding(false);
    }
  }

  async function saveRename(category) {
    const name = editing.name.trim();
    if (!name || name === category.name) return setEditing(null);
    setBusyId(category._id);
    try {
      const { data } = await api.put(`/categories/${category._id}`, { name });
      setEditing(null);
      // Products moved to the new name, so reload both lists.
      await loadCatalog();
      toast(data.productsUpdated ? `Renamed. ${data.productsUpdated} product${data.productsUpdated === 1 ? "" : "s"} moved to "${name}".` : "Category renamed.");
    } catch (error) {
      if (error.response?.status !== 401) toast(errorMessage(error, "Unable to rename the category."), "error");
    } finally {
      setBusyId(null);
    }
  }

  async function deleteCategory(category) {
    const ok = await confirm({ title: `Delete "${category.name}"?`, confirmLabel: "Delete", danger: true });
    if (!ok) return;
    setBusyId(category._id);
    try {
      await api.delete(`/categories/${category._id}`);
      setCategories((list) => list.filter((item) => item._id !== category._id));
      toast("Category deleted.");
    } catch (error) {
      if (error.response?.status !== 401) toast(errorMessage(error, "Unable to delete the category."), "error");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <SectionHeader title="Categories" description="Group products so customers can browse them. Renaming a category updates its products too." />

      <form onSubmit={addCategory} className={`${CARD} mb-6 flex flex-col gap-3 p-4 sm:flex-row`}>
        <label htmlFor="new-category" className="sr-only">New category name</label>
        <input
          id="new-category"
          value={newName}
          maxLength={MAX_NAME}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="New category, e.g. Earbuds"
          className={`${INPUT} flex-1`}
        />
        <button type="submit" className={BTN_PRIMARY} disabled={adding || !newName.trim()}>
          <Plus size={16} /> {adding ? "Adding…" : "Add category"}
        </button>
      </form>

      {categories.length === 0 ? (
        <EmptyState icon={Tags} title="No categories yet">Add your first category above, then add products to it.</EmptyState>
      ) : (
        <ul className={`${CARD} divide-y divide-line overflow-hidden`}>
          {categories.map((category) => {
            const count = category.productCount || 0;
            const isEditing = editing?.id === category._id;
            const busy = busyId === category._id;
            return (
              <li key={category._id} className="flex flex-wrap items-center gap-3 p-4">
                {isEditing ? (
                  <form
                    className="flex min-w-0 flex-1 items-center gap-2"
                    onSubmit={(event) => {
                      event.preventDefault();
                      saveRename(category);
                    }}
                  >
                    <label htmlFor={`rename-${category._id}`} className="sr-only">New name for {category.name}</label>
                    <input
                      id={`rename-${category._id}`}
                      autoFocus
                      value={editing.name}
                      maxLength={MAX_NAME}
                      disabled={busy}
                      onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                      onKeyDown={(e) => { if (e.key === "Escape") setEditing(null); }}
                      className={`${INPUT.replace("py-2.5", "py-2")}`}
                    />
                    <button type="submit" className={BTN_ICON} disabled={busy} aria-label="Save name" title="Save"><Check size={17} /></button>
                    <button type="button" className={BTN_ICON} disabled={busy} onClick={() => setEditing(null)} aria-label="Cancel rename" title="Cancel"><X size={17} /></button>
                  </form>
                ) : (
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{category.name}</p>
                    {count > 0 ? (
                      <button type="button" onClick={() => goTo("products", { category: category.name })} className="text-xs text-muted hover:text-accent">
                        {count} product{count === 1 ? "" : "s"}
                      </button>
                    ) : (
                      <p className="text-xs text-warning">No products yet</p>
                    )}
                  </div>
                )}
                {!isEditing && (
                  <div className="flex items-center">
                    <a href={`/shop?category=${encodeURIComponent(category.name)}`} target="_blank" rel="noreferrer" className={BTN_ICON} aria-label={`View ${category.name} in the shop`} title="View in shop"><ExternalLink size={16} /></a>
                    <button type="button" className={BTN_ICON} disabled={busy} onClick={() => setEditing({ id: category._id, name: category.name })} aria-label={`Rename ${category.name}`} title="Rename"><Pencil size={16} /></button>
                    <button
                      type="button"
                      className={`${BTN_ICON} hover:bg-danger/10 hover:text-danger`}
                      disabled={busy || count > 0}
                      onClick={() => deleteCategory(category)}
                      aria-label={`Delete ${category.name}`}
                      title={count > 0 ? "Move or delete its products first" : "Delete"}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
