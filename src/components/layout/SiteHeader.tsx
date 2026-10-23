import Logo from "@/components/layout/Logo";
import SearchBar from "@/components/layout/SearchBar";
import HeaderActions from "@/components/layout/HeaderActions";
import Container from "@/components/ui/Container";
import type { SiteIdentityInfo } from "@/lib/homepage/cmsSettings";

export default function SiteHeader({ identity }: { identity?: SiteIdentityInfo }) {
  return (
    <div className="border-b border-gray-100 bg-white">
      <Container className="flex flex-col gap-3 py-3 md:flex-row md:items-center md:gap-5 md:py-3.5 lg:gap-8">
        <div className="flex items-center justify-between gap-4 md:contents">
          <Logo name={identity?.storeName} tagline={identity?.tagline} logoUrl={identity?.logoUrl} />
          <div className="md:hidden">
            <HeaderActions />
          </div>
        </div>

        <SearchBar className="order-3 min-w-0 flex-1 md:order-none md:max-w-xs lg:max-w-md" />

        <div className="hidden md:ml-auto md:flex md:shrink-0 md:justify-end">
          <HeaderActions />
        </div>
      </Container>
    </div>
  );
}
