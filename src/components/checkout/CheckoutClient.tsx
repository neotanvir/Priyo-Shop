"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, Loader2, ShoppingCart } from "lucide-react";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import Skeleton from "@/components/ui/Skeleton";
import ContactInfoForm from "@/components/checkout/ContactInfoForm";
import ShippingAddressForm from "@/components/checkout/ShippingAddressForm";
import DeliveryMethodSelector from "@/components/checkout/DeliveryMethodSelector";
import PaymentMethodSelector from "@/components/checkout/PaymentMethodSelector";
import CouponInput from "@/components/checkout/CouponInput";
import OrderSummary from "@/components/checkout/OrderSummary";
import { useAuth } from "@/components/auth/AuthProvider";
import { useCart } from "@/components/cart/CartProvider";
import { formatTaka } from "@/lib/format";
import {
  submitStorefrontOrderAction,
  validateCouponAction,
  validateCartInventoryAction,
  type CartInventoryIssue,
} from "@/app/actions/storefront/checkoutActions";
import { useToast } from "@/components/ui/ToastProvider";
import {
  calculateDeliveryCharge,
  mergeDeliveryCharges,
  type DeliveryCharges,
} from "@/lib/delivery";
import {
  computeOrderTotals,
  couponDiscountFor,
  createOrder,
  createSessionOrderStorage,
  getPaymentMethod,
  paymentMethods,
  validateInformationStep,
  DEFAULT_DELIVERY_METHOD_ID,
  DEFAULT_PAYMENT_METHOD_ID,
  type CheckoutFormState,
  type ContactInfo,
  type CouponResult,
  type PaymentMethodId,
  type FieldErrors,
  type ShippingAddress,
} from "@/lib/checkout";
import { ORDER_FAILED_MESSAGE } from "@/lib/checkout/messages";
import { useLocale } from "@/components/i18n/LocaleProvider";

