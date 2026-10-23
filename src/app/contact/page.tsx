import type { Metadata } from "next";
import { Mail, MapPin, MessageCircle, Phone, type LucideIcon } from "lucide-react";
import Container from "@/components/ui/Container";
import PageHeader from "@/components/layout/PageHeader";
import FacebookIcon from "@/components/ui/FacebookIcon";
import { getSiteFooterContactInfo } from "@/lib/homepage/cmsSettings";
import { buildMetadata } from "@/lib/seo";
import { FACEBOOK_PAGE_URL } from "@/lib/storefront/social";
import { getI18n } from "@/lib/i18n/server";

export const metadata: Metadata = buildMetadata({
  title: "যোগাযোগ | প্রিয় শপ (Priyo Shop)",
  description: "অর্ডার বা পণ্য নিয়ে প্রশ্ন থাকলে Priyo Shop-এর সাথে যোগাযোগ করুন।",
  path: "/contact",
});

interface Channel {
  icon: LucideIcon;
  title: string;
  line: string;
  href: string;
  linkLabel: string;
}

export default async function ContactPage() {
  const { tr, locale } = await getI18n();
  // Phone, email, WhatsApp and address come from Admin → Settings → Contact
  // (with the owner-provided values as defaults); only configured channels show.
  const contact = await getSiteFooterContactInfo();

  const candidates: Array<Channel | null> = [
    contact.phone
      ? {
          icon: Phone,
          title: tr("ফোন"),
          line: contact.phone,
          href: `tel:${contact.phone.replace(/[^0-9+]/g, "")}`,
          linkLabel: tr("কল করুন"),
        }
      : null,
    contact.email
      ? {
          icon: Mail,
          title: tr("ইমেইল"),
          line: contact.email,
          href: `mailto:${contact.email}`,
          linkLabel: tr("ইমেইল পাঠান"),
        }
      : null,
    contact.whatsapp
      ? {
          icon: MessageCircle,
          title: tr("হোয়াটসঅ্যাপ"),
          line: contact.whatsapp,
          href: `https://wa.me/${contact.whatsapp.replace(/[^0-9]/g, "")}`,
          linkLabel: tr("হোয়াটসঅ্যাপে মেসেজ করুন"),
        }
      : null,
  ];
  const channels = candidates.filter((channel): channel is Channel => channel !== null);

  return (
    <div className="pb-16" lang={locale}>
      <PageHeader
        title={tr("যোগাযোগ")}
        description={tr("অর্ডার বা পণ্য নিয়ে যেকোনো প্রশ্নে নিচের মাধ্যমে আমাদের সাথে যোগাযোগ করুন।")}
        breadcrumb={[{ label: tr("হোম"), href: "/" }, { label: tr("যোগাযোগ") }]}
      />

      <Container className="mt-10 flex flex-col gap-8">
        <ul className="grid gap-4 sm:grid-cols-2">
          {channels.map((channel) => (
            <li key={channel.title} className="flex items-start gap-4 rounded-2xl border border-gray-100 bg-white p-5">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-700">
                <channel.icon className="size-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="font-semibold text-ink-900">{channel.title}</p>
                <p className="break-all text-sm text-ink-600">{channel.line}</p>
                <a
                  href={channel.href}
                  target={channel.href.startsWith("http") ? "_blank" : undefined}
                  rel={channel.href.startsWith("http") ? "noopener noreferrer" : undefined}
                  className="mt-1 inline-block text-sm font-semibold text-primary-700 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
                >
                  {channel.linkLabel}
                </a>
              </div>
            </li>
          ))}
          <li className="flex items-start gap-4 rounded-2xl border border-gray-100 bg-white p-5">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-700">
              <FacebookIcon className="size-5" />
            </span>
            <div>
              <p className="font-semibold text-ink-900">{tr("ফেসবুক")}</p>
              <p className="text-sm text-ink-600">{tr("Priyo Shop-এর অফিসিয়াল ফেসবুক পেজ")}</p>
              <a
                href={FACEBOOK_PAGE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 inline-block text-sm font-semibold text-primary-700 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
              >
                
                {tr("ফেসবুক পেজে যান")}
                <span className="sr-only">  {tr("(নতুন ট্যাবে খুলবে)")}</span>
              </a>
            </div>
          </li>
        </ul>

        {contact.address && (
          <div className="flex items-start gap-3 rounded-2xl bg-white p-6">
            <MapPin className="mt-0.5 size-5 shrink-0 text-primary-700" aria-hidden="true" />
            <div>
              <p className="font-semibold text-ink-900">{tr("ঠিকানা")}</p>
              <p className="text-sm text-ink-600">{contact.address}</p>
            </div>
          </div>
        )}
      </Container>
    </div>
  );
}
