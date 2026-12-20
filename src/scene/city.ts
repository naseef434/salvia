import {
  BoxGeometry, BufferGeometry, CapsuleGeometry, CylinderGeometry, ExtrudeGeometry, IcosahedronGeometry, InterleavedBuffer, InterleavedBufferAttribute,
  LatheGeometry, Matrix4, Path, PlaneGeometry, Shape, ShapeGeometry, SphereGeometry, SplineCurve, TorusGeometry, Vector2, Vector3,
} from "three";

/** What a surface is made of. The shader turns these into colour by night and by day. */
const WALL = 0, STONE = 1, MARBLE = 2, GLOW = 3, DARK = 4, HILL = 5, PAINT = 6, QUAY = 7;
/** Things that move are drawn at the origin and placed by the shader. */
const CAR = 1, BOAT = 2, KITE = 3;
const GROUND = 1.3, TAU = Math.PI * 2, STRIDE = 18;

type Piece = { kind: number; t?: number; seed?: number; base?: number; win?: [number, number]; move?: number; x?: number; y?: number; z?: number; ry?: number };
type Light = { x: number; y: number; z: number; size: number; t?: number; move?: number; tone?: number };

/** Collects every piece of the city into one buffer, so the whole skyline is a single draw call. */
class Kit {
  parts: Float32Array[] = []; lights: number[] = []; frame = new Matrix4(); base = GROUND;
  private m = new Matrix4(); private v = new Vector3(); private n = new Vector3();

  at(x: number, y: number, z: number, s = 1) { this.frame.makeScale(s, s, s).setPosition(x, y, z); this.base = y; return this; }

  /** `t` is when the piece lands, in seconds. Below zero it's there from the start. */
  add(source: BufferGeometry, { kind, t = -1, seed = 0.5, base = this.base, win, move = 0, x = 0, y = 0, z = 0, ry = 0 }: Piece) {
    const g = source.index ? source.toNonIndexed() : source, pos = g.attributes.position, nor = g.attributes.normal, out = new Float32Array(pos.count * STRIDE);
    this.m.makeRotationY(ry).setPosition(x, y, z).premultiply(this.frame);
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity];
    for (let i = 0, o = 0; i < pos.count; i++, o += STRIDE) {
      const lx = pos.getX(i), ly = pos.getY(i), lz = pos.getZ(i), nx = nor.getX(i);
      this.v.set(lx, ly, lz).applyMatrix4(this.m); this.n.set(nx, nor.getY(i), nor.getZ(i)).transformDirection(this.m);
      out.set([this.v.x, this.v.y, this.v.z, this.n.x, this.n.y, this.n.z], o);
      out.set([t, kind, seed, base], o + 9);
      if (win) out.set([Math.abs(nx) > 0.5 ? lz : lx, ly, win[0], win[1]], o + 13);
      out[o + 17] = move;
      lo[0] = Math.min(lo[0], this.v.x); lo[1] = Math.min(lo[1], this.v.y); lo[2] = Math.min(lo[2], this.v.z); hi[0] = Math.max(hi[0], this.v.x); hi[1] = Math.max(hi[1], this.v.z);
    }
    const cx = (lo[0] + hi[0]) / 2, cz = (lo[2] + hi[1]) / 2; // each piece grows from the middle of its own foot
    for (let o = 6; o < out.length; o += STRIDE) { out[o] = cx; out[o + 1] = lo[1]; out[o + 2] = cz; }
    this.parts.push(out);
  }
  /** The same piece on all four sides of a square building. */
  four(g: BufferGeometry, p: Piece) { for (let i = 0; i < 4; i++) this.add(g, { ...p, ry: (i * Math.PI) / 2 }); }
  light({ x, y, z, size, t = -1, move = 0, tone = 0 }: Light) { this.v.set(x, y, z).applyMatrix4(this.frame); this.lights.push(this.v.x, this.v.y, this.v.z, size, t, move, tone); }

  finish() {
    const all = new Float32Array(this.parts.reduce((n, p) => n + p.length, 0)); let at = 0;
    for (const p of this.parts) { all.set(p, at); at += p.length; }
    const city = new BufferGeometry(), b = new InterleavedBuffer(all, STRIDE);
    for (const [name, size, off] of [["position", 3, 0], ["normal", 3, 3], ["aC", 3, 6], ["aD", 4, 9], ["aW", 4, 13], ["aM", 1, 17]] as const) city.setAttribute(name, new InterleavedBufferAttribute(b, size, off));
    const lights = new BufferGeometry(), l = new InterleavedBuffer(new Float32Array(this.lights), 7);
    lights.setAttribute("position", new InterleavedBufferAttribute(l, 3, 0)); lights.setAttribute("aL", new InterleavedBufferAttribute(l, 4, 3));
    return { city, lights };
  }
}

