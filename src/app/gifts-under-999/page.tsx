import type { Metadata } from "next";
import { BUDGET_PAGES } from "@/lib/seo-data";
import { BudgetPageView } from "@/components/BudgetPageView";

const cfg = BUDGET_PAGES["gifts-under-999"];

export const metadata: Metadata = {
  title: cfg.metaTitle,
  description: cfg.metaDescription,
  keywords: cfg.keywords,
  alternates: { canonical: `/${cfg.slug}` },
};

export default function GiftsUnder999Page() {
  return <BudgetPageView slug="gifts-under-999" />;
}
