import { pageInfo } from "@/lib/seo";
import { settings } from "@/lib/catalogue";
export const metadata = pageInfo(
  "/privacy-policy",
  "Privacy policy | Vishal Gallery",
  "Learn how Vishal Gallery handles contact details, furniture enquiries and showroom visit requests.",
);
export default async function Page() {
  const s = await settings();
  return (
    <section className="section prose">
      <h1>Privacy policy</h1>
      <p>
        Vishal Gallery uses your name, phone number, message and selected
        furniture details to answer your enquiry and arrange visits. Please
        leave sensitive information out of your message.
      </p>
      <p>
        Enquiries are stored in Supabase in Mumbai. Authorised showroom staff
        can add follow-up notes. Email notifications direct staff to sign in.
        For spam prevention, we store a short-lived keyed identifier derived
        from a network address.
      </p>
      <p>
        Our hosting provider processes connection information. Google Maps
        receives browser information when the embedded map loads. WhatsApp
        receives the selected details when you open its link. These services
        have their own privacy policies.
      </p>
      <p>Enquiry retention period · [PLACEHOLDER]</p>
      <p>
        For access, corrections, deletion requests or to stop follow-up, call{" "}
        <a href={"tel:" + s.phone}>{s.phone}</a> or visit {s.address}.
      </p>
    </section>
  );
}
