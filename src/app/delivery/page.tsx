import type { Metadata } from "next";
import Container from "@/components/ui/Container";
import PageHeader from "@/components/layout/PageHeader";
import { DEFAULT_DELIVERY_CONFIG } from "@/lib/delivery";
import { getDeliveryCharges } from "@/lib/delivery/settings";
import { formatTaka } from "@/lib/format";
import { buildMetadata } from "@/lib/seo";

// Reads admin-managed delivery charges — rendered per request (no database needed at build time).
export const dynamic = "force-dynamic";

export const metadata: Metadata = buildMetadata({
  title: "Delivery Information | Priyo Shop",
  description: "Delivery charges and estimated delivery times for Priyo Shop orders.",
  path: "/delivery",
});

export default async function DeliveryPage() {
  // Charges come from the admin-managed delivery settings, so this page never
  // disagrees with what checkout actually charges.
  const charges = await getDeliveryCharges();
  const rows = [
    { zone: DEFAULT_DELIVERY_CONFIG.insideDhaka.name, charge: charges.insideDhaka, eta: DEFAULT_DELIVERY_CONFIG.insideDhaka.eta },
    {
      zone: DEFAULT_DELIVERY_CONFIG.dhakaPeripheral.name,
      charge: charges.dhakaPeripheral,
      eta: DEFAULT_DELIVERY_CONFIG.dhakaPeripheral.eta,
    },
    { zone: DEFAULT_DELIVERY_CONFIG.outsideDhaka.name, charge: charges.outsideDhaka, eta: DEFAULT_DELIVERY_CONFIG.outsideDhaka.eta },
  ];

  return (
    <div className="pb-16">
      <PageHeader
        title="Delivery Information"
        description="What delivery costs and how long it usually takes."
        breadcrumb={[{ label: "Home", href: "/" }, { label: "Delivery Information" }]}
      />

      <Container className="mt-10 flex max-w-3xl flex-col gap-6">
        <div className="overflow-x-auto rounded-2xl border border-gray-100">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Delivery charge and estimated time by area</caption>
            <thead className="bg-gray-50 text-xs uppercase tracking-wide text-ink-600">
              <tr>
                <th scope="col" className="px-4 py-3">
                  Area
                </th>
                <th scope="col" className="px-4 py-3">
                  Delivery charge
                </th>
                <th scope="col" className="px-4 py-3">
                  Estimated time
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
                  <td className="px-4 py-3 text-ink-600">{row.eta}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-ink-600">
          <li>The delivery charge for your address is shown at checkout before you confirm your order.</li>
          <li>Estimated times are a guide and may vary by area and courier.</li>
          <li>You can pay with cash on delivery when your order arrives.</li>
        </ul>
      </Container>
    </div>
  );
}
