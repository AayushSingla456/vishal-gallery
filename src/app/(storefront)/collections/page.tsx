import { Cards } from "@/components/Store";
import { catalogue, settings } from "@/lib/catalogue";
import { guides, pageInfo } from "@/lib/seo";
import { wa } from "@/lib/links";
import Link from "next/link";
import { notFound } from "next/navigation";

type Props = { searchParams: Promise<{ category?: string; group?: string }> };
async function selection({ searchParams }: Props) {
  const { category, group } = await searchParams;
  const { categories, groups, products } = await catalogue();
  const item = categories.find((c) => c.slug === category);
  const collection = groups.find((g) => g.slug === group);
  if ((category !== undefined && !item) || (group !== undefined && !collection))
    notFound();
  const guide = category ? guides.get(category) : undefined;
  const name = [item?.name, collection?.name].filter(Boolean).join(" · ");
  const path =
    "/collections" +
    (category
      ? "?category=" + encodeURIComponent(category)
      : group
        ? "?group=" + encodeURIComponent(group)
        : "");
  const indexable = category
    ? !group && (guide || products.some((p) => p.category_id === item?.id))
    : !group;
  return { category, group, name, guide, path, indexable };
}
export async function generateMetadata(props: Props) {
  const { name, guide, path, indexable } = await selection(props);
  return {
    ...pageInfo(
      path,
      (name || "Furniture collections") + " in Faridabad | Vishal Gallery",
      guide?.[0] ||
        (name
          ? "Ask about " +
            name +
            " at Vishal Gallery, Nehru Ground, NIT Faridabad. Contact the showroom for current sizes, finishes and prices."
          : "Browse sofas, beds, dining sets, wardrobes and chairs in Faridabad. Plan your room and check availability with Vishal Gallery at Nehru Ground."),
    ),
    robots: indexable ? undefined : { index: false, follow: true },
  };
}
export default async function Page(props: Props) {
  const [{ category, group, name, guide }, s] = await Promise.all([
    selection(props),
    settings(),
  ]);
  const chat = wa(
    s.whatsapp,
    "Hello Vishal Gallery, could you share the available " +
      name.toLowerCase() +
      " with sizes and prices?",
  );
  return (
    <section className="section">
      <h1>{name ? name + " in Faridabad" : "Furniture collections"}</h1>
      <p>
        {name
          ? "Ask about sizes, finishes and prices before you visit Vishal Gallery in NIT Faridabad."
          : "Choose a category to find measuring tips and plan your visit to our furniture showroom in NIT Faridabad."}
      </p>
      <Cards category={category} group={group} />
      {guide && (
        <section className="mt-12 border-t pt-10">
          <h2>{guide[1]}</h2>
          <div className="grid gap-x-12 md:grid-cols-2">
            <p>{guide[2]}</p>
            <p>{guide[3]}</p>
          </div>
          <div className="links flex-wrap">
            {chat && (
              <a className="action" href={chat}>
                Ask about {name.toLowerCase()} on WhatsApp
              </a>
            )}
            <Link className="underline" href="/contact">
              Plan a showroom visit
            </Link>
          </div>
        </section>
      )}
    </section>
  );
}
