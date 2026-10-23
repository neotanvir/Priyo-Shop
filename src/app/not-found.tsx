import Link from "next/link";
import { ArrowLeft, Home, Search } from "lucide-react";
import Container from "@/components/ui/Container";
import { getI18n } from "@/lib/i18n/server";

export default async function NotFound() {
  const { tr, locale } = await getI18n();
  return (
    <div className="flex min-h-[65vh] items-center justify-center py-16">
      <Container className="max-w-md text-center">
        <div className="mx-auto flex size-20 items-center justify-center rounded-3xl bg-primary-50 text-primary-600 shadow-sm">
          <Search className="size-10" aria-hidden="true" />
        </div>
        <h1 lang={locale} className="mt-6 text-3xl font-extrabold tracking-tight text-ink-900 sm:text-4xl">
          {tr("পাতাটি খুঁজে পাওয়া যায়নি")}
        </h1>
        <p lang={locale} className="mt-3 text-sm text-ink-500">
          {tr("যে পাতা বা পণ্যটি খুঁজছেন সেটি সরানো হয়েছে, নাম বদলানো হয়েছে বা সাময়িকভাবে পাওয়া যাচ্ছে না।")}
        </p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link
            href="/"
            lang={locale}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-primary-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-primary-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
          >
            <Home className="size-4" aria-hidden="true" />
            {tr("হোমে ফিরে যান")}
          </Link>
          <Link
            href="/products"
            lang={locale}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-gray-200 bg-white px-6 text-sm font-semibold text-ink-800 transition-colors hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            {tr("সব শাল দেখুন")}
          </Link>
        </div>
      </Container>
    </div>
  );
}
