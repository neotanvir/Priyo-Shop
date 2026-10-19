import { PrismaSystemSettingRepository } from "@/lib/repositories/prisma";

const repository = new PrismaSystemSettingRepository();

// ---------------------------------------------------------------------------
// Feature 1: Footer Contact Information
// ---------------------------------------------------------------------------
export interface SiteFooterContactInfo {
  phone: string;
  whatsapp?: string;
  email: string;
  address?: string;
}

export const DEFAULT_SITE_FOOTER_CONTACT_INFO: SiteFooterContactInfo = {
  phone: "01875-452231",
  whatsapp: "",
  email: "hello.priyoshop@gmail.com",
  address: "Jahanara Kamaruzzaman (JK) Degree College Gate, Duspanchia, Bogura, Bangladesh, 5880",
};

export async function getSiteFooterContactInfo(): Promise<SiteFooterContactInfo> {
  const setting = await repository.findByKey("site_footer_contact_info");
  if (!setting || !setting.value || typeof setting.value !== "object") {
    return DEFAULT_SITE_FOOTER_CONTACT_INFO;
  }
  const val = setting.value as Partial<SiteFooterContactInfo>;
  return {
    phone: typeof val.phone === "string" && val.phone.trim() ? val.phone.trim() : DEFAULT_SITE_FOOTER_CONTACT_INFO.phone,
    whatsapp: typeof val.whatsapp === "string" ? val.whatsapp.trim() : DEFAULT_SITE_FOOTER_CONTACT_INFO.whatsapp,
    email: typeof val.email === "string" && val.email.trim() ? val.email.trim() : DEFAULT_SITE_FOOTER_CONTACT_INFO.email,
    address: typeof val.address === "string" ? val.address.trim() : DEFAULT_SITE_FOOTER_CONTACT_INFO.address,
  };
}

export async function setSiteFooterContactInfo(
  info: SiteFooterContactInfo,
): Promise<SiteFooterContactInfo> {
  const normalized: SiteFooterContactInfo = {
    phone: info.phone.trim(),
    whatsapp: info.whatsapp?.trim() || undefined,
    email: info.email.trim(),
    address: info.address?.trim() || undefined,
  };
  await repository.setSetting(
    "site_footer_contact_info",
    normalized,
    "Site Footer Contact Information",
  );
  return normalized;
}

// ---------------------------------------------------------------------------
// Feature 1b: Site Identity (store name, tagline, logo URL)
// ---------------------------------------------------------------------------
export interface SiteIdentityInfo {
  storeName: string;
  tagline: string;
  logoUrl?: string;
}

export const DEFAULT_SITE_IDENTITY_INFO: SiteIdentityInfo = {
  storeName: "Priyo Shop",
  tagline: "প্রিয় শপ",
};

export async function getSiteIdentityInfo(): Promise<SiteIdentityInfo> {
  const setting = await repository.findByKey("site_identity_info");
  if (!setting || !setting.value || typeof setting.value !== "object") {
    return DEFAULT_SITE_IDENTITY_INFO;
  }
  const val = setting.value as Partial<SiteIdentityInfo>;
  return {
    storeName:
      typeof val.storeName === "string" && val.storeName.trim()
        ? val.storeName.trim()
        : DEFAULT_SITE_IDENTITY_INFO.storeName,
    tagline:
      typeof val.tagline === "string" && val.tagline.trim()
        ? val.tagline.trim()
        : DEFAULT_SITE_IDENTITY_INFO.tagline,
    logoUrl:
      typeof val.logoUrl === "string" && val.logoUrl.trim()
        ? val.logoUrl.trim()
        : undefined,
  };
}

export async function setSiteIdentityInfo(
  info: SiteIdentityInfo,
): Promise<SiteIdentityInfo> {
  const normalized: SiteIdentityInfo = {
    storeName: info.storeName.trim(),
    tagline: info.tagline.trim(),
    logoUrl: info.logoUrl?.trim() || undefined,
  };
  await repository.setSetting(
    "site_identity_info",
    normalized,
    "Site Identity Information",
  );
  return normalized;
}
