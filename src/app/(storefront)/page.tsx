import RoomReel from "@/components/RoomReel";
import ChairStudy from "@/components/ChairStudy";
import { existsSync } from "node:fs";
import Motion from "@/components/Motion";
import Viewer from "@/components/Viewer";
import { Categories, Visit, Photo } from "@/components/Store";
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
      <RoomReel banners={banners} directions={directions(s.address)} />
      <div className="chair-story" id="craft">
        <section className="pair build">
          <div>
            <h2>Inside the chair</h2>
            <p>
              {chair
                ? "Scroll to explore the frame, seat and backrest."
                : "Select the frame, arms, backrest or seat to see how each part fits."}
            </p>
            {!chair && <small>[PLACEHOLDER] Chair study</small>}
          </div>
          <Viewer mode="chair" src={chair}>
            <ChairStudy />
          </Viewer>
        </section>
        <section className="pair material">
          <div className="crop">
            <Photo url="/cloth.webp" alt="Close-up of fabric upholstery" />
          </div>
          <div>
            <h2>Wood &amp; fabric</h2>
            <p>
              Bring a colour swatch to the showroom and compare it with the wood
              tones and fabrics in person.
            </p>
            <small>[PLACEHOLDER] Fabric detail</small>
          </div>
        </section>
      </div>
      <section className="room">
        <Viewer mode="room" src={room}>
          <Photo url="/interior.webp" alt="Living room inspiration" />
        </Viewer>
        <div>
          <h2>In the living room</h2>
          {!room && <small>[PLACEHOLDER] Room study</small>}
        </div>
      </section>
      <Categories />
      <section className="section showroom">
        <h2>Inside Vishal Gallery</h2>
        {showroom.length ? (
          showroom.map((a) => (
            <Photo key={a.file} url={a.url} alt={a.alt_text} />
          ))
        ) : (
          <div className="show-address">
            <p>{s.address}</p>
            <a href={directions(s.address)}>Get directions</a>
            <small>[PLACEHOLDER] Showroom photography</small>
          </div>
        )}
      </section>
      <Visit />
    </>
  );
}