/* Shapes -------------------------------------------------------------- */
const box = (w: number, h: number, d: number) => new BoxGeometry(w, h, d).translate(0, h / 2, 0);
const tube = (top: number, bottom: number, h: number, sides = 14, open = true) => new CylinderGeometry(top, bottom, h, sides, 1, open).translate(0, h / 2, 0);
const lathe = (pts: [number, number][], sides = 20) => new LatheGeometry(pts.map(([x, y]) => new Vector2(x, y)), sides);
const curve = (pts: [number, number][], steps: number) => new SplineCurve(pts.map(([x, y]) => new Vector2(x, y))).getPoints(steps).map((p) => [Math.max(p.x, 0), p.y] as [number, number]);
const extrude = (s: Shape | Shape[], depth: number, seg = 6) => new ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: seg });
/** The pointed arch that turns up all over the city. */
function arch<T extends Path>(path: T, w: number, h: number, x = 0, y = 0) {
  const s = y + h - w * 0.72, r = w / 2;
  path.moveTo(x - r, y); path.lineTo(x - r, s); path.bezierCurveTo(x - r, s + w * 0.34, x - w * 0.24, y + h - w * 0.12, x, y + h);
  path.bezierCurveTo(x + w * 0.24, y + h - w * 0.12, x + r, s + w * 0.34, x + r, s); path.lineTo(x + r, y); path.closePath(); return path;
}
const row = (n: number, span: number, w: number, h: number) => Array.from({ length: n }, (_, i) => arch(new Shape(), w, h, (i - (n - 1) / 2) * (span / n)));
const arcade = (n: number, span: number, w: number, h: number, z: number) => new ShapeGeometry(row(n, span, w, h), 4).translate(0, 0, z);
const crest = (n: number, span: number, h: number, z: number) => extrude(row(n, span, (span / n) * 0.72, h), 0.22, 2).translate(0, 0, z - 0.22);
const onion = (r: number, h: number, sides = 28) => lathe(curve([[0.84, 0], [0.97, 0.1], [1, 0.25], [0.94, 0.46], [0.76, 0.66], [0.47, 0.82], [0.2, 0.93], [0.06, 1]], 20).map(([x, y]) => [x * r, y * h]), sides);
const finial = (h: number) => lathe([[0.1, 0], [0.22, h * 0.16], [0.07, h * 0.3], [0.17, h * 0.45], [0.05, h * 0.58], [0.02, h]], 8);
const balcony = (r: number) => lathe([[r, 0], [r + 0.1, 0.1], [r + 0.42, 0.5], [r + 0.5, 0.58], [r + 0.5, 1], [r + 0.4, 1], [r * 0.6, 0.95]], 16);

