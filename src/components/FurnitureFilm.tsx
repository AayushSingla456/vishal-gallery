"use client";
import { useEffect, useRef, useState } from "react";
import "./FurnitureFilm.css";

const chapters = ["Sofas", "Dining sets", "Chairs", "Wardrobes", "Beds"];
const seconds = 4;

export default function FurnitureFilm() {
  const ref = useRef<HTMLVideoElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const manualPause = useRef(false);
  useEffect(() => {
    const video = ref.current!;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const nav = navigator as Navigator & {
      connection?: { saveData?: boolean };
    };
    const sync = () => {
      if (
        document.hidden ||
        !visible ||
        reduce.matches ||
        nav.connection?.saveData ||
        manualPause.current
      ) {
        video.pause();
      } else video.play().catch(() => setPlaying(false));
    };
    let visible = false;
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        sync();
      },
      { threshold: 0.1 },
    );
    observer.observe(video);
    document.addEventListener("visibilitychange", sync);
    reduce.addEventListener("change", sync);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      reduce.removeEventListener("change", sync);
      video.pause();
    };
  }, []);
  function toggle() {
    const el = ref.current!;
    manualPause.current = !el.paused;
    if (el.paused) el.play().catch(() => setPlaying(false));
    else el.pause();
  }
  function jump(i: number) {
    const el = ref.current!;
    const seek = () => {
      el.currentTime = seconds * i;
      setActive(i);
    };
    if (el.readyState) seek();
    else {
      el.addEventListener("loadedmetadata", seek, { once: true });
      el.load();
    }
  }
  return (
    <>
      <video
        ref={ref}
        className="furniture-film"
        muted
        playsInline
        loop
        preload="none"
        aria-hidden="true"
        onError={() => setFailed(true)}
        onPlaying={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => {
          const t = e.currentTarget.currentTime;
          const i = Math.min(chapters.length - 1, Math.floor(t / seconds));
          setActive(i);
          rail.current?.style.setProperty("--elapsed", String(t / seconds - i));
        }}
      >
        <source
          media="(max-aspect-ratio: 4/5)"
          src="/showroom-mobile.mp4"
          type="video/mp4"
        />
        <source src="/showroom.mp4" type="video/mp4" />
      </video>
      {!failed && (
        <div
          className="film-controls"
          ref={rail}
          role="group"
          aria-label="Furniture film"
        >
          <button
            className="film-toggle"
            onClick={toggle}
            aria-label={playing ? "Pause film" : "Play film"}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 18 18"
              fill="currentColor"
              aria-hidden
            >
              <path
                d={playing ? "M4 3h3v12H4zM11 3h3v12h-3z" : "M5 2l11 7-11 7z"}
              />
            </svg>
          </button>
          <span className="chapter-caption">Film chapters</span>
          {chapters.map((name, i) => (
            <button
              key={name}
              className="chapter"
              data-collection={name.toLowerCase().replace(" ", "-")}
              aria-current={active === i ? "true" : undefined}
              onClick={() => jump(i)}
            >
              {name}
            </button>
          ))}
        </div>
      )}
    </>
  );
}
