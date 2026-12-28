import { connection, NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureCatalogSeeded } from "@/lib/catalog-sync";

export async function GET(request: NextRequest) {
  await connection();
  await ensureCatalogSeeded();

  const category = request.nextUrl.searchParams.get("category")?.toUpperCase();
  const allowedCategories = new Set(["BIRTHDAY", "CORPORATE", "FESTIVAL", "COUPLE"]);

  const products = await prisma.product.findMany({
    where: {
      active: true,
      ...(category && allowedCategories.has(category) ? { category } : {}),
    },
    include: {
      variants: {
        orderBy: { priceInr: "asc" },
      },
    },
    orderBy: [{ featured: "desc" }, { createdAt: "asc" }],
  });

  return NextResponse.json({ products });
}
