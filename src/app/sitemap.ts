import { catalogue } from "@/lib/catalogue";
import type { MetadataRoute } from "next";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const root = process.env.SITE_URL;
  if (!root) return [];
  const { products } = await catalogue();
  return [
    "/",
    "/collections",
    "/contact",
    "/about",
    "/privacy-policy",
    ...products.map((p) => "/products/" + p.slug),
  ].map((path) => ({ url: new URL(path, root).href }));
}
