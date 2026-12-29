import { cache } from "react";
import { client, signed } from "./server/data";
import { showroom } from "./showroom";
import { connection } from "./server/auth";
type Asset = { file: string; alt_text: string };
export type Settings = {
  phone: string;
  whatsapp: string | null;
  address: string;
  hours: string | null;
  banners: Asset[];
  photos: Asset[];
};
export const settings = cache(async (): Promise<Settings> => {
  if (!connection()) return { ...showroom, banners: [], photos: [] };
  const { data } = await client()
    .from("site_settings")
    .select("*")
    .single()
    .throwOnError();
  return data as Settings;
});
export type Product = {
  id: string;
  name: string;
  slug: string;
  description: string;
  category_id: string;
  price_paise: number | null;
  dimensions_mm: number[] | null;
  product_media: {
    kind: string;
    storage_path: string;
    alt_text: string;
    variant_id: string | null;
    position: number;
  }[];
  product_variants: { id: string; material: string; colour: string }[];
  collection_products: { collection_id: string }[];
};
export const catalogue = cache(async () => {
  const db = client();
  const [c, g, p] = await Promise.all([
    db.from("categories").select("*").order("position").throwOnError(),
    db.from("collections").select("*").order("position").throwOnError(),
    db
      .from("products")
      .select("*,product_variants(*),product_media(*),collection_products(*)")
      .order("name")
      .throwOnError(),
  ]);
  const products = p.data as Product[];
  for (const item of products)
    item.product_media.sort((a, b) => a.position - b.position);
  return { categories: c.data, groups: g.data, products };
});
export async function photos(assets: Asset[]) {
  return Promise.all(
    assets.map(async (a) => ({ ...a, url: await signed(a.file) })),
  );
}

export async function categoryPreviews() {
  const db = client();
  const [categories, products] = await Promise.all([
    db
      .from("categories")
      .select("id,name,slug")
      .order("position")
      .throwOnError(),
    db
      .from("products")
      .select("category_id,product_media!inner(storage_path,alt_text,position)")
      .eq("product_media.kind", "photo")
      .order("name")
      .order("position", { referencedTable: "product_media" })
      .limit(1, { referencedTable: "product_media" })
      .throwOnError(),
  ]);
  return categories.data.map((category) => ({
    ...category,
    cover: products.data.find((p) => p.category_id === category.id)
      ?.product_media[0],
  }));
}
