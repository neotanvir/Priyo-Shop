import { getI18n } from "@/lib/i18n/server";
interface ProductDescriptionProps {
  description: string;
}

export default async function ProductDescription({ description }: ProductDescriptionProps) {
  const { tr } = await getI18n();
  return (
    <section aria-labelledby="description-heading" className="flex flex-col gap-3">
      <h2 id="description-heading" className="text-lg font-bold text-ink-900">
        
        {tr("বিবরণ")}
      </h2>
      <p className="text-sm leading-relaxed text-ink-600">{description}</p>
    </section>
  );
}
