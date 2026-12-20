"use client";
import { useEffect, useRef, useState } from "react";
import { setDay, useDay } from "@/lib/daylight";
import { file } from "@/lib/site";
import type { Skyline as Scene } from "@/scene/skyline";

/** The 3D opening. The page is readable before it arrives, and a still picture stands in where 3D can't run. */
export function Skyline() {
  const canvas = useRef<HTMLCanvasElement>(null), scene = useRef<Scene>(null), day = useDay();
  const [state, setState] = useState<"waiting" | "ready" | "failed">("waiting");
  useEffect(() => {
    let gone = false;
    const fail = () => { if (!gone) { setState("failed"); setDay(false); document.documentElement.dataset.still = "true"; } };
    import("@/scene/skyline").then(async ({ createSkyline }) => {
      if (gone) return;
      const s = await createSkyline(canvas.current!, canvas.current!.parentElement!, { day: false, calm: matchMedia("(prefers-reduced-motion: reduce)").matches, onReady: () => !gone && setState("ready"), onLost: fail });
      if (gone) s.destroy(); else scene.current = s;
    }).catch(fail);
    return () => { gone = true; scene.current?.destroy(); scene.current = null; };
  }, []);
  useEffect(() => { scene.current?.setDay(day); }, [day]);
  return (
    <>
      {state === "failed" ? <Still /> : <canvas ref={canvas} aria-hidden="true" className={`absolute inset-0 -z-10 size-full transition-opacity duration-700 ${state === "ready" ? "" : "opacity-0"}`} />}
      <noscript><Still /></noscript>
    </>
  );
}
const Still = () => <picture><source media="(max-width: 47.99rem)" srcSet={file("/scene/skyline-tall.webp")} /><img src={file("/scene/skyline-wide.webp")} alt="" className="absolute inset-0 -z-10 size-full object-cover" /></picture>;
