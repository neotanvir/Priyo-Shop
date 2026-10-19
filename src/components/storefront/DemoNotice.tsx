import { Info } from "lucide-react";
import type { Product } from "@/lib/types";

/** Small notice shown above any product grid that contains sample (demo) products. */
export default function DemoNotice({ products }: { products: Pick<Product, "isDemo">[] }) {
  if (!products.some((product) => product.isDemo)) return null;
  return (
    <p className="flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">
      <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
      <span>Products marked &ldquo;Demo&rdquo; are sample items shown for demonstration only and are not real stock.</span>
    </p>
  );
}
