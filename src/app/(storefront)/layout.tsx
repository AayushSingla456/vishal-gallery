import Link from "next/link";
import { settings } from "@/lib/catalogue";
import { formatPhone } from "@/lib/showroom";
import "./store.css";
export const dynamic = "force-dynamic";
export const metadata = {
  description:
    "Visit Vishal Gallery, a furniture showroom in Faridabad for sofas, beds, dining sets, wardrobes and chairs. Find us at Nehru Ground, NIT.",
  metadataBase: process.env.SITE_URL
    ? new URL(process.env.SITE_URL)
    : undefined,
};
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const s = await settings();
  return (
    <div className="store">
      <header className="mast">
        <Link className="brand" href="/">
          Vishal Gallery
        </Link>
        <nav>
          <Link href="/collections">Collections</Link>
          <Link href="/about">About</Link>
          <Link href="/contact">Contact</Link>
        </nav>
        <a className="call" href={"tel:" + s.phone}>
          {formatPhone(s.phone)} ↗
        </a>
      </header>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FurnitureStore",
            name: "Vishal Gallery",
            telephone: s.phone,
            address: s.address,
            url: process.env.SITE_URL,
            areaServed: ["Faridabad", "Delhi NCR"],
          }).replaceAll("<", "\\u003c"),
        }}
      />
      <main>{children}</main>
      <footer>
        <Link className="brand" href="/">
          Vishal Gallery
        </Link>
        <span>Faridabad · Haryana</span>
        <Link href="/privacy-policy">Privacy policy</Link>
      </footer>
    </div>
  );
}
