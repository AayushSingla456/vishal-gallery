import Link from "next/link";
import { catalogue, categoryPreviews, settings } from "@/lib/catalogue";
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
        <h2>Visit our showroom</h2>
        <address>{s.address}</address>
        <p>Open {s.hours || "[PLACEHOLDER]"}</p>
        <a href={"tel:" + s.phone}>{formatPhone(s.phone)}</a>
        <div className="links">
          <a href={directions(s.address)}>Get directions</a>
          {s.whatsapp ? (
            <a href={wa(s.whatsapp)}>WhatsApp</a>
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
const examples: Record<string, string> = {
  sofas: "sofa",
  beds: "bed",
  "dining-sets": "dining",
  wardrobes: "wardrobe",
  chairs: "chair",
};
function Reference({
  slug,
  name,
  shared = false,
}: {
  slug: string;
  name: string;
  shared?: boolean;
}) {
  const file = examples[slug];
  return file ? (
    <>
      <Photo url={"/" + file + ".webp"} alt={name + " inspiration"} />
      {!shared && <small>[PLACEHOLDER] Room example</small>}
    </>
  ) : (
    <Slot label={name} />
  );
}
export async function Categories({ home = false }: { home?: boolean } = {}) {
  const categories = await categoryPreviews();
  const shared =
    home &&
    categories.length > 0 &&
    categories.every((c) => !c.cover && examples[c.slug]);
  return (
    <section className="section categories">
      <h2>Our collections</h2>
      {shared && (
        <small className="collection-note">
          [PLACEHOLDER] Room examples for these collections. Ask us what’s on
          display today.
        </small>
      )}
      <div className="rail">
        {categories.map(async (c, i) => {
          const path = c.cover;
          const photoUrl = path ? await signed(path.storage_path) : undefined;
          return (
            <Link
              key={c.id}
              data-category={c.slug}
              href={"/collections?category=" + c.slug}
            >
              <div className="crop">
                {path ? (
                  <Photo url={photoUrl} alt={path.alt_text || c.name} />
                ) : (
                  <Reference slug={c.slug} name={c.name} shared={shared} />
                )}
              </div>
              <h3>
                <small>{String(i + 1).padStart(2, "0")}</small> {c.name}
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
      <div className="links filters">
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
            const url = m ? await signed(m.storage_path) : undefined;
            return (
              <Link href={"/products/" + p.slug} key={p.id}>
                <Photo url={url} alt={m?.alt_text || p.name} />
                <h3>{p.name}</h3>
                {price(p.price_paise)}
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="empty">
          {!category && !group ? (
            <Categories />
          ) : (
            <div className="crop">
              <Reference
                slug={category || ""}
                name={
                  categories.find((c) => c.slug === category)?.name ||
                  "Collection"
                }
              />
            </div>
          )}
          <p>
            No pieces are listed here yet.{" "}
            <Link className="underline" href="/contact">
              Ask about showroom availability
            </Link>
          </p>
        </div>
      )}
    </>
  );
}