function createIdempotencyKey(): string {
  return `ord_chk_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function createInitialForm(): CheckoutFormState {
  return {
    contact: { fullName: "", email: "", phone: "" },
    address: { line1: "", line2: "", city: "", district: "", postcode: "" },
    deliveryMethodId: DEFAULT_DELIVERY_METHOD_ID,
    paymentMethodId: DEFAULT_PAYMENT_METHOD_ID,
    coupon: null,
  };
}

interface CheckoutClientProps {
  /** Admin-configured per-zone delivery fees, fetched server-side — the same values the server re-checks at order creation. */
  deliveryCharges: DeliveryCharges;
}

export default function CheckoutClient({ deliveryCharges }: CheckoutClientProps) {
  const { tr } = useLocale();
  const router = useRouter();
  const { user } = useAuth();
  const { items, totals, isEmpty, hydrated, clear, removeItem, updateQuantity } = useCart();
  const { success, error } = useToast();
  const orderStorageRef = useRef(createSessionOrderStorage());
  const informationSectionRef = useRef<HTMLDivElement>(null);
  // Generated once per checkout attempt and reused across retries, so a
  // dropped-response retry or an accidental double-click resolves to the
  // same order server-side instead of creating a duplicate.
  const idempotencyKeyRef = useRef(createIdempotencyKey());
  const submittingRef = useRef(false);

  const [form, setForm] = useState<CheckoutFormState>(createInitialForm);
  const [createAccount, setCreateAccount] = useState(false);
  const [contactErrors, setContactErrors] = useState<FieldErrors<ContactInfo>>({});
  const [addressErrors, setAddressErrors] = useState<FieldErrors<ShippingAddress>>({});
  const [submitting, setSubmitting] = useState(false);
  const [inventoryIssues, setInventoryIssues] = useState<CartInventoryIssue[]>([]);

  useEffect(() => {
    if (items.length === 0) {
      setInventoryIssues([]);
      return;
    }
    let isMounted = true;
    validateCartInventoryAction(
      items.map((i) => ({ productId: i.product.id, variantId: i.product.variantId ?? null, quantity: i.quantity }))
    )
      .then((res) => {
        if (isMounted && res.success) {
          setInventoryIssues(res.issues);
        }
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, [items]);

  const subtotal = totals.subtotal;
  const deliveryInfo = calculateDeliveryCharge(
    form.address.district,
    form.address.district ? form.address.city : undefined,
    mergeDeliveryCharges(deliveryCharges),
  );
  const deliveryFee = deliveryInfo.charge;
  const paymentMethod = getPaymentMethod(form.paymentMethodId);
  const discount = couponDiscountFor(form.coupon, subtotal);
  const orderTotals = computeOrderTotals(subtotal, deliveryFee, discount);

  function updateContact(patch: Partial<ContactInfo>) {
    setForm((prev) => ({ ...prev, contact: { ...prev.contact, ...patch } }));
  }

  function updateAddress(patch: Partial<ShippingAddress>) {
    setForm((prev) => ({ ...prev, address: { ...prev.address, ...patch } }));
  }

  function setPayment(id: PaymentMethodId) {
    setForm((prev) => ({ ...prev, paymentMethodId: id }));
  }

  async function handleApplyCoupon(code: string): Promise<CouponResult> {
    const result = await validateCouponAction(code, subtotal);
    if (result.ok) {
      setForm((prev) => ({ ...prev, coupon: result.coupon }));
    }
    return result;
  }

  function handleRemoveCoupon() {
    setForm((prev) => ({ ...prev, coupon: null }));
  }

  async function placeOrder() {
    // Synchronous re-entrancy guard: `submitting` state updates are async, so
    // a fast double-click could invoke this twice before the button disables.
    if (submittingRef.current) return;

    if (inventoryIssues.length > 0) {
      error(tr("স্টকের তথ্য পরিবর্তিত হয়েছে। অর্ডার করার আগে অনুগ্রহ করে আপনার কার্ট হালনাগাদ করুন।"));
      return;
    }

    const validation = validateInformationStep(form.contact, form.address);
    setContactErrors(validation.contact);
    setAddressErrors(validation.address);
    if (!validation.valid) {
      informationSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    try {
      const order = createOrder({
        form,
        items,
        subtotal,
        deliveryMethod: {
          id: "standard",
          label: deliveryInfo.label,
          description: tr("ঠিকানায় ডেলিভারি"),
          fee: deliveryFee,
          etaDays: deliveryInfo.eta,
        },
      });


      // 1. Submit to Server Action to persist in the database & execute atomic inventory reservation.
      // Product IDs, variant IDs and quantities are sent — the server resolves who's
      // buying (from the session) and the real price (from the database).
      // Cost is never accepted from the client. The
      // variantId pins each line to the exact DB variant the customer selected,
      // so the right variant's price/SKU/stock is used — never a silent
      // `variants[0]` fallback for carts that carry one.
      const serverResult = await submitStorefrontOrderAction({
        idempotencyKey: idempotencyKeyRef.current,
        createAccount,
        items: items.map((item) => ({
          productId: item.product.id,
          variantId: item.product.variantId ?? null,
          quantity: item.quantity,
        })),
        shippingAddress: {
          fullName: form.contact.fullName,
          phone: form.contact.phone,
          line1: form.address.line1,
          line2: form.address.line2,
          city: form.address.city,
          district: form.address.district,
          postcode: form.address.postcode,
        },
        contactEmail: form.contact.email.trim() || null,
        couponCode: form.coupon?.code ?? null,
        paymentMethod: form.paymentMethodId === "sslcommerz" ? "SSLCOMMERZ" : "COD",
      });

      if (!serverResult.success) {
        console.warn("[Checkout] Server Action warning:", serverResult.error);
        error(serverResult.error ?? ORDER_FAILED_MESSAGE);
        return;
      }

      // The success page prefers a real DB lookup (getLatestCustomerOrderAction)
      // and only falls back to this session-stored snapshot for guests who
      // have no queryable "current customer" order — so it must carry the
      // real, server-generated order number, not the client-side mock one
      // `createOrder()` built above just to have a snapshot shape ready.
      order.orderNumber = serverResult.orderNumber;
      if (serverResult.accountCreated) {
        order.accountCreated = true;
        order.setupToken = serverResult.setupToken;
      }
      if (serverResult.isExistingUser) {
        order.isExistingUser = true;
      }
      if (serverResult.accountExists) {
        order.accountExists = true;
      }

      success(tr("অর্ডার সফলভাবে সম্পন্ন হয়েছে!"));
      orderStorageRef.current.saveLast(order);
      clear();
      router.push("/checkout/success");
    } catch {
      error(ORDER_FAILED_MESSAGE);
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  if (!hydrated) {
    return (
      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <Skeleton className="h-96 w-full rounded-2xl" />
        <Skeleton className="h-72 w-full rounded-2xl" />
      </div>
    );
  }

  if (isEmpty && !submitting) {
    return (
      <EmptyState
        icon={ShoppingCart}
        title={tr("আপনার কার্টে কোনো পণ্য নেই")}
        description={tr("চেকআউট করার আগে কার্টে পণ্য যোগ করুন।")}
        action={<Button href="/products">{tr("পণ্য দেখুন")}</Button>}
      />
    );
  }

  return (
    <div className="grid gap-8 pb-20 lg:grid-cols-[1fr_360px] lg:pb-0">
      <div className="flex flex-col gap-6">
        {inventoryIssues.length > 0 && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            <div className="flex items-center gap-2 font-bold text-amber-950">
              <AlertTriangle className="size-5 shrink-0 text-amber-600" aria-hidden="true" />
              <span>{tr("স্টকের তথ্য পরিবর্তিত হয়েছে")}</span>
            </div>
            <ul className="mt-2 flex flex-col gap-1 text-amber-850">
              {inventoryIssues.map((issue) => (
                <li key={issue.productId || issue.productName}>
                  • {issue.message}
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs font-medium text-amber-800">
              
              {tr("অর্ডার করার আগে অনুগ্রহ করে আপনার কার্ট হালনাগাদ করুন।")}
            </p>
          </div>
        )}

        <div ref={informationSectionRef} className="rounded-2xl border border-gray-100 bg-white p-5 sm:p-6">
          <div className="flex flex-col gap-6">
            <ContactInfoForm value={form.contact} errors={contactErrors} onChange={updateContact} />
            
            {!user && (
              <div className="rounded-xl border border-primary-100 bg-primary-50/50 p-4 transition-colors hover:bg-primary-50/70">
                <label htmlFor="checkout-create-account" className="flex items-start gap-3 cursor-pointer">
                  <input
                    id="checkout-create-account"
                    type="checkbox"
                    checked={createAccount}
                    onChange={(e) => setCreateAccount(e.target.checked)}
                    className="mt-0.5 size-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                  />
                  <div className="flex flex-col">
                    <span className="text-sm font-bold text-ink-900">
                      
                      {tr("আমার জন্য একটি প্রিয় শপ অ্যাকাউন্ট তৈরি করুন")}
                    </span>
                    <span className="text-xs text-ink-600">
                      
                      {tr("অর্ডার ট্র্যাক করুন, ডেলিভারির ঠিকানা সংরক্ষণ করুন এবং পরের বার আরও দ্রুত অর্ডার করুন।")}
                    </span>
                  </div>
                </label>
              </div>
            )}

            <hr className="border-gray-100" />
            <ShippingAddressForm value={form.address} errors={addressErrors} onChange={updateAddress} />
          </div>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-5 sm:p-6">
          <DeliveryMethodSelector
            methods={[
              {
                id: "standard",
                label: deliveryInfo.label,
                description: tr("ঠিকানায় ডেলিভারি"),
                fee: deliveryInfo.charge,
                etaDays: deliveryInfo.eta,
              },
            ]}
            selectedId={form.deliveryMethodId}
            onSelect={() => {}}
          />
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-5 sm:p-6">
          <PaymentMethodSelector methods={paymentMethods} selectedId={form.paymentMethodId} onSelect={setPayment} />

          <div className="mt-8 flex items-center justify-between border-t border-gray-100 pt-5">
            <Link href="/products" className="text-xs font-semibold text-ink-600 hover:text-ink-900">
              
              {tr("কেনাকাটায় ফিরে যান")}
            </Link>

            <Button onClick={placeOrder} disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  
                  {tr("অর্ডার হচ্ছে…")}
                </>
              ) : (
                tr("অর্ডার নিশ্চিত করুন ({0})", { 0: tr(paymentMethod.label) })
              )}
            </Button>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-6 lg:sticky lg:top-6 lg:self-start">
        <CouponInput coupon={form.coupon} onApply={handleApplyCoupon} onRemove={handleRemoveCoupon} />
        <OrderSummary
          items={items}
          totals={orderTotals}
          deliveryLabel={deliveryInfo.label}
          onRemove={removeItem}
          onQuantityChange={updateQuantity}
        />
      </div>

      {/* Mobile-only: keeps the running total visible while scrolling a long form — desktop already has the sticky sidebar. */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-gray-100 bg-white/95 px-4 py-3 backdrop-blur-sm lg:hidden">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium text-ink-500">Total ({items.length} {items.length === 1 ? "item" : "items"})</span>
          <span className="text-base font-bold text-ink-900">{formatTaka(orderTotals.total)}</span>
        </div>
      </div>
    </div>
  );
}