/* Landmarks ------------------------------------------------------------ */
export const CHARMINAR = { x: 10, top: 34.6 };
function charminar(k: Kit) {
  k.at(CHARMINAR.x, GROUND, 0); const t = 0.55, S = { kind: STONE, seed: 0.4 };
  k.add(box(14.4, 0.5, 14.4), { ...S, t });
  const wall = new Shape([new Vector2(-6, 0), new Vector2(6, 0), new Vector2(6, 12.6), new Vector2(-6, 12.6)]); wall.holes.push(arch(new Path(), 6.7, 10.6));
  k.four(extrude(wall, 1.1, 10).translate(0, 0.5, 4.9), { ...S, t: t + 0.2 });
  const frame = arch(new Shape(), 8, 11.5); frame.holes.push(arch(new Path(), 7.2, 10.95)); k.four(extrude(frame, 0.22, 10).translate(0, 0.5, 6), { ...S, seed: 1, t: t + 0.55 });
  k.add(box(10, 0.4, 10), { ...S, t: t + 0.5, y: 11.6 });
  k.four(new CylinderGeometry(0.62, 0.62, 0.16, 20).rotateX(Math.PI / 2).translate(0, 12.15, 6.3), { kind: MARBLE, seed: 1, base: GROUND + 11.6, t: t + 1 }); // the clocks
  for (const [len, turn] of [[0.5, -0.5], [0.36, 1.15]] as const) k.four(new BoxGeometry(0.09, len, 0.05).translate(0, len / 2 - 0.04, 0).rotateZ(turn).translate(0, 12.15, 6.42), { kind: DARK, t: t + 1 });
  k.add(box(13, 0.45, 13), { ...S, t: t + 0.75, y: 13.1 });
  k.add(box(12, 2.6, 12), { ...S, t: t + 0.9, y: 13.55 }); k.four(arcade(9, 9.6, 0.78, 1.85, 6.04).translate(0, 13.85, 0), { kind: GLOW, t: t + 1.2 });
  k.add(box(12.9, 0.4, 12.9), { ...S, t: t + 1.05, y: 16.15 });
  k.add(box(11.7, 1.8, 11.7), { ...S, t: t + 1.2, y: 16.55 }); k.four(arcade(13, 9.8, 0.5, 1.2, 5.89).translate(0, 16.8, 0), { kind: GLOW, t: t + 1.4 });
  k.add(box(12.7, 0.35, 12.7), { ...S, t: t + 1.35, y: 18.35 }); k.four(crest(15, 10, 1, 6.2).translate(0, 18.7, 0), { ...S, t: t + 1.5 });
  k.add(box(4.6, 1.9, 4.6), { ...S, t: t + 1.4, y: 18.7 }); k.add(onion(1.5, 1.9, 16), { ...S, t: t + 1.6, y: 20.6 });
  const tiers: [number, number, number][] = [[0, 12.9, 1.06], [13.8, 4.3, 0.94], [19, 4.1, 0.84], [24, 3.4, 0.76]];
  for (const x of [-6.1, 6.1]) for (const z of [-6.1, 6.1]) {
    tiers.forEach(([y, h, r], i) => {
      const at = t + 0.35 + i * 0.32;
      k.add(tube(r * 0.95, r, h + 0.2), { ...S, t: at, x, y, z }); k.add(balcony(r * 0.95), { ...S, t: at + 0.16, x, y: y + h, z });
      if (i) for (let a = 0; a < 8; a++) k.add(new ShapeGeometry(arch(new Shape(), r * 0.46, h * 0.62), 3).translate(0, h * 0.18, r + 0.03), { kind: GLOW, t: at + 0.2, x, y, z, ry: (a * TAU) / 8 });
    });
    k.add(tube(0.64, 0.68, 0.9), { ...S, t: t + 1.75, x, y: 28.3, z }); k.add(onion(0.98, 2.8, 18), { ...S, t: t + 1.9, x, y: 29.1, z }); k.add(finial(1.7), { ...S, t: t + 2, x, y: 31.8, z });
  }
}

function tomb(k: Kit) {
  k.at(-19, GROUND, -11); const t = 0.75, S = { kind: STONE, seed: 0.3 };
  k.add(box(17.5, 1.1, 17.5), { ...S, t });
  const tier = (w: number, h: number, y: number, n: number, at: number, aw: number, post: number) => {
    k.add(box(w, h, w), { ...S, t: at, y }); k.four(arcade(n, w * 0.9, aw, h * 0.68, w / 2 + 0.04).translate(0, y + 0.25, 0), { kind: GLOW, t: at + 0.3 });
    k.add(box(w + 0.8, 0.4, w + 0.8), { ...S, t: at + 0.2, y: y + h }); k.four(crest(Math.round(w * 1.3), w, 0.85, w / 2 + 0.2).translate(0, y + h + 0.4, 0), { ...S, t: at + 0.4 });
    for (const x of [-1, 1]) for (const z of [-1, 1]) { const p = { x: (x * w) / 2, z: (z * w) / 2 }; k.add(tube(0.42, 0.52, h + post, 10), { ...S, t: at + 0.3, y, ...p }); k.add(balcony(0.4).scale(0.8, 0.8, 0.8), { ...S, t: at + 0.4, y: y + h + post * 0.55, ...p }); k.add(onion(0.62, 1.3, 12), { ...S, t: at + 0.5, y: y + h + post, ...p }); }
  };
  tier(13, 5, 1.1, 7, t + 0.2, 1.15, 2.2); tier(8.8, 2.7, 6.5, 6, t + 0.6, 0.85, 1.5);
  k.add(tube(4, 4, 1, 28), { ...S, t: t + 1, y: 9.6 }); k.add(lathe([[4, 0], [4.6, 0.35], [4.75, 0.75], [4.1, 0.85]], 28), { ...S, t: t + 1.15, y: 10.1 });
  k.add(onion(4.75, 8.6, 36), { ...S, t: t + 1.3, y: 10.8 }); k.add(finial(2.2), { ...S, t: t + 1.6, y: 19.2 });
}

