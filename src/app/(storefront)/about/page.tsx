import { pageInfo } from "@/lib/seo";
import Link from "next/link";
import { Photo } from "@/components/Store";
import { photos, settings } from "@/lib/catalogue";
export const metadata = pageInfo(
  "/about",
  "About Vishal Gallery | NIT Faridabad",
  "Get ready for a visit to Vishal Gallery at Nehru Ground. Bring a floor plan or room measurements to compare furniture sizes and finishes in person.",
);
export default async function About() {
  const [photo] = await photos((await settings()).photos);
  return (
    <section className="pair about">
      <div>
        <h1>Vishal Gallery</h1>
        <p>
          Choosing a sofa, bed, dining set, wardrobe or chair? Visit us in NIT
          Faridabad to see furniture in person and compare finishes.
        </p>
        <p>
          Bring your room measurements or floor plan so we can discuss what fits
          your space.
        </p>
        <Link href="/contact" className="action mt-8">
          Plan your visit
        </Link>
      </div>
      <div className="crop">
        <Photo
          url={photo?.url || "/chair.webp"}
          alt={photo?.alt_text || "Reading corner"}
        />
        {!photo && <small>[PLACEHOLDER] Interior study</small>}
      </div>
    </section>
  );
}
