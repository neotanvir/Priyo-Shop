import { Search } from "lucide-react";
import { useLocale } from "@/components/i18n/LocaleProvider";

interface SearchBarProps {
  className?: string;
}

/**
 * Site-header search. A plain GET form that navigates to the server-rendered
 * `/search` results page — no client JavaScript, no catalogue preloaded into
 * the browser.
 */
export default function SearchBar({ className = "" }: SearchBarProps) {
  const { tr } = useLocale();
  return (
    <form action="/search" method="get" role="search" className={`relative ${className}`}>
      <label htmlFor="site-search" className="sr-only">
        
        {tr("শাল খুঁজুন")}
      </label>
      <input
        id="site-search"
        name="q"
        type="search"
        maxLength={60}
        placeholder={tr("শাল খুঁজুন")}
        autoComplete="off"
        className="h-11 w-full rounded-full border border-gray-200 bg-gray-50 pl-4 pr-12 text-sm text-ink-900 placeholder:text-ink-600 focus-visible:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
      />
      <button
        type="submit"
        aria-label={tr("খুঁজুন")}
        className="absolute right-1 top-1 flex size-9 items-center justify-center rounded-full bg-primary-600 text-on-primary transition-colors hover:bg-primary-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
      >
        <Search className="size-4" aria-hidden="true" />
      </button>
    </form>
  );
}
