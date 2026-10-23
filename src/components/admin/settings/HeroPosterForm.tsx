"use client";

import { useState, useTransition } from "react";
import { ImagePlus } from "lucide-react";
import Button from "@/components/ui/Button";
import { TextField, ToggleField } from "@/components/admin/form";
import MediaLibraryModal from "@/components/admin/media/MediaLibraryModal";
import { useToast } from "@/components/ui/ToastProvider";
import { updateHeroPosterAction } from "@/app/actions/admin/settingsActions";
import type { HeroPoster } from "@/lib/homepage/heroPoster";

const DEFAULT_POSTER: HeroPoster = { enabled: false, side: "right", imageUrl: "", alt: "" };

export default function HeroPosterForm({ initialPoster }: { initialPoster: HeroPoster | null }) {
  const [poster, setPoster] = useState<HeroPoster>(initialPoster ?? DEFAULT_POSTER);
  const [picker, setPicker] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const toast = useToast();

  function patch(update: Partial<HeroPoster>) {
    setPoster((current) => ({ ...current, ...update }));
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setErrorMessage(null);
    startTransition(async () => {
      const res = await updateHeroPosterAction(poster);
      if (!res.success) {
        setErrorMessage(res.error);
        toast.error(res.error);
        return;
      }
      setPoster(res.poster);
      toast.success(res.poster.enabled ? "Offer poster saved." : "Poster turned off. The slider is full width again.");
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      {errorMessage && (
        <div role="alert" className="rounded-xl bg-danger-50 p-4 text-sm font-medium text-danger-700">
          {errorMessage}
        </div>
      )}

      <div className="flex flex-col gap-4 rounded-2xl border border-gray-100 bg-white p-5">
        <ToggleField
          label="Show the offer poster beside the slider"
          checked={poster.enabled}
          onChange={(enabled) => patch({ enabled })}
        />

        <div className="flex flex-col gap-2">
          <p className="text-sm font-semibold text-ink-900">Poster image</p>
          {poster.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={poster.imageUrl}
              alt={poster.alt || "Offer poster"}
              className="aspect-[4/3] w-full max-w-sm rounded-xl border border-gray-100 bg-gray-50 object-cover"
            />
          ) : (
            <p className="rounded-xl border border-dashed border-gray-200 p-6 text-center text-sm text-ink-500">
              No image chosen yet.
            </p>
          )}
          <Button type="button" variant="secondary" disabled={isPending} onClick={() => setPicker(true)}>
            <ImagePlus className="size-4" aria-hidden="true" />
            {poster.imageUrl ? "Change image" : "Choose image"}
          </Button>
          <p className="text-xs text-ink-500">About 800 × 600 works best, under 8 MB.</p>
        </div>

        <TextField
          label="Image description (for accessibility)"
          value={poster.alt}
          onChange={(alt) => patch({ alt })}
          placeholder="শীতের অফার"
        />
        <TextField
          label="Link (optional)"
          value={poster.linkUrl ?? ""}
          onChange={(linkUrl) => patch({ linkUrl })}
          placeholder="/collections/under-500"
        />

        <div className="flex flex-col gap-2">
          <p className="text-sm font-semibold text-ink-900">Side</p>
          <div className="flex gap-2" role="group" aria-label="Poster side">
            {(["left", "right"] as const).map((side) => (
              <Button
                key={side}
                type="button"
                variant={poster.side === side ? "primary" : "secondary"}
                disabled={isPending}
                onClick={() => patch({ side })}
              >
                {side === "left" ? "Left (poster first)" : "Right (slider first)"}
              </Button>
            ))}
          </div>
          <p className="text-xs text-ink-500">
            On large screens the slider takes about two thirds and the poster one third. On phones and
            tablets they stack: slider first, poster below.
          </p>
          <p className="text-xs text-ink-500">
            While the poster is on, the slider frame is about 16:9 — use slides about 1600 × 900 and keep
            their text near the centre.
          </p>
        </div>
      </div>

      <div className="flex justify-end border-t border-gray-100 pt-5">
        <Button type="submit" loading={isPending}>
          {isPending ? "Saving..." : "Save poster"}
        </Button>
      </div>

      {picker && (
        <MediaLibraryModal
          open
          onClose={() => setPicker(false)}
          onSelect={(asset) => {
            patch({ imageUrl: asset.url });
            setPicker(false);
          }}
          title="Choose poster image"
        />
      )}
    </form>
  );
}
