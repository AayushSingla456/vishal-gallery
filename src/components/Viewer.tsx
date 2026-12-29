"use client";
import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import { preload } from "react-dom";
import dynamic from "next/dynamic";
const Scene = dynamic(() => import("./Scene"), {
  ssr: false,
  loading: () => <p role="status">Loading 3D…</p>,
});
let supported: boolean | undefined;
function webGLAvailable() {
  if (supported === undefined) {
    const context = document.createElement("canvas").getContext("webgl2");
    supported = !!context;
    context?.getExtension("WEBGL_lose_context")?.loseContext();
  }
  return supported;
}
export type Mode = "hero" | "chair" | "room" | "product";
class Safe extends Component<{
  children: ReactNode;
  fallback: ReactNode;
  onError?: () => void;
}> {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  componentDidCatch() {
    this.props.onError?.();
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
  const [ready, setReady] = useState(false);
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
      (motion.matches && mode !== "hero") ||
      nav.connection?.saveData ||
      (nav.deviceMemory ?? 8) < 2 ||
      !window.WebGL2RenderingContext
    )
      return;
    if (!webGLAvailable()) return;
    if (mode === "hero") el.dataset.cinematic = "true";
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (mode === "chair") {
          if (!entry.isIntersecting) return;
          observer.disconnect();
          if (src === "/sheen-chair-web.glb") {
            // Start the binary alongside the renderer chunk. GLTFLoader uses CORS fetch.
            preload(src, { as: "fetch", crossOrigin: "anonymous" });
          }
          set(true);
          return;
        }
        set(entry.isIntersecting);
        // The walkthrough sleeps between input events. Keep its GPU resources
        // when scrolling down so returning does not replay assembly or compile shaders.
        if (mode === "hero" && entry.isIntersecting) observer.disconnect();
      },
      { rootMargin: mode === "chair" ? "1100px" : "220px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [src, mode]);
  if (mode === "chair")
    return (
      <div className="viewer chair-viewer" ref={box} data-ready={ready}>
        {children}
        {load && src && (
          <Safe key={src} fallback={null} onError={() => setReady(false)}>
            <div className="chair-render">
              <Scene mode="chair" src={src} onReady={setReady} />
            </div>
          </Safe>
        )}
      </div>
    );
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
