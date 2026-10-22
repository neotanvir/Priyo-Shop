"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ui/ToastProvider";
import { ArrowLeft } from "lucide-react";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import ProductForm from "@/components/admin/products/ProductForm";
import { EMPTY_PRODUCT_FORM_VALUES } from "@/lib/admin/products";
import { createAdminProductAction } from "@/app/actions/admin/catalogActions";
import { generateCuid } from "@/lib/id";
import type { ProductStatus } from "@prisma/client";

interface NewProductClientProps {
  categories: Array<{ id: string; name: string }>;
  brands: Array<{ id: string; name: string }>;
}

export default function NewProductClient({ categories, brands }: NewProductClientProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const toast = useToast();

  // The error banner sits at the top of the page while the submit button is at the bottom,
  // so every failure is also shown as a toast that is visible wherever the admin scrolled.
  function reportFailure(message: string) {
    setError(message);
    toast.error(message);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // Pre-allocate a stable CUID for the new product session so image uploads
  // land directly in `priyo-shop/products/{preallocatedId}` before publish.
  const preallocatedId = useMemo(() => generateCuid(), []);

  return (
    <div className="flex flex-col gap-5">
      <Link
        href="/admin/products"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-500 hover:text-primary-600"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to Products
      </Link>

      <AdminPageHeader title="Add Product" description="Create a new catalog entry." />

      {error ? (
        <div className="rounded-xl bg-danger-50 p-4 text-sm font-medium text-danger-700" role="alert">
          {error}
        </div>
      ) : null}

      <div className="rounded-2xl border border-gray-100 bg-white p-6">
        <ProductForm
          initialValues={EMPTY_PRODUCT_FORM_VALUES}
          brands={brands}
          categories={categories}
          submitLabel="Create Product"
          cancelHref="/admin/products"
          productId={preallocatedId}
          onSubmit={async (input) => {
            setError(null);
            const res = await createAdminProductAction({
              id: preallocatedId,
              name: input.name,
              slug: input.slug,
              sku: input.sku,
              categoryId: input.categoryId,
              brandId: input.brandId,
              description: input.description,
              price: input.price,
              cost: input.cost,
              compareAtPrice: input.compareAtPrice,
              stockQuantity: input.stock,
              status: input.status as ProductStatus,
              images: input.images.map((image) => ({ url: image.url, name: image.name, mediaAssetId: image.mediaAssetId })),
              homepagePlacements: input.homepagePlacements,
              variants:
                input.productType === "VARIABLE" && (input.variants?.length ?? 0) > 0
                  ? input.variants!.map((v) => ({
                      sku: v.sku,
                      name: v.name,
                      price: v.price,
                      cost: v.cost,
                      compareAtPrice: v.compareAtPrice,
                      stock: v.stock,
                      attributes: v.attributes,
                      imageUrl: v.imageUrl,
                      mediaAssetId: v.mediaAssetId,
                      isDefault: v.isDefault,
                    }))
                  : undefined,
            });

            if (!res.success) {
              reportFailure(res.error || "Failed to create product.");
              return;
            }
            router.push("/admin/products");
          }}
          onSaveDraft={async (input) => {
            setError(null);
            const res = await createAdminProductAction({
              id: preallocatedId,
              name: input.name,
              slug: input.slug,
              sku: input.sku,
              categoryId: input.categoryId,
              brandId: input.brandId,
              description: input.description,
              price: input.price,
              cost: input.cost,
              compareAtPrice: input.compareAtPrice,
              stockQuantity: input.stock,
              images: input.images.map((image) => ({ url: image.url, name: image.name, mediaAssetId: image.mediaAssetId })),
              homepagePlacements: input.homepagePlacements,
              variants:
                input.productType === "VARIABLE" && (input.variants?.length ?? 0) > 0
                  ? input.variants!.map((v) => ({
                      sku: v.sku,
                      name: v.name,
                      price: v.price,
                      cost: v.cost,
                      compareAtPrice: v.compareAtPrice,
                      stock: v.stock,
                      attributes: v.attributes,
                      imageUrl: v.imageUrl,
                      mediaAssetId: v.mediaAssetId,
                      isDefault: v.isDefault,
                    }))
                  : undefined,
              saveAsDraft: true,
            });

            if (!res.success) {
              reportFailure(res.error || "Failed to save draft.");
              return;
            }
            router.push(`/admin/products/${res.productId}/edit`);
          }}
        />
      </div>
    </div>
  );
}
