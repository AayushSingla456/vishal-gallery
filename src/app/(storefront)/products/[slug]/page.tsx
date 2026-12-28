import { catalogue, settings } from "@/lib/catalogue";
import { signed } from "@/lib/server/data";
import { notFound } from "next/navigation";
import ProductView from "./view";
type Props = { params: Promise<{ slug: string }> };
async function lookup({ params }: Props) {
  const { slug } = await params;
  return (
    (await catalogue()).products.find((p) => p.slug === slug) ?? notFound()
  );
}
export async function generateMetadata(props: Props) {
  const p = await lookup(props);
  return {
    title: p.name + " | Vishal Gallery Faridabad",
    description: p.description || undefined,
    alternates: process.env.SITE_URL
      ? { canonical: "/products/" + p.slug }
      : undefined,
  };
}
export default async function Page(props: Props) {
  const p = await lookup(props);
  const s = await settings();
  const media = await Promise.all(
    p.product_media.map(async (m) => ({
      ...m,
      url: await signed(m.storage_path),
    })),
  );
  return (
    <ProductView
      product={p}
      media={media}
      phone={s.phone}
      whatsapp={s.whatsapp}
    />
  );
}
