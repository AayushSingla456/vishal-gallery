"use client";
import Image from "next/image";
import Link from "next/link";
import { useState, useRef } from "react";

type Slide = { url?: string; alt_text: string };
const rooms = [
  { url: "/lounge.webp", alt_text: "Living room" },
  { url: "/dining.webp", alt_text: "Dining room" },
  { url: "/bed.webp", alt_text: "Bedroom" },
];
export default function RoomReel({
  banners,
  directions,
}: {
  banners: Slide[];
  directions: string;
}) {
  const photos = banners.filter((b) => b.url);
  const slides = photos.length ? photos : rooms;
  const [index, set] = useState(0);
  const start = useRef(0);
  function move(by: number) {
    set((i) => (i + by + slides.length) % slides.length);
  }
  const current = slides[index] || slides[0];
  return (
    <section
      className="reel"
      aria-label="Room gallery"
      onTouchStart={(e) => {
        start.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        const dx = start.current - e.changedTouches[0].clientX;
        if (Math.abs(dx) > 72) move(Math.sign(dx));
      }}
    >
      <div className="film">
        {slides.map((b, i) => (
          <Image
            key={b.url}
            src={b.url!}
            alt={b.alt_text}
            fill
            unoptimized
            priority={i === 0}
            aria-hidden={b !== current}
            className={b === current ? "show" : ""}
          />
        ))}
      </div>
      <div className="opening">
        <h1>
          <span>Furniture for</span>
          <span>the way you live</span>
        </h1>
        <p>Explore sofas, beds and dining sets at our Faridabad showroom.</p>
        <div className="links">
          <Link className="action" href="/collections">
            Explore collections
          </Link>
          <a href={directions}>Get directions</a>
        </div>
      </div>
      <div className="reelbar">
        <a href="#craft">
          <svg
            width="20"
            height="26"
            viewBox="0 0 20 26"
            fill="none"
            stroke="currentColor"
            aria-hidden
          >
            <path d="M10 1v22m-7-7 7 7 7-7" />
          </svg>
          Scroll to explore
        </a>
        <div aria-live="polite">
          {!photos.length && <small>[PLACEHOLDER] </small>}
          {current.alt_text}
        </div>
        {slides.length > 1 && (
          <div className="steps">
            <span>{String(index + 1).padStart(2, "0")}</span>
            <div className="meter">
              <div
                style={{
                  transform: "scaleX(" + (index + 1) / slides.length + ")",
                }}
              />
            </div>
            {String(slides.length).padStart(2, "0")}
            {[-1, 1].map((dir) => (
              <button
                key={dir}
                aria-label={dir === 1 ? "Next room" : "Previous room"}
                onClick={() => move(dir)}
              >
                <svg
                  width="22"
                  height="20"
                  fill="none"
                  stroke="currentColor"
                  aria-hidden
                  style={{ transform: dir < 0 ? "rotate(180deg)" : "" }}
                >
                  <path d="M1 10h19m-7-7 7 7-7 7" />
                </svg>
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
