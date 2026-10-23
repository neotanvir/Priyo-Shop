import { runDeliveryZoneRegressionTests } from "../src/lib/delivery/deliveryZone.test";
import { runRbacUnitTests } from "../src/lib/admin/rbac.test";
import { runRoleActionsRulesTests } from "../src/app/actions/admin/roleActions.test";
import { runUserActionsRulesTests } from "../src/app/actions/admin/userActions.test";
import { runOrderLifecycleUnitTests } from "../src/lib/admin/orderLifecycle.test";
import { runOrderServiceRulesTests } from "../src/lib/services/orderService.test";
import { runIdempotencyUnitTests } from "../src/lib/orders/idempotency.test";
import { runTemplateRendererUnitTests } from "../src/lib/email/templateRenderer.test";
import { runEmailServiceUnitTests } from "../src/lib/email/service.test";
import { runImageSyncUnitTests } from "../src/lib/admin/products/imageSync.test";
import { runVariantMatrixUnitTests } from "../src/lib/admin/products/variantMatrix.test";
import { runVariantGalleryUnitTests } from "../src/lib/productDetailVariantGallery.test";
import { runReviewRulesUnitTests } from "../src/lib/reviews/reviewRules.test";
import { runHomepagePlacementUnitTests } from "../src/lib/homepage/productPlacement.test";
import { runMediaResolverUnitTests } from "../src/lib/media/resolver.test";
import { runProductFolderUnitTests } from "../src/lib/media/productFolder.test";
import { runSeoUnitTests } from "../src/lib/seo.test";
import { runThemeUnitTests } from "../src/lib/theme/themeSettings.test";
import { runCartVariantOperationTests } from "../src/lib/cart/operations.test";
import { runCheckoutServerValidationTests } from "../src/lib/checkout/validationServer.test";
import { runCouponPerUserLimitTests } from "../src/lib/checkout/couponRules.test";
import { runRelatedProductsTests } from "../src/lib/services/relatedProducts.test";
import { runCatalogImagePayloadTests } from "../src/lib/services/catalogImagePayload.test";
import { runAuthConfigGuardTests } from "../src/lib/auth/authConfigGuards.test";
import { runSessionBootstrapTests } from "../src/lib/auth/sessionBootstrap.test";
import { runPublicCatalogCacheTests } from "../src/lib/cache/publicCatalogCache.test";
import { runHomepageRailsTests } from "../src/lib/services/homepageRails.test";
import { runBuyNowSynchronousPersistenceTests } from "../src/components/cart/buyNowSynchronousPersistence.test";
import { runReservedStockDeductionTests } from "../src/lib/inventory/reservedStock.test";
import { runRegistrationValidationTests } from "../src/lib/auth/registrationValidation.test";
import { runOrderUserIdResolutionGuardTests } from "../src/lib/checkout/orderUserIdResolution.test";
import { runRedirectParamTests } from "../src/lib/auth/redirectParam.test";
import { runRateLimitTests } from "../src/lib/rateLimit.test";
import { runCheckoutErrorSanitizerTests } from "../src/lib/checkout/errorSanitizer.test";
import { runCloudinaryTransformTests } from "../src/lib/media/cloudinaryTransform.test";
import { runProductSaveFeedbackGuardTests } from "../src/components/admin/products/productSaveFeedback.test";
import { runServiceWorkerBehaviorTests } from "../src/components/pwa/sw-behavior.test";
import { runAdminOrderItemDisplayTests } from "../src/lib/admin/orderItemDisplay.test";
import { runCartVariantImageTests } from "../src/lib/cart/variantImage.test";
import { runResendVerificationTests } from "../src/lib/auth/resendVerification.test";
import { runStockLedgerTests } from "../src/lib/inventory/stockLedger.test";
import { runBengaliUiGuardTests } from "../src/lib/i18n/bengaliUiGuard.test";
import { runAuthMessageTests } from "../src/lib/auth/messages.test";
import { runCheckoutOrderSnapshotTests } from "../src/lib/checkout/order.test";
import { runListingParamsTests } from "../src/lib/storefront/listingParams.test";
import { runListingWhereTests } from "../src/lib/storefront/listing.test";
import { runInstallPromptDetectionTests } from "../src/lib/pwa/installDetection.test";
import { runBuildInfoTests } from "../src/lib/buildInfo.test";
import { runServerThreadCapTests } from "../src/lib/serverThreadCap.test";
import { runSmtpTimeoutTests } from "../src/lib/email/smtpTimeouts.test";
import { runResetPasswordAccessTests } from "../src/lib/auth/resetPasswordAccess.test";
import { runImageOptimizerGuardTests } from "../src/components/ui/imageOptimizerGuard.test";
import { runProductFormFeedbackTests } from "../src/components/admin/products/productFormFeedback.test";
import { runHeroSlidesTests } from "../src/lib/homepage/heroSlides.test";
import { runHeroPosterTests } from "../src/lib/homepage/heroPoster.test";
import { runSiteImageSyncTests } from "../src/lib/media/siteImageSync.test";
import { runBackupTests } from "../src/lib/backup/backup.test";
import { runCategoryCatalogTests } from "../src/lib/storefront/categoryCatalog.test";
import { runNavigationTests } from "../src/data/navigation.test";
import { runCategorySlugTests } from "../src/lib/storefront/categorySlug.test";
import { runI18nTests } from "../src/lib/i18n/i18n.test";

