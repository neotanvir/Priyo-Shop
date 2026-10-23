"use client";

import TextField from "@/components/ui/TextField";
import BangladeshLocationSelect from "@/components/checkout/BangladeshLocationSelect";
import type { FieldErrors, ShippingAddress } from "@/lib/checkout";
import { useLocale } from "@/components/i18n/LocaleProvider";

interface ShippingAddressFormProps {
  value: ShippingAddress;
  errors: FieldErrors<ShippingAddress>;
  onChange: (patch: Partial<ShippingAddress>) => void;
}

export default function ShippingAddressForm({
  value,
  errors,
  onChange,
}: ShippingAddressFormProps) {
  const { tr } = useLocale();
  return (
    <section aria-labelledby="shipping-heading" className="flex flex-col gap-4">
      <h2 id="shipping-heading" className="text-lg font-bold text-ink-900">
        
        {tr("ডেলিভারির ঠিকানা")}
      </h2>

      <TextField
        label={tr("ঠিকানা")}
        value={value.line1}
        onChange={(line1) => onChange({ line1 })}
        error={errors.line1}
        autoComplete="address-line1"
        placeholder={tr("বাসা, রাস্তা, এলাকা")}
        required
      />

      <TextField
        label={tr("ঠিকানার দ্বিতীয় লাইন (ঐচ্ছিক)")}
        value={value.line2}
        onChange={(line2) => onChange({ line2 })}
        autoComplete="address-line2"
        placeholder={tr("অ্যাপার্টমেন্ট, ল্যান্ডমার্ক")}
      />

      <BangladeshLocationSelect
        districtValue={value.district}
        cityValue={value.city}
        districtError={errors.district}
        cityError={errors.city}
        onDistrictChange={(district) => onChange({ district })}
        onCityChange={(city) => onChange({ city })}
      />

      <TextField
        label={tr("পোস্টকোড (ঐচ্ছিক)")}
        inputMode="numeric"
        value={value.postcode}
        onChange={(postcode) => onChange({ postcode })}
        error={errors.postcode}
        autoComplete="postal-code"
        placeholder="1207"
      />
    </section>
  );
}
