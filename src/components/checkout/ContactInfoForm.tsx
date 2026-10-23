"use client";

import TextField from "@/components/ui/TextField";
import type { ContactInfo, FieldErrors } from "@/lib/checkout";
import { useLocale } from "@/components/i18n/LocaleProvider";

interface ContactInfoFormProps {
  value: ContactInfo;
  errors: FieldErrors<ContactInfo>;
  onChange: (patch: Partial<ContactInfo>) => void;
}

export default function ContactInfoForm({ value, errors, onChange }: ContactInfoFormProps) {
  const { tr } = useLocale();
  return (
    <section aria-labelledby="contact-heading" className="flex flex-col gap-4">
      <h2 id="contact-heading" className="text-lg font-bold text-ink-900">
        
        {tr("যোগাযোগের তথ্য")}
      </h2>

      <TextField
        label={tr("পূর্ণ নাম")}
        value={value.fullName}
        onChange={(fullName) => onChange({ fullName })}
        error={errors.fullName}
        autoComplete="name"
        required
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label={tr("ফোন")}
          type="tel"
          inputMode="tel"
          value={value.phone}
          onChange={(phone) => onChange({ phone })}
          error={errors.phone}
          autoComplete="tel"
          placeholder="01XXXXXXXXX"
          required
        />
        <TextField
          label={tr("ইমেইল (ঐচ্ছিক)")}
          type="email"
          inputMode="email"
          value={value.email}
          onChange={(email) => onChange({ email })}
          error={errors.email}
          autoComplete="email"
          placeholder="you@example.com"
        />
      </div>
    </section>
  );
}
