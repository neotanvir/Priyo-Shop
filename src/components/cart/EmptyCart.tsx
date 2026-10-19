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
      title="Your cart is empty"
      description="Browse our shawls and add your favourites to your cart."
      className={className}
      action={
        <Button href="/products" onClick={onBrowse}>
          Browse Products
        </Button>
      }
    />
  );
}
