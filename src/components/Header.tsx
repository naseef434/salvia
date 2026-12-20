"use client";
import { useEffect, useState } from "react";
import { Logo } from "./Logo";

const links = [["#day", "A day here"], ["#stay", "Stay"], ["#places", "Places"]] as const;

export function Header() {
  const [over, setOver] = useState(true);
  useEffect(() => {
    const hero = document.querySelector("#top");
    if (!hero) return;
    const io = new IntersectionObserver(([e]) => setOver(e.isIntersecting), { rootMargin: "-68px 0px 0px 0px" });
    io.observe(hero);
    return () => io.disconnect();
  }, []);
  return (
    <header className={`edge fixed inset-x-0 top-0 z-40 flex h-(--nav) items-center justify-between transition-colors duration-300 ${over ? "text-(color:--over)" : "border-b border-line bg-white text-ink"}`}>
      <Logo />
      <div className="flex items-center gap-8">
        <nav aria-label="Main" className="hidden gap-8 font-medium md:flex">{links.map(([h, l]) => <a key={h} href={h} className="underline-offset-8 hover:underline">{l}</a>)}</nav>
        <a href="#plan" className={`pill min-h-11! px-5! ${over ? "bg-(--over) text-(color:--over-cut) hover:bg-gold hover:text-ink" : "bg-ink text-white hover:bg-gold hover:text-ink"}`}>Plan my trip</a>
      </div>
    </header>
  );
}