/** A hill as a grid of flat facets. `h` gives its height. */
function hill(k: Kit, w: number, d: number, nx: number, nz: number, h: (x: number, z: number) => number) {
  const g = new PlaneGeometry(w, d, nx, nz).rotateX(-Math.PI / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, h(p.getX(i), p.getZ(i)) - 0.5);
  const flat = g.toNonIndexed(); flat.computeVertexNormals(); k.add(flat, { kind: HILL });
}

function golconda(k: Kit, rand: () => number) {
  k.at(-79, GROUND, -60); const top = 16, A = 18, B = 13, S = { kind: STONE, seed: 0.8 };
  hill(k, 110, 56, 44, 20, (x, z) => top * Math.exp(-((x / A) ** 2) - (z / B) ** 2) + 5 * Math.exp(-(((x - 27) / 13) ** 2) - (z / 11) ** 2) + Math.sin(x * 1.7 + z) * 0.35 + Math.cos(z * 2.1 - x * 0.6) * 0.35);
  for (const [i, level] of [2.6, 6.6, 10.8].entries()) {
    const r = Math.sqrt(Math.log(top / level)), n = 34 - i * 8, pt = (j: number) => { const a = -0.12 * Math.PI + (j / n) * 1.24 * Math.PI; return [A * r * Math.cos(a), B * r * Math.sin(a)] as const; };
    for (let j = 0; j < n; j++) {
      const [x1, z1] = pt(j), [x2, z2] = pt(j + 1), len = Math.hypot(x2 - x1, z2 - z1), p = { x: (x1 + x2) / 2, z: (z1 + z2) / 2, ry: -Math.atan2(z2 - z1, x2 - x1) }, t = 0.35 + i * 0.35 + j * 0.02;
      k.add(box(len + 0.2, 2.3, 0.7), { ...S, t, y: level - 0.9, base: GROUND + level - 1, ...p }); k.add(crest(Math.max(2, Math.round(len / 0.9)), len, 0.7, 0.3), { ...S, t: t + 0.15, y: level + 1.4, base: GROUND + level - 1, ...p });
      if (j % 5 === 0) k.add(tube(1.15, 1.35, 3.4, 12, false), { ...S, t: t + 0.1, x: x1, y: level - 1.1, z: z1, base: GROUND + level - 1 });
    }
  }
  const high = { ...S, base: GROUND + top - 2 };
  k.add(box(9, 3.4, 6), { ...high, t: 1.5, y: top - 1.6 }); k.add(arcade(5, 8.4, 1, 2.3, 3.04), { kind: GLOW, t: 1.8, y: top - 1.3 }); k.add(crest(11, 9, 0.8, 3.1), { ...high, t: 1.8, y: top + 1.8 });
  k.add(box(5, 2.2, 4), { ...high, t: 1.75, y: top + 1.8 }); k.add(arcade(3, 4.6, 0.95, 1.6, 2.04), { kind: GLOW, t: 1.95, y: top + 2 }); k.add(crest(7, 5, 0.7, 2.1), { ...high, t: 1.95, y: top + 4 });
  for (let i = 0; i < 26; i++) { const s = 0.7 + rand() * 1.7, x = -42 + rand() * 92; k.add(new IcosahedronGeometry(s, 1).scale(1.2, 0.85, 1), { kind: HILL, seed: rand(), x, y: s * 0.4, z: 14 + rand() * 12 }); } // the Deccan's boulders
}

