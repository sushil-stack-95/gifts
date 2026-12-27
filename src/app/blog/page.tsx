import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import { GIFT_GUIDES } from "@/lib/seo-data";

export const metadata: Metadata = {
  title: "Gifting Journal & Customization Guides | Vibears Gifts",
  description:
    "Read guides on personalized birthday gifts, corporate welcome kits, 300 DPI sublimation vs DTG cotton printing, and laser-engraved keepsakes in India.",
  alternates: { canonical: "/blog" },
  openGraph: {
    title: "Gifting Journal & Customization Guides | Vibears Gifts",
    description:
      "Read guides on personalized birthday gifts, corporate welcome kits, and 300 DPI printing in India.",
    url: "/blog",
    type: "website",
  },
};

export default function BlogIndexPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 space-y-10">
      <nav aria-label="Breadcrumb" className="text-xs text-[#78716C] flex items-center gap-2">
        <Link href="/" className="hover:text-[#C2410C]">
          Home
        </Link>
        <span>/</span>
        <span className="font-semibold text-[#1C1917]">Gift Guides</span>
      </nav>

      <header className="space-y-3 max-w-2xl">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F5EFE6] px-3 py-1 text-xs font-semibold text-[#9A3412]">
          <BookOpen className="h-3.5 w-3.5" />
          Vibears Gifts Journal
        </span>
        <h1 className="font-serif text-4xl font-bold text-[#1C1917]">
          Personalized Gifting Guides & Print Tips
        </h1>
        <p className="text-sm leading-relaxed text-[#57534E]">
          Practical playbooks for choosing custom finishes, preparing crisp 300 DPI photos, and
          planning memorable birthday, couple, festive, and corporate gifts.
        </p>
      </header>

      <div className="grid gap-6 md:grid-cols-2">
        {GIFT_GUIDES.map((guide) => (
          <article
            key={guide.slug}
            className="rounded-3xl border border-[#E7E0D6] bg-white p-7 flex flex-col justify-between space-y-4 hover:shadow-md transition-shadow"
          >
            <div>
              <div className="flex items-center justify-between text-xs text-[#78716C]">
                <span className="rounded-full bg-[#FAF7F2] border border-[#E7E0D6] px-3 py-0.5 font-semibold text-[#C2410C]">
                  {guide.categoryLabel}
                </span>
                <span>{guide.readTime}</span>
              </div>
              <h2 className="mt-4 font-serif text-2xl font-bold text-[#1C1917] leading-snug">
                <Link href={`/blog/${guide.slug}`} className="hover:text-[#C2410C]">
                  {guide.title}
                </Link>
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#57534E]">{guide.excerpt}</p>
            </div>

            <Link
              href={`/blog/${guide.slug}`}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C2410C] hover:underline"
            >
              Read full guide
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </article>
        ))}
      </div>
    </div>
  );
}
