import { Info } from "lucide-react";
import type { Product } from "@/lib/types";
import { getI18n } from "@/lib/i18n/server";

/** Small notice shown above any product grid that contains sample (demo) products. */
export default async function DemoNotice({ products }: { products: Pick<Product, "isDemo">[] }) {
  const { tr, locale } = await getI18n();
  if (!products.some((product) => product.isDemo)) return null;
  return (
    <p className="flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">
      <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
      <span lang={locale}>{tr("“ডেমো” চিহ্নিত পণ্যগুলো শুধু নমুনা হিসেবে দেখানো হচ্ছে; এগুলো বিক্রির জন্য নয়।")}</span>
    </p>
  );
}