async function main() {
  console.log("\n=======================================================");
  console.log("  PRIYO SHOP CORE AUTOMATED REGRESSION SUITE RUNNER  ");
  console.log("=======================================================\n");

  let hasErrors = false;

  try {
    runCloudinaryTransformTests();
  } catch (error) {
    console.error("❌ Cloudinary Transform suite failed:", error);
    hasErrors = true;
  }

  try {
    runProductSaveFeedbackGuardTests();
  } catch (error) {
    console.error("❌ Product Save Feedback suite failed:", error);
    hasErrors = true;
  }

  try {
    await runServiceWorkerBehaviorTests();
  } catch (error) {
    console.error("❌ Service Worker Behavior suite failed:", error);
    hasErrors = true;
  }

  try {
    runInstallPromptDetectionTests();
  } catch (error) {
    console.error("❌ Install Prompt Detection suite failed:", error);
    hasErrors = true;
  }

  try {
    runCheckoutErrorSanitizerTests();
  } catch (error) {
    console.error("❌ Checkout Error Sanitizer suite failed:", error);
    hasErrors = true;
  }

  try {
    runRedirectParamTests();
  } catch (error) {
    console.error("❌ Redirect Param suite failed:", error);
    hasErrors = true;
  }

  try {
    runRbacUnitTests();
  } catch (error) {
    console.error("❌ RBAC Hierarchy suite failed:", error);
    hasErrors = true;
  }

  try {
    runRoleActionsRulesTests();
  } catch (error) {
    console.error("❌ Role Actions Privilege Boundary suite failed:", error);
    hasErrors = true;
  }

  try {
    runUserActionsRulesTests();
  } catch (error) {
    console.error("❌ User Actions Privilege Boundary suite failed:", error);
    hasErrors = true;
  }

  try {
    runOrderLifecycleUnitTests();
  } catch (error) {
    console.error("❌ Order Lifecycle Matrix suite failed:", error);
    hasErrors = true;
  }

  try {
    runOrderServiceRulesTests();
  } catch (error) {
    console.error("❌ Order Service Status Rules suite failed:", error);
    hasErrors = true;
  }

  try {
    runIdempotencyUnitTests();
  } catch (error) {
    console.error("❌ Idempotency Conflict Helper suite failed:", error);
    hasErrors = true;
  }

  try {
    runImageSyncUnitTests();
  } catch (error) {
    console.error("❌ Product Image Sync Planner suite failed:", error);
    hasErrors = true;
  }

  try {
    runVariantMatrixUnitTests();
  } catch (error) {
    console.error("❌ Product Variant Matrix suite failed:", error);
    hasErrors = true;
  }

  try {
    runVariantGalleryUnitTests();
  } catch (error) {
    console.error("❌ Product Page Variant Gallery suite failed:", error);
    hasErrors = true;
  }

  try {
    runReviewRulesUnitTests();
  } catch (error) {
    console.error("❌ Review Rules suite failed:", error);
    hasErrors = true;
  }

  try {
    runHomepagePlacementUnitTests();
  } catch (error) {
    console.error("❌ Homepage Product Placement suite failed:", error);
    hasErrors = true;
  }

  try {
    runMediaResolverUnitTests();
  } catch (error) {
    console.error("❌ Media URL Resolver suite failed:", error);
    hasErrors = true;
  }

  try {
    runProductFolderUnitTests();
  } catch (error) {
    console.error("❌ Product Cloudinary Folder suite failed:", error);
    hasErrors = true;
  }

  try {
    await runTemplateRendererUnitTests();
  } catch (error) {
    console.error("❌ Template Renderer & Interpolation suite failed:", error);
    hasErrors = true;
  }

  try {
    await runEmailServiceUnitTests();
  } catch (error) {
    console.error("❌ Email Service Error Safety suite failed:", error);
    hasErrors = true;
  }

  try {
    runDeliveryZoneRegressionTests();
  } catch (error) {
    console.error("❌ DeliveryZone suite failed:", error);
    hasErrors = true;
  }

  try {
    runSeoUnitTests();
  } catch (error) {
    console.error("❌ SEO & Tracking Settings suite failed:", error);
    hasErrors = true;
  }

  try {
    runThemeUnitTests();
  } catch (error) {
    console.error("❌ Theme & Branding Settings suite failed:", error);
    hasErrors = true;
  }

  try {
    runCartVariantOperationTests();
  } catch (error) {
    console.error("❌ Cart Variant Operations suite failed:", error);
    hasErrors = true;
  }

  try {
    runCheckoutServerValidationTests();
  } catch (error) {
    console.error("❌ Checkout Server-Side Validation suite failed:", error);
    hasErrors = true;
  }

  try {
    runCouponPerUserLimitTests();
  } catch (error) {
    console.error("❌ Coupon Per-User Limit suite failed:", error);
    hasErrors = true;
  }

  try {
    runRelatedProductsTests();
  } catch (error) {
    console.error("❌ Related Products scoped query suite failed:", error);
    hasErrors = true;
  }

  try {
    runCatalogImagePayloadTests();
  } catch (error) {
    console.error("❌ Catalog Image Payload suite failed:", error);
    hasErrors = true;
  }

  try {
    runSessionBootstrapTests();
  } catch (error) {
    console.error("❌ Guest Session Bootstrap suite failed:", error);
    hasErrors = true;
  }

  try {
    runPublicCatalogCacheTests();
  } catch (error) {
    console.error("❌ Public Catalog Cache suite failed:", error);
    hasErrors = true;
  }

  try {
    runAuthConfigGuardTests();
  } catch (error) {
    console.error("❌ Auth Config Guard suite failed:", error);
    hasErrors = true;
  }

  try {
    runHomepageRailsTests();
  } catch (error) {
    console.error("❌ Homepage Rail Hydration suite failed:", error);
    hasErrors = true;
  }

  try {
    runBuyNowSynchronousPersistenceTests();
  } catch (error) {
    console.error("❌ Buy Now Synchronous Persistence suite failed:", error);
    hasErrors = true;
  }

  try {
    runReservedStockDeductionTests();
  } catch (error) {
    console.error("❌ Reserved Stock Deduction suite failed:", error);
    hasErrors = true;
  }

  try {
    runRegistrationValidationTests();
  } catch (error) {
    console.error("❌ Registration Server Validation suite failed:", error);
    hasErrors = true;
  }

  try {
    runOrderUserIdResolutionGuardTests();
  } catch (error) {
    console.error("❌ Order userId Resolution (Phase A) guard suite failed:", error);
    hasErrors = true;
  }

  try {
    runRateLimitTests();
  } catch (error) {
    console.error("❌ M5 Rate Limiter suite failed:", error);
    hasErrors = true;
  }

  try {
    runAdminOrderItemDisplayTests();
  } catch (error) {
    console.error("❌ Admin Order Item Display suite failed:", error);
    hasErrors = true;
  }

  try {
    runCartVariantImageTests();
  } catch (error) {
    console.error("❌ Cart Variant Image suite failed:", error);
    hasErrors = true;
  }

  try {
    runResendVerificationTests();
  } catch (error) {
    console.error("❌ Resend Verification suite failed:", error);
    hasErrors = true;
  }

  try {
    await runStockLedgerTests();
  } catch (error) {
    console.error("❌ Stock Ledger suite failed:", error);
    hasErrors = true;
  }

  try {
    runBengaliUiGuardTests();
  } catch (error) {
    console.error("❌ Bengali UI Guard suite failed:", error);
    hasErrors = true;
  }

  try {
    runAuthMessageTests();
  } catch (error) {
    console.error("❌ Auth Message Localization suite failed:", error);
    hasErrors = true;
  }

  try {
    runCheckoutOrderSnapshotTests();
  } catch (error) {
    console.error("❌ Checkout Order Snapshot suite failed:", error);
    hasErrors = true;
  }

  try {
    runListingParamsTests();
  } catch (error) {
    console.error("❌ Storefront Listing Params suite failed:", error);
    hasErrors = true;
  }

  try {
    runListingWhereTests();
  } catch (error) {
    console.error("❌ Storefront Listing Query suite failed:", error);
    hasErrors = true;
  }

  try {
    runBuildInfoTests();
  } catch (error) {
    console.error("❌ Build Commit Lookup suite failed:", error);
    hasErrors = true;
  }

  try {
    runServerThreadCapTests();
  } catch (error) {
    console.error("❌ Server Thread Cap suite failed:", error);
    hasErrors = true;
  }

  try {
    runSmtpTimeoutTests();
  } catch (error) {
    console.error("❌ SMTP Timeout suite failed:", error);
    hasErrors = true;
  }

  try {
    runResetPasswordAccessTests();
  } catch (error) {
    console.error("❌ Reset Password Access suite failed:", error);
    hasErrors = true;
  }

  try {
    runImageOptimizerGuardTests();
  } catch (error) {
    console.error("❌ Image Optimizer Guard suite failed:", error);
    hasErrors = true;
  }

  try {
    runProductFormFeedbackTests();
  } catch (error) {
    console.error("❌ Product Form Feedback suite failed:", error);
    hasErrors = true;
  }

  try {
    runHeroSlidesTests();
  } catch (error) {
    console.error("❌ Homepage Slider suite failed:", error);
    hasErrors = true;
  }

  try {
    runHeroPosterTests();
  } catch (error) {
    console.error("❌ Homepage Offer Poster suite failed:", error);
    hasErrors = true;
  }

  try {
    runSiteImageSyncTests();
  } catch (error) {
    console.error("❌ Site Image Sync suite failed:", error);
    hasErrors = true;
  }

  try {
    runBackupTests();
  } catch (error) {
    console.error("❌ Admin Backup suite failed:", error);
    hasErrors = true;
  }

  try {
    runCategoryCatalogTests();
  } catch (error) {
    console.error("❌ Storefront Categories suite failed:", error);
    hasErrors = true;
  }

  try {
    runNavigationTests();
  } catch (error) {
    console.error("❌ Navigation Categories suite failed:", error);
    hasErrors = true;
  }

  try {
    runCategorySlugTests();
  } catch (error) {
    console.error("❌ Category Slug suite failed:", error);
    hasErrors = true;
  }

  try {
    runI18nTests();
  } catch (error) {
    console.error("❌ Site Language suite failed:", error);
    hasErrors = true;
  }

  if (hasErrors) {
    console.error("\n❌ REGRESSION SUITE FAILED — SEE LOGS ABOVE.\n");
    process.exit(1);
  } else {
    console.log("=======================================================");
    console.log("  🎉 ALL REGRESSION SUITES EXECUTED WITH 100% SUCCESS  ");
    console.log("=======================================================\n");
  }
}

main();
