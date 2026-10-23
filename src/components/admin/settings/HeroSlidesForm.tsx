"use client";

import { useState, useTransition } from "react";
import { ArrowDown, ArrowUp, ImagePlus, Trash2 } from "lucide-react";
import Button from "@/components/ui/Button";
import { TextField } from "@/components/admin/form";
import MediaLibraryModal from "@/components/admin/media/MediaLibraryModal";
import { useToast } from "@/components/ui/ToastProvider";
import { updateHeroSlidesAction } from "@/app/actions/admin/settingsActions";
import { generateCuid } from "@/lib/id";
import type { HeroSlide } from "@/lib/homepage/heroSlides";

interface HeroSlidesFormProps {
  initialSlides: HeroSlide[];
  maxSlides: number;
}

type PickerTarget = { mode: "add" } | { mode: "replace"; id: string } | null;

export default function HeroSlidesForm({ initialSlides, maxSlides }: HeroSlidesFormProps) {
  const [slides, setSlides] = useState<HeroSlide[]>(initialSlides);
  const [picker, setPicker] = useState<PickerTarget>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const toast = useToast();

  function update(id: string, patch: Partial<HeroSlide>) {
    setSlides((current) => current.map((slide) => (slide.id === id ? { ...slide, ...patch } : slide)));
  }

  function move(index: number, direction: -1 | 1) {
    setSlides((current) => {
      const target = index + direction;
      if (target < 0 || target >= current.length) return current;
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  function handlePick(url: string) {
    if (!picker) return;
    if (picker.mode === "add") {
      setSlides((current) => [...current, { id: generateCuid(), imageUrl: url, alt: "", linkUrl: "" }]);
    } else {
      update(picker.id, { imageUrl: url });
    }
    setPicker(null);
  }

  function handleSave() {
    setErrorMessage(null);
    startTransition(async () => {
      const res = await updateHeroSlidesAction(
        slides.map((slide) => ({ id: slide.id, imageUrl: slide.imageUrl, alt: slide.alt, linkUrl: slide.linkUrl ?? "" })),
      );
      if (!res.success) {
        setErrorMessage(res.error);
        toast.error(res.error);
        return;
      }
      setSlides(res.slides);
      toast.success(res.slides.length === 0 ? "Slider cleared. The standard banner will show." : "Homepage slider saved.");
    });
  }

  return (
    <div className="flex flex-col gap-5">
      {errorMessage && (
        <div role="alert" className="rounded-xl bg-danger-50 p-4 text-sm font-medium text-danger-700">
          {errorMessage}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-100 bg-white p-5">
        <div>
          <p className="text-sm font-bold text-ink-900">
            {slides.length} of {maxSlides} slides
          </p>
          <p className="text-xs text-ink-500">
            Wide images work best — about 1600 × 600 without the offer poster, or about 1600 × 900 (16:9, keep
            text near the centre) when the offer poster is on. Under 8 MB. Slides play in this order. A single
            slide shows without controls.
          </p>
        </div>
        <Button
          type="button"
          variant="secondary"
          disabled={isPending || slides.length >= maxSlides}
          onClick={() => setPicker({ mode: "add" })}
        >
          <ImagePlus className="size-4" aria-hidden="true" />
          Add slide
        </Button>
      </div>

      {slides.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-gray-200 p-8 text-center text-sm text-ink-500">
          No slides yet. The standard homepage banner is shown. Click &quot;Add slide&quot; to upload your first image.
        </p>
      ) : (
        <ol className="flex flex-col gap-4">
          {slides.map((slide, index) => (
            <li key={slide.id} className="flex flex-col gap-4 rounded-2xl border border-gray-100 bg-white p-5 sm:flex-row">
              <div className="flex w-full shrink-0 flex-col gap-2 sm:w-56">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={slide.imageUrl}
                  alt={slide.alt || `Slide ${index + 1}`}
                  className="aspect-[16/6] w-full rounded-xl border border-gray-100 bg-gray-50 object-cover"
                />
                <Button
                  type="button"
                  variant="secondary"
                  disabled={isPending}
                  onClick={() => setPicker({ mode: "replace", id: slide.id })}
                >
                  Change image
                </Button>
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-3">
                <p className="text-xs font-bold uppercase tracking-wider text-ink-400">Slide {index + 1}</p>
                <TextField
                  label="Image description (for accessibility)"
                  value={slide.alt}
                  onChange={(alt) => update(slide.id, { alt })}
                  placeholder="প্রিয় শপ"
                />
                <TextField
                  label="Link (optional)"
                  value={slide.linkUrl ?? ""}
                  onChange={(linkUrl) => update(slide.id, { linkUrl })}
                  placeholder="/products or /collections/under-500"
                />
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="secondary" disabled={isPending || index === 0} onClick={() => move(index, -1)}>
                    <ArrowUp className="size-4" aria-hidden="true" />
                    Move up
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={isPending || index === slides.length - 1}
                    onClick={() => move(index, 1)}
                  >
                    <ArrowDown className="size-4" aria-hidden="true" />
                    Move down
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={isPending}
                    onClick={() => setSlides((current) => current.filter((item) => item.id !== slide.id))}
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                    Remove
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}

      <div className="flex justify-end border-t border-gray-100 pt-5">
        <Button type="button" onClick={handleSave} loading={isPending}>
          {isPending ? "Saving..." : "Save slider"}
        </Button>
      </div>

      {picker && (
        <MediaLibraryModal
          open
          onClose={() => setPicker(null)}
          onSelect={(asset) => handlePick(asset.url)}
          title="Choose slide image"
        />
      )}
    </div>
  );
}
