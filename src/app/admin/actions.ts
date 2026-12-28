"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { authClient } from "@/lib/server/auth";

const credentials = z.object({
  email: z.email().max(254),
  password: z.string().min(1).max(512),
});
export async function login(form: FormData) {
  const input = credentials.safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/admin/login?error=1");
  const db = await authClient(true);
  const { error } = await db.auth.signInWithPassword(input.data);
  if (error) redirect("/admin/login?error=1");
  if ((await db.rpc("is_admin")).data !== true) {
    await db.auth.signOut({ scope: "local" });
    redirect("/admin/login?error=1");
  }
  redirect("/admin");
}
export async function logout() {
  const db = await authClient(true);
  const { error } = await db.auth.signOut({ scope: "local" });
  if (error) throw new Error("Unable to sign out. Please retry.");
  redirect("/admin/login");
}
