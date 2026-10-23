import type { Metadata } from "next";
import Link from "next/link";
import Container from "@/components/ui/Container";
import PageHeader from "@/components/layout/PageHeader";
import { buildMetadata } from "@/lib/seo";
import { getI18n } from "@/lib/i18n/server";

export const metadata: Metadata = buildMetadata({
  title: "রিটার্ন ও রিফান্ড | প্রিয় শপ (Priyo Shop)",
  description: "অর্ডারে সমস্যা হলে Priyo Shop-এর সাথে কীভাবে যোগাযোগ করবেন।",
  path: "/returns",
});

export default async function ReturnsPage() {
  const { tr, locale } = await getI18n();
  return (
    <div className="pb-16" lang={locale}>
      <PageHeader
        title={tr("রিটার্ন ও রিফান্ড")}
        description={tr("অর্ডারে সমস্যা হলে কী করবেন।")}
        breadcrumb={[{ label: tr("হোম"), href: "/" }, { label: tr("রিটার্ন ও রিফান্ড") }]}
      />

      <Container className="mt-10 flex max-w-3xl flex-col gap-4 text-sm leading-relaxed text-ink-600">
        <p>
           {tr("অর্ডার করা পণ্য ক্ষতিগ্রস্ত, ত্রুটিপূর্ণ বা অর্ডারের সাথে না মিললে ডেলিভারির পর যত দ্রুত সম্ভব অর্ডার নম্বর ও সমস্যার সংক্ষিপ্ত বিবরণসহ আমাদের")}  <Link href="/contact" className="font-semibold text-primary-700 hover:underline">
            
            {tr("সাথে যোগাযোগ করুন")}
          </Link>
          ।
        </p>
        <p>{tr("আমরা প্রতিটি অনুরোধ আলাদাভাবে দেখে ফলাফল ও পরবর্তী করণীয় জানিয়ে দেব।")}</p>
      </Container>
    </div>
  );
}