function birla(k: Kit) {
  k.at(-47, GROUND, -44); const top = 10.5, S = { kind: MARBLE, base: GROUND + top - 1 };
  hill(k, 60, 34, 26, 14, (x, z) => top * Math.exp(-((x / 13) ** 4) * 0.8 - (z / 11) ** 2) + Math.sin(x * 1.3 + z * 1.9) * 0.4);
  const spire = (r: number, h: number) => { // ribbed, leaning in, like the temple towers
    const g = lathe(curve([[1, 0], [1.02, 0.12], [0.93, 0.38], [0.74, 0.64], [0.48, 0.84], [0.32, 0.93]], 12).map(([x, y]) => [x * r, y * h]), 32), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const f = 1 + 0.1 * Math.cos(Math.atan2(p.getZ(i), p.getX(i)) * 8); p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f); }
    g.computeVertexNormals(); return g;
  };
  k.add(box(20, 1, 12), { ...S, t: 0.7, y: top - 1 }); k.add(box(14, 3.2, 8), { ...S, t: 0.9, y: top }); k.add(arcade(7, 13.4, 1.1, 2.3, 4.04), { kind: GLOW, t: 1.2, y: top + 0.2 });
  for (const [x, r, h, y, t] of [[0, 3, 13, 3.2, 1.2], [-5.4, 1.7, 7, 3.2, 1.4], [5.4, 1.7, 7, 3.2, 1.5]] as const) {
    k.add(spire(r, h), { ...S, t, x, y: top + y }); k.add(new SphereGeometry(r * 0.42, 14, 8).scale(1, 0.5, 1), { ...S, t: t + 0.3, x, y: top + y + h * 0.95 }); k.add(finial(r * 0.75), { kind: PAINT, t: t + 0.4, x, y: top + y + h * 0.96 });
  }
}

function buddha(k: Kit) {
  k.at(-4.6, 0, 15); const S = { kind: MARBLE, base: 2.5, seed: 0.15 }, H = { ...S, seed: 1 };
  k.add(tube(4.2, 4.6, 0.9, 28, false), { kind: QUAY, t: 1 }); k.add(tube(2.9, 3.1, 0.8, 24, false), { ...S, t: 1.1, y: 0.9 });
  k.add(lathe([[2.1, 0], [2.6, 0.35], [2.1, 0.7], [2.35, 1.05], [0, 1.06]], 24), { ...S, t: 1.25, y: 1.7 });
  const robe = lathe(curve([[1.28, 0], [1.34, 0.3], [1.16, 1.5], [1.14, 3], [1.28, 4.5], [1.4, 5.35], [1.18, 5.95], [0.6, 6.35], [0.36, 6.6], [0.34, 7.1]], 28), 40), p = robe.attributes.position;
  for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), f = 1 + 0.035 * Math.sin(a * 15 + p.getY(i) * 0.9); p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f * 0.72); }
  robe.computeVertexNormals();
  k.add(robe, { ...S, t: 1.4, y: 2.75 }); k.add(new SphereGeometry(0.62, 18, 14).scale(0.92, 1.12, 0.95), { ...H, t: 1.75, y: 10.3 }); k.add(new SphereGeometry(0.63, 18, 10, 0, TAU, 0, 1.5).rotateX(-0.5).scale(0.98, 1.14, 1), { ...S, seed: -0.9, t: 1.8, y: 10.36, z: -0.05 }); k.add(new SphereGeometry(0.27, 12, 8), { ...S, seed: -0.6, t: 1.85, y: 11.1 });
  for (const x of [-0.58, 0.58]) k.add(new SphereGeometry(0.15, 8, 8).scale(0.6, 1.9, 0.8), { ...H, t: 1.85, x, y: 10.15 });
  for (let i = 0; i < 5; i++) {
    const fold = new TorusGeometry(0.42 + i * 0.25, 0.05, 5, 22, Math.PI).rotateZ(Math.PI).scale(0.78, 1.25, 1), q = fold.attributes.position;
    for (let j = 0; j < q.count; j++) q.setZ(j, q.getZ(j) + 0.99 * Math.sqrt(Math.max(0.04, 1 - (q.getX(j) / 1.5) ** 2)) - i * 0.015);
    k.add(fold, { ...S, seed: -0.35, t: 1.7 + i * 0.03, y: 8.95 - i * 0.2 });
  }
  k.add(new CapsuleGeometry(0.31, 2, 4, 10).rotateZ(-0.2), { ...S, t: 1.6, x: -1.26, y: 7.15, z: 0.1 }); k.add(new CapsuleGeometry(0.26, 1.5, 4, 10).rotateX(0.35), { ...H, t: 1.7, x: -1.14, y: 6.95, z: 1.1 }); k.add(new SphereGeometry(0.34, 10, 8).scale(0.85, 1.45, 0.45), { ...H, t: 1.8, x: -1.14, y: 8.3, z: 1.5 });
  k.add(new CapsuleGeometry(0.31, 2.5, 4, 10).rotateZ(0.16), { ...S, t: 1.6, x: 1.26, y: 6.95, z: 0.1 }); k.add(new SphereGeometry(0.27, 10, 8).scale(0.8, 1.2, 0.8), { ...H, t: 1.8, x: 1.5, y: 5.35, z: 0.25 });
}

