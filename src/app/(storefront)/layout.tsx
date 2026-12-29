import ShowroomMenu from "@/components/ShowroomMenu";
import Pointer from "@/components/Pointer";
import Link from "next/link";
import { settings } from "@/lib/catalogue";
import { formatPhone } from "@/lib/showroom";
import { showroom } from "@/lib/showroom";
import { wa, directions } from "@/lib/links";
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
      <Pointer />
      <header className="mast">
        <Link className="brand" href="/">
          <svg
            aria-hidden
            width="40"
            height="40"
            viewBox="0 0 40 40"
            stroke="currentColor"
            fill="none"
            strokeWidth="1.5"
          >
            <path d="M2 5h8l11 29L35 5h-8L17 26M4 5l13 30h4M32 17a10 10 0 1 0 4 14v-5h-8" />
          </svg>
          Vishal Gallery
        </Link>
        <nav>
          <Link href="/collections">Collections</Link>
          <Link href="/about">About</Link>
          <Link href="/contact">Contact</Link>
        </nav>
        <div className="contact-links">
          <a
            className="call"
            aria-label={"Call " + formatPhone(s.phone)}
            href={"tel:" + s.phone}
          >
            <svg
              aria-hidden
              width="18"
              height="18"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="1.6"
              fill="none"
            >
              <path d="M3 3h5l2 5-3 3q2 4 6 6l3-3 5 2v5Q5 23 3 3Z" />
            </svg>
            <span>{formatPhone(s.phone)}</span>
          </a>
          {s.whatsapp && (
            <a className="chat" href={wa(s.whatsapp)}>
              WhatsApp
            </a>
          )}
          <ShowroomMenu />
        </div>
      </header>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FurnitureStore",
            name: "Vishal Gallery",
            telephone: s.phone,
            address:
              s.address.trim() === showroom.address
                ? {
                    "@type": "PostalAddress",
                    streetAddress: "6, Aryasamaj Road, Nehru Ground, NIT",
                    addressLocality: "Faridabad",
                    addressRegion: "Haryana",
                    postalCode: "121001",
                    addressCountry: "IN",
                  }
                : s.address,
            hasMap: directions(s.address),
            "@id": process.env.SITE_URL
              ? new URL("/#showroom", process.env.SITE_URL).href
              : undefined,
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
        <span>Faridabad, Haryana</span>
        <a href="/furniture-credits.txt">Furniture credits</a>
        <Link href="/privacy-policy">Privacy policy</Link>
      </footer>
    </div>
  );
}
