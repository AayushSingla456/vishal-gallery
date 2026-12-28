"use server";
import { z } from "zod";
import { requireAdmin } from "@/lib/server/auth";
import { statuses } from "@/lib/server/data";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
const uuid = z.uuid();
const title = z.string().trim().min(1).max(150);
const position = z.coerce.number().int().min(0).max(99999);
const tables = z.enum([
  "categories",
  "collections",
  "products",
  "site_settings",
  "product_variants",
  "product_media",
  "collection_products",
  "enquiries",
]);
export async function save(form: FormData) {
  const { db } = await requireAdmin(true);
  const f = Object.fromEntries(form);
  const table = tables.parse(f.table);
  const id = f.id ? uuid.parse(f.id) : null;
  const view = z
    .enum(["categories", "collections", "products", "settings", "enquiries"])
    .parse(f.view);
  const back =
    "/admin?view=" +
    view +
    "&q=" +
    encodeURIComponent(String(f.q || "")) +
    "&status=" +
    encodeURIComponent(String(f.filter || ""));
  let issue = "";
  try {
    const query = db.from(table);
    const product_id = f.product_id ? uuid.parse(f.product_id) : null;
    const membership = table === "collection_products";
    const values = () => {
      switch (table) {
        case "enquiries":
          return {
            status: z.enum(statuses).parse(f.status),
            notes: z.string().max(5000).parse(f.notes),
          };
        case "product_variants":
          return {
            product_id: uuid.parse(product_id),
            material: title.parse(f.material),
            colour: title.parse(f.colour),
          };
        case "product_media":
          return {
            position: position.parse(f.position),
            alt_text: title.parse(f.alt_text),
            variant_id: f.variant_id ? uuid.parse(f.variant_id) : null,
          };
        case "collection_products":
          return {
            collection_id: uuid.parse(f.collection_id),
            product_id: uuid.parse(product_id),
          };
        case "site_settings": {
          const phone = z.string().regex(/^\+91\d{10}$/);
          return {
            phone: phone.parse(f.phone),
            whatsapp: f.whatsapp ? phone.parse(f.whatsapp) : null,
            hours: z.string().max(250).parse(f.hours) || null,
            address: z.string().trim().min(5).max(400).parse(f.address),
          };
        }
        default: {
          const base = {
            name: title.parse(f.name),
            slug: z
              .string()
              .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
              .max(120)
              .parse(f.slug),
            visible: f.visible === "on",
          };
          if (table !== "products")
            return { ...base, position: position.parse(f.position) };
          const dim = z.coerce.number().positive().max(50000);
          return {
            ...base,
            category_id: uuid.parse(f.category_id),
            price_paise: f.price
              ? Math.round(
                  z.coerce.number().nonnegative().max(1e9).parse(f.price) * 100,
                )
              : null,
            description: z.string().max(5000).parse(f.description),
            dimensions_mm:
              f.width || f.depth || f.height
                ? [dim.parse(f.width), dim.parse(f.depth), dim.parse(f.height)]
                : null,
            updated_at: new Date().toISOString(),
          };
        }
      }
    };
    if (f.remove) {
      if (
        f.confirm !== "on" ||
        table === "site_settings" ||
        table === "enquiries"
      )
        throw Error();
      const del = query.delete();
      const { error } = await (membership
        ? del
            .eq("collection_id", uuid.parse(f.collection_id))
            .eq("product_id", uuid.parse(product_id))
        : del.eq("id", uuid.parse(id)));
      if (error) throw error;
    } else {
      const payload: Record<string, unknown> = values();
      const { error } = await (table === "site_settings"
        ? query.update(payload).eq("singleton", true)
        : id
          ? query.update(payload).eq("id", id)
          : query.insert(payload));
      if (error) throw error;
    }
  } catch {
    issue =
      "Check the fields, duplicate entries and linked records. Confirm removal before deleting.";
  }
  revalidatePath("/admin");
  redirect(back + "&notice=" + encodeURIComponent(issue || "Saved"));
}
