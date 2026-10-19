import type { Metadata } from "next";
import { Mail, MapPin, MessageCircle, Phone, type LucideIcon } from "lucide-react";
import Container from "@/components/ui/Container";
import PageHeader from "@/components/layout/PageHeader";
import { getSiteFooterContactInfo } from "@/lib/homepage/cmsSettings";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Contact Us | Priyo Shop",
  description: "Contact Priyo Shop about your order or any question about our shawls.",
  path: "/contact",
});

export default async function ContactPage() {
  const contact = await getSiteFooterContactInfo();

  interface Channel {
    icon: LucideIcon;
    title: string;
    line: string;
    href: string;
    linkLabel: string;
  }

  // Only channels that are actually configured are shown.
  const candidates: Array<Channel | null> = [
    contact.phone ? {
      icon: Phone,
      title: "Phone",
      line: contact.phone,
      href: `tel:${contact.phone.replace(/[^0-9+]/g, "")}`,
      linkLabel: "Call now",
    } : null,
    contact.email ? {
      icon: Mail,
      title: "Email",
      line: contact.email,
      href: `mailto:${contact.email}`,
      linkLabel: "Send email",
    } : null,
    contact.whatsapp ? {
      icon: MessageCircle,
      title: "WhatsApp",
      line: contact.whatsapp,
      href: `https://wa.me/${contact.whatsapp.replace(/[^0-9]/g, "")}`,
      linkLabel: "Chat on WhatsApp",
    } : null,
  ];
  const channels = candidates.filter((channel): channel is Channel => channel !== null);

  return (
    <div className="pb-16">
      <PageHeader
        title="Contact Us"
        description="Questions about an order or a product? Reach us through any of the channels below."
        breadcrumb={[{ label: "Home", href: "/" }, { label: "Contact Us" }]}
      />

      <Container className="mt-10 flex flex-col gap-8">
        {channels.length > 0 ? (
          <ul className="grid gap-4 sm:grid-cols-2">
            {channels.map((channel) => (
              <li key={channel.title} className="flex items-start gap-4 rounded-2xl border border-gray-100 bg-white p-5">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-700">
                  <channel.icon className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="font-semibold text-ink-900">{channel.title}</p>
                  <p className="text-sm text-ink-600">{channel.line}</p>
                  <a
                    href={channel.href}
                    target={channel.href.startsWith("http") ? "_blank" : undefined}
                    rel={channel.href.startsWith("http") ? "noopener noreferrer" : undefined}
                    className="mt-1 inline-block text-sm font-semibold text-primary-700 hover:underline"
                  >
                    {channel.linkLabel}
                  </a>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-ink-600">Contact details will be published here soon.</p>
        )}

        {contact.address && (
          <div className="flex items-start gap-3 rounded-2xl bg-gray-50 p-6">
            <MapPin className="mt-0.5 size-5 shrink-0 text-primary-700" aria-hidden="true" />
            <div>
              <p className="font-semibold text-ink-900">Address</p>
              <p className="text-sm text-ink-600">{contact.address}</p>
            </div>
          </div>
        )}
      </Container>
    </div>
  );
}
