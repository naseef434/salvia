// `node scripts/check-routes.ts`: every combination of places, on both maps, looking for roads that run over a landmark.
import { places, planDays } from "../src/lib/places.ts";
import { legs, type MapKey } from "../src/lib/route.ts";
for (const map of ["wide", "tall"] as MapKey[]) {
  let trips = 0, bad = 0; const worst = new Map<string, number>();
  for (let m = 1; m < 1 << places.length; m++) for (const d of planDays(places.filter((_, i) => m & (1 << i)))) {
    const ids = [...d.stops, ...d.eat].map((p) => p.id), hits = Math.max(...legs(ids, map).map((l) => l.hits)); trips++;
    if (hits > 0) { bad++; worst.set(ids.join(" + "), hits); }
  }
  console.log(map, trips, "day trips,", bad, "touch a landmark", [...worst].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => `${k} (${v}/23)`).join("; "));
}
