import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, HelpCircle, Sparkles, Tag } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { ensureCatalogSeeded } from "@/lib/catalog-sync";
import { ensurePartnerDealsSeeded } from "@/lib/partner-deals-seed";
import { BUDGET_PAGES, BudgetSeoConfig, getSiteUrl } from "@/lib/seo-data";
import { ProductCard } from "@/components/ProductCard";
import { PartnerDealsShowcase } from "@/components/PartnerDealsShowcase";
import { LeadCaptureBanner } from "@/components/LeadCaptureBanner";

async function BudgetContent({ config }: { config: BudgetSeoConfig }) {
  await Promise.all([ensureCatalogSeeded(), ensurePartnerDealsSeeded()]);

  const [products, deals] = await Promise.all([
    prisma.product.findMany({
      where: {
        active: true,
        OR: [
          { basePriceInr: { lte: config.maxPriceInr } },
          { variants: { some: { priceInr: { lte: config.maxPriceInr }, inStock: true } } },
        ],
      },
      include: { variants: { orderBy: { priceInr: "asc" } } },
      orderBy: [{ featured: "desc" }, { basePriceInr: "asc" }],
    }),
    prisma.partnerDeal.findMany({
      where: {
        active: true,
        offerPriceInr: { gt: 0, lte: config.maxPriceInr },
      },
      select: {
        id: true,
        slug: true,
        title: true,
        subtitle: true,
        merchant: true,
        category: true,
        imageUrl: true,
        offerPriceInr: true,
        mrpInr: true,
        badgeText: true,
        clicks: true,
        featured: true,
      },
      orderBy: [{ featured: "desc" }, { offerPriceInr: "asc" }],
    }),
  ]);

  const siteUrl = getSiteUrl();
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${siteUrl}/` },
      { "@type": "ListItem", position: 2, name: config.title, item: `${siteUrl}/${config.slug}` },
    ],
  };

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: config.faqs.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: { "@type": "Answer", text: f.answer },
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
        <span className="font-semibold text-[#1C1917]">{config.title}</span>
      </nav>

      <header className="rounded-3xl border border-[#E7E0D6] bg-gradient-to-br from-[#FAF7F2] to-[#F1E6D6] p-8 sm:p-10 space-y-4">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#9A3412] border border-[#E2D8CA]">
          <Tag className="h-3.5 w-3.5" /> Auto-Curated Budget Guide
        </span>
        <h1 className="font-serif text-3xl sm:text-5xl font-bold text-[#1C1917] max-w-3xl leading-tight">
          {config.headline}
        </h1>
        <p className="max-w-2xl text-sm sm:text-base text-[#57534E] leading-relaxed">
          {config.subheadline}
        </p>

        <div className="flex flex-wrap gap-2 pt-2">
          {Object.values(BUDGET_PAGES).map((b) => {
            const active = b.slug === config.slug;
            return (
              <Link
                key={b.slug}
                href={`/${b.slug}`}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-[#1C1917] text-white"
                    : "border border-[#D6CFC4] bg-white text-[#44403C] hover:border-[#C2410C]"
                }`}
              >
                {b.title}
              </Link>
            );
          })}
          <Link
            href="/deals"
            className="rounded-full border border-[#D6CFC4] bg-white px-4 py-2 text-xs font-semibold text-[#C2410C] hover:border-[#C2410C]"
          >
            All Store Deals →
          </Link>
        </div>
      </header>

      {products.length > 0 && (
        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-2xl font-bold text-[#1C1917] flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-[#C2410C]" />
              Customizable 300 DPI Gifts Under ₹{config.maxPriceInr} ({products.length})
            </h2>
            <Link
              href="/catalog"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#C2410C] hover:underline"
            >
              Full Catalog <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {deals.length > 0 && (
        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-2xl font-bold text-[#1C1917]">
              Verified Partner Store Deals Under ₹{config.maxPriceInr} ({deals.length})
            </h2>
            <Link
              href="/deals"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#C2410C] hover:underline"
            >
              Explore All Deals <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <PartnerDealsShowcase deals={deals} showFilters={false} />
        </section>
      )}

      <LeadCaptureBanner sourcePage={`/${config.slug}`} />

      <section className="rounded-3xl border border-[#E7E0D6] bg-white p-8 space-y-5">
        <h2 className="font-serif text-2xl font-bold text-[#1C1917] flex items-center gap-2">
          <HelpCircle className="h-5 w-5 text-[#C2410C]" />
          Frequently Asked Questions
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          {config.faqs.map((faq) => (
            <div key={faq.question} className="rounded-2xl bg-[#FAF7F2] p-5 border border-[#EFE9DF]">
              <h3 className="font-semibold text-sm text-[#1C1917]">{faq.question}</h3>
              <p className="mt-2 text-xs leading-relaxed text-[#57534E]">{faq.answer}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export function BudgetPageView({ slug }: { slug: keyof typeof BUDGET_PAGES }) {
  const config = BUDGET_PAGES[slug];
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-20 text-center text-sm text-[#78716C]">
          Loading gifts under ₹{config.maxPriceInr}...
        </div>
      }
    >
      <BudgetContent config={config} />
    </Suspense>
  );
}
