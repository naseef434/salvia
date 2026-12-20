"use client";
import { setDay, useDay } from "@/lib/daylight";

const icon = { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", "aria-hidden": true } as const;
const Sun = () => <svg {...icon}><circle cx="12" cy="12" r="4.5" fill="currentColor" /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" /></svg>;
const Moon = () => <svg {...icon}><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.500 10.500z" fill="currentColor" strokeLinejoin="round" /></svg>;

export function DayNight() {
  const day = useDay();
  return (
    <div role="group" aria-label="See the city by" className="day-night inline-flex rounded-full border border-(--over)/40 p-1 text-base font-semibold">
      {([[true, "Day", Sun], [false, "Night", Moon]] as const).map(([is, name, Icon]) => (
        <button key={name} type="button" aria-pressed={day === is} onClick={() => setDay(is)} className={`inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-full px-3.5 transition-colors duration-300 ${day === is ? "bg-(--over) text-(color:--over-cut)" : ""}`}>
          <Icon /><span className="pt-0.5">{name}</span>
        </button>
      ))}
    </div>
  );
}