/** Where you sleep: a small white house by the lake with the Salvia mark on its roof. */
export const SIGN = { x: 25.4, y: 14.4, z: 1.2, size: 4.4, t: 2.1 };
function stay(k: Kit) {
  k.at(SIGN.x, GROUND, -3); const S = { kind: MARBLE, seed: 1 };
  for (let f = 0; f < 3; f++) {
    const y = f * 2.9, t = 0.9 + f * 0.25;
    k.add(box(9, 2.7, 7), { ...S, t, y, base: GROUND + y - 1, win: f ? [1.5, 2.7] : undefined }); k.add(box(9.9, 0.25, 8.6), { ...S, t: t + 0.1, y: y + 2.7, z: 0.4 });
    for (let i = 0; i < 5; i++) k.add(tube(0.13, 0.13, 2.7, 8), { ...S, t: t + 0.15, x: -4.5 + i * 2.25, y, z: 4.3 });
    if (f) k.add(box(9.6, 0.1, 0.1), { kind: DARK, t: t + 0.2, y: y + 0.95, z: 4.5 });
  }
  k.add(arcade(4, 9, 1.2, 2.1, 3.54), { kind: GLOW, t: 1.3 }); k.add(crest(13, 9.6, 0.7, 4.6), { ...S, t: 1.7, y: 8.65 });
  for (const x of [-1.3, 1.3]) k.add(box(0.14, 1.9, 0.14), { kind: DARK, t: 1.9, x, y: 8.6, z: 4 });
}

function bridge(k: Kit) {
  k.at(0, GROUND, -20); const S = { kind: MARBLE, seed: 0.9 };
  k.add(box(90, 0.6, 3), { ...S, t: 1.1, x: 93, y: 3.4 });
  for (const [i, px] of [56, 80].entries()) {
    const t = 1.2 + i * 0.3; k.add(tube(0.45, 0.85, 21, 8, false), { ...S, t, x: px }); k.light({ x: px, y: 21.6, z: 0, size: 3, t: 3, tone: 2 });
    for (let c = 1; c <= 9; c++) for (const side of [-1, 1]) {
      const dx = c * 1.28 * side, y1 = 9.5 + c * 1.2, len = Math.hypot(dx, y1 - 4);
      k.add(new BoxGeometry(0.09, len, 0.09).rotateZ(Math.atan2(dx, y1 - 4)), { ...S, t: t + 0.3 + c * 0.05, x: px + dx / 2, y: (y1 + 4) / 2 });
    }
  }
}

/* The city in between -------------------------------------------------- */
function houses(k: Kit, rand: () => number) {
  const rows: [number, number, number, number][] = [[-8, 1.6, 3.4, 0.9], [-21, 3, 6, 1], [-34, 4, 8.5, 1.05], [-52, 5, 11, 1.2]];
  k.at(0, GROUND, 0);
  for (const [r, [z, low, high, cell]] of rows.entries()) for (let x = -118 - r * 12; x < 118 + r * 12; ) {
    const n = 3 + Math.floor(rand() * 4), w = n * cell * 1.1, c = x + w / 2; x += w + (rand() < 0.25 ? 1.4 : 0.15);
    if (r === 0 && ((c > -30 && c < -8) || (c > 1 && c < 32))) continue; // leave room for the landmarks
    if (r === 1 && c > -31 && c < -7) continue;
    const floors = Math.max(1, Math.round((low + rand() * (high - low)) / (cell * 1.35))), h = floors * cell * 1.35, seed = rand(), t = 0.3 + Math.abs(c) * 0.011 + rand() * 0.6 + r * 0.05, d = cell * 1.1 * 4, p = { seed, x: c, z: z - rand() * 4 };
    k.add(box(w, h, d), { kind: WALL, t, win: [cell * 1.1, cell * 1.35], ...p }); k.add(box(w + 0.25, 0.4, d + 0.25), { kind: WALL, t: t + 0.12, y: h, ...p });
    const extra = rand(), on = { t: t + 0.25, y: h + 0.4, seed, z: p.z, x: c + (rand() - 0.5) * w * 0.5 };
    if (extra < 0.3) { k.add(tube(0.55, 0.55, 0.9, 10, false), { kind: DARK, ...on, y: h + 1 }); k.add(box(1, 0.6, 1), { kind: DARK, ...on }); } // rooftop water tanks
    else if (extra < 0.42) { k.add(tube(0.7, 0.7, 0.5, 12), { kind: WALL, ...on }); k.add(onion(0.95, 1.7, 14), { kind: WALL, ...on, y: h + 0.85 }); }
    else if (extra < 0.6) k.add(box(w * 0.45, cell * 1.35, d * 0.6), { kind: WALL, win: [cell * 1.1, cell * 1.35], ...on });
  }
}

