"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, UserRound } from "lucide-react";
import Button from "@/components/ui/Button";
import Skeleton from "@/components/ui/Skeleton";
import OrderSummary from "@/components/checkout/OrderSummary";
import { createSessionOrderStorage, type PlacedOrder } from "@/lib/checkout";
import { getLatestCustomerOrderAction, setCheckoutAccountPasswordAction } from "@/app/actions/storefront/checkoutActions";
import { useLocale } from "@/components/i18n/LocaleProvider";

function formatOrderDate(iso: string, locale: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(locale === "en" ? "en-GB" : "bn-BD", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function AccountCreatedBanner({ orderNumber, phone, setupToken }: { orderNumber: string; phone: string; setupToken?: string }) {
  const { tr } = useLocale();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [setPasswordSuccess, setSetPasswordSuccess] = useState(false);

  async function handleSetPassword(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    if (!setupToken) {
      setErrorMsg(tr("পাসওয়ার্ড সেটআপের লিংকটি সঠিক নয় বা মেয়াদ শেষ হয়েছে।"));
      return;
    }
    if (!password || password.length < 8) {
      setErrorMsg(tr("পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।"));
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg(tr("পাসওয়ার্ড দুটি মেলেনি।"));
      return;
    }

    setLoading(true);
    const res = await setCheckoutAccountPasswordAction({
      orderNumber,
      phone,
      password,
      confirmPassword,
      setupToken,
    });
    setLoading(false);

    if (!res.success) {
      setErrorMsg(res.error || tr("পাসওয়ার্ড সেট করা যায়নি।"));
      return;
    }

    setSetPasswordSuccess(true);
  }

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-primary-200 bg-primary-50/60 p-6 shadow-sm">
      <div className="flex items-center gap-2 text-primary-900">
        <CheckCircle2 className="size-5 shrink-0 text-primary-600" aria-hidden="true" />
        <h2 className="text-base font-bold">{tr("আপনার প্রিয় শপ অ্যাকাউন্ট তৈরি হয়েছে!")}</h2>
      </div>

      <p className="text-sm leading-relaxed text-ink-700">
        
        {tr("আপনার অ্যাকাউন্টের ফোন নম্বর")} <span className="font-bold text-ink-900">{phone}</span>{tr("। এখন যেকোনো সময় লগ ইন করে অর্ডার ট্র্যাক করতে এবং দ্রুত অর্ডার করতে পারবেন।")}
      </p>

      {setPasswordSuccess ? (
        <div className="rounded-xl border border-success-200 bg-success-50 p-4 text-sm text-success-800">
          <p className="font-semibold">{tr("✓ পাসওয়ার্ড সফলভাবে সেট হয়েছে!")}</p>
          <p className="mt-1 text-xs text-success-700">
            
            {tr("এখন ফোন নম্বর")} <span className="font-semibold">{phone}</span>  {tr("ও নতুন পাসওয়ার্ড দিয়ে লগ ইন করতে পারবেন।")}
          </p>
          <div className="mt-3">
            <Button href="/login">
              
              {tr("এখনই লগ ইন করুন")}
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSetPassword} className="flex flex-col gap-3.5 rounded-xl border border-primary-100 bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-500">
            
            {tr("আপনার পাসওয়ার্ড সেট করুন")}
          </p>

          {errorMsg && (
            <div className="rounded-lg bg-accent-50 p-2.5 text-xs font-medium text-accent-700">
              {tr(errorMsg)}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-ink-700">{tr("নতুন পাসওয়ার্ড")}</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={tr("কমপক্ষে ৮ অক্ষর")}
                required
                className="w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-ink-700">{tr("পাসওয়ার্ড নিশ্চিত করুন")}</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder={tr("নতুন পাসওয়ার্ড আবার লিখুন")}
                required
                className="w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="submit" disabled={loading}>
              {loading ? tr("সংরক্ষণ হচ্ছে...") : tr("পাসওয়ার্ড সংরক্ষণ করুন")}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}

function AccountExistsBanner() {
  const { tr } = useLocale();
  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-6 shadow-sm">
      <div className="flex items-center gap-2 text-amber-900">
        <UserRound className="size-5 shrink-0 text-amber-600" aria-hidden="true" />
        <h2 className="text-base font-bold">{tr("অ্যাকাউন্ট আগে থেকেই আছে")}</h2>
      </div>
      <p className="text-sm leading-relaxed text-amber-900">
        
        {tr("এই ফোন নম্বর দিয়ে ইতিমধ্যে একটি অ্যাকাউন্ট আছে। অনুগ্রহ করে লগ ইন করুন — নতুন অ্যাকাউন্ট না খুলে আমরা এই অর্ডারটি সেই অ্যাকাউন্টেই যুক্ত করেছি।")}
      </p>
      <div>
        <Button href="/login">{tr("লগ ইন")}</Button>
      </div>
    </div>
  );
}

export default function OrderSuccess() {
  const { tr, locale } = useLocale();
  const [order, setOrder] = useState<PlacedOrder | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    let active = true;
    getLatestCustomerOrderAction()
      .then((dbOrder) => {
        if (!active) return;
        if (dbOrder) {
          setOrder(dbOrder);
        } else {
          const storage = createSessionOrderStorage();
          setOrder(storage.loadLast());
        }
        setChecked(true);
      })
      .catch(() => {
        if (!active) return;
        const storage = createSessionOrderStorage();
        setOrder(storage.loadLast());
        setChecked(true);
      });

    return () => {
      active = false;
    };
  }, []);

  if (!checked) {
    return (
      <div className="mx-auto flex max-w-2xl flex-col gap-6">
        <Skeleton className="mx-auto h-24 w-64" />
        <Skeleton className="h-40 w-full rounded-2xl" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-4 py-12 text-center">
        <h1 className="text-2xl font-bold text-ink-900">{tr("সাম্প্রতিক কোনো অর্ডার পাওয়া যায়নি")}</h1>
        <p className="text-sm text-ink-500">
          
          {tr("এই সেশনে সাম্প্রতিক কোনো অর্ডার খুঁজে পাওয়া যায়নি। আপনি যদি এইমাত্র অর্ডার করে থাকেন, সেটি ঠিকই সংরক্ষিত হয়েছে।")}
        </p>
        <Button href="/products">{tr("পণ্য দেখুন")}</Button>
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-8">
      <div className="flex flex-col items-center gap-3 text-center">
        <span className="flex size-16 items-center justify-center rounded-full bg-success-500/10 text-success-600">
          <CheckCircle2 className="size-9" aria-hidden="true" />
        </span>
        <h1 className="text-2xl font-bold text-ink-900 sm:text-3xl">{tr("আপনার অর্ডার নিশ্চিত হয়েছে!")}</h1>
        <p className="text-sm text-ink-500">
           {tr("ধন্যবাদ, {0}। আমরা আপনার অর্ডার পেয়েছি এবং প্রক্রিয়া শুরু করব।", { 0: order.contact.fullName })} </p>
        <p className="text-sm text-ink-600">
           {tr("অর্ডার নম্বর")}  <span className="font-bold text-ink-900">{order.orderNumber}</span>
          {" · "}
          {formatOrderDate(order.placedAt, locale)}
        </p>
      </div>

      {order.accountCreated && (
        <AccountCreatedBanner orderNumber={order.orderNumber} phone={order.contact.phone} setupToken={order.setupToken} />
      )}

      {order.accountExists && <AccountExistsBanner />}

      <div className="grid gap-4 rounded-2xl border border-gray-100 bg-white p-5 sm:grid-cols-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">{tr("ডেলিভারি")}</p>
          <p className="text-sm font-medium text-ink-900">{tr(order.deliveryMethod.label)}</p>
          {order.deliveryMethod.etaDays && (
            <p className="text-xs text-ink-500">{tr("আনুমানিক {0}", { 0: order.deliveryMethod.etaDays })}</p>
          )}
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">{tr("পেমেন্ট")}</p>
          <p className="text-sm font-medium text-ink-900">{tr(order.paymentMethod.label)}</p>
        </div>
        <div className="sm:col-span-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">{tr("ডেলিভারির ঠিকানা")}</p>
          <p className="text-sm font-medium text-ink-900">{order.contact.fullName}</p>
          <p className="text-xs text-ink-500">
            {[
              order.address.line1,
              order.address.line2,
              order.address.city,
              order.address.district,
              order.address.postcode,
            ]
              .filter(Boolean)
              .join(", ")}
          </p>
          <p className="text-xs text-ink-500">{order.contact.phone}</p>
        </div>
      </div>

      <div className="rounded-2xl border border-gray-100 bg-white p-5">
        <OrderSummary
          items={order.items}
          totals={order.totals}
          deliveryLabel={order.deliveryMethod.label}
        />
      </div>

      <div className="flex items-center justify-center gap-4">
        <Button href="/products">{tr("কেনাকাটা চালিয়ে যান")}</Button>
        <Link href="/" className="text-sm font-semibold text-ink-500 hover:text-primary-600">
          
          {tr("হোমে ফিরে যান")}
        </Link>
      </div>
    </div>
  );
}
