import type { Metadata } from "next";
import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import { ensureCatalogSeeded } from "@/lib/catalog-sync";
import { HomeCatalog } from "@/components/HomeCatalog";

export const metadata: Metadata = {
  title: "Vibears Gifts — Custom Gifts & 300 DPI Personalized Gifting India",
  description:
    "Create personalized 11oz sublimation mugs, 100% cotton DTG tees and hoodies, and laser-engraved plaques with live canvas preview and pan-India courier tracking.",
  alternates: { canonical: "/" },
};

async function CatalogLoader() {
  await ensureCatalogSeeded();
  const products = await prisma.product.findMany({
    where: { active: true },
    include: {
      variants: {
        orderBy: { priceInr: "asc" },
      },
    },
    orderBy: [{ featured: "desc" }, { createdAt: "asc" }],
  });

  return <HomeCatalog products={products} />;
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-24 text-center text-sm text-[#78716C]">
          Loading bespoke gift catalog...
        </div>
      }
    >
      <CatalogLoader />
    </Suspense>
  );
}
