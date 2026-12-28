import { after } from "next/server";
import { createHmac } from "node:crypto";
import { z } from "zod";
import { client } from "@/lib/server/data";
import { notify } from "@/lib/server/mail";
const schema = z.object({
  name: z.string().trim().min(2).max(120),
  phone: z
    .string()
    .transform((v) => v.replace(/[ ()-]/g, ""))
    .pipe(z.string().regex(/^\+?\d{10,15}$/)),
  message: z.string().trim().max(3000),
  website: z.literal(""),
  product: z.uuid().optional(),
  variant: z.uuid().optional(),
});
export async function POST(req: Request) {
  const bad = (status = 400) => new Response(null, { status });
  if (!process.env.RATE_LIMIT_SECRET) return bad(503);
  const origin = req.headers.get("origin");
  const expected = process.env.SITE_URL
    ? new URL(process.env.SITE_URL).host
    : req.headers.get("host");
  if (
    !origin ||
    !URL.canParse(origin) ||
    new URL(origin).host !== expected ||
    req.headers.get("sec-fetch-site") !== "same-origin" ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return bad(403);
  if (Number(req.headers.get("content-length") || Infinity) > 18000)
    return bad(413);
  const result = schema.safeParse(await req.json().catch(() => null));
  if (!result.success) return bad();
  const { name, phone, message, product, variant } = result.data;
  const db = client(true);
  const src = createHmac("sha256", process.env.RATE_LIMIT_SECRET)
    .update(
      req.headers.get("x-nf-client-connection-ip") ||
        req.headers.get("x-vercel-forwarded-for") ||
        req.headers.get("x-real-ip") ||
        "local",
    )
    .digest("hex");
  const limit = await db.rpc("consume_request", { src });
  if (!limit.data) return bad(limit.error ? 503 : 429);
  let product_name = null,
    finish = null;
  if (product) {
    const { data } = await client()
      .from("products")
      .select("name,product_variants(*)")
      .eq("id", product)
      .maybeSingle();
    if (!data) return bad();
    product_name = data.name;
    const v = data.product_variants.find(
      (v: { id: string }) => v.id === variant,
    );
    if (variant && !v) return bad();
    if (v) finish = v.material + " · " + v.colour;
  }
  const { data, error } = await db
    .from("enquiries")
    .insert({
      name,
      phone,
      message,
      product_id: product,
      product_name,
      options: { finish },
    })
    .select("id")
    .single();
  if (error) return bad(503);
  after(async () => {
    await notify(data.id);
  });
  return Response.json({ ok: true });
}
