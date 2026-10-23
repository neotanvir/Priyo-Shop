"use client";

import { useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, ImagePlus, Library, Plus } from "lucide-react";
import DataTable, { type Column } from "@/components/admin/DataTable";
import Modal from "@/components/admin/Modal";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import ActionMenu from "@/components/admin/ActionMenu";
import MediaLibraryModal from "@/components/admin/media/MediaLibraryModal";
import Button from "@/components/ui/Button";
import { TextField, TextareaField, SelectField } from "@/components/admin/form";
import { liveSlug, slugify } from "@/lib/admin/products";
import { uploadCategoryImageAction } from "@/app/actions/admin/mediaActions";
import {
  getAdminCategoriesAction,
  createCategoryAction,
  updateCategoryAction,
  deleteCategoryAction,
} from "@/app/actions/admin/catalogActions";
import type { CategoryInput } from "@/lib/admin/store";
import { useToast } from "@/components/ui/ToastProvider";

const EMPTY: CategoryInput = {
  name: "",
  slug: "",
  description: "",
  imageUrl: "",
  parentId: null,
};

export interface AdminCategoryRow {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  imageUrl?: string | null;
  parentId?: string | null;
  position?: number;
  _count?: { products: number };
}

interface CategoriesManagerProps {
  initialCategories?: AdminCategoryRow[];
}

