import { Cards } from "@/components/Store";
export const metadata = { title: "Furniture collections | Vishal Gallery" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; group?: string }>;
}) {
  return (
    <section className="section">
      <h1>Collections</h1>
      <Cards {...await searchParams} />
    </section>
  );
}
