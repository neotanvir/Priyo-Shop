import type { Metadata } from "next";
import Container from "@/components/ui/Container";
import PageHeader from "@/components/layout/PageHeader";
import WishlistView from "@/components/wishlist/WishlistView";
import { getI18n } from "@/lib/i18n/server";

export const metadata: Metadata = {
  title: "Wishlist | Priyo Shop",
  description: "Products you've saved to your Priyo Shop wishlist.",
};

export default async function WishlistPage() {
  const { tr } = await getI18n();
  return (
    <div className="pb-16">
      <PageHeader
        title="My Wishlist"
        description="Save products you love and come back to them anytime."
        breadcrumb={[{ label: tr("হোম"), href: "/" }, { label: tr("পছন্দের তালিকা") }]}
      />
      <Container className="mt-10">
        <WishlistView />
      </Container>
    </div>
  );
}
