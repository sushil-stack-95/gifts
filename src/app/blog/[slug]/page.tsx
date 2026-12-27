import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { GIFT_GUIDES, getSiteUrl } from "@/lib/seo-data";

export async function generateStaticParams() {
  return GIFT_GUIDES.map((guide) => ({ slug: guide.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = GIFT_GUIDES.find((g) => g.slug === slug);
  if (!article) {
    return { title: "Guide Not Found | Vibears Gifts" };
  }

  return {
    title: `${article.title} | Vibears Gifts`,
    description: article.metaDescription,
    alternates: { canonical: `/blog/${article.slug}` },
    openGraph: {
      title: article.title,
      description: article.metaDescription,
      url: `/blog/${article.slug}`,
      type: "article",
    },
  };
}

export default async function BlogArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = GIFT_GUIDES.find((g) => g.slug === slug);
  if (!article) {
    notFound();
  }

  const siteUrl = getSiteUrl();
  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: article.metaDescription,
    datePublished: article.publishedAt,
    author: {
      "@type": "Organization",
      name: "Vibears Gifts",
    },
    publisher: {
      "@type": "Organization",
      name: "Vibears Gifts",
      url: siteUrl,
    },
    mainEntityOfPage: `${siteUrl}/blog/${article.slug}`,
  };

  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }}
      />

      <nav aria-label="Breadcrumb" className="text-xs text-[#78716C] flex items-center gap-2">
        <Link href="/" className="hover:text-[#C2410C]">
          Home
        </Link>
        <span>/</span>
        <Link href="/blog" className="hover:text-[#C2410C]">
          Gift Guides
        </Link>
        <span>/</span>
        <span className="font-semibold text-[#1C1917] line-clamp-1">{article.categoryLabel}</span>
      </nav>

      <header className="space-y-3">
        <div className="flex items-center gap-3 text-xs text-[#78716C]">
          <span className="rounded-full bg-[#F5EFE6] px-3 py-1 font-semibold text-[#9A3412]">
            {article.categoryLabel}
          </span>
          <span>{article.readTime}</span>
          <span>Published {article.publishedAt}</span>
        </div>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#1C1917] leading-tight">
          {article.title}
        </h1>
        <p className="text-base leading-relaxed text-[#57534E]">{article.excerpt}</p>
      </header>

      <div className="rounded-3xl border border-[#E7E0D6] bg-white p-8 space-y-6">
        {article.sections.map((section) => (
          <section key={section.heading} className="space-y-2">
            <h2 className="font-serif text-xl font-bold text-[#1C1917]">{section.heading}</h2>
            <p className="text-sm leading-relaxed text-[#44403C]">{section.body}</p>
          </section>
        ))}

        <div className="border-t border-[#F2ECE3] pt-6 flex flex-wrap items-center justify-between gap-4">
          <Link href="/blog" className="text-xs font-semibold text-[#78716C] hover:text-[#1C1917]">
            ← All Gift Guides
          </Link>
          <Link
            href={article.ctaSlug}
            className="inline-flex items-center gap-2 rounded-full bg-[#C2410C] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#9A3412]"
          >
            {article.ctaLabel}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
