import Link from "next/link";
import { existsSync } from "node:fs";
import Motion from "@/components/Motion";
import Viewer from "@/components/Viewer";
import { Categories, Visit, Photo, Slot } from "@/components/Store";
import { photos, settings } from "@/lib/catalogue";
import { directions } from "@/lib/links";
export const metadata = {
  alternates: process.env.SITE_URL
    ? { canonical: process.env.SITE_URL }
    : undefined,
  openGraph: {
    title: "Vishal Gallery | Furniture showroom in Faridabad",
    description:
      "Explore sofas, beds, dining sets, wardrobes and chairs at Nehru Ground, Faridabad.",
    type: "website",
  },
};
export default async function Home() {
  const s = await settings();
  const banners = await photos(s.banners),
    showroom = await photos(s.photos);
  const chair = existsSync("public/models/chair.glb")
    ? "/models/chair.glb"
    : undefined;
  const room = existsSync("public/models/room.glb")
    ? "/models/room.glb"
    : undefined;
  return (
    <>
      <Motion />
      <div className={"chair-story " + (chair ? "loaded" : "")}>
        <section className="hero">
          <div>
            <p className="eyebrow">Furniture showroom in Faridabad</p>
            <h1>
              <span>Furniture for</span> <span>the way</span> <em>you live.</em>
            </h1>
            <div className="links">
              <Link className="action" href="/collections">
                Explore collections ↗
              </Link>
              <a href={directions(s.address)}>Get directions ↗</a>
            </div>
          </div>
          <div className="stage">
            <Viewer mode="chair" src={chair}>
              <Photo
                url={banners[0]?.url}
                alt={banners[0]?.alt_text || "Chair · 3D view"}
              />
            </Viewer>
          </div>
        </section>
        {banners.slice(1).map((b) => (
          <Photo key={b.file} url={b.url} alt={b.alt_text} />
        ))}
        <section className="pair">
          <Slot label="Chair assembly" />
          <div>
            <p className="eyebrow">01 / Construction</p>
            <h2>Inside the chair</h2>
            <p>Explore the frame, seat and backrest.</p>
          </div>
        </section>
        <section className="pair">
          <div>
            <p className="eyebrow">02 / Materials</p>
            <h2>Wood & fabric</h2>
          </div>
          <Slot label="Material close-up" />
        </section>
      </div>
      <section className="section room">
        <h2>In the living room</h2>
        <Viewer mode="room" src={room}>
          <Slot label="Living room" />
        </Viewer>
      </section>
      <Categories />
      <section className="section showroom">
        <p className="eyebrow">Nehru Ground · Faridabad</p>
        <h2>Inside Vishal Gallery</h2>
        {showroom.length ? (
          showroom.map((a) => (
            <Photo key={a.file} url={a.url} alt={a.alt_text} />
          ))
        ) : (
          <Slot label="Showroom photography" />
        )}
      </section>
      <Visit />
    </>
  );
}
