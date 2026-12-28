import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createServerClient } from "@supabase/ssr";
import { z } from "zod";

export function connection() {
  const result = z
    .object({
      url: z.url({ protocol: /^https$/ }),
      key: z.string().trim().min(20),
    })
    .safeParse({
      url: process.env.NEXT_PUBLIC_SUPABASE_URL,
      key: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    });
  return result.success ? result.data : null;
}

export async function authClient(writable = false) {
  const config = connection();
  if (!config) redirect("/admin/login");
  const jar = await cookies();
  return createServerClient(config.url, config.key, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll(items) {
        if (writable)
          for (const { name, value, options } of items)
            jar.set(name, value, {
              ...options,
              httpOnly: true,
              sameSite: "lax",
              secure: process.env.NODE_ENV === "production",
            });
      },
    },
  });
}

export async function requireAdmin(writable = false) {
  const db = await authClient(writable);
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user || (await db.rpc("is_admin")).data !== true)
    redirect("/admin/login");
  return { db, user };
}
