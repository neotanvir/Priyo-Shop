"use client";

import { useId } from "react";
import { useLocale } from "@/components/i18n/LocaleProvider";

interface RememberMeCheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export default function RememberMeCheckbox({ checked, onChange }: RememberMeCheckboxProps) {
  const { tr } = useLocale();
  const id = useId();

  return (
    <label htmlFor={id} className="flex cursor-pointer items-center gap-2 text-sm text-ink-600">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="size-4 rounded border-gray-300 text-primary-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
      />
      
      {tr("আমাকে মনে রাখুন")}
    </label>
  );
}
