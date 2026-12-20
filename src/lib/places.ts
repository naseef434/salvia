import type { DrawingName } from "@/components/Drawing";

export type Area = "west" | "old" | "lake" | "food";
export type Place = { id: DrawingName; name: string; line: string; area: Area };

export const places: Place[] = [
  { id: "charminar", name: "Charminar", line: "Four minarets over the busiest crossing in the old city.", area: "old" },
  { id: "golconda", name: "Golconda Fort", line: "Clap at the gate and they hear it on the hilltop.", area: "west" },
  { id: "chowmahalla", name: "Chowmahalla Palace", line: "Where the Nizams received their guests.", area: "old" },
  { id: "tombs", name: "Qutb Shahi Tombs", line: "The domed garden of the kings who founded the city.", area: "west" },
  { id: "lake", name: "Hussain Sagar", line: "A stone Buddha standing in the middle of the lake.", area: "lake" },
  { id: "laad", name: "Laad Bazaar", line: "A whole street of bangles, steps from Charminar.", area: "old" },
  { id: "birla", name: "Birla Mandir", line: "White marble on a hill, with the city below.", area: "lake" },
  { id: "biryani", name: "Biryani", line: "You can't leave without it.", area: "food" },
  { id: "chai", name: "Irani chai", line: "Strong, milky, and best with an Osmania biscuit.", area: "food" },
];

export type Day = { title: string; stops: Place[]; eat: Place[] };
const titles = { old: "the old city", west: "the Golconda side", lake: "around the lake" };

// Which day suits each bite, best first: chai by Golconda, biryani in the old city.
const suits: Record<string, (keyof typeof titles)[]> = { chai: ["west", "lake", "old"], biryani: ["old", "lake", "west"] };

/** Groups picks by side of the city, three stops a day at most, and adds food to the day it's closest to. */
export function planDays(picked: Place[]): Day[] {
  const days: Day[] = [];
  for (const area of ["old", "west", "lake"] as const) {
    const here = picked.filter((p) => p.area === area);
    for (let i = 0; i < here.length; i += 3) days.push({ title: titles[area], stops: here.slice(i, i + 3), eat: [] });
  }
  const food = picked.filter((p) => p.area === "food");
  if (food.length && !days.length) days.push({ title: "eating well", stops: [], eat: [] });
  for (const f of food) (suits[f.id]?.map((a) => days.find((d) => d.title === titles[a])).find(Boolean) ?? days[0]).eat.push(f);
  return days;
}