function towers(k: Kit, rand: () => number) {
  k.at(0, GROUND, -88);
  const list: [number, number, number][] = [[-38, 4, 15], [-27, 5, 21], [-15, 4, 17], [-4, 5, 13], [27, 5, 25], [35, 4, 33], [43, 6, 23], [52, 4, 38], [60, 5, 29], [69, 4, 35], [78, 6, 22], [88, 4, 30], [99, 5, 25], [111, 4, 33], [124, 5, 20], [-142, 5, 18], [-128, 4, 24]];
  for (const [i, [x, n, tall]] of list.entries()) {
    const w = n * 1.5, c = 4, steps = Math.ceil(tall / c), seed = rand(), round = i % 5 === 3, z = -rand() * 14;
    for (let s = 0; s < steps; s++) {
      const thin = s > steps - 3 && i % 2 ? 0.72 : 1, t = 0.4 + i * 0.03 + s * 0.13;
      k.add(round ? tube(w * 0.52, w * 0.52, c, 20, false) : box(w * thin, c, 6 * thin), { kind: WALL, t, seed, win: [1.5, 1.333], x, y: s * c, z });
    }
    if (i % 3 === 1) { k.add(box(0.3, 5, 0.3), { kind: DARK, t: 2, x, y: steps * c, z }); k.light({ x, y: steps * c + 5.2, z, size: 2.6, t: 2.4, tone: 2 }); }
  }
}

function lakeside(k: Kit, rand: () => number) {
  k.at(0, 0, 0);
  k.add(box(360, GROUND, 136), { kind: HILL, z: -62.5 }); k.add(box(360, GROUND + 0.25, 1.1), { kind: QUAY, z: 6 }); k.add(box(230, 0.08, 0.08), { kind: DARK, y: 2.35, z: 6 });
  for (let x = -112; x <= 112; x += 2) k.add(box(0.08, 0.85, 0.08), { kind: DARK, x, y: GROUND + 0.2, z: 6 });
  for (let i = -18; i <= 18; i++) { // the necklace of lamps lights from the middle out
    const x = i * 6 + 1, t = 1.2 + Math.abs(i) * 0.05; k.add(box(0.12, 3.6, 0.12), { kind: DARK, t, x, y: GROUND, z: 5.4 }); k.add(new SphereGeometry(0.2, 8, 6), { kind: GLOW, t, x, y: GROUND + 3.7, z: 5.4 }); k.light({ x, y: GROUND + 3.7, z: 5.5, size: 3.4, t: 2.3 + Math.abs(i) * 0.07 });
  }
  for (const x of [-57, -50.5, -44, -38, -31.5, -9.4, 20.4, 32.6, 38.5, 45, 52]) { // palms
    const h = 5.5 + rand() * 3, lean = (rand() - 0.5) * 0.14, t = 0.9 + rand() * 0.8, p = { kind: DARK, t, x: x + rand() * 2, y: GROUND, z: 1 + rand() * 2 };
    k.add(tube(0.12, 0.2, h, 6).rotateZ(lean), p);
    for (let a = 0; a < 9; a++) {
      const leaf = new PlaneGeometry(2.7, 0.55, 5, 1).rotateX(-Math.PI / 2).translate(1.35, 0, 0), q = leaf.attributes.position;
      for (let i = 0; i < q.count; i++) { const u = q.getX(i) / 2.7; q.setY(i, u * 0.9 - u * u * 2.1 - Math.abs(q.getZ(i)) * 0.5); q.setZ(i, q.getZ(i) * Math.sin(Math.min(u + 0.15, 1) * 2.9)); }
      k.add(both(leaf).rotateY((a / 9) * TAU + rand() * 0.3).translate(-Math.sin(lean) * h, h * Math.cos(lean), 0), { ...p, t: t + 0.3 });
    }
  }
}
/** Paper-thin shapes need a second side. */
function both(g: BufferGeometry) {
  const a = (g.index ? g.toNonIndexed() : g).clone(), n = a.attributes.position.count, pos = new Float32Array(n * 6);
  for (let i = 0; i < n; i++) for (const [o, j] of [[0, i], [n, n - 1 - i]]) pos.set([a.attributes.position.getX(j), a.attributes.position.getY(j), a.attributes.position.getZ(j)], (o + i) * 3);
  const out = new BufferGeometry(); out.setAttribute("position", new InterleavedBufferAttribute(new InterleavedBuffer(pos, 3), 3, 0)); out.setAttribute("normal", new InterleavedBufferAttribute(new InterleavedBuffer(new Float32Array(n * 6), 3), 3, 0)); out.computeVertexNormals(); return out;
}

