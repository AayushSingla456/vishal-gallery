export const dynamic = "force-dynamic";
export default function robots() {
  const root = process.env.SITE_URL;
  return {
    rules: { userAgent: "*", disallow: root ? ["/admin", "/api/"] : ["/"] },
    sitemap: root ? new URL("/sitemap.xml", root).href : undefined,
  };
}
