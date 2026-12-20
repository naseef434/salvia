"use client";
import { useEffect, useRef } from "react";
import { gsap } from "@/lib/scroll";
import { Photo } from "./Photo";

const columns: { drift: number; items: [string, string][] }[] = [
  { drift: 0, items: [["lobby", "The lobby"], ["room-1", "Rooms with air conditioning"], ["balcony-table", "A table on the balcony"]] },
  { drift: -90, items: [["room-2", "Space to sit as well as sleep"], ["terrace-domes", "The view from the terrace"], ["stairs", "Down to the lobby"]] },
  { drift: 70, items: [["lobby-desk", "Reception"], ["room-3", "A full wall of wardrobes"], ["balcony-night", "Evening on the balcony"]] },
];

export function Stay() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const mm = gsap.matchMedia(ref);
    mm.add("(min-width: 64rem) and (prefers-reduced-motion: no-preference)", () => {
      gsap.utils.toArray<HTMLElement>("[data-drift]").forEach((el) => gsap.fromTo(el, { y: -Number(el.dataset.drift) }, { y: Number(el.dataset.drift), ease: "none", scrollTrigger: { trigger: ref.current, start: "top bottom", end: "bottom top", scrub: true } }));
    });
    return () => mm.revert();
  }, []);
  return (
    <section id="stay" className="edge py-24 md:py-36">
      <div className="mb-12 grid items-end gap-6 md:mb-20 lg:grid-cols-[2fr_1fr]">
        <div><h2 className="rise display">Your room in the city</h2></div>
        <div><p className="rise max-w-[38ch] text-xl leading-snug">Double beds, big wardrobes and windows that open on green. Chai on the terrace before you go out, a quiet balcony when you&apos;re back.</p></div>
      </div>
      <div ref={ref} className="grid grid-cols-2 gap-x-3 sm:gap-x-5 lg:grid-cols-3 lg:gap-x-8">
        {columns.map((c, ci) => (
          <div key={ci} data-drift={c.drift} className={`flex flex-col gap-8 lg:gap-14 ${ci === 1 ? "pt-14 lg:pt-28" : ""} ${ci === 2 ? "max-lg:col-span-2 max-lg:mt-8 max-lg:grid! max-lg:grid-cols-3 max-lg:gap-x-3" : ""}`}>
            {c.items.map(([name, text]) => (
              <figure key={name} className="m-0">
                <div><div className="unveil overflow-hidden"><Photo name={name} sizes="(min-width: 64rem) 30vw, 46vw" className="aspect-[3/4] w-full object-cover" /></div></div>
                <figcaption className="pt-2.5 text-base leading-snug text-soft">{text}</figcaption>
              </figure>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
