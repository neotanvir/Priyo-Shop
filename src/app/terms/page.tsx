import type { Metadata } from "next";
import Container from "@/components/ui/Container";
import PageHeader from "@/components/layout/PageHeader";
import { buildMetadata } from "@/lib/seo";
import { getI18n } from "@/lib/i18n/server";

export const metadata: Metadata = buildMetadata({
  title: "শর্তাবলি | প্রিয় শপ (Priyo Shop)",
  description: "Priyo Shop ওয়েবসাইট ব্যবহার ও অর্ডার করার শর্তাবলি।",
  path: "/terms",
});

const sections = [
  {
    heading: "১. শর্তাবলি গ্রহণ",
    body: "Priyo Shop ওয়েবসাইট ব্যবহার করলে বা অর্ডার করলে আপনি এই শর্তাবলি মেনে নিচ্ছেন। শর্তগুলোর সাথে একমত না হলে অনুগ্রহ করে ওয়েবসাইট ব্যবহার করবেন না।",
  },
  {
    heading: "২. পণ্য ও দাম",
    body: "সব দাম বাংলাদেশি টাকায় (BDT) দেখানো হয়। পণ্যের তথ্য, দাম ও স্টক পরিবর্তন হতে পারে; অর্ডার করার সময় যে দাম দেখানো হয়, সেই অর্ডারের জন্য সেটিই প্রযোজ্য।",
  },
  {
    heading: "৩. অর্ডার ও পেমেন্ট",
    body: "চেকআউট সম্পন্ন হলে অর্ডার গৃহীত হয়। পেমেন্টের বিকল্প চেকআউটে দেখানো হয়; ক্যাশ অন ডেলিভারি মানে অর্ডার হাতে পেয়ে টাকা পরিশোধ। অর্ডার নিশ্চিত করতে আমরা আপনার সাথে যোগাযোগ করতে পারি এবং যে অর্ডার পূরণ করা সম্ভব নয় তা বাতিল করতে পারি।",
  },
  {
    heading: "৪. ডেলিভারি",
    body: "ডেলিভারি চার্জ সম্পর্কে ‘ডেলিভারি তথ্য’ পাতায় দেখুন। আপনার ঠিকানার চার্জ চেকআউটে অর্ডার নিশ্চিত করার আগেই দেখানো হয়।",
  },
  {
    heading: "৫. রিটার্ন",
    body: "অর্ডারে সমস্যা হলে কীভাবে যোগাযোগ করবেন তা ‘রিটার্ন ও রিফান্ড’ পাতায় দেখুন।",
  },
  {
    heading: "৬. আপনার অ্যাকাউন্ট",
    body: "আপনার দেওয়া তথ্য সঠিক রাখা এবং পাসওয়ার্ড গোপন রাখার দায়িত্ব আপনার। আপনার অ্যাকাউন্টে যা ঘটে তার দায়ও আপনার।",
  },
  {
    heading: "৭. শর্ত পরিবর্তন",
    body: "আমরা সময়ে সময়ে এই শর্তাবলি হালনাগাদ করতে পারি। পরিবর্তনের পরও ওয়েবসাইট ব্যবহার করলে হালনাগাদ শর্ত মেনে নেওয়া হয়েছে বলে ধরা হবে।",
  },
];

export default async function TermsPage() {
  const { tr, locale } = await getI18n();
  return (
    <div className="pb-16" lang={locale}>
      <PageHeader title={tr("শর্তাবলি")} breadcrumb={[{ label: tr("হোম"), href: "/" }, { label: tr("শর্তাবলি") }]} />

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
