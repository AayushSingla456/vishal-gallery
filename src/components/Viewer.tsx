"use client";
import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
const Scene = dynamic(() => import("./Scene"), {
  ssr: false,
  loading: () => <p role="status">Loading 3D…</p>,
});
export type Mode = "chair" | "room" | "product";
class Safe extends Component<{ children: ReactNode; fallback: ReactNode }> {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  render() {
    return this.state.error ? this.props.fallback : this.props.children;
  }
}
export default function Viewer({
  src,
  mode,
  children,
}: {
  src?: string;
  mode: Mode;
  children: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [load, set] = useState(false);
  const [show, setShow] = useState(true);
  useEffect(() => {
    const el = box.current;
    if (!src || !el) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const nav = navigator as Navigator & {
      deviceMemory?: number;
      connection?: { saveData?: boolean };
    };
    if (
      motion.matches ||
      nav.connection?.saveData ||
      (nav.deviceMemory ?? 8) < 4 ||
      navigator.hardwareConcurrency < 4 ||
      !window.WebGL2RenderingContext
    )
      return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        set(entry.isIntersecting);
      },
      { rootMargin: "220px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [src]);
  return (
    <div ref={box} className="viewer">
      {load && src && show ? (
        <Safe key={src} fallback={children}>
          <Scene src={src} mode={mode} />
        </Safe>
      ) : (
        children
      )}
      {mode === "product" && load && (
        <button onClick={() => setShow(!show)}>
          {show ? "Show photos" : "Explore in 3D"}
        </button>
      )}
    </div>
  );
}
