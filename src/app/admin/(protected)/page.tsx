import { requireAdmin } from "@/lib/server/auth";
import { leads, signed, statuses } from "@/lib/server/data";
import { logout } from "../actions";
import { save } from "../manage";
import Upload from "../MediaForm";
import { detach } from "../upload";
import Link from "next/link";
import "./admin.css";
export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false } };
const tabs = [
  "dashboard",
  "products",
  "categories",
  "collections",
  "enquiries",
  "settings",
];
type Item = {
  id: string;
  name: string;
  slug: string;
  position: number;
  visible: boolean;
  category_id: string;
  description: string;
  dimensions_mm: number[];
  price_paise: number;
  product_variants: Variant[];
  product_media: Media[];
  collection_products: { product_id: string }[];
};
type Variant = { id: string; colour: string; material: string };
type Media = {
  id: string;
  kind: string;
  storage_path: string;
  alt_text: string;
  position: number;
  variant_id: string;
};
function input(
  label: string,
  name: string,
  value?: string | number,
  type = "text",
  required = true,
) {
  return (
    <label>
      {label}
      <input
        name={name}
        type={type}
        required={required}
        defaultValue={value ?? ""}
        min={type === "number" ? 0 : undefined}
        step={name === "price" ? 0.01 : undefined}
      />
    </label>
  );
}
export default async function Admin({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const { db } = await requireAdmin();
  const {
    view = "dashboard",
    q = "",
    status = "",
    notice,
  } = await searchParams;
  const [cats, products, collections, site, activity, rows] = await Promise.all(
    [
      db.from("categories").select("*").order("position").throwOnError(),
      db
        .from("products")
        .select("*,product_media(*),product_variants(*)")
        .order("name")
        .throwOnError(),
      db
        .from("collections")
        .select("*,collection_products(*)")
        .order("position")
        .throwOnError(),
      db.from("site_settings").select("*").single().throwOnError(),
      db
        .from("activity_log")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(10)
        .throwOnError(),
      view === "dashboard" || view === "enquiries" ? leads(q, status) : [],
    ],
  );
  const settings = site.data!;
  const counts = new Map<string, number>();
  for (const r of rows)
    if (r.product_name)
      counts.set(r.product_name, (counts.get(r.product_name) || 0) + 1);
  const field = (name: string, value: string) => (
    <input type="hidden" name={name} value={value} />
  );
  function meta(table: string, id?: string) {
    return (
      <>
        {field("table", table)}
        {field("view", view)}
        {id && field("id", id)}
        {field("q", q)}
        {field("filter", status)}
      </>
    );
  }
  const remove = (
    <details>
      <summary>Delete</summary>
      <label>
        <input type="checkbox" name="confirm" /> Confirm permanent removal
      </label>
      <button name="remove" value="yes" formNoValidate>
        Delete now
      </button>
    </details>
  );
  const productsView = view === "products";
  const items: Item[] = productsView
    ? products.data
    : view === "categories"
      ? cats.data
      : collections.data;
  function edit(item?: Item) {
    return (
      <form action={save}>
        {meta(view, item?.id)}
        {input("Name", "name", item?.name)}
        {input("URL slug", "slug", item?.slug)}
        {productsView ? (
          <>
            <label>
              Category
              <select
                required
                name="category_id"
                defaultValue={item?.category_id}
              >
                {cats.data.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Description
              <textarea name="description" defaultValue={item?.description} />
            </label>
            {input(
              "Price in ₹ · blank for Ask price",
              "price",
              item?.price_paise != null ? item.price_paise / 100 : undefined,
              "number",
              false,
            )}
            {["Width", "Depth", "Height"].map((d, i) => (
              <div key={d}>
                {input(
                  d + " (mm)",
                  d.toLowerCase(),
                  item?.dimensions_mm?.[i],
                  "number",
                  false,
                )}
              </div>
            ))}
          </>
        ) : (
          input("Display order", "position", item?.position ?? 0, "number")
        )}
        <label>
          <input
            type="checkbox"
            name="visible"
            defaultChecked={item?.visible}
          />{" "}
          Visible
        </label>
        <button>Save</button>
        {item && remove}
      </form>
    );
  }
  function variant(id: string, v?: Variant) {
    return (
      <form key={v?.id} action={save}>
        {meta("product_variants", v?.id)}
        {field("product_id", id)}
        {input("Material", "material", v?.material)}
        {input("Colour", "colour", v?.colour)}
        <button>{v ? "Update" : "Add finish"}</button>
        {v && remove}
      </form>
    );
  }
  return (
    <main className="office">
      <header className="flex items-center justify-between gap-3">
        <Link href="/" className="font-display text-3xl font-semibold">
          Vishal Gallery
        </Link>
        <form action={logout}>
          <button>Sign out</button>
        </form>
      </header>
      <nav aria-label="Showroom management">
        {tabs.map((t) => (
          <Link
            key={t}
            href={"/admin?view=" + t}
            aria-current={view === t ? "page" : undefined}
          >
            {t}
          </Link>
        ))}
      </nav>
      <section className="workspace">
        <h1>{view}</h1>
        {notice && <p role="status">{notice.slice(0, 100)}</p>}
        {view === "dashboard" && (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              {["New", "Visit planned", "Visible products"].map((label, i) => (
                <article key={label}>
                  {label}
                  <strong className="block text-4xl mt-3">
                    {i === 2
                      ? products.data.filter(
                          (p) =>
                            p.visible &&
                            !p.is_sample &&
                            cats.data.some(
                              (c) => c.id === p.category_id && c.visible,
                            ),
                        ).length
                      : rows.filter((r) => r.status === label).length}
                  </strong>
                </article>
              ))}
            </div>
            <article>
              <h2>Most enquired products</h2>
              {!counts.size && "No product enquiries yet."}
              {[...counts]
                .sort((a, b) => b[1] - a[1])
                .slice(0, 5)
                .map(([p, n]) => (
                  <p key={p}>
                    {p} · {n}
                  </p>
                ))}
            </article>
            <article>
              <h2>Recent activity</h2>
              {activity.data.map((a) => (
                <p key={a.id}>
                  {new Date(a.created_at).toLocaleString("en-IN", {
                    timeZone: "Asia/Kolkata",
                  })}{" "}
                  · {a.action} · {a.entity_type}
                </p>
              ))}
            </article>
          </>
        )}
        {["categories", "collections", "products"].includes(view) && (
          <>
            <article>
              <h2>Add new</h2>
              {edit()}
            </article>
            {items.map((p) => (
              <details className="record" key={p.id}>
                <summary>
                  {p.name} · {p.visible ? "Visible" : "Hidden"}
                </summary>
                {edit(p)}
                {productsView && (
                  <>
                    <h2>Finishes</h2>
                    {p.product_variants.map((v) => variant(p.id, v))}
                    {variant(p.id)}
                    <h2>Media</h2>
                    {p.product_media
                      .sort((a, b) => a.position - b.position)
                      .map(async (m) => (
                        <form action={save} key={m.id}>
                          <a
                            href={await signed(m.storage_path)}
                            target="_blank"
                            rel="noreferrer"
                          >
                            Preview {m.kind}
                          </a>
                          {meta("product_media", m.id)}
                          {input(
                            "Display order",
                            "position",
                            m.position,
                            "number",
                          )}
                          {input("Description", "alt_text", m.alt_text)}
                          <label>
                            Finish
                            <select
                              name="variant_id"
                              defaultValue={m.variant_id || ""}
                            >
                              <option value="">All</option>
                              {p.product_variants.map((v) => (
                                <option key={v.id} value={v.id}>
                                  {v.material} · {v.colour}
                                </option>
                              ))}
                            </select>
                          </label>
                          <button>Update</button>
                          {remove}
                        </form>
                      ))}
                    <Upload target={p.id} />
                  </>
                )}
                {view === "collections" &&
                  products.data.map((x) => (
                    <form action={save} key={x.id}>
                      {meta("collection_products")}
                      {field("collection_id", p.id)}
                      {field("product_id", x.id)}
                      {x.name}
                      {p.collection_products.some(
                        (m) => m.product_id === x.id,
                      ) ? (
                        remove
                      ) : (
                        <button>Add to collection</button>
                      )}
                    </form>
                  ))}
              </details>
            ))}
          </>
        )}
        {view === "settings" && (
          <article>
            <form action={save}>
              {meta("site_settings")}
              {input("Phone (+91…)", "phone", settings.phone)}
              {input(
                "WhatsApp (+91…)",
                "whatsapp",
                settings.whatsapp,
                "text",
                false,
              )}
              {input("Hours", "hours", settings.hours, "text", false)}
              {input("Address", "address", settings.address)}
              <button>Save</button>
            </form>
            {(["banners", "photos"] as const).map((key) => (
              <section key={key}>
                <h2>{key === "photos" ? "Showroom photos" : "Banners"}</h2>
                {settings[key].map(
                  async (a: { file: string; alt_text: string }) => (
                    <form action={detach} key={a.file}>
                      {field("key", key)}
                      {field("file", a.file)}
                      <a href={await signed(a.file)}>{a.alt_text}</a>
                      <button>Remove from site</button>
                    </form>
                  ),
                )}
                <Upload target={key} />
              </section>
            ))}
          </article>
        )}
        {view === "enquiries" && (
          <>
            <form>
              {field("view", view)}
              {input("Search", "q", q, "text", false)}
              <label>
                Status
                <select name="status" defaultValue={status}>
                  <option value="">All</option>
                  {statuses.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <button>Filter</button>
              <a
                href={"/api/admin/export?" + new URLSearchParams({ q, status })}
              >
                Export CSV
              </a>
            </form>
            {!rows.length && <p>No matching enquiries.</p>}
            {rows.map((r) => (
              <article key={r.id}>
                <h2>
                  {r.name} · {r.product_name || "General"}
                </h2>
                <a href={"tel:" + r.phone}>{r.phone}</a> ·{" "}
                {new Date(r.created_at).toLocaleString("en-IN", {
                  timeZone: "Asia/Kolkata",
                })}{" "}
                · Email {r.enquiry_alerts?.state}
                <p>
                  {r.options?.finish} {r.message}
                </p>
                <form action={save}>
                  {meta("enquiries", r.id)}
                  <label>
                    Status
                    <select name="status" defaultValue={r.status}>
                      {statuses.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Private notes
                    <textarea name="notes" defaultValue={r.notes} />
                  </label>
                  <button>Save</button>
                </form>
              </article>
            ))}
          </>
        )}
      </section>
    </main>
  );
}
