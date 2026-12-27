import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowRight, HelpCircle } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { ensureCatalogSeeded } from "@/lib/catalog-sync";
import { OCCASION_PAGES, getSiteUrl } from "@/lib/seo-data";
import { ProductCard } from "@/components/ProductCard";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const { category } = await params;
  const config = OCCASION_PAGES[category.toLowerCase()];
  if (!config) {
    return { title: "Occasion Not Found | Vibears Gifts" };
  }

  return {
    title: config.metaTitle,
    description: config.metaDescription,
    keywords: config.keywords,
    alternates: { canonical: `/occasions/${config.slug}` },
    openGraph: {
      title: config.metaTitle,
      description: config.metaDescription,
      url: `/occasions/${config.slug}`,
      type: "website",
    },
  };
}

async function OccasionContent({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params;
  const config = OCCASION_PAGES[category.toLowerCase()];
  if (!config) {
    notFound();
  }

  await ensureCatalogSeeded();
  const products = await prisma.product.findMany({
    where: { active: true, category: config.category },
    include: { variants: { orderBy: { priceInr: "asc" } } },
    orderBy: [{ featured: "desc" }, { createdAt: "asc" }],
  });

  const siteUrl = getSiteUrl();
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${siteUrl}/` },
      { "@type": "ListItem", position: 2, name: "Catalog", item: `${siteUrl}/catalog` },
      {
        "@type": "ListItem",
        position: 3,
        name: config.title,
        item: `${siteUrl}/occasions/${config.slug}`,
      },
    ],
  };

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: config.faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify([breadcrumbSchema, faqSchema]) }}
      />

      <nav aria-label="Breadcrumb" className="text-xs text-[#78716C] flex items-center gap-2">
        <Link href="/" className="hover:text-[#C2410C]">
          Home
        </Link>
        <span>/</span>
        <Link href="/catalog" className="hover:text-[#C2410C]">
          Catalog
        </Link>
        <span>/</span>
        <span className="font-semibold text-[#1C1917]">{config.title}</span>
      </nav>

      <header className="rounded-3xl border border-[#E7E0D6] bg-gradient-to-br from-[#FAF7F2] to-[#F1E6D6] p-8 sm:p-10 space-y-4">
        <span className="inline-block rounded-full bg-white px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#9A3412] border border-[#E2D8CA]">
          {config.heroEyebrow}
        </span>
        <h1 className="font-serif text-4xl font-bold text-[#1C1917] max-w-3xl">
          {config.heroHeadline}
        </h1>
        <p className="max-w-2xl text-base leading-relaxed text-[#57534E]">
          {config.heroSubheading}
        </p>
        <div className="flex flex-wrap gap-2 pt-2">
          {Object.values(OCCASION_PAGES).map((occ) => (
            <Link
              key={occ.slug}
              href={`/occasions/${occ.slug}`}
              className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                occ.slug === config.slug
                  ? "bg-[#1C1917] text-white"
                  : "border border-[#D6CFC4] bg-white text-[#44403C] hover:border-[#C2410C]"
              }`}
            >
              {occ.title}
            </Link>
          ))}
        </div>
      </header>

      <section aria-label={`${config.title} products`} className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-2xl font-bold text-[#1C1917]">
            {config.title} ({products.length})
          </h2>
          <Link
            href="/catalog"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#C2410C] hover:underline"
          >
            View all gifts
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      <section className="rounded-3xl border border-[#E7E0D6] bg-white p-8 space-y-6">
        <h2 className="font-serif text-2xl font-bold text-[#1C1917] flex items-center gap-2">
          <HelpCircle className="h-5 w-5 text-[#C2410C]" />
          Frequently Asked Questions — {config.title}
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          {config.faqs.map((faq) => (
            <div key={faq.question} className="rounded-2xl bg-[#FAF7F2] border border-[#EFE9DF] p-5">
              <h3 className="font-serif text-base font-bold text-[#1C1917]">{faq.question}</h3>
              <p className="mt-2 text-xs leading-relaxed text-[#57534E]">{faq.answer}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export default function OccasionPage({ params }: { params: Promise<{ category: string }> }) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-20 text-center text-sm text-[#78716C]">
          Loading occasion collection...
        </div>
      }
    >
      <OccasionContent params={params} />
    </Suspense>
  );
}
