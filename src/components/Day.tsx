"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { photos } from "@/lib/photos";
import { ScrollTrigger, gsap } from "@/lib/scroll";
import { CarShape } from "./Car";
import { Drawing, type DrawingName } from "./Drawing";
import { Photo } from "./Photo";

type Stop = { when: string; name: string; line: string; photo: string; drawing?: DrawingName; tall?: boolean };
const stops: Stop[] = [
  { when: "Early", name: "Chai on the terrace", line: "Domes on the horizon before the city wakes up.", photo: "terrace-cup", tall: true },
  { when: "Morning", name: "Golconda Fort", line: "We start here, while it's still cool enough for the climb.", photo: "golconda", drawing: "golconda" },
  { when: "Late morning", name: "Qutb Shahi Tombs", line: "A short drive from the fort, and much quieter.", photo: "tombs", drawing: "tombs" },
  { when: "Lunch", name: "Biryani", line: "We know where to take you.", photo: "biryani", drawing: "biryani" },
  { when: "Afternoon", name: "Chowmahalla Palace", line: "Courtyards, fountains and the Nizams' chandeliers.", photo: "chowmahalla", drawing: "chowmahalla" },
  { when: "Evening", name: "Charminar and Laad Bazaar", line: "Come when the lights go on and the bangle sellers are busy.", photo: "market" },
  { when: "Night", name: "Hussain Sagar", line: "One slow drive around the lake on the way home.", photo: "lake", drawing: "lake" },
  { when: "Late", name: "Back to your balcony", line: "Tomorrow's plan is ready when you are.", photo: "balcony-night", tall: true },
];

// The drawn world is 1000 units tall; CSS places it in cqh, so 10 units are 1cqh.
// Phones see less at once, so there the stops sit closer and the road bends further out of their way.
const wide = { first: 1180, gap: 880, high: 318, low: 668, below: 452, pic: 360, bend: 260 }, narrow = { first: 800, gap: 640, high: 290, low: 750, below: 545, pic: 285, bend: 195 };
const drawRoad = ({ first, gap, high, low, bend }: typeof wide) => {
  const pts = [[-500, 720], [first * 0.36, 760], ...stops.map((_, i) => [first + i * gap + bend, i % 2 ? high : low]), [first + stops.length * gap + 2400, high]];
  return pts.slice(1).reduce((d, [x, y], i) => { const [a, b] = pts[i], k = (x - a) / 2; return `${d} C${a + k} ${b} ${x - k} ${y} ${x} ${y}`; }, `M${pts[0][0]} ${pts[0][1]}`);
};
const sky = gsap.utils.interpolate(["#ffffff", "#c8a96b", "#101010"]); // day, dusk, night
const u = (v: number) => `${v / 10}cqh`;

/** The photo if it has been added to ./photos, otherwise the drawing. */
function Picture({ stop, sizes, className }: { stop: Stop; sizes: string; className: string }) {
  if (photos[stop.photo] || !stop.drawing) return <Photo name={stop.photo} sizes={sizes} className={`${className} object-cover`} />;
  return <Drawing name={stop.drawing} label={`Drawing of ${stop.name}`} className={className} />;
}

