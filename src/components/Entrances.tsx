"use client";
import { useEffect } from "react";
import { startScroll } from "@/lib/scroll";

/** Starts smooth scrolling and plays `.rise` and `.unveil` once as they come into view. */
export function Entrances() {
  useEffect(() => {
    const stop = startScroll();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return stop;
    const all = [...document.querySelectorAll<HTMLElement>(".rise, .unveil")];
    // The wrapper is watched, not the clipped element, because a fully clipped box never intersects.
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      e.target.querySelectorAll<HTMLElement>(":scope > .unveil, :scope > .rise").forEach((c) => { c.dataset.state = "in"; });
    }), { rootMargin: "0px 0px -12% 0px" });
    for (const el of all) {
      if (el.getBoundingClientRect().top < innerHeight * 0.9) continue; // already on screen: leave it alone
      el.dataset.state = "out";
      if (el.parentElement) io.observe(el.parentElement);
    }
    return () => { io.disconnect(); all.forEach((el) => delete el.dataset.state); stop(); };
  }, []);
  return null;
}
