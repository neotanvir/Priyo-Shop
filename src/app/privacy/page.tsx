import type { Metadata } from "next";
import Container from "@/components/ui/Container";
import PageHeader from "@/components/layout/PageHeader";
import { buildMetadata } from "@/lib/seo";
import { getI18n } from "@/lib/i18n/server";

export const metadata: Metadata = buildMetadata({
  title: "গোপনীয়তা নীতি | প্রিয় শপ (Priyo Shop)",
  description: "Priyo Shop কোন তথ্য সংগ্রহ করে, কেন করে এবং কীভাবে ব্যবহার করে।",
  path: "/privacy",
});

const sections = [
  {
    heading: "আমরা কোন তথ্য সংগ্রহ করি",
    body: "অর্ডার করলে বা অ্যাকাউন্ট খুললে আমরা আপনার নাম, ফোন নম্বর, ডেলিভারির ঠিকানা এবং ঐচ্ছিকভাবে ইমেইল ঠিকানা সংগ্রহ করি। এছাড়া অর্ডারের ইতিহাস এবং ওয়েবসাইট চালানোর জন্য প্রয়োজনীয় প্রাথমিক প্রযুক্তিগত তথ্য রাখা হয়।",
  },
  {
    heading: "তথ্য কীভাবে ব্যবহার করি",
    body: "অর্ডার প্রক্রিয়া ও ডেলিভারি, অর্ডার সম্পর্কে যোগাযোগ, আপনার অ্যাকাউন্ট পরিচালনা এবং প্রশ্নের উত্তর দিতে আমরা এই তথ্য ব্যবহার করি।",
  },
  {
    heading: "তথ্য শেয়ার",
    body: "আপনার অর্ডার পৌঁছে দেওয়ার জন্য কুরিয়ারকে আপনার নাম, ফোন নম্বর ও ঠিকানা জানানো হয়। আমরা আপনার ব্যক্তিগত তথ্য বিক্রি করি না।",
  },
  {
    heading: "কুকি ও স্থানীয় সংরক্ষণ",
    body: "সাইন-ইন সেশনের জন্য কুকি এবং আপনার কার্টের পণ্য মনে রাখতে ব্রাউজারের স্থানীয় সংরক্ষণ ব্যবহার করা হয়।",
  },
  {
    heading: "আপনার সিদ্ধান্ত",
    body: "অ্যাকাউন্টের তথ্য সংশোধন বা মুছে ফেলতে চাইলে যোগাযোগ পাতার মাধ্যমে আমাদের জানান।",
  },
  {
    heading: "নীতি পরিবর্তন",
    body: "আমরা সময়ে সময়ে এই নীতি হালনাগাদ করতে পারি। সর্বশেষ সংস্করণ সবসময় এই পাতায় প্রকাশ করা হয়।",
  },
];

export default async function PrivacyPage() {
  const { tr, locale } = await getI18n();
  return (
    <div className="pb-16" lang={locale}>
      <PageHeader title={tr("গোপনীয়তা নীতি")} breadcrumb={[{ label: tr("হোম"), href: "/" }, { label: tr("গোপনীয়তা নীতি") }]} />

      <Container className="mt-10">
        <div className="flex max-w-3xl flex-col gap-8">
          {sections.map((section) => (
            <section key={section.heading}>
              <h2 className="text-lg font-bold text-ink-900">{tr(section.heading)}</h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-600">{tr(section.body)}</p>
            </section>
          ))}
        </div>
      </Container>
    </div>
  );
}
