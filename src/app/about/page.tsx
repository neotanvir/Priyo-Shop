import type { Metadata } from "next";
import Container from "@/components/ui/Container";
import PageHeader from "@/components/layout/PageHeader";
import Button from "@/components/ui/Button";
import { buildMetadata } from "@/lib/seo";
import { getI18n } from "@/lib/i18n/server";

export const metadata: Metadata = buildMetadata({
  title: "আমাদের সম্পর্কে | প্রিয় শপ (Priyo Shop)",
  description: "প্রিয় শপ (Priyo Shop) বাংলাদেশের একটি অনলাইন দোকান, যেখানে মহিলা ও পুরুষের জন্য সাশ্রয়ী দামের শাল পাওয়া যায়।",
  path: "/about",
});

export default async function AboutPage() {
  const { tr, locale } = await getI18n();
  return (
    <div className="pb-16" lang={locale}>
      <PageHeader
        title={tr("আমাদের সম্পর্কে")}
        description={tr("প্রিয় শপ (Priyo Shop)—সাশ্রয়ী দামের শালের অনলাইন দোকান।")}
        breadcrumb={[{ label: tr("হোম"), href: "/" }, { label: tr("আমাদের সম্পর্কে") }]}
      />

      <Container className="mt-10">
        <div className="flex max-w-3xl flex-col gap-4 text-sm leading-relaxed text-ink-600">
          <p>
            
            {tr("প্রিয় শপ মহিলা ও পুরুষের জন্য সাশ্রয়ী দামের শাল বিক্রি করে। ৫০০ টাকার নিচের শালের জন্য আলাদা একটি সংগ্রহ আছে। অতিথি হিসেবে অর্ডার করা যায়, চাইলে অ্যাকাউন্ট খুলে অর্ডার ট্র্যাক করা যায়, আর চেকআউটে ক্যাশ অন ডেলিভারি বেছে নেওয়া যায়।")}
          </p>
          <p>
            
            {tr("আমাদের শাল দুটি ক্যাটাগরিতে সাজানো: কাশ্মিরি শাল এবং উল ও শীতের শাল। প্রতিটি পণ্যের পাতায় দাম, বিকল্প ও স্টকের তথ্য দেখে সিদ্ধান্ত নিতে পারবেন।")}
          </p>
          <div className="pt-2">
            <Button href="/products">{tr("সব শাল দেখুন")}</Button>
          </div>
        </div>
      </Container>
    </div>
  );
}
