"use client";
import FurnitureFilm from "./FurnitureFilm";
import Viewer from "./Viewer";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import "./RoomReel.css";
import "./LivingRoom.css";

type Slide = { url?: string; alt_text: string };
const rooms = [
  { url: "/lounge.webp", alt_text: "Living room" },
  { url: "/dining.webp", alt_text: "Dining room" },
  { url: "/bed.webp", alt_text: "Bedroom" },
];
const shots = ["glide", "dolly", "rise"];
const headlines = [
  ["Furnish your home", "in Faridabad"],
  ["Room to", "unwind"],
  ["Gather around", "the table"],
  ["A quieter", "end to the day"],
];

function RoomShot({
  slide,
  index,
  direction,
}: {
  slide: Slide;
  index: number;
  direction: number;
}) {
  const film = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const frame = film.current!;
    const reel = frame.parentElement!;
    const track = reel.parentElement!;
    const abort = new AbortController();
    const options = { signal: abort.signal };
    function measure() {
      const distance = track.offsetHeight - reel.offsetHeight;
      const progress =
        distance > 0
          ? Math.min(
              1,
              Math.max(0, -track.getBoundingClientRect().top / distance),
            )
          : 0;
      frame.style.setProperty("--progress", progress.toFixed(4));
    }
    function pan(x: number, y: number) {
      frame.style.setProperty("--pan-x", x * 1.7 + "%");
      frame.style.setProperty("--pan-y", y * 1.7 + "%");
    }
    reel.addEventListener(
      "pointermove",
      (event) => {
        if (event.pointerType !== "mouse") return;
        const rect = reel.getBoundingClientRect();
        pan(
          1 - (2 * (event.clientX - rect.left)) / rect.width,
          1 - (2 * (event.clientY - rect.top)) / rect.height,
        );
      },
      options,
    );
    reel.addEventListener("pointerleave", () => pan(0, 0), options);
    window.addEventListener("scroll", measure, { passive: true, ...options });
    window.addEventListener("resize", measure, options);
    measure();
    return () => abort.abort();
  }, []);
  return (
    <div
      ref={film}
      className={"film " + shots[(index - 1) % shots.length]}
      data-direction={direction}
    >
      <div className="camera">
        <div className="parallax">
          <Image
            src={slide.url!}
            alt={slide.alt_text}
            fill
            unoptimized
            priority
            onLoad={(e) => e.currentTarget.classList.add("exposed")}
          />
        </div>
      </div>
    </div>
  );
}

export default function RoomReel({
  banners,
  directions,
}: {
  banners: Slide[];
  directions: string;
}) {
  const photos = banners.filter((b) => b.url);
  const slides = [
    { url: "", alt_text: "Furniture film" },
    { url: "", alt_text: "Curved seven-seater" },
    ...(photos.length ? photos : rooms),
  ];
  const [{ index, direction }, set] = useState({ index: 0, direction: 1 });
  const lines =
    index === 1
      ? ["A seven-seat", "living room"]
      : (headlines[photos.length || index === 0 ? 0 : index - 1] ??
        headlines[0]);

  function move(by: number) {
    if (window.scrollY > 0) window.scrollTo({ top: 0, behavior: "instant" });
    set(({ index }) => ({
      index: (index + by + slides.length) % slides.length,
      direction: by,
    }));
  }
  const current = slides[index] || slides[0];
  return (
    <div className="sequence">
      <section
        className={
          index === 0
            ? "reel cinema"
            : index === 1
              ? "reel studio"
              : "reel room-shot"
        }
        aria-label="Furniture and room gallery"
      >
        {index === 0 ? (
          <FurnitureFilm />
        ) : index === 1 ? (
          <div className="turntable">
            <Viewer mode="hero" src="/models/beige_sofa.glb">
              <Image
                src="/lounge.webp"
                alt="Living room inspiration"
                width={900}
                height={600}
                unoptimized
              />
            </Viewer>
            <span className="gesture">Drag to look around</span>
          </div>
        ) : (
          <RoomShot
            key={index}
            slide={current}
            index={index - 1}
            direction={direction}
          />
        )}
        <div className="opening">
          <h1 key={index}>
            <span>{lines[0]}</span>
            <span>{lines[1]}</span>
          </h1>
          <p>
            Compare fabrics, finishes and sizes at our showroom in Nehru Ground,
            NIT.
          </p>
          <div className="links">
            <Link className="action" href="/collections">
              View collections
            </Link>
            {index === 0 ? (
              <button className="explore-space" onClick={() => move(1)}>
                Explore in 3D
              </button>
            ) : index === 1 ? (
              <button onClick={() => move(-1)}>Back to film</button>
            ) : (
              <a href={directions}>Get directions</a>
            )}
          </div>
        </div>
        {index === 1 && (
          <div className="take" aria-hidden>
            <span>The lounge</span>
            <span>Linen upholstery</span>
            <span>The curve</span>
          </div>
        )}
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
            {(index === 1 || (index > 1 && !photos.length)) && (
              <small>Room inspiration · </small>
            )}
            {current.alt_text}
          </div>
          {slides.length > 1 && (
            <div className="steps" role="group" aria-label="Room gallery">
              <small>Gallery</small>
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
                    width="18"
                    height="18"
                    viewBox="0 0 22 20"
                    strokeWidth="1.5"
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
    </div>
  );
}
