"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/serverAuth";
import { AuditLogService } from "@/lib/services/AuditLogService";
import { getDeliveryCharges, setDeliveryCharges } from "@/lib/delivery/settings";
import type { DeliveryCharges } from "@/lib/delivery";
import { emailError } from "@/lib/auth/validation";
import { sendEmail } from "@/lib/email/service";
import { testEmailTemplate } from "@/lib/email/templates/testEmail";
import {
  getOrderNotificationReceiverEmails,
  setOrderNotificationReceiverEmails,
} from "@/lib/notifications/orderReceiverSettings";

export async function getDeliveryChargesAction(): Promise<
  { success: true; charges: DeliveryCharges } | { success: false; error: string }
> {
  try {
    await requireRole(["ADMIN", "SUPER_ADMIN"]);
    const charges = await getDeliveryCharges();
    return { success: true, charges };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to load delivery charges.";
    return { success: false, error: message };
  }
}

function isNonNegativeNumber(value: number): boolean {
  return Number.isFinite(value) && value >= 0;
}

export async function updateDeliveryChargesAction(
  input: DeliveryCharges,
): Promise<{ success: true; charges: DeliveryCharges } | { success: false; error: string }> {
  try {
    const admin = await requireRole(["ADMIN", "SUPER_ADMIN"]);

    if (
      !isNonNegativeNumber(input.insideDhaka) ||
      !isNonNegativeNumber(input.dhakaPeripheral) ||
      !isNonNegativeNumber(input.outsideDhaka)
    ) {
      return { success: false, error: "Delivery charges must be non-negative numbers." };
    }

    const charges = await setDeliveryCharges({
      insideDhaka: Math.round(input.insideDhaka),
      dhakaPeripheral: Math.round(input.dhakaPeripheral),
      outsideDhaka: Math.round(input.outsideDhaka),
      sameDayAvailable: input.sameDayAvailable !== false,
      sameDayEta: input.sameDayEta?.trim() || "Today (order before 12 PM)",
    });

    await AuditLogService.logAction({
      actorId: admin.id,
      action: "DELIVERY_CHARGES_UPDATED",
      targetType: "SystemSetting",
      targetId: "delivery_charges",
      remarks: `Inside Dhaka: ${charges.insideDhaka}, Dhaka Peripheral: ${charges.dhakaPeripheral}, Outside Dhaka: ${charges.outsideDhaka}, Same-day: ${charges.sameDayAvailable ? "ON" : "OFF"}`,
    });

    revalidatePath("/admin/settings/delivery");
    revalidatePath("/admin/settings");
    revalidatePath("/checkout");
    revalidatePath("/products/[slug]", "page");
    revalidatePath("/products");
    revalidatePath("/");

    return { success: true, charges };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update delivery charges.";
    return { success: false, error: message };
  }
}

/**
 * Admin-triggered SMTP connectivity check — sends a single test email via
 * the `system` (noreply@) sender and reports back whether it actually went
 * out. Every attempt (success or failure) is written to `EmailLog` by
 * `sendEmail()` itself; this only adds the admin-facing audit trail on top.
 */
