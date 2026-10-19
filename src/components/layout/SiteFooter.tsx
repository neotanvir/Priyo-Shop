import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import Container from "@/components/ui/Container";
import Logo from "@/components/layout/Logo";
import {
  DEFAULT_SITE_FOOTER_CONTACT_INFO,
  type SiteFooterContactInfo,
  type SiteIdentityInfo,
} from "@/lib/homepage/cmsSettings";
import { CATEGORY_SLUGS, COLLECTION_SLUGS } from "@/lib/storefront/constants";

interface FooterLink {
  label: string;
  href: string;
}

const shopLinks: FooterLink[] = [
  { label: "All Shawls", href: "/products" },
  { label: "Kashmiri Shawls", href: `/categories/${CATEGORY_SLUGS.KASHMIRI}` },
  { label: "Wool/Winter Shawls", href: `/categories/${CATEGORY_SLUGS.WOOL_WINTER}` },
  { label: "Under BDT 500", href: `/collections/${COLLECTION_SLUGS.UNDER_500}` },
];

const customerServiceLinks: FooterLink[] = [
  { label: "Contact Us", href: "/contact" },
  { label: "My Orders", href: "/profile?tab=orders" },
  { label: "Delivery Information", href: "/delivery" },
  { label: "Returns & Refunds", href: "/returns" },
];

const policyLinks: FooterLink[] = [
  { label: "Terms & Conditions", href: "/terms" },
  { label: "Privacy Policy", href: "/privacy" },
  { label: "About Us", href: "/about" },
];

function LinkColumn({ title, links }: { title: string; links: FooterLink[] }) {
  return (
    <div>
      <h2 className="text-sm font-bold text-ink-900">{title}</h2>
      <ul className="mt-3 flex flex-col gap-2">
        {links.map((link) => (
          <li key={link.href}>
            <Link href={link.href} className="text-sm text-ink-600 transition-colors hover:text-primary-700">
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function SiteFooter({
  contactInfo,
  identity,
}: {
  contactInfo?: SiteFooterContactInfo;
  identity?: SiteIdentityInfo;
}) {
  const year = new Date().getFullYear();
  const contact = contactInfo || DEFAULT_SITE_FOOTER_CONTACT_INFO;

  return (
    <footer className="mt-12 border-t border-gray-100 bg-white pb-16 lg:pb-0">
      <Container className="py-10">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
          <div className="col-span-2 md:col-span-1">
            <Logo name={identity?.storeName} tagline={identity?.tagline} logoUrl={identity?.logoUrl} />
            <p className="mt-4 max-w-xs text-sm text-ink-600">
              Affordable shawls for men and women, delivered across Bangladesh.
            </p>
          </div>

          <LinkColumn title="Shop" links={shopLinks} />
          <LinkColumn title="Customer service" links={customerServiceLinks} />

          <div>
            <h2 className="text-sm font-bold text-ink-900">Contact</h2>
            <ul className="mt-3 flex flex-col gap-3 text-sm text-ink-600">
              {contact.address && (
                <li className="flex items-start gap-2">
                  <MapPin className="mt-0.5 size-4 shrink-0 text-ink-400" aria-hidden="true" />
                  {contact.address}
                </li>
              )}
              {contact.phone && (
                <li className="flex items-start gap-2">
                  <Phone className="mt-0.5 size-4 shrink-0 text-ink-400" aria-hidden="true" />
                  <a href={`tel:${contact.phone.replace(/\s+/g, "")}`} className="transition-colors hover:text-primary-700">
                    {contact.phone}
                  </a>
                </li>
              )}
              {contact.email && (
                <li className="flex items-start gap-2">
                  <Mail className="mt-0.5 size-4 shrink-0 text-ink-400" aria-hidden="true" />
                  <a href={`mailto:${contact.email}`} className="transition-colors hover:text-primary-700">
                    {contact.email}
                  </a>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-gray-100 pt-6 sm:flex-row">
          <p className="text-xs text-ink-600">© {year} Priyo Shop. All rights reserved.</p>
          <ul className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
            {policyLinks.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="text-xs font-medium text-ink-600 transition-colors hover:text-primary-700">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </footer>
  );
}
