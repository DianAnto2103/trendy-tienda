import type { NextRequest } from "next/server";
import { displayPrice, getPublicCatalog } from "@/features/catalog/queries";
import { selectedVariant } from "@/features/catalog/variant-groups";

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q")?.trim() ?? "";
  if (query.length < 2) return Response.json({ products: [] });
  if (query.length > 160) return Response.json({ products: [] }, { status: 400 });

  try {
    const matches = await getPublicCatalog({ query, limit: 5 });
    const products = matches.map((item) => {
      const variant = selectedVariant(item);
      return {
        name: item.name,
        slug: item.slug,
        variantId: variant?.id,
        imageUrl: (variant && item.variantImages?.[variant.id]) || item.imageUrl,
        priceCents: displayPrice(item),
      };
    });
    return Response.json({ products });
  } catch {
    return Response.json({ products: [] }, { status: 503 });
  }
}
