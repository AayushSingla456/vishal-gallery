import Link from "next/link";
import { connection } from "@/lib/server/auth";
import { login } from "../actions";

export const metadata = {
  title: "Owner sign in | Vishal Gallery",
  robots: { index: false, follow: false },
};
export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const configured = !!connection();
  const failed = (await searchParams).error;
  return (
    <main className="grid min-h-dvh place-items-center px-5 py-12">
      <section className="w-full max-w-sm">
        <Link
          href="/"
          className="font-display text-3xl font-semibold text-walnut"
        >
          Vishal Gallery
        </Link>
        <div className="my-7 h-px bg-brass" />
        <h1 className="mb-7 text-2xl font-medium">Showroom admin</h1>
        {!configured && (
          <p role="status" className="mb-5">
            Sign-in is unavailable until Supabase is connected.
          </p>
        )}
        {failed && (
          <p role="alert">
            Unable to sign in. Check your details and try again.
          </p>
        )}
        <form action={login}>
          <fieldset
            disabled={!configured}
            className="grid min-w-0 gap-5 disabled:opacity-60"
          >
            <label>
              Email
              <input
                name="email"
                type="email"
                required
                autoComplete="username"
                className="mt-2 block w-full rounded border border-walnut/50 bg-white p-3"
              />
            </label>
            <label>
              Password
              <input
                name="password"
                type="password"
                required
                autoComplete="current-password"
                className="mt-2 block w-full rounded border border-walnut/50 bg-white p-3"
              />
            </label>
            <button className="action disabled:cursor-not-allowed">
              Sign in
            </button>
          </fieldset>
        </form>
      </section>
    </main>
  );
}
