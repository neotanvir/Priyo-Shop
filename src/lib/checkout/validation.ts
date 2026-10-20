import type { ContactInfo, FieldErrors, ShippingAddress } from "./types";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** Bangladeshi mobile number: 11 digits starting 013–019 (optionally +880). */
const BD_PHONE_PATTERN = /^(?:\+?880|0)1[3-9]\d{8}$/;
const POSTCODE_PATTERN = /^\d{4}$/;

function isBlank(value: string): boolean {
  return value.trim().length === 0;
}

export function validateContact(contact: ContactInfo): FieldErrors<ContactInfo> {
  const errors: FieldErrors<ContactInfo> = {};

  if (isBlank(contact.fullName)) {
    errors.fullName = "পূর্ণ নাম লিখুন।";
  }
  if (!isBlank(contact.email) && !EMAIL_PATTERN.test(contact.email.trim())) {
    errors.email = "সঠিক ইমেইল ঠিকানা লিখুন।";
  }
  if (isBlank(contact.phone)) {
    errors.phone = "ফোন নম্বর লিখুন।";
  } else if (!BD_PHONE_PATTERN.test(contact.phone.replace(/[\s-]/g, ""))) {
    errors.phone = "সঠিক বাংলাদেশি মোবাইল নম্বর লিখুন।";
  }

  return errors;
}

export function validateAddress(address: ShippingAddress): FieldErrors<ShippingAddress> {
  const errors: FieldErrors<ShippingAddress> = {};

  if (isBlank(address.line1)) {
    errors.line1 = "ঠিকানা লিখুন।";
  }
  if (isBlank(address.city)) {
    errors.city = "শহর / উপজেলা বেছে নিন।";
  }
  if (isBlank(address.district)) {
    errors.district = "জেলা বেছে নিন।";
  }
  // Postcode is optional — only validate its format when the customer provides one.
  if (!isBlank(address.postcode) && !POSTCODE_PATTERN.test(address.postcode.trim())) {
    errors.postcode = "সঠিক ৪ সংখ্যার পোস্টকোড লিখুন।";
  }

  return errors;
}

/** True when an error map has no entries. */
export function hasNoErrors<T>(errors: FieldErrors<T>): boolean {
  return Object.keys(errors).length === 0;
}

export interface InformationStepValidation {
  contact: FieldErrors<ContactInfo>;
  address: FieldErrors<ShippingAddress>;
  valid: boolean;
}

/** Validates the combined contact + shipping step. */
export function validateInformationStep(
  contact: ContactInfo,
  address: ShippingAddress,
): InformationStepValidation {
  const contactErrors = validateContact(contact);
  const addressErrors = validateAddress(address);
  return {
    contact: contactErrors,
    address: addressErrors,
    valid: hasNoErrors(contactErrors) && hasNoErrors(addressErrors),
  };
}
