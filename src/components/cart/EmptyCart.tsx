import { ShoppingCart } from "lucide-react";
import EmptyState from "@/components/ui/EmptyState";
import Button from "@/components/ui/Button";

interface EmptyCartProps {
  /** Called when the browse CTA is clicked (e.g. to close the drawer). Navigation still happens via the link. */
  onBrowse?: () => void;
  className?: string;
}

export default function EmptyCart({ onBrowse, className = "" }: EmptyCartProps) {
  return (
    <EmptyState
      icon={ShoppingCart}
      title="আপনার কার্টে কোনো পণ্য নেই"
      description="আমাদের শালের সংগ্রহ দেখুন এবং পছন্দের পণ্য কার্টে যোগ করুন।"
      className={className}
      action={
        <Button href="/products" onClick={onBrowse}>
          পণ্য দেখুন
        </Button>
      }
    />
  );
}
