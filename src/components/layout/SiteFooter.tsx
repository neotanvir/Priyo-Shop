import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import Container from "@/components/ui/Container";
import Logo from "@/components/layout/Logo";
import {
  DEFAULT_SITE_FOOTER_CONTACT_INFO,
  type SiteFooterContactInfo,
  type SiteIdentityInfo,
} from "@/lib/homepage/cmsSettings";
import { buildFooterShopLinks, type NavCategoryInput } from "@/data/navigation";
import { SOCIAL_LINKS } from "@/lib/storefront/social";
import FacebookIcon from "@/components/ui/FacebookIcon";
import { useLocale } from "@/components/i18n/LocaleProvider";

interface FooterLink {
  label: string;
  href: string;
}

const customerServiceLinks: FooterLink[] = [
  { label: "যোগাযোগ", href: "/contact" },
  { label: "আমার অর্ডার", href: "/profile?tab=orders" },
  { label: "ডেলিভারি তথ্য", href: "/delivery" },
  { label: "রিটার্ন ও রিফান্ড", href: "/returns" },
];

const policyLinks: FooterLink[] = [
  { label: "শর্তাবলি", href: "/terms" },
  { label: "গোপনীয়তা নীতি", href: "/privacy" },
  { label: "আমাদের সম্পর্কে", href: "/about" },
];

function LinkColumn({ title, links }: { title: string; links: FooterLink[] }) {
  const { tr, locale } = useLocale();
  return (
    <div lang={locale}>
      <h2 className="text-sm font-bold text-ink-900">{tr(title)}</h2>
      <ul className="mt-3 flex flex-col gap-2">
        {links.map((link) => (
          <li key={link.href}>
            <Link href={link.href} className="text-sm text-ink-600 transition-colors hover:text-primary-700">
              {tr(link.label)}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Digits only (plus a leading +) — for tel: links. */
function telHref(phone: string): string {
  return `tel:${phone.replace(/[^0-9+]/g, "")}`;
}

export default function SiteFooter({
  contactInfo,
  identity,
  categories,
}: {
  contactInfo?: SiteFooterContactInfo;
  identity?: SiteIdentityInfo;
  categories: readonly NavCategoryInput[];
}) {
  const { tr, locale } = useLocale();
  const shopLinks = buildFooterShopLinks(categories);
  const year = new Date().getFullYear();
  const contact = contactInfo || DEFAULT_SITE_FOOTER_CONTACT_INFO;

  return (
    <footer className="mt-12 border-t border-gray-100 bg-white pb-16 lg:pb-0">
      <Container className="py-10">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
          <div className="col-span-2 md:col-span-1">
            <Logo name={identity?.storeName} tagline={identity?.tagline} logoUrl={identity?.logoUrl} />
            <p lang={locale} className="mt-4 max-w-xs text-sm text-ink-600">
              
              {tr("মহিলা ও পুরুষের জন্য সাশ্রয়ী দামের শাল।")}
            </p>
          </div>

          <LinkColumn title={tr("কেনাকাটা")} links={shopLinks} />
          <LinkColumn title={tr("গ্রাহক সেবা")} links={customerServiceLinks} />

          <div>
            <h2 lang={locale} className="text-sm font-bold text-ink-900">
              
              {tr("যোগাযোগ")}
            </h2>
            <ul className="mt-3 flex flex-col gap-3 text-sm text-ink-600">
              {contact.address && (
                <li className="flex items-start gap-2">
                  <MapPin className="mt-0.5 size-4 shrink-0 text-ink-400" aria-hidden="true" />
                  <span>{contact.address}</span>
                </li>
              )}
              {contact.phone && (
                <li className="flex items-start gap-2">
                  <Phone className="mt-0.5 size-4 shrink-0 text-ink-400" aria-hidden="true" />
                  <a href={telHref(contact.phone)} className="transition-colors hover:text-primary-700">
                    {contact.phone}
                  </a>
                </li>
              )}
              {contact.email && (
                <li className="flex items-start gap-2">
                  <Mail className="mt-0.5 size-4 shrink-0 text-ink-400" aria-hidden="true" />
                  <a href={`mailto:${contact.email}`} className="break-all transition-colors hover:text-primary-700">
                    {contact.email}
                  </a>
                </li>
              )}
            </ul>
            <ul className="mt-4 flex gap-3" aria-label={tr("সোশ্যাল মিডিয়া")}>
              {SOCIAL_LINKS.map((social) => (
                <li key={social.id}>
                  <a
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full border border-gray-200 px-3 py-1.5 text-sm font-medium text-ink-800 transition-colors hover:bg-primary-50 hover:text-primary-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
                  >
                    <FacebookIcon className="size-4" />
                    {social.label}
                    <span className="sr-only">  {tr("(নতুন ট্যাবে খুলবে)")}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-gray-100 pt-6 sm:flex-row">
          <p className="text-xs text-ink-600">{tr("© {0} Priyo Shop (প্রিয় শপ)", { 0: year })}</p>
          <ul lang={locale} className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
            {policyLinks.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="text-xs font-medium text-ink-600 transition-colors hover:text-primary-700">
                  {tr(link.label)}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </footer>
  );
}
