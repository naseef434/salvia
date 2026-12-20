"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { places, planDays } from "@/lib/places";
import { maps, roundTrip, spots, type MapKey } from "@/lib/route";
import { gsap } from "@/lib/scroll";
import { file } from "@/lib/site";
import { togglePlace, usePicked } from "@/lib/trip";
import { CarShape } from "./Car";
import { Drawing } from "./Drawing";

/** Both layouts travel as CSS variables, so the right one is there before any script runs. */
const at = (id: keyof typeof spots) => {
  const { wide, tall } = spots[id], pc = (v: number, of: number) => `${((v / of) * 100).toFixed(2)}%`;
  return { "--wx": pc(wide[0], maps.wide.w), "--wy": pc(wide[1], maps.wide.h), "--tx": pc(tall[0], maps.tall.w), "--ty": pc(tall[1], maps.tall.h) } as CSSProperties;
};

export function Places() {
  const picked = usePicked(), days = planDays(picked);
  const [map, setMap] = useState<MapKey>("wide"), [seen, setSeen] = useState<"idle" | "out" | "in">("idle");
  const [said, setSaid] = useState<string | null>(null), [driving, setDriving] = useState(0);
  const board = useRef<HTMLDivElement>(null), car = useRef<SVGGElement>(null), cards = useRef<HTMLOListElement>(null);
  const roads = useRef<(SVGPathElement | null)[]>([]), masks = useRef<(SVGPathElement | null)[]>([]);
  const built = useRef(new Set<string>()), visible = useRef(true), tween = useRef<gsap.core.Tween>(null);
  const routes = days.map((d) => roundTrip([...d.stops, ...d.eat].map((p) => p.id), map)), key = routes.join("|");
  const size = maps[map], line = places.find((p) => p.id === said)?.line;

  useEffect(() => {
    const mq = matchMedia("(max-width: 47.99rem)"), pick = () => setMap(mq.matches ? "tall" : "wide");
    pick(); mq.addEventListener("change", pick);
    const el = board.current!, calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!calm && el.getBoundingClientRect().top > innerHeight) setSeen("out");
    const enter = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen("in"); enter.disconnect(); } }, { rootMargin: "0px 0px -25% 0px" });
    const inView = new IntersectionObserver(([e]) => { visible.current = e.isIntersecting; tween.current?.paused(!e.isIntersecting); });
    enter.observe(el); inView.observe(el);
    return () => { mq.removeEventListener("change", pick); enter.disconnect(); inView.disconnect(); };
  }, []);

  // The car drives each day in turn. The first time round a new trip, the road appears under it.
  useEffect(() => {
    const list = key ? key.split("|") : [], fresh = new Set(list.filter((d) => !built.current.has(d)));
    built.current = new Set(list);
    const place = (x: number, y: number, deg: number) => car.current?.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${deg.toFixed(1)}) scale(${maps[map].car})`);
    const home = spots.home[map];
    if (!list.length) { place(home[0] + (map === "wide" ? 205 : 0), home[1] + (map === "wide" ? 0 : 205), map === "wide" ? 0 : 90); return; }
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    list.forEach((d, i) => masks.current[i]?.setAttribute("stroke-dashoffset", !calm && fresh.has(d) ? "1" : "0"));
    if (calm) { place(home[0], home[1], 0); return; }
    let i = Math.max(0, list.findIndex((d) => fresh.has(d)));
    const drive = () => {
      const road = roads.current[i]; if (!road) return;
      const len = road.getTotalLength(), isNew = fresh.has(list[i]), s = { p: 0 }, card = cards.current?.children[i] as HTMLElement | undefined;
      setDriving(i);
      tween.current = gsap.to(s, {
        p: 1, duration: len / (isNew ? 640 : 330), ease: isNew ? "sine.inOut" : "none", paused: !visible.current,
        onUpdate: () => {
          const a = road.getPointAtLength(len * s.p), b = road.getPointAtLength(Math.min(len, len * s.p + 3)), c = road.getPointAtLength(Math.max(0, len * s.p - 3));
          place(a.x, a.y, (Math.atan2(b.y - c.y, b.x - c.x) * 180) / Math.PI);
          if (isNew) masks.current[i]?.setAttribute("stroke-dashoffset", String(1 - s.p));
          card?.style.setProperty("--p", s.p.toFixed(4));
        },
        onComplete: () => { fresh.delete(list[i]); const next = list.findIndex((d) => fresh.has(d)); i = next >= 0 ? next : (i + 1) % list.length; drive(); },
      });
    };
    drive();
    return () => { tween.current?.kill(); tween.current = null; };
  }, [key, map]);

  return (
    <section id="places" className="bg-gold py-14 md:pt-12 md:pb-20">
      <div className="edge mx-auto max-w-[110rem]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between lg:gap-12">
          <div><h2 className="rise text-[clamp(2.6rem,5vw,5rem)] leading-[0.94] font-semibold tracking-[-0.035em] lg:whitespace-nowrap">What do you want to see?</h2></div>
          <p aria-live="polite" className="min-h-[2.5em] max-w-[24ch] text-2xl leading-[1.25] font-medium md:max-lg:min-h-0 lg:flex lg:w-[24ch] lg:items-center"><span key={said ?? "start"} className="speak block">{line ?? "Tap a place. Our car draws the road."}</span></p>
        </div>

        <div ref={board} data-state={seen} data-waiting={picked.length === 0} className="board relative mx-auto mt-8 aspect-[800/1230] md:mt-5 md:aspect-[1600/800] md:max-w-[max(44rem,calc((100svh-15rem)*2))]">
          <svg viewBox={`0 0 ${size.w} ${size.h}`} aria-hidden="true" className="absolute inset-0 size-full overflow-visible">
            {routes.length === 0 && <path className="lane" d={map === "wide" ? `M${spots.home.wide[0]} ${spots.home.wide[1]}h270` : `M${spots.home.tall[0]} ${spots.home.tall[1]}v265`} stroke="#121212" strokeWidth={size.road} strokeLinecap="round" />}
            {routes.map((d, i) => (
              <g key={d} mask={`url(#trip-${i})`}>
                <mask id={`trip-${i}`} maskUnits="userSpaceOnUse" x={-200} y={-200} width={size.w + 400} height={size.h + 400}><path ref={(el) => { masks.current[i] = el; }} d={d} fill="none" stroke="#fff" strokeWidth={size.road + 6} pathLength={1} strokeDasharray="1 1" /></mask>
                <path ref={(el) => { roads.current[i] = el; }} d={d} fill="none" stroke="#121212" strokeWidth={size.road} />
                <path d={d} fill="none" stroke="#fff" strokeWidth={3} strokeDasharray="20 18" />
              </g>
            ))}
            <g ref={car} transform={`translate(${spots.home.wide[0] + 205} ${spots.home.wide[1]}) scale(${maps.wide.car})`}><CarShape /></g>
          </svg>

          <div className="spot pointer-events-none" style={{ ...at("home"), "--i": 0 } as CSSProperties}>
            <span className="plate bg-ink! scale-100!"><img src={file("/brand/salvia-mark.png")} alt="" width={913} height={830} className="h-[46%] w-auto" /></span>
            <span className="tag">Your room</span>
          </div>
          <ul className="contents">
            {places.map((p, i) => {
              const on = picked.includes(p);
              return (
                <li key={p.id} className="spot" style={{ ...at(p.id), "--i": i + 1 } as CSSProperties}>
                  <button type="button" aria-pressed={on} title={p.line} onClick={() => { togglePlace(p.id); setSaid(p.id); }} onPointerEnter={(e) => { if (e.pointerType === "mouse") setSaid(p.id); }} onFocus={() => setSaid(p.id)} className="group block cursor-pointer">
                    <span className="plate"><Drawing name={p.id} className="w-full" /></span>
                    <span className="tag">{p.name}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <ol ref={cards} aria-label="Your days" className="mt-10 grid gap-3 md:mt-14 md:grid-cols-3 md:gap-5">
          {[0, 1, 2].map((i) => {
            const d = days[i];
            return d ? (
              <li key={i} data-driving={i === driving} className="ticket overflow-hidden bg-ink px-5 pt-5 text-white md:px-7 md:pt-6">
                <h3 className="text-2xl leading-tight font-semibold tracking-[-0.025em] lg:text-3xl">Day {i + 1}, {d.title}</h3>
                <p className="mt-1.5 text-lg leading-snug text-white/80 md:min-h-[2.75em]">{[...d.stops, ...d.eat].map((s) => s.name).join(", ")}</p>
                <div aria-hidden="true" className="mt-4 flex items-end gap-4">{[...d.stops, ...d.eat].map((s) => <span key={s.id} className="hop block w-1/4 max-w-28 min-w-0"><Drawing name={s.id} className="w-full" /></span>)}</div>
                <div className="relative -mx-5 h-9 border-t-2 border-white/30 md:-mx-7"><svg viewBox="-62 -30 124 60" aria-hidden="true" className="mini absolute top-2 h-5 w-auto"><CarShape /></svg></div>
              </li>
            ) : (
              <li key={i} className="flex min-h-20 items-center border-2 border-dashed border-ink/45 px-5 text-2xl font-semibold tracking-[-0.025em] md:min-h-48 md:items-start md:px-7 md:pt-6 lg:text-3xl"><p><span className="whitespace-nowrap">Day {i + 1}</span> <span className="font-normal">{days.length === i ? "starts with a tap" : "is open"}</span></p></li>
            );
          })}
        </ol>
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 md:mt-8">
          <a href="#plan" className="pill bg-ink text-white hover:bg-white hover:text-ink">{days.length ? "Send us this plan" : "Let us plan it"}</a>
          {days.length > 0 && <p className="text-lg font-medium">{picked.length} {picked.length === 1 ? "place" : "places"} in {days.length} {days.length === 1 ? "day" : "days"}</p>}
        </div>
      </div>
    </section>
  );
}
