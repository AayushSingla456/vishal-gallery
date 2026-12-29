import { pageInfo } from "@/lib/seo";
import { Visit } from "@/components/Store";
export const metadata = pageInfo(
  "/contact",
  "Contact Vishal Gallery | NIT Faridabad showroom",
  "Find opening hours, phone and WhatsApp details, and directions to Vishal Gallery on Aryasamaj Road, Nehru Ground, Faridabad.",
);
export default function Contact() {
  return (
    <>
      <h1 className="sr-only">Contact Vishal Gallery</h1>
      <Visit />
    </>
  );
}
