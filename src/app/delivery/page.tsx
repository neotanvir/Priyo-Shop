import type { Metadata } from "next";
import Container from "@/components/ui/Container";
import PageHeader from "@/components/layout/PageHeader";
import { DEFAULT_DELIVERY_CONFIG } from "@/lib/delivery";
import { DELIVERY_CHARGES_SETTING_KEY, getDeliveryCharges } from "@/lib/delivery/settings";
import { PrismaSystemSettingRepository } from "@/lib/repositories/prisma";
import { formatTaka } from "@/lib/format";
import { buildMetadata } from "@/lib/seo";
import { getI18n } from "@/lib/i18n/server";

// Reads admin-managed delivery charges — rendered per request (no database needed at build time).
export const dynamic = "force-dynamic";

export const metadata: Metadata = buildMetadata({
  title: "ডেলিভারি তথ্য | Priyo Shop",
  description: "Priyo Shop-এর অর্ডারের ডেলিভারি চার্জ সম্পর্কে তথ্য।",
  path: "/delivery",
});

export default async function DeliveryPage() {
  const { tr, locale } = await getI18n();
  // Charges are shown only once the store owner has saved them in the admin
  // delivery settings, so this page can never disagree with — or invent —
  // what the shop actually charges. No delivery-time promise is made.
  const configured = await new PrismaSystemSettingRepository().findByKey(DELIVERY_CHARGES_SETTING_KEY);
  const charges = configured ? await getDeliveryCharges() : null;
  const rows = charges
    ? [
        { zone: DEFAULT_DELIVERY_CONFIG.insideDhaka.name, charge: charges.insideDhaka },
        { zone: DEFAULT_DELIVERY_CONFIG.dhakaPeripheral.name, charge: charges.dhakaPeripheral },
        { zone: DEFAULT_DELIVERY_CONFIG.outsideDhaka.name, charge: charges.outsideDhaka },
      ]
    : [];

  return (
    <div className="pb-16">
      <PageHeader
        title={tr("ডেলিভারি তথ্য")}
        description={tr("ডেলিভারি চার্জ ও অর্ডার সম্পর্কে প্রয়োজনীয় তথ্য।")}
        breadcrumb={[{ label: tr("হোম"), href: "/" }, { label: tr("ডেলিভারি তথ্য") }]}
      />

      <Container className="mt-10 flex max-w-3xl flex-col gap-6" >
        {rows.length > 0 ? (
          <div className="overflow-x-auto rounded-2xl border border-gray-100">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">{tr("এলাকাভেদে ডেলিভারি চার্জ")}</caption>
              <thead className="bg-gray-50 text-xs text-ink-600">
                <tr>
                  <th scope="col" className="px-4 py-3">
                    
                    {tr("এলাকা")}
                  </th>
                  <th scope="col" className="px-4 py-3">
                    
                    {tr("ডেলিভারি চার্জ")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {rows.map((row) => (
                  <tr key={row.zone}>
                    <th scope="row" className="px-4 py-3 font-medium text-ink-900">
                      {row.zone}
                    </th>
                    <td className="px-4 py-3 text-ink-800">{formatTaka(row.charge)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="rounded-2xl bg-gray-50 p-5 text-sm text-ink-600" lang={locale}>
            
            {tr("এলাকাভেদে ডেলিভারি চার্জের তালিকা শীঘ্রই এখানে প্রকাশ করা হবে।")}
          </p>
        )}
        <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-ink-600" lang={locale}>
          <li>{tr("আপনার ঠিকানার জন্য ডেলিভারি চার্জ চেকআউটে অর্ডার নিশ্চিত করার আগেই দেখানো হয়।")}</li>
          <li>{tr("চেকআউটে ক্যাশ অন ডেলিভারি বেছে নেওয়া যায়।")}</li>
        </ul>
      </Container>
    </div>
  );
}
