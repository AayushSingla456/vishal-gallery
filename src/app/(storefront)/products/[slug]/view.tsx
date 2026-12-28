"use client";
import { useState } from "react";
import type { Product } from "@/lib/catalogue";
import { wa, price } from "@/lib/links";
import Enquiry from "@/components/Enquiry";
import Image from "next/image";
import Viewer from "@/components/Viewer";
export default function ProductView({
  product: p,
  media,
  phone,
  whatsapp,
}: {
  product: Product;
  media: (Product["product_media"][number] & { url?: string })[];
  phone: string;
  whatsapp: string | null;
}) {
  const [id, set] = useState(p.product_variants[0]?.id);
  const [index, select] = useState(0);
  const v = p.product_variants.find((v) => v.id === id);
  const available = media
    .filter((m) => m.url && (!m.variant_id || m.variant_id === id))
    .sort((a, b) => Number(!!b.variant_id) - Number(!!a.variant_id));
  const pics = available.filter((m) => m.kind === "photo");
  const pic = pics[index];
  const text =
    "Hello Vishal Gallery, please share the price and availability of " +
    p.name +
    (v ? " in " + v.material + " / " + v.colour : "") +
    ". ";
  return (
    <section className="pair product">
      <div>
        <Viewer
          mode="product"
          src={available.find((m) => m.kind === "model")?.url}
        >
          {pic?.url ? (
            <Image
              unoptimized
              width={900}
              height={900}
              src={pic.url}
              alt={pic.alt_text}
            />
          ) : (
            <div className="slot">[PLACEHOLDER] Product photo</div>
          )}
        </Viewer>
        <div className="links">
          {pics.map((m, i) => (
            <button
              key={m.storage_path}
              aria-pressed={i === index}
              onClick={() => select(i)}
            >
              Photo {i + 1}
            </button>
          ))}
        </div>
        {v && !available.some((m) => m.variant_id === id) && (
          <p>Finish preview unavailable. General product view shown.</p>
        )}
      </div>
      <div>
        <h1>{p.name}</h1>
        <h3>{price(p.price_paise)}</h3>
        <p>{p.description}</p>
        <p>
          Width × depth × height ·{" "}
          {p.dimensions_mm
            ? p.dimensions_mm.join(" × ") + " mm"
            : "[PLACEHOLDER]"}
        </p>
        {v && (
          <>
            <label>
              Material
              <select
                value={v.material}
                onChange={(e) => {
                  set(
                    p.product_variants.find(
                      (a) => a.material === e.target.value,
                    )!.id,
                  );
                  select(0);
                }}
              >
                {[...new Set(p.product_variants.map((a) => a.material))].map(
                  (m) => (
                    <option key={m}>{m}</option>
                  ),
                )}
              </select>
            </label>
            <label>
              Colour
              <select
                value={id}
                onChange={(e) => {
                  set(e.target.value);
                  select(0);
                }}
              >
                {p.product_variants
                  .filter((a) => a.material === v.material)
                  .map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.colour}
                    </option>
                  ))}
              </select>
            </label>
          </>
        )}
        <div className="links">
          <a href={"tel:" + phone}>Call showroom</a>
          {whatsapp ? (
            <button
              className="action"
              onClick={() =>
                location.assign(wa(whatsapp, text + location.href)!)
              }
            >
              Enquire on WhatsApp
            </button>
          ) : (
            <span>WhatsApp [PLACEHOLDER]</span>
          )}
        </div>
        <Enquiry product={p.id} variant={v?.id} />
      </div>
    </section>
  );
}
