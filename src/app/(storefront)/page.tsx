import "./homepage.css";
import { pageInfo } from "@/lib/seo";
import RoomReel from "@/components/RoomReel";
import ChairStudy from "@/components/ChairStudy";
import { existsSync } from "node:fs";
import Motion from "@/components/Motion";
import Viewer from "@/components/Viewer";
import { Categories, Visit, Photo } from "@/components/Store";
import { photos, settings } from "@/lib/catalogue";
import { directions } from "@/lib/links";
export const metadata = pageInfo(
  "/",
  "Furniture Showroom in Faridabad | Vishal Gallery",
  "Visit Vishal Gallery at Nehru Ground, NIT Faridabad for sofas, beds, dining sets, wardrobes and chairs. Call or WhatsApp to check availability.",
);
export default async function Home() {
  const s = await settings();
  const [banners, showroom] = await Promise.all([
    photos(s.banners),
    photos(s.photos),
  ]);
  const chair = existsSync("public/models/chair.glb")
    ? "/models/chair.glb"
    : "/sheen-chair-web.glb";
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
            <h2>How a chair fits together</h2>
            <p>
              Scroll to see how the upholstery, frame and base fit together.
            </p>
            {chair === "/sheen-chair-web.glb" && (
              <small>[PLACEHOLDER] Demo chair</small>
            )}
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
            <h2>Wood &amp; upholstery</h2>
            <p>
              Bring a curtain swatch or a photo of your flooring. Hold it beside
              the upholstery and wood finishes to see how the colours work
              together.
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
      <Categories home />
      <section className="section showroom">
        <h2>
          {showroom.length ? "Inside Vishal Gallery" : "Before you visit"}
        </h2>
        {showroom.length ? (
          showroom.map((a) => (
            <Photo key={a.file} url={a.url} alt={a.alt_text} />
          ))
        ) : (
          <div className="show-address">
            <p>
              Measure your wall and the narrowest doorway on the way in. Bring
              both measurements and a photo of the room to Nehru Ground.
            </p>
            <a href="#visit">View hours and directions</a>
            <small>[PLACEHOLDER] Showroom photography</small>
          </div>
        )}
      </section>
      <Visit />
    </>
  );
}
