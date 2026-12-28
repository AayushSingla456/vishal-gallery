import Link from "next/link";
import { catalogue, settings } from "@/lib/catalogue";
import { formatPhone } from "@/lib/showroom";
import { directions, wa, price } from "@/lib/links";
import { signed } from "@/lib/server/data";
import Enquiry from "./Enquiry";
import Image from "next/image";
export function Slot({ label }: { label: string }) {
  return (
    <div className="slot">
      <span>[PLACEHOLDER] · {label}</span>
    </div>
  );
}
export function Photo({ url, alt }: { url?: string; alt: string }) {
  return url ? (
    <Image src={url} width={1100} height={950} alt={alt} unoptimized />
  ) : (
    <Slot label={alt} />
  );
}
export async function Visit() {
  const s = await settings();
  return (
    <section className="pair visit" id="visit">
      <div>
        <p className="eyebrow">NIT · Faridabad</p>
        <h2>Visit our showroom</h2>
        <address>{s.address}</address>
        <p>Hours · {s.hours || "[PLACEHOLDER]"}</p>
        <a href={"tel:" + s.phone}>{formatPhone(s.phone)}</a>
        <div className="links">
          <a href={directions(s.address)}>Get directions ↗</a>
          {s.whatsapp ? (
            <a href={wa(s.whatsapp)}>WhatsApp ↗</a>
          ) : (
            <span>WhatsApp [PLACEHOLDER]</span>
          )}
        </div>
        <iframe
          title="Map of Vishal Gallery in Faridabad"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          src={
            "https://maps.google.com/maps?output=embed&q=" +
            encodeURIComponent(s.address)
          }
        />
      </div>
      <Enquiry />
    </section>
  );
}
export async function Categories() {
  const { categories, products } = await catalogue();
  return (
    <section className="section">
      <p className="eyebrow">Explore by type</p>
      <h2>Our collections</h2>
      <div className="rail">
        {categories.map(async (c, i) => {
          const path = products
            .filter((p) => p.category_id === c.id)
            .flatMap((p) => p.product_media)
            .find((m) => m.kind === "photo");
          return (
            <Link key={c.id} href={"/collections?category=" + c.slug}>
              <Photo
                url={path && (await signed(path.storage_path))}
                alt={path?.alt_text || c.name}
              />
              <h3>
                <small>0{i + 1}</small> {c.name} ↗
              </h3>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
export async function Cards({
  category,
  group,
}: {
  category?: string;
  group?: string;
}) {
  const { categories, groups, products } = await catalogue();
  const filtered = products.filter(
    (p) =>
      (!category ||
        categories.find((c) => c.slug === category)?.id === p.category_id) &&
      (!group ||
        p.collection_products.some(
          (m) => m.collection_id === groups.find((g) => g.slug === group)?.id,
        )),
  );
  return (
    <>
      <div className="links">
        <Link href="/collections" aria-current={!category && !group}>
          All
        </Link>
        {categories.map((c) => (
          <Link
            key={c.id}
            aria-current={category === c.slug}
            href={"/collections?category=" + c.slug}
          >
            {c.name}
          </Link>
        ))}
        {groups.map((g) => (
          <Link
            key={g.id}
            aria-current={group === g.slug}
            href={"/collections?group=" + g.slug}
          >
            {g.name}
          </Link>
        ))}
      </div>
      {filtered.length ? (
        <div className="tiles">
          {filtered.map(async (p) => {
            const m = p.product_media.find((a) => a.kind === "photo");
            return (
              <Link href={"/products/" + p.slug} key={p.id}>
                <Photo
                  url={m && (await signed(m.storage_path))}
                  alt={m?.alt_text || p.name}
                />
                <h3>{p.name}</h3>
                {price(p.price_paise)}
              </Link>
            );
          })}
        </div>
      ) : (
        <p className="py-12">
          No pieces are listed here yet.{" "}
          <Link className="underline" href="/contact">
            Ask about showroom availability ↗
          </Link>
        </p>
      )}
    </>
  );
}
