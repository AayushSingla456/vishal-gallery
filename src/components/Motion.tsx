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
        const scroll = (trigger: string) => ({
          trigger,
          start: "top bottom",
          end: "bottom top",
          scrub: 0.7,
        });
        gsap.to(".film", {
          yPercent: 14,
          ease: "none",
          scrollTrigger: {
            trigger: ".reel",
            start: "top top",
            end: "bottom top",
            scrub: true,
          },
        });
        gsap.fromTo(
          ".material img",
          { scale: 1 },
          { scale: 1.25, scrollTrigger: scroll(".material") },
        );
        gsap.fromTo(
          ".room img",
          { scale: 1.18, yPercent: -5 },
          { scale: 1, yPercent: 0, scrollTrigger: scroll(".room") },
        );
        const study = document.querySelector(".study");
        if (study) {
          const timeline = gsap.timeline({
            scrollTrigger: scroll(".build"),
            defaults: { ease: "sine.inOut", duration: 1 },
          });
          for (const [selector, x, y] of [
            [".Seat", 0, -30],
            [".Backrest", 0, -68],
            [".Arms", -28, -12],
            [".Arms:last-child", 28, 0],
          ] as const) {
            const target =
              selector === ".Arms" ? ".Arms:not(:last-child)" : selector;
            timeline.to(target, { x, y }, 0).to(target, { x: 0, y: 0 }, 1.25);
          }
        }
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
