"use client";
import { useEffect } from "react";
export default function Motion() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let closed = false,
      stop = () => {};
    Promise.all([
      import("gsap"),
      import("gsap/ScrollTrigger"),
      import("lenis"),
    ]).then(([{ gsap }, { ScrollTrigger }, { default: Lenis }]) => {
      if (closed) return;
      gsap.registerPlugin(ScrollTrigger);
      const lenis = matchMedia("(pointer:fine)").matches
        ? new Lenis({ autoRaf: true, anchors: true, allowNestedScroll: true })
        : null;
      lenis?.on("scroll", ScrollTrigger.update);
      const ctx = gsap.context(() => {
        gsap.fromTo(
          ".hero h1>*",
          { y: 20, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            stagger: 0.13,
            duration: 0.65,
            ease: "power2.out",
          },
        );
        document
          .querySelectorAll(".showroom img")
          .forEach((el) =>
            gsap.fromTo(
              el,
              { yPercent: 5 },
              { yPercent: -5, scrollTrigger: { trigger: el, scrub: true } },
            ),
          );
      });
      stop = () => {
        ctx.revert();
        lenis?.destroy();
      };
    });
    return () => {
      closed = true;
      stop();
    };
  }, []);
  return null;
}
