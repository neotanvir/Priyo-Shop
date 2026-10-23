"use client";

import { useId, useRef, useState } from "react";
import Image from "next/image";
import { Images, ImagePlus, Loader2, RefreshCw, X } from "lucide-react";
import { uploadProductImageAction } from "@/app/actions/admin/mediaActions";
import { cloudinaryDeliveryUrl } from "@/lib/media/cloudinaryTransform";

interface VariantImageControlProps {
  /** Current image URL, or null/undefined when this variant has no image. */
  imageUrl?: string | null;
  /** Variant label, used for the accessible name so each row's control is distinguishable. */
  variantName: string;
  /** Product id so the upload lands in the product's own media folder, next to its gallery images. */
  productId?: string;
  /**
   * The product's own gallery images. When given, the control offers "Choose from gallery" so an
   * option (for example a colour) can reuse an image that is already uploaded instead of uploading
   * the same picture again. The storefront shows the selected option's image first.
   */
  galleryImages?: Array<{ id: string; url: string; name: string; mediaAssetId?: string }>;
  /** Called with both halves of the image reference, or nulls when cleared. */
  onChange: (image: { imageUrl: string | null; mediaAssetId: string | null }) => void;
  disabled?: boolean;
}

/**
 * Optional per-variant image cell for the Generated Variants table.
 *
 * Uploads go through the existing `uploadProductImageAction` → `uploadMedia`
 * → MediaAsset pipeline, so a variant image is an ordinary media-library asset
 * in the product's own Cloudinary folder — there is no second image store.
 *
 * Clearing only drops the *reference* (imageUrl + mediaAssetId are set to
 * null). The MediaAsset row and the Cloudinary file are deliberately left
 * alone: the same asset may still be referenced by a ProductImage or another
 * variant, and this codebase has no orphan-detection pass that could prove
 * otherwise. Deleting media stays a Media Library action.
 */
export default function VariantImageControl({
  imageUrl,
  variantName,
  productId,
  galleryImages = [],
  onChange,
  disabled = false,
}: VariantImageControlProps) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const result = await uploadProductImageAction(formData, productId);
      if (result.success) {
        onChange({ imageUrl: result.url, mediaAssetId: result.mediaAssetId });
      } else {
        setError(result.error);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
      // Reset so re-picking the same file still fires a change event.
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  const hasImage = Boolean(imageUrl);

  return (
    <div className="flex flex-col gap-1">
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept="image/*"
        className="sr-only"
        disabled={disabled || uploading}
        onChange={(event) => handleFile(event.target.files?.[0])}
      />

      <div className="flex items-center gap-1.5">
        {hasImage ? (
          <span className="relative size-10 shrink-0 overflow-hidden rounded-lg border border-gray-200 bg-gray-50">
            <Image
              src={cloudinaryDeliveryUrl(imageUrl as string, "gallery-thumb")}
              alt={`${variantName} variant image`}
              fill
              sizes="40px"
              className="object-cover"
              unoptimized
            />
          </span>
        ) : (
          <span
            aria-hidden="true"
            className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-dashed border-gray-300 bg-gray-50 text-gray-300"
          >
            <ImagePlus className="size-4" />
          </span>
        )}

        <div className="flex flex-col gap-0.5">
          <button
            type="button"
            disabled={disabled || uploading}
            onClick={() => inputRef.current?.click()}
            aria-label={hasImage ? `Replace image for ${variantName}` : `Upload image for ${variantName}`}
            className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold text-primary-600 transition-colors hover:bg-primary-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {uploading ? (
              <Loader2 className="size-3 animate-spin" />
            ) : hasImage ? (
              <RefreshCw className="size-3" />
            ) : (
              <ImagePlus className="size-3" />
            )}
            {uploading ? "Uploading" : hasImage ? "Replace" : "Upload"}
          </button>

          {galleryImages.length > 0 && (
            <button
              type="button"
              disabled={disabled || uploading}
              onClick={() => setPickerOpen((open) => !open)}
              aria-expanded={pickerOpen}
              aria-label={`Choose a gallery image for ${variantName}`}
              className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold text-primary-600 transition-colors hover:bg-primary-50 disabled:opacity-50"
            >
              <Images className="size-3" />
              From gallery
            </button>
          )}

          {hasImage && (
            <button
              type="button"
              disabled={disabled || uploading}
              onClick={() => {
                setError(null);
                onChange({ imageUrl: null, mediaAssetId: null });
              }}
              aria-label={`Remove image for ${variantName}`}
              className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold text-ink-500 transition-colors hover:bg-gray-100 hover:text-rose-600"
            >
              <X className="size-3" />
              Remove
            </button>
          )}
        </div>
      </div>

      {pickerOpen && galleryImages.length > 0 && (
        <div className="flex max-w-[15rem] flex-wrap gap-1.5 rounded-lg border border-gray-200 bg-white p-1.5" role="listbox" aria-label={`Gallery images for ${variantName}`}>
          {galleryImages.map((image) => {
            const selected = image.url === imageUrl;
            return (
              <button
                key={image.id}
                type="button"
                role="option"
                aria-selected={selected}
                aria-label={`Use ${image.name || "this image"} for ${variantName}`}
                onClick={() => {
                  setError(null);
                  onChange({ imageUrl: image.url, mediaAssetId: image.mediaAssetId ?? null });
                  setPickerOpen(false);
                }}
                className={`relative size-12 overflow-hidden rounded-md border-2 bg-gray-50 ${selected ? "border-primary-600" : "border-transparent hover:border-primary-300"}`}
              >
                <Image
                  src={cloudinaryDeliveryUrl(image.url, "gallery-thumb")}
                  alt=""
                  fill
                  sizes="48px"
                  className="object-cover"
                  unoptimized
                />
              </button>
            );
          })}
        </div>
      )}

      {error && (
        <p role="alert" className="max-w-[11rem] text-[11px] leading-tight text-rose-600">
          {error}
        </p>
      )}
    </div>
  );
}