export default function CategoriesManager({ initialCategories = [] }: CategoriesManagerProps) {
  const { success, error } = useToast();
  const [categories, setCategories] = useState<AdminCategoryRow[]>(initialCategories);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<AdminCategoryRow | null>(null);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState<CategoryInput>(EMPTY);
  const [errors, setErrors] = useState<{ name?: string; slug?: string; global?: string }>({});
  const [slugTouched, setSlugTouched] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AdminCategoryRow | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [showImagePicker, setShowImagePicker] = useState(false);
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  const refreshCategories = async () => {
    const res = await getAdminCategoriesAction();
    if (res.success) {
      setCategories(res.categories);
    }
  };

  const sorted = useMemo(
    () => [...categories].sort((a, b) => (a.position ?? 0) - (b.position ?? 0)),
    [categories],
  );

  const visible = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return sorted;
    return sorted.filter((c) => c.name.toLowerCase().includes(query));
  }, [sorted, search]);

  const modalOpen = creating || editing !== null;

  function openCreate() {
    setDraft(EMPTY);
    setErrors({});
    setSlugTouched(false);
    setCreating(true);
    setEditing(null);
  }

  function openEdit(category: AdminCategoryRow) {
    setDraft({
      name: category.name,
      slug: category.slug,
      description: category.description || "",
      imageUrl: category.imageUrl || "",
      parentId: category.parentId || null,
    });
    setErrors({});
    setSlugTouched(true);
    setEditing(category);
    setCreating(false);
  }

  function closeModal() {
    setCreating(false);
    setEditing(null);
  }

  function patch(update: Partial<CategoryInput>) {
    setDraft((current) => ({ ...current, ...update }));
  }

  function handleNameChange(name: string) {
    patch(slugTouched ? { name } : { name, slug: liveSlug(name) });
  }

  async function handleImageUpload(fileList: FileList | null) {
    const file = fileList?.[0];
    if (!file) return;
    setUploadingImage(true);
    const formData = new FormData();
    formData.append("file", file);
    const res = await uploadCategoryImageAction(formData);
    setUploadingImage(false);
    if (res.success) {
      patch({ imageUrl: res.url });
      success("Image uploaded — save the category to keep it.");
    } else {
      error(res.error);
    }
  }

  async function save() {
    const nextErrors: typeof errors = {};
    if (!draft.name.trim()) nextErrors.name = "Name is required";
    if (!draft.slug.trim()) nextErrors.slug = "Slug is required";
    else if (!slugify(draft.slug)) nextErrors.slug = "Use English letters or numbers, e.g. kushikata-shawl";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    if (editing) {
      const res = await updateCategoryAction(editing.id, draft);
      if (!res.success) {
        const errMsg = ("error" in res ? res.error : undefined) ?? "Failed to update category";
        setErrors({ global: errMsg });
        error(errMsg);
        return;
      }
      success("Category updated successfully");
    } else {
      const res = await createCategoryAction(draft);
      if (!res.success) {
        const errMsg = ("error" in res ? res.error : undefined) ?? "Failed to create category";
        setErrors({ global: errMsg });
        error(errMsg);
        return;
      }
      success("Category created successfully");
    }
    await refreshCategories();
    closeModal();
  }

  async function move(category: AdminCategoryRow, direction: "up" | "down") {
    const index = sorted.findIndex((c) => c.id === category.id);
    const target = direction === "up" ? index - 1 : index + 1;
    if (target < 0 || target >= sorted.length) return;
    const targetCategory = sorted[target];

    try {
      const res1 = await updateCategoryAction(category.id, { position: targetCategory.position ?? target });
      const res2 = await updateCategoryAction(targetCategory.id, { position: category.position ?? index });
      
      if (res1.success && res2.success) {
        success("Category order updated successfully");
      } else {
        error("Failed to update category order");
      }
    } catch {
      error("Failed to update category order");
    }
    await refreshCategories();
  }

  const editingHasChildren = editing ? categories.some((c) => c.parentId === editing.id) : false;
  const parentOptions = editingHasChildren
    ? []
    : categories
        .filter((c) => !c.parentId && (!editing || c.id !== editing.id))
        .map((c) => ({ value: c.id, label: c.name }));

  const columns: Column<AdminCategoryRow>[] = [
    {
      header: "Name",
      cell: (category) => {
        const isChild = Boolean(category.parentId);
        return (
          <div className={isChild ? "flex items-center gap-1.5 pl-4" : ""}>
            {isChild && (
              <span className="select-none text-xs text-ink-400" aria-hidden="true">
                ↳
              </span>
            )}
            <button
              type="button"
              onClick={() => openEdit(category)}
              className="text-left font-medium text-ink-900 underline-offset-2 hover:text-primary-600 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
            >
              {category.name}
            </button>
          </div>
        );
      },
    },
    {
      header: "Parent",
      hideOnMobile: true,
      cell: (category) => {
        if (!category.parentId) return <span className="text-ink-400">—</span>;
        const parent = categories.find((c) => c.id === category.parentId);
        return <span className="text-sm text-ink-700">{parent?.name ?? "—"}</span>;
      },
    },
    {
      header: "Slug",
      hideOnMobile: true,
      cell: (category) => <span className="font-mono text-xs text-ink-500">{category.slug}</span>,
    },
    {
      header: "Order",
      align: "right",
      cell: (category) => {
        const index = sorted.findIndex((c) => c.id === category.id);
        return (
          <div className="flex items-center justify-end gap-1">
            <button
              type="button"
              onClick={() => move(category, "up")}
              disabled={index === 0}
              aria-label={`Move ${category.name} up`}
              className="flex size-7 items-center justify-center rounded-md text-ink-500 hover:bg-gray-100 disabled:cursor-not-allowed disabled:text-ink-300"
            >
              <ArrowUp className="size-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => move(category, "down")}
              disabled={index === sorted.length - 1}
              aria-label={`Move ${category.name} down`}
              className="flex size-7 items-center justify-center rounded-md text-ink-500 hover:bg-gray-100 disabled:cursor-not-allowed disabled:text-ink-300"
            >
              <ArrowDown className="size-4" aria-hidden="true" />
            </button>
          </div>
        );
      },
    },
    {
      header: "",
      align: "right",
      cell: (category) => (
        <ActionMenu
          items={[
            { label: "Edit", onSelect: () => openEdit(category) },
            { label: "View in store", href: `/categories/${category.slug}` },
            { label: "Delete", danger: true, onSelect: () => setDeleteTarget(category) },
          ]}
        />
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search categories…"
          aria-label="Search categories"
          className="h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm text-ink-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 sm:w-64"
        />
        <button
          type="button"
          onClick={openCreate}
          className="flex h-10 items-center justify-center gap-2 rounded-lg bg-primary-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-primary-700"
        >
          <Plus className="size-4" aria-hidden="true" />
          Add Category
        </button>
      </div>

      <DataTable
        columns={columns}
        rows={visible}
        getRowId={(category) => category.id}
        onRowClick={(category) => openEdit(category)}
        emptyTitle="No categories found"
        emptyDescription="Create your first category to organize the catalog."
      />

      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={editing ? "Edit category" : "Add category"}
        footer={
          <>
            <Button variant="secondary" onClick={closeModal}>
              Cancel
            </Button>
            <Button onClick={save}>{editing ? "Save changes" : "Create category"}</Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <TextField
            label="Name"
            required
            value={draft.name}
            onChange={handleNameChange}
            error={errors.name}
            autoFocus
          />
          <TextField
            label="Slug"
            required
            mono
            value={draft.slug}
            onChange={(slug) => {
              setSlugTouched(true);
              patch({ slug: liveSlug(slug) });
            }}
            error={errors.slug}
          />
          <SelectField
            label="Parent category"
            value={draft.parentId ?? ""}
            onChange={(value) => patch({ parentId: value || null })}
            placeholder={editingHasChildren ? "Cannot have parent (has subcategories)" : "None (top level)"}
            disabled={editingHasChildren}
            options={parentOptions}
          />
          <div className="flex flex-col gap-2">
            <TextField
              label="Image URL"
              value={draft.imageUrl}
              onChange={(imageUrl) => patch({ imageUrl })}
              placeholder="/categories/electronics.svg"
            />
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                disabled={uploadingImage}
                onClick={() => imageInputRef.current?.click()}
              >
                <ImagePlus className="size-4" aria-hidden="true" />
                {uploadingImage ? "Uploading…" : "Upload image"}
              </Button>
              <Button type="button" variant="secondary" onClick={() => setShowImagePicker(true)}>
                <Library className="size-4" aria-hidden="true" />
                Choose from library
              </Button>
              <input
                ref={imageInputRef}
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => {
                  void handleImageUpload(e.target.files);
                  e.target.value = "";
                }}
              />
              {draft.imageUrl ? (
                <span className="ml-auto flex items-center gap-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={draft.imageUrl}
                    alt=""
                    className="size-12 rounded-xl border border-gray-100 bg-gray-50 object-cover"
                  />
                  <Button type="button" variant="secondary" onClick={() => patch({ imageUrl: "" })}>
                    Remove
                  </Button>
                </span>
              ) : null}
            </div>
          </div>
          <TextareaField
            label="Description"
            value={draft.description}
            onChange={(description) => patch({ description })}
            rows={3}
          />
        </div>
      </Modal>

      {showImagePicker && (
        <MediaLibraryModal
          open
          onClose={() => setShowImagePicker(false)}
          onSelect={(asset) => {
            patch({ imageUrl: asset.url });
            setShowImagePicker(false);
          }}
          title="Choose category image"
        />
      )}

      <ConfirmDialog
        open={deleteTarget !== null}
        title={deleteTarget ? `Delete “${deleteTarget.name}”?` : ""}
        description={
          deleteTarget && categories.some((c) => c.parentId === deleteTarget.id)
            ? "This category has child categories. Deleting it will leave its children as top-level categories. Products in this category won't be deleted, but they'll lose their category."
            : "Products in this category won't be deleted, but they'll lose their category."
        }
        confirmLabel="Delete"
        danger
        onConfirm={async () => {
          if (deleteTarget) {
            const res = await deleteCategoryAction(deleteTarget.id);
            if (res.success) {
              success("Category deleted successfully");
              await refreshCategories();
            } else {
              error(res.error ?? "Failed to delete category");
            }
          }
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