function moving(k: Kit) {
  k.at(0, GROUND + 0.05, 3.4, 1.35); const C = { move: CAR };
  const body = new Shape(); body.moveTo(-1.9, 0.32); body.lineTo(-1.92, 0.8); body.quadraticCurveTo(-1.85, 0.95, -1.4, 0.98); body.lineTo(-0.85, 1.4); body.quadraticCurveTo(-0.1, 1.5, 0.45, 1.38); body.lineTo(1.05, 0.96); body.quadraticCurveTo(1.85, 0.9, 1.95, 0.62); body.lineTo(1.93, 0.32); body.closePath();
  k.add(extrude(body, 1.5, 4).translate(0, 0, -0.75), { ...C, kind: PAINT });
  const glass = new Shape(); glass.moveTo(-1.12, 1); glass.lineTo(-0.74, 1.33); glass.quadraticCurveTo(-0.1, 1.41, 0.36, 1.31); glass.lineTo(0.82, 0.98); glass.closePath(); k.add(both(new ShapeGeometry(glass, 4)).translate(0, 0, 0.77), { ...C, kind: DARK });
  for (const x of [-1.15, 1.2]) k.add(new CylinderGeometry(0.34, 0.34, 1.6, 16).rotateX(Math.PI / 2), { ...C, kind: DARK, x, y: 0.34 });
  k.light({ x: 2, y: 0.65, z: 0.8, size: 3.2, move: CAR, tone: 1 }); k.light({ x: 4.6, y: 0.25, z: 0.8, size: 5, move: CAR }); k.light({ x: -1.95, y: 0.75, z: 0.8, size: 1.5, move: CAR });

  k.at(0, 0, 25); const B = { move: BOAT }, hull = new Shape(); hull.moveTo(-2.2, 0.75); hull.quadraticCurveTo(-1.8, -0.1, -0.8, -0.1); hull.lineTo(1.1, -0.1); hull.quadraticCurveTo(2.2, 0.1, 2.7, 1.05); hull.quadraticCurveTo(0.5, 0.45, -2.2, 0.75);
  k.add(extrude(hull, 1.1, 8).translate(0, 0, -0.55), { ...B, kind: PAINT }); k.add(box(2.1, 0.12, 1.2), { ...B, kind: MARBLE, x: -0.2, y: 1.75 });
  for (const x of [-1.1, 0.7]) k.add(box(0.07, 1.3, 0.07), { ...B, kind: DARK, x, y: 0.5, z: 0.45 });
  k.light({ x: -0.2, y: 1.45, z: 0.4, size: 2.6, move: BOAT });

  k.at(0, 0, -10); const kite = new Shape([new Vector2(0, -1), new Vector2(0.85, 0.05), new Vector2(0, 0.85), new Vector2(-0.85, 0.05)]), tail = new Shape([new Vector2(0, -0.9), new Vector2(0.34, -1.5), new Vector2(-0.34, -1.5)]);
  for (const [i, [x, y, s, r]] of ([[-33, 33, 1.15, 0.3], [-10.5, 27, 0.9, -0.25], [1, 31.5, 0.8, 0.4], [32, 29, 1.2, 0.2], [46, 36, 0.9, -0.3]] as const).entries()) { // Hyderabad flies kites at Sankranti
    const p = { move: KITE, seed: i / 5, x, y }; k.add(both(new ShapeGeometry(kite)).scale(s, s, s).rotateZ(r), { ...p, kind: i % 2 ? MARBLE : PAINT }); k.add(both(new ShapeGeometry(tail)).scale(s, s, s).rotateZ(r), { ...p, kind: i % 2 ? PAINT : MARBLE });
  }
}

/** Builds the skyline a landmark at a time, letting the page breathe in between. */
export async function buildCity(pause: () => Promise<unknown>) {
  let s = 20261220; const rand = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const k = new Kit();
  for (const part of [lakeside, houses, charminar, tomb, golconda, birla, buddha, stay, bridge, towers, moving]) { part(k, rand); await pause(); }
  return k.finish();
}
