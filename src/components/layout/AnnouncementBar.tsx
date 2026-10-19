import { Phone, Truck } from "lucide-react";
import Container from "@/components/ui/Container";

/** Thin top bar: a factual checkout note plus the helpline, when one is configured. */
export default function AnnouncementBar({ phone }: { phone?: string }) {
  const helpline = phone?.trim();
  return (
    <div className="border-b border-primary-100 bg-primary-50 text-ink-800">
      <Container className="flex h-9 items-center justify-between gap-4 text-xs">
        <p className="flex min-w-0 items-center gap-1.5 truncate">
          <Truck className="size-3.5 shrink-0 text-primary-700" aria-hidden="true" />
          <span className="truncate">Cash on delivery available at checkout</span>
        </p>
        {helpline && (
          <a
            href={`tel:${helpline.replace(/\s+/g, "")}`}
            className="hidden shrink-0 items-center gap-1.5 hover:text-primary-700 sm:flex"
          >
            <Phone className="size-3.5" aria-hidden="true" />
            {helpline}
          </a>
        )}
      </Container>
    </div>
  );
}
