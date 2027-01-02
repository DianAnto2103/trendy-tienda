import type { NextRequest } from "next/server";
import { getPublicSearchIndex } from "@/features/catalog/queries";
import { suggestProducts } from "@/features/catalog/search";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const query = params.get("q")?.trim() ?? "";
  const fullIndex = params.get("indice") === "1";
  if (!query && !fullIndex) return Response.json({ products: [] });
  if (query.length > 160) return Response.json({ products: [] }, { status: 400 });

  try {
    const index = await getPublicSearchIndex();
    if (fullIndex) return Response.json({ index });
    const products = suggestProducts(index, query).map(({ name, slug, variantId, imageUrl, priceCents }) => ({
      name, slug, variantId, imageUrl, priceCents,
    }));
    return Response.json({ products });
  } catch {
    return Response.json({ products: [] }, { status: 503 });
  }
}
