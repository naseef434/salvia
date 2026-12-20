import { DayNight } from "./DayNight";
import { Skyline } from "./Skyline";

export function Hero() {
  return (
    <section id="top" className="dusk relative isolate flex min-h-[max(100svh,36rem)] flex-col justify-end overflow-hidden text-(color:--over) transition-colors duration-1000">
      <Skyline />
      <div className="edge pb-8 md:pb-12">
        <h1 data-shore className="text-[clamp(2.6rem,6.6vw,6.5rem)] leading-[0.92] font-semibold tracking-[-0.04em]">
          <span className="line"><span>Come for Hyderabad.</span></span>
          <span className="line" style={{ "--d": "0.12s" } as React.CSSProperties}><span>Stay with us.</span></span>
        </h1>
        <div className="mt-5 flex flex-col gap-6 md:mt-7 md:flex-row md:items-end md:justify-between">
          <p className="max-w-[34ch] text-lg leading-snug md:text-xl">A good room, a car at the door and a plan for every day. We know this city, so we&apos;ll manage the rest.</p>
          <div className="flex flex-wrap items-center gap-3">
            <div className="order-last lg:order-none"><DayNight /></div>
            <a href="#plan" className="pill bg-gold text-ink hover:bg-(--over) hover:text-(color:--over-cut)">Plan my trip</a>
            <a href="#stay" className="pill border border-(--over)/70 hover:bg-(--over) hover:text-(color:--over-cut)">See the rooms</a>
          </div>
        </div>
      </div>
    </section>
  );
}
