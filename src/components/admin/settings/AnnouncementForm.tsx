"use client";

import { useState, useTransition } from "react";
import Button from "@/components/ui/Button";
import { TextField, ToggleField } from "@/components/admin/form";
import { useToast } from "@/components/ui/ToastProvider";
import { updateAnnouncementAction } from "@/app/actions/admin/settingsActions";
import type { AnnouncementBarConfig } from "@/lib/homepage/announcement";

export default function AnnouncementForm({ initialConfig }: { initialConfig: AnnouncementBarConfig }) {
  const [config, setConfig] = useState<AnnouncementBarConfig>(initialConfig);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const toast = useToast();

  function patch(update: Partial<AnnouncementBarConfig>) {
    setConfig((current) => ({ ...current, ...update }));
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setErrorMessage(null);
    startTransition(async () => {
      const res = await updateAnnouncementAction(config);
      if (!res.success) {
        setErrorMessage(res.error);
        toast.error(res.error);
        return;
      }
      setConfig(res.config);
      toast.success("Announcement bar saved.");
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
          label="Show the announcement bar"
          checked={config.enabled}
          onChange={(enabled) => patch({ enabled })}
        />
        <TextField
          label="Message (Bengali)"
          value={config.text}
          onChange={(text) => patch({ text })}
          placeholder="চেকআউটে ক্যাশ অন ডেলিভারি বেছে নেওয়া যায়"
        />
        <TextField
          label="Message (English, optional)"
          value={config.textEn}
          onChange={(textEn) => patch({ textEn })}
          placeholder="Cash on delivery is available at checkout"
        />
        <TextField
          label="Link (optional)"
          value={config.linkUrl}
          onChange={(linkUrl) => patch({ linkUrl })}
          placeholder="/collections/under-500"
        />
        <p className="text-xs text-ink-500">
          Use it for offers, delivery news or business updates. Visitors can close the bar; when you change the message
          it appears again for everyone. Visitors who chose English see the English message (the Bengali one if
          you leave it empty).
        </p>
      </div>

      <div className="rounded-2xl border border-dashed border-gray-200 bg-primary-50/40 p-4">
        <p className="mb-2 text-xs font-bold uppercase tracking-wider text-ink-400">Preview</p>
        {config.enabled && (config.text || config.textEn) ? (
          <p className="rounded-lg bg-primary-50 px-3 py-2 text-xs text-ink-800">
            {config.text || config.textEn}
            {config.linkUrl ? <span className="ml-2 text-primary-700 underline">{config.linkUrl}</span> : null}
          </p>
        ) : (
          <p className="text-xs text-ink-500">The bar is hidden.</p>
        )}
      </div>

      <div className="flex justify-end border-t border-gray-100 pt-5">
        <Button type="submit" loading={isPending}>
          {isPending ? "Saving..." : "Save announcement"}
        </Button>
      </div>
    </form>
  );
}
