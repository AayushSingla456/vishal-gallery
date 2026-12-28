import { createClient } from "@supabase/supabase-js";
import { connection, requireAdmin } from "./auth";
export function client(privileged = false) {
  const cfg = connection();
  if (!cfg) throw Error("Missing Supabase configuration");
  return createClient(
    cfg.url,
    privileged ? process.env.SUPABASE_SECRET_KEY! : cfg.key,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
export async function signed(path: string) {
  const bucket = path.endsWith(".glb") ? "gallery-models" : "gallery-images";
  return (await client(true).storage.from(bucket).createSignedUrl(path, 3600))
    .data?.signedUrl;
}
export const statuses = [
  "New",
  "Contacted",
  "Visit planned",
  "Closed",
] as const;
export async function leads(q = "", status = "") {
  const { db } = await requireAdmin();
  const search = q
    .replace(/[^\p{L}\p{N} +]/gu, "")
    .slice(0, 60)
    .trim();
  const results = [];
  for (let start = 0; ; start += 500) {
    let query = db
      .from("enquiries")
      .select("*,enquiry_alerts(state)")
      .order("created_at", { ascending: false })
      .order("id")
      .range(start, start + 499);
    if (search)
      query = query.or(
        ["name", "phone", "product_name", "message"]
          .map((k) => k + ".ilike.*" + search + "*")
          .join(","),
      );
    if (status) query = query.eq("status", status);
    const { data, error } = await query;
    if (error) throw Error(error.message);
    results.push(...data);
    if (data.length < 500) return results;
  }
}
