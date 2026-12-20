import type { DrawingName } from "@/components/Drawing";

export type MapKey = "wide" | "tall";
type Point = readonly [number, number];
/** A drawn map, not a survey: the lake sits north, Golconda west and the old city south-east. */
export const maps = { wide: { w: 1600, h: 800, road: 46, car: 0.82 }, tall: { w: 800, h: 1230, road: 36, car: 0.66 } } as const;
export const spots: Record<DrawingName | "home", Record<MapKey, Point>> = {
  home: { wide: [810, 385], tall: [400, 590] },
  tombs: { wide: [270, 140], tall: [145, 120] },
  golconda: { wide: [160, 410], tall: [140, 420] },
  chai: { wide: [330, 655], tall: [140, 730] },
  lake: { wide: [690, 115], tall: [400, 120] },
  birla: { wide: [985, 115], tall: [655, 120] },
  charminar: { wide: [1330, 225], tall: [660, 420] },
  laad: { wide: [1430, 535], tall: [660, 730] },
  chowmahalla: { wide: [1080, 655], tall: [540, 1030] },
  biryani: { wide: [690, 655], tall: [270, 1030] },
};

const around = { wide: [112, 96, 128], tall: [96, 100, 150] } as const; // half width, above, below: a landmark with its name
/** How many sample points of a leg run over a landmark it isn't visiting. */
export function crossings(from: Point, ctrl: Point, to: Point, map: MapKey) {
  const [side, up, down] = around[map], pad = maps[map].road / 2, all = Object.values(spots).map((s) => s[map]).filter((s) => s !== from && s !== to);
  let hits = 0;
  for (let i = 1; i < 24; i++) {
    const t = i / 24, q = (k: 0 | 1) => (1 - t) ** 2 * from[k] + 2 * (1 - t) * t * ctrl[k] + t * t * to[k], x = q(0), y = q(1);
    if (all.some((s) => Math.abs(x - s[0]) < side + pad && y > s[1] - up - pad && y < s[1] + down + pad)) hits++;
  }
  return hits;
}

/** The legs of a round trip from the room through the stops, clockwise. Legs bow outwards unless that runs over a landmark. */
export function legs(ids: DrawingName[], map: MapKey) {
  const home = spots.home[map], turn = (p: Point) => Math.atan2(p[1] - home[1], p[0] - home[0]);
  const stops = ids.map((id) => spots[id][map]).sort((a, b) => turn(a) - turn(b));
  // Leave home just after the widest empty side, so the trip never cuts back across itself.
  let start = 0, widest = -1;
  stops.forEach((p, i) => { const gap = (turn(stops[(i + 1) % stops.length]) - turn(p) + Math.PI * 2) % (Math.PI * 2) || Math.PI * 2; if (gap > widest) { widest = gap; start = (i + 1) % stops.length; } });
  const ring = [home, ...stops.slice(start), ...stops.slice(0, start), home];
  const leg = (from: Point, to: Point) => {
    const dx = to[0] - from[0], dy = to[1] - from[1], len = Math.hypot(dx, dy), bow = Math.min(len * 0.2, 88) / len;
    let best = { from, to, ctrl: from as Point, hits: Infinity };
    for (const k of [1, 0.2, -0.8, 2, -1.6, 2.8, -2.6, 3.8, -3.6]) {
      const ctrl: Point = [(from[0] + to[0]) / 2 + dy * bow * k, (from[1] + to[1]) / 2 - dx * bow * k], hits = crossings(from, ctrl, to, map);
      if (hits < best.hits) best = { from, to, ctrl, hits };
      if (!hits) break;
    }
    return best;
  };
  // A leg that can't get round a landmark goes back past the room instead.
  return ring.slice(1).flatMap((to, i) => {
    const direct = leg(ring[i], to);
    if (!direct.hits || ring[i] === home || to === home) return [direct];
    const via = [leg(ring[i], home), leg(home, to)];
    return via[0].hits + via[1].hits < direct.hits ? via : [direct];
  });
}
export const roundTrip = (ids: DrawingName[], map: MapKey) => legs(ids, map).reduce((d, l) => `${d} Q${l.ctrl[0].toFixed(1)} ${l.ctrl[1].toFixed(1)} ${l.to[0]} ${l.to[1]}`, `M${spots.home[map].join(" ")}`);