export function Day() {
  const host = useRef<HTMLElement>(null), stage = useRef<HTMLDivElement>(null), world = useRef<HTMLOListElement>(null);
  const path = useRef<SVGPathElement>(null), car = useRef<SVGGElement>(null), sun = useRef<HTMLDivElement>(null);
  const [plan, setPlan] = useState(wide);
  const road = drawRoad(plan), W = plan.first + stops.length * plan.gap;
  useEffect(() => {
    const mq = matchMedia("(max-width: 47.99rem)"), pick = () => setPlan(mq.matches ? narrow : wide);
    pick(); mq.addEventListener("change", pick);
    return () => mq.removeEventListener("change", pick);
  }, []);
  useEffect(() => {
    const st = stage.current, w = world.current, p = path.current;
    if (!host.current || !st || !w || !p || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const total = p.getTotalLength(), items = [...w.querySelectorAll<HTMLElement>("[data-x]")].map((el) => ({ el, x: Number(el.dataset.x) }));
    let vw = 0, unit = 1, from = 0, to = total, hold = 0.42;
    const lengthAt = (x: number) => { let a = 0, b = total; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (p.getPointAtLength(m).x < x) a = m; else b = m; } return a; };
    const s = { p: 0 };
    const draw = () => {
      const at = from + (to - from) * s.p, a = p.getPointAtLength(at), b = p.getPointAtLength(at + 4);
      car.current?.setAttribute("transform", `translate(${a.x.toFixed(1)} ${a.y.toFixed(1)}) rotate(${((Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI).toFixed(2)})`);
      const pan = Math.max(0, a.x * unit - vw * hold);
      w.style.transform = `translate3d(${(-pan).toFixed(1)}px,0,0)`;
      // Dusk settles in around the market, night falls on the way to the lake.
      const dusk = gsap.utils.clamp(0, 1, (s.p - 0.6) / 0.07), n = gsap.utils.clamp(0, 1, (s.p - 0.745) / 0.06), day = gsap.utils.clamp(0, 1, s.p / 0.72);
      st.style.setProperty("--n", n.toFixed(3));
      st.style.setProperty("--cut", sky((dusk + n) / 2));
      st.style.setProperty("--text", n > 0.45 ? "#fff" : "#121212");
      st.style.setProperty("--accent", dusk > 0.5 && n < 0.45 ? "#fff" : "#c8a96b"); // gold details would vanish on the gold sky
      if (sun.current) sun.current.style.transform = `translate3d(${(vw * (0.12 + day * 0.76)).toFixed(1)}px,${((1 - Math.sin(Math.PI * (0.12 + day * 0.88))) * 78 * unit * 10).toFixed(1)}px,0)`;
      for (const i of items) { const on = String(i.x * unit - pan < vw * 0.94); if (i.el.dataset.on !== on) i.el.dataset.on = on; }
    };
    const measure = () => {
      vw = st.clientWidth; unit = st.clientHeight / 1000; hold = vw < 768 ? 0.5 : 0.42;
      // Starts where the camera is still at rest, ends parked by the balcony.
      from = lengthAt((vw * hold) / unit); to = lengthAt(plan.first + (stops.length - 1) * plan.gap + 210);
      draw();
    };
    measure();
    const tween = gsap.to(s, { p: 1, ease: "none", onUpdate: draw, scrollTrigger: { trigger: host.current, start: "top top", end: "bottom bottom", scrub: 0.4, onRefresh: measure } });
    return () => { tween.scrollTrigger?.kill(); tween.kill(); };
  }, [plan]);
  return (
    <section id="day" ref={host} aria-labelledby="day-heading" className="scroll-mt-[calc(var(--nav)*-1)] motion-safe:h-[620svh] max-md:motion-safe:h-[520svh]">
      <div ref={stage} className="stage sticky top-0 hidden h-svh overflow-hidden motion-safe:block">
        <div ref={sun} aria-hidden="true" className="absolute top-[12cqh] left-0 size-[11cqh] -translate-x-1/2 rounded-full bg-gold" style={{ opacity: "calc(1 - var(--n, 0))" }} />
        <div aria-hidden="true" className="absolute top-[14cqh] right-[7%] size-[7cqh] rounded-full bg-white" style={{ opacity: "var(--n, 0)" }} />
        <ol ref={world} className="absolute inset-y-0 left-0 m-0 list-none p-0 will-change-transform" style={{ width: u(W) }}>
          <li aria-hidden="true" className="absolute inset-0">
            <svg viewBox={`0 0 ${W} 1000`} className="h-full w-full overflow-visible">
              <defs><linearGradient id="beam"><stop stopColor="#c8a96b" stopOpacity=".85" /><stop offset="1" stopColor="#c8a96b" stopOpacity="0" /></linearGradient></defs>
              <path ref={path} d={road} fill="none" strokeWidth={92} strokeLinecap="round" style={{ stroke: "color-mix(in oklab, #121212, #3a3a3a calc(var(--n, 0) * 100%))" }} />
              <path d={road} fill="none" stroke="#fff" strokeWidth={4} strokeDasharray="34 30" />
              <g ref={car}><path d="M56-16 330-78V-2zM56 16 330 2V78z" fill="url(#beam)" style={{ opacity: "var(--n, 0)" }} /><CarShape /></g>
            </svg>
          </li>
          <li className="absolute w-[min(84cqh,88cqw)]" style={{ left: "var(--edge)", top: u(140) }}>
            <h2 id="day-heading" className="text-[min(11.5cqh,14cqw)] leading-[0.94] font-semibold tracking-[-0.035em]">A day in Hyderabad, with us driving</h2>
            <p className="mt-[2.5cqh] max-w-[36ch] text-[clamp(1.05rem,2.7cqh,1.5rem)] leading-snug">This is one way to spend it. Tell us what you like and we&apos;ll plan yours.</p>
          </li>
          {stops.map((s, i) => (
            <li key={s.name} data-x={plan.first + i * plan.gap} data-on="false" className="stop absolute w-[min(var(--w),86cqw)]" style={{ left: u(plan.first + i * plan.gap), top: u(i % 2 ? plan.below : 96), "--pic": u(plan.pic), "--w": u(s.tall ? 300 : 545) } as CSSProperties}>
              <Picture stop={s} sizes="(min-width: 48rem) 34rem, 86vw" className="h-(--pic) w-full" />
              <div className="w-max max-w-[min(50cqh,86cqw)] pt-[1.4cqh]">
                <h3 className="text-[clamp(1.25rem,3.4cqh,2rem)] leading-tight font-semibold tracking-[-0.02em]">{s.name} <span className="font-normal opacity-70">{s.when}</span></h3>
                <p className="text-[clamp(0.95rem,2.1cqh,1.2rem)] leading-snug">{s.line}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>

      {/* Reduced motion: the same day as a plain list. */}
      <div style={{ "--cut": "#121212" } as CSSProperties} className="edge hidden bg-ink py-24 text-white motion-reduce:block">
        <h2 className="display">A day in Hyderabad, with us driving</h2>
        <ol className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {stops.map((s) => <li key={s.name}><Picture stop={s} sizes="(min-width: 64rem) 25vw, 90vw" className="aspect-[4/3] w-full" /><h3 className="mt-3 text-2xl font-semibold">{s.name} <span className="font-normal opacity-70">{s.when}</span></h3><p>{s.line}</p></li>)}
        </ol>
      </div>
    </section>
  );
}
