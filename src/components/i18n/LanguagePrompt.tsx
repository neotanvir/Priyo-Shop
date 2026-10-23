"use client";

import { useEffect, useRef, useState } from "react";
import { Globe } from "lucide-react";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { LOCALE_LABELS, type Locale } from "@/lib/i18n/locale";

/**
 * Shown once to a new visitor: pick Bengali or English. Closing it counts as keeping Bengali. Either way a
 * cookie records the answer, so the chooser never reappears; the language button in the header changes it later.
 * The dialog is bilingual on purpose, since the visitor has not chosen yet.
 */
export default function LanguagePrompt({ show }: { show: boolean }) {
  const { setLocale } = useLocale();
  const [open, setOpen] = useState(show);
  const firstButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open) firstButton.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") choose("bn");
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // choose() only closes the dialog and saves the cookie.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  function choose(locale: Locale) {
    setOpen(false);
    setLocale(locale);
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4" role="presentation">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="language-prompt-title"
        className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl"
      >
        <div className="flex items-center gap-2 text-primary-700">
          <Globe className="size-5" aria-hidden="true" />
          <h2 id="language-prompt-title" className="text-lg font-bold text-ink-900">
            <span lang="bn">ভাষা বেছে নিন</span> <span className="font-normal text-ink-500">/ Choose language</span>
          </h2>
        </div>
        <p className="mt-2 text-sm text-ink-600">
          <span lang="bn">আপনি কোন ভাষায় সাইটটি দেখতে চান?</span>
          <br />
          <span>Which language would you like to use?</span>
        </p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <button
            ref={firstButton}
            type="button"
            onClick={() => choose("bn")}
            className="h-12 rounded-xl bg-primary-600 text-base font-semibold text-on-primary transition-colors hover:bg-primary-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
          >
            <span lang="bn">{LOCALE_LABELS.bn.native}</span>
          </button>
          <button
            type="button"
            onClick={() => choose("en")}
            className="h-12 rounded-xl border border-primary-600 text-base font-semibold text-primary-700 transition-colors hover:bg-primary-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
          >
            {LOCALE_LABELS.en.native}
          </button>
        </div>
        <p className="mt-3 text-center text-xs text-ink-500">
          <span lang="bn">পরে উপরের ভাষা বাটন থেকে বদলাতে পারবেন।</span>
          <br />
          You can change this later from the language button at the top.
        </p>
      </div>
    </div>
  );
}
