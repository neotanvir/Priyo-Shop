import { ShoppingCart } from "lucide-react";
import EmptyState from "@/components/ui/EmptyState";
import Button from "@/components/ui/Button";
import { useLocale } from "@/components/i18n/LocaleProvider";

interface EmptyCartProps {
  /** Called when the browse CTA is clicked (e.g. to close the drawer). Navigation still happens via the link. */
  onBrowse?: () => void;
  className?: string;
}

export default function EmptyCart({ onBrowse, className = "" }: EmptyCartProps) {
  const { tr } = useLocale();
  return (
    <EmptyState
      icon={ShoppingCart}
      title={tr("আপনার কার্টে কোনো পণ্য নেই")}
      description={tr("আমাদের শালের সংগ্রহ দেখুন এবং পছন্দের পণ্য কার্টে যোগ করুন।")}
      className={className}
      action={
        <Button href="/products" onClick={onBrowse}>
          
          {tr("পণ্য দেখুন")}
        </Button>
      }
    />
  );
}
