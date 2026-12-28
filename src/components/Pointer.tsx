"use client";
import { useEffect, useRef } from "react";
import "./Pointer.css";

export default function Pointer() {
  const cue = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = cue.current!;
    const abort = new AbortController();
    const options = { signal: abort.signal };
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    function hide() {
      el.hidden = true;
    }
    function move(e: PointerEvent) {
      if (
        e.pointerType !== "mouse" ||
        motion.matches ||
        !(e.target instanceof Element) ||
        e.target.closest("input,textarea,select,[contenteditable=true],iframe")
      )
        return hide();
      el.hidden = false;
      el.style.transform = `translate3d(${e.clientX}px,${e.clientY}px,0)`;
      el.dataset.kind = e.target.closest(".turntable canvas")
        ? "rotate"
        : e.target.closest("a,button,summary,label")
          ? "link"
          : "idle";
      el.classList.toggle("pressed", !!e.buttons);
    }
    for (const type of [
      "pointermove",
      "pointerdown",
      "pointerup",
      "pointerover",
    ] as const)
      document.addEventListener(type, move, options);
    document.documentElement.addEventListener("pointerleave", hide, options);
    window.addEventListener("blur", hide, options);
    motion.addEventListener("change", hide, options);
    return () => abort.abort();
  }, []);
  return (
    <div className="gallery-pointer" ref={cue} hidden aria-hidden>
      <span />
    </div>
  );
}
