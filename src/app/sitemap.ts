import { guides } from "@/lib/seo";
import { catalogue } from "@/lib/catalogue";
import type { MetadataRoute } from "next";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const root = process.env.SITE_URL;
  if (!root) return [];
  const { products, categories } = await catalogue();
  return [
    "/",
    "/collections",
    "/contact",
    "/about",
    "/privacy-policy",
    ...categories
      .filter(
        (c) =>
          guides.has(c.slug) || products.some((p) => p.category_id === c.id),
      )
      .map((c) => "/collections?category=" + encodeURIComponent(c.slug)),
    ...products.map((p) => "/products/" + p.slug),
  ].map((path) => ({ url: new URL(path, root).href }));
}