export async function sendTestEmailAction(
  to: string,
): Promise<{ success: true } | { success: false; error: string }> {
  try {
    const admin = await requireRole(["ADMIN", "SUPER_ADMIN"]);

    const trimmed = to.trim();
    const validationError = emailError(trimmed);
    if (validationError) {
      return { success: false, error: validationError };
    }

    const { subject, html, text } = testEmailTemplate({ triggeredByName: admin.name });
    const result = await sendEmail({
      to: trimmed,
      sender: "system",
      template: "test-email",
      subject,
      html,
      text,
      variables: {
        name: admin.name || "Admin",
        timestamp: new Date().toISOString(),
      },
      relatedType: "User",
      relatedId: admin.id,
    });

    await AuditLogService.logAction({
      actorId: admin.id,
      action: "TEST_EMAIL_SENT",
      targetType: "EmailLog",
      targetId: admin.id,
      remarks: `SMTP test email to ${trimmed}: ${result.success ? "sent" : `failed (${result.error ?? "unknown error"})`}`,
    });

    if (!result.success) {
      return { success: false, error: result.error ?? "Failed to send test email. Check the SMTP settings and try again." };
    }

    return { success: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to send test email.";
    return { success: false, error: message };
  }
}

/**
 * Admin-configured receiver list for internal/business order notifications
 * (Phase 4A) — read/write restricted to ADMIN/SUPER_ADMIN, matching every
 * other settings action; MANAGER cannot change who receives order emails.
 */
export async function getOrderNotificationReceiversAction(): Promise<
  { success: true; emails: string[] } | { success: false; error: string }
> {
  try {
    await requireRole(["ADMIN", "SUPER_ADMIN"]);
    const emails = await getOrderNotificationReceiverEmails();
    return { success: true, emails };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to load order notification receivers.";
    return { success: false, error: message };
  }
}

export async function updateOrderNotificationReceiversAction(
  emails: string[],
): Promise<{ success: true; emails: string[] } | { success: false; error: string }> {
  try {
    const admin = await requireRole(["ADMIN", "SUPER_ADMIN"]);

    const trimmed = emails.map((email) => email.trim()).filter(Boolean);
    for (const email of trimmed) {
      const validationError = emailError(email);
      if (validationError) {
        return { success: false, error: `"${email}": ${validationError}` };
      }
    }

    const saved = await setOrderNotificationReceiverEmails(trimmed);

    await AuditLogService.logAction({
      actorId: admin.id,
      action: "ORDER_NOTIFICATION_RECEIVERS_UPDATED",
      targetType: "SystemSetting",
      targetId: "order_notification_receiver_emails",
      remarks: saved.length > 0 ? `Receivers set to: ${saved.join(", ")}` : "Receiver list cleared",
    });

    revalidatePath("/admin/settings");

    return { success: true, emails: saved };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update order notification receivers.";
    return { success: false, error: message };
  }
}

export async function getSiteFooterContactInfoAction(): Promise<
  { success: true; info: import("@/lib/homepage/cmsSettings").SiteFooterContactInfo } | { success: false; error: string }
> {
  try {
    await requireRole(["ADMIN", "SUPER_ADMIN"]);
    const { getSiteFooterContactInfo } = await import("@/lib/homepage/cmsSettings");
    const info = await getSiteFooterContactInfo();
    return { success: true, info };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to load site contact info.";
    return { success: false, error: message };
  }
}

export async function updateSiteFooterContactInfoAction(
  input: import("@/lib/homepage/cmsSettings").SiteFooterContactInfo,
): Promise<
  { success: true; info: import("@/lib/homepage/cmsSettings").SiteFooterContactInfo } | { success: false; error: string }
> {
  try {
    const admin = await requireRole(["ADMIN", "SUPER_ADMIN"]);
    const { setSiteFooterContactInfo } = await import("@/lib/homepage/cmsSettings");

    if (!input.phone?.trim() || !input.email?.trim()) {
      return { success: false, error: "Support Phone and Support Email are required." };
    }

    const saved = await setSiteFooterContactInfo({
      phone: input.phone.trim(),
      whatsapp: input.whatsapp?.trim() || undefined,
      email: input.email.trim(),
      address: input.address?.trim() || undefined,
    });

    await AuditLogService.logAction({
      actorId: admin.id,
      action: "SITE_FOOTER_CONTACT_UPDATED",
      targetType: "SystemSetting",
      targetId: "site_footer_contact_info",
      remarks: `Updated support contact: Phone ${saved.phone}, Email ${saved.email}`,
    });

    revalidatePath("/");
    revalidatePath("/admin/settings");

    return { success: true, info: saved };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update site contact info.";
    return { success: false, error: message };
  }
}

export async function updateSiteIdentityAction(
  input: import("@/lib/homepage/cmsSettings").SiteIdentityInfo,
): Promise<
  { success: true; info: import("@/lib/homepage/cmsSettings").SiteIdentityInfo } | { success: false; error: string }
> {
  try {
    const admin = await requireRole(["ADMIN", "SUPER_ADMIN"]);
    const { setSiteIdentityInfo } = await import("@/lib/homepage/cmsSettings");

    if (!input.storeName?.trim()) {
      return { success: false, error: "Store name is required." };
    }

    const saved = await setSiteIdentityInfo({
      storeName: input.storeName.trim(),
      tagline: input.tagline?.trim() || "",
      logoUrl: input.logoUrl?.trim() || undefined,
    });

    await AuditLogService.logAction({
      actorId: admin.id,
      action: "SITE_IDENTITY_UPDATED",
      targetType: "SystemSetting",
      targetId: "site_identity_info",
      remarks: `Updated store identity: Name ${saved.storeName}`,
    });

    revalidatePath("/");
    revalidatePath("/admin/settings");

    return { success: true, info: saved };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update site identity.";
    return { success: false, error: message };
  }
}

export async function getSeoAndTrackingSettingsAction(): Promise<
  { success: true; config: import("@/lib/seo/trackingSettings").SeoAndTrackingConfig } | { success: false; error: string }
> {
  try {
    await requireRole(["ADMIN", "SUPER_ADMIN"]);
    const { getSeoAndTrackingConfig } = await import("@/lib/seo/trackingSettings");
    const config = await getSeoAndTrackingConfig();
    return { success: true, config };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to load SEO and tracking settings.";
    return { success: false, error: message };
  }
}

export async function updateSeoAndTrackingSettingsAction(
  input: import("@/lib/seo/trackingSettings").SeoAndTrackingConfig,
): Promise<
  { success: true; config: import("@/lib/seo/trackingSettings").SeoAndTrackingConfig } | { success: false; error: string }
> {
  try {
    const admin = await requireRole(["ADMIN", "SUPER_ADMIN"]);
    const { setSeoAndTrackingConfig } = await import("@/lib/seo/trackingSettings");

    const saved = await setSeoAndTrackingConfig({
      siteTitle: input.siteTitle?.trim() || "",
      metaDescription: input.metaDescription?.trim() || "",
      metaKeywords: input.metaKeywords?.trim() || "",
      canonicalUrl: input.canonicalUrl?.trim() || "",
      robotsIndexing: input.robotsIndexing === "noindex_nofollow" ? "noindex_nofollow" : "index_follow",

      ogTitle: input.ogTitle?.trim() || "",
      ogDescription: input.ogDescription?.trim() || "",
      ogImage: input.ogImage?.trim() || "",

      twitterTitle: input.twitterTitle?.trim() || "",
      twitterDescription: input.twitterDescription?.trim() || "",
      twitterImage: input.twitterImage?.trim() || "",

      googleSearchConsoleVerification: input.googleSearchConsoleVerification?.trim() || "",
      bingWebmasterVerification: input.bingWebmasterVerification?.trim() || "",
      customVerificationName: input.customVerificationName?.trim() || "",
      customVerificationContent: input.customVerificationContent?.trim() || "",

      googleAnalyticsId: input.googleAnalyticsId?.trim() || "",
      googleTagManagerId: input.googleTagManagerId?.trim() || "",

      metaPixelId: input.metaPixelId?.trim() || "",
      googleAdsConversionId: input.googleAdsConversionId?.trim() || "",
      googleAdsConversionLabel: input.googleAdsConversionLabel?.trim() || "",
      tikTokPixelId: input.tikTokPixelId?.trim() || "",
    });

    await AuditLogService.logAction({
      actorId: admin.id,
      action: "SEO_TRACKING_SETTINGS_UPDATED",
      targetType: "SystemSetting",
      targetId: "site_seo_tracking_config",
      remarks: `Updated SEO & Tracking settings (Title: ${saved.siteTitle})`,
    });

    revalidatePath("/", "layout");
    revalidatePath("/admin/settings");

    return { success: true, config: saved };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update SEO and tracking settings.";
    return { success: false, error: message };
  }
}

export async function getThemeSettingsAction(): Promise<
  { success: true; config: import("@/lib/theme/themeSettings").ThemeConfig } | { success: false; error: string }
> {
  try {
    await requireRole(["ADMIN", "SUPER_ADMIN"]);
    const { getThemeConfig } = await import("@/lib/theme/themeSettings");
    const config = await getThemeConfig();
    return { success: true, config };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to load theme settings.";
    return { success: false, error: message };
  }
}

export async function updateThemeSettingsAction(
  input: import("@/lib/theme/themeSettings").ThemeConfig,
): Promise<
  { success: true; config: import("@/lib/theme/themeSettings").ThemeConfig } | { success: false; error: string }
> {
  try {
    const admin = await requireRole(["ADMIN", "SUPER_ADMIN"]);
    const { setThemeConfig, isValidHexColor } = await import("@/lib/theme/themeSettings");

    const fields: (keyof import("@/lib/theme/themeSettings").ThemeConfig)[] = [
      "primaryColor",
      "primaryHoverColor",
      "primaryLightColor",
      "secondaryColor",
      "accentColor",
      "heroBackgroundColor",
      "textOnPrimaryColor",
    ];

    for (const field of fields) {
      if (!input[field] || !isValidHexColor(input[field])) {
        return { success: false, error: `Invalid HEX color code for ${field}.` };
      }
    }

    const saved = await setThemeConfig(input);

    await AuditLogService.logAction({
      actorId: admin.id,
      action: "THEME_SETTINGS_UPDATED",
      targetType: "SystemSetting",
      targetId: "site_theme_config",
      remarks: `Updated theme colors (Primary: ${saved.primaryColor}, Hover: ${saved.primaryHoverColor})`,
    });

    revalidatePath("/", "layout");
    revalidatePath("/admin/settings");

    return { success: true, config: saved };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update theme settings.";
    return { success: false, error: message };
  }
}

export async function updateHeroSlidesAction(
  input: import("@/lib/homepage/heroSlides").HeroSlideInput[],
): Promise<{ success: true; slides: import("@/lib/homepage/heroSlides").HeroSlide[] } | { success: false; error: string }> {
  try {
    const admin = await requireRole(["ADMIN", "SUPER_ADMIN"]);
    const { validateHeroSlides } = await import("@/lib/homepage/heroSlides");
    const validation = validateHeroSlides(input);
    if (!validation.ok) {
      return { success: false, error: validation.error };
    }

    const { setHeroSlides } = await import("@/lib/homepage/heroSlidesStore");
    const saved = await setHeroSlides(validation.slides);

    await AuditLogService.logAction({
      actorId: admin.id,
      action: "HERO_SLIDES_UPDATED",
      targetType: "SystemSetting",
      targetId: "homepage_hero_slides",
      remarks: `Updated homepage slider: ${saved.length} slide(s)`,
    });

    revalidatePath("/");
    revalidatePath("/admin/settings/homepage-slider");

    return { success: true, slides: saved };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to save the homepage slider.";
    return { success: false, error: message };
  }
}

export async function updateAnnouncementAction(
  input: Partial<import("@/lib/homepage/announcement").AnnouncementBarConfig>,
): Promise<
  { success: true; config: import("@/lib/homepage/announcement").AnnouncementBarConfig } | { success: false; error: string }
> {
  try {
    const admin = await requireRole(["ADMIN", "SUPER_ADMIN"]);
    const { validateAnnouncement } = await import("@/lib/homepage/announcement");
    const validation = validateAnnouncement(input);
    if (!validation.ok) {
      return { success: false, error: validation.error };
    }

    const { setAnnouncementConfig } = await import("@/lib/homepage/announcementStore");
    const saved = await setAnnouncementConfig(validation.config);

    await AuditLogService.logAction({
      actorId: admin.id,
      action: "ANNOUNCEMENT_UPDATED",
      targetType: "SystemSetting",
      targetId: "announcement_bar",
      remarks: saved.enabled ? "Announcement bar updated" : "Announcement bar turned off",
    });

    revalidatePath("/");
    revalidatePath("/admin/settings/announcement");

    return { success: true, config: saved };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to save the announcement bar.";
    return { success: false, error: message };
  }
}

export async function updateHeroPosterAction(
  input: import("@/lib/homepage/heroPoster").HeroPosterInput,
): Promise<
  { success: true; poster: import("@/lib/homepage/heroPoster").HeroPoster } | { success: false; error: string }
> {
  try {
    const admin = await requireRole(["ADMIN", "SUPER_ADMIN"]);
    const { validateHeroPoster } = await import("@/lib/homepage/heroPoster");
    const validation = validateHeroPoster(input);
    if (!validation.ok) {
      return { success: false, error: validation.error };
    }

    const { setHeroPoster } = await import("@/lib/homepage/heroPosterStore");
    const saved = await setHeroPoster(validation.poster);

    await AuditLogService.logAction({
      actorId: admin.id,
      action: "HERO_POSTER_UPDATED",
      targetType: "SystemSetting",
      targetId: "homepage_hero_poster",
      remarks: saved.enabled
        ? `Offer poster turned on (${saved.side} side, link: ${saved.linkUrl || "none"})`
        : "Offer poster turned off",
    });

    revalidatePath("/");
    revalidatePath("/admin/settings/homepage-slider");

    return { success: true, poster: saved };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to save the offer poster.";
    return { success: false, error: message };
  }
}
