import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Group, LinearFilter, LinearSRGBColorSpace, Mesh, NoColorSpace, PerspectiveCamera, PlaneGeometry, Points, Scene, ShaderMaterial, TextureLoader,
  Vector2, Vector3, Vector4, WebGLRenderer, WebGLRenderTarget, type Texture,
} from "three";
import { file } from "@/lib/site";
import { buildCity, CHARMINAR, SIGN } from "./city";
import * as glsl from "./shaders";

const FAR = 120, EYE = 7, SHORE_Z = 6.55; // how far back we stand, how high our eyes are, and where the lake meets the wall
const ease = (from: number, to: number, speed: number, dt: number) => to + (from - to) * Math.exp(-speed * dt);

export type Skyline = { setDay: (day: boolean) => void; destroy: () => void };

/**
 * Hyderabad across the lake. We look through a window fixed at Charminar's distance, so moving the
 * eye slides near and far past each other while the landmarks themselves hold still.
 */
export async function createSkyline(canvas: HTMLCanvasElement, stage: HTMLElement, o: { day: boolean; calm: boolean; onReady: () => void; onLost: () => void }): Promise<Skyline> {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.outputColorSpace = LinearSRGBColorSpace; // the shaders already work in screen colours
  renderer.autoClear = true;
  let dead = false, raf = 0;
  const pause = () => new Promise((r) => setTimeout(r));
  const [{ city, lights }, mark] = await Promise.all([buildCity(pause), new Promise<Texture | null>((r) => new TextureLoader().load(file("/brand/salvia-mark.png"), (t) => { t.colorSpace = NoColorSpace; t.anisotropy = 4; r(t); }, undefined, () => r(null)))]);

  const u = {
    uTime: { value: 0 }, uDay: { value: o.day ? 1 : 0 }, uBuild: { value: o.calm ? 99 : 0 }, uFront: { value: o.calm ? 999 : 0 },
    uCam: { value: new Vector3(0, EYE, FAR) }, uPtr: { value: new Vector3(0, 0, 0) }, uWave: { value: new Vector4(0, 0, 0, 0) }, uMove: { value: new Vector4(o.calm ? -9 : -999, 14, 0, 0) },
    uFocus: { value: new Vector2(CHARMINAR.x, 12) }, uFlip: { value: 0 }, uPx: { value: 10 }, uGlass: { value: new Vector4() }, uMoon: { value: new Vector3(-20, 28, 2) },
    uMirror: { value: null as Texture | null }, uSize: { value: new Vector2() }, uSplash: { value: new Vector3() }, uShore: { value: 0.4 },
  };
  const mat = (vertexShader: string, fragmentShader: string, extra = {}, uniforms = {}) => new ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...u, ...uniforms }, ...extra });
  const scene = new Scene(), world = new Group(), camera = new PerspectiveCamera();
  const tri = new BufferGeometry(); tri.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const sky = new Mesh(tri, mat(glsl.skyVertex, glsl.skyFragment, { depthTest: false, depthWrite: false })); sky.renderOrder = -1;
  const water = new Mesh(new PlaneGeometry(700, FAR - 1 - SHORE_Z).rotateX(-Math.PI / 2).translate(0, 0, (FAR - 1 + SHORE_Z) / 2), mat(glsl.waterVertex, glsl.waterFragment));
  world.add(new Mesh(city, mat(glsl.cityVertex, glsl.cityFragment)), new Points(lights, mat(glsl.lightVertex, glsl.lightFragment, { transparent: true, blending: AdditiveBlending, depthWrite: false })));
  if (mark) world.add(new Mesh(new PlaneGeometry(SIGN.size * 1.1, SIGN.size).translate(SIGN.x, SIGN.y, SIGN.z), mat(glsl.signVertex, glsl.signFragment, { transparent: true, depthWrite: false }, { uMark: { value: mark }, uAt: { value: SIGN.t }, uFoot: { value: new Vector3(SIGN.x, SIGN.y - SIGN.size / 2, SIGN.z) } })));
  scene.add(sky, world, water); scene.traverse((m) => { m.frustumCulled = false; });
  const mirror = new WebGLRenderTarget(2, 2, { minFilter: LinearFilter, magFilter: LinearFilter, samples: 0 }); u.uMirror.value = mirror.texture;

  let w = 1, h = 1, px = 10, left = 0, top = 0, quality = 1;
  const eye = { x: 0, y: EYE, tx: 0, ty: 0 };
  function measure() {
    const r = stage.getBoundingClientRect(), words = stage.querySelector("[data-shore]")!.getBoundingClientRect(); w = r.width; h = r.height;
    const shore = Math.min(Math.max((words.top - r.top) / h - 0.035, 0.44), 0.68) * h; // the water starts just above the words
    px = Math.min((shore - (w < 768 ? 92 : 112)) / CHARMINAR.top, w / 43); // Charminar fits under the menu, and phones still see its neighbours
    left = (w < 768 ? 1.2 : 0) - w / 2 / px; top = EYE - (EYE * FAR) / (FAR - SHORE_Z) + shore / px;
    const ratio = Math.min(devicePixelRatio, w < 768 ? 2 : 1.75) * quality; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false);
    mirror.setSize(Math.max(2, Math.round(w * ratio * 0.5)), Math.max(2, Math.round(h * ratio * 0.5)));
    renderer.getDrawingBufferSize(u.uSize.value); u.uPx.value = px * ratio; u.uShore.value = 1 - shore / h;
    u.uGlass.value.set(left, top - h / px, w / px, h / px);
    const wide = w >= 768; u.uMoon.value.set(left + (w * (wide ? 0.31 : 0.2)) / px, top - EYE - (wide ? h * 0.22 : 128) / px, (wide ? 27 : 19) / px);
  }
  function look() {
    const n = 4, k = n / FAR, r = left + w / px, b = top - h / px; u.uCam.value.set(eye.x, eye.y, FAR);
    camera.position.set(eye.x, eye.y, FAR); camera.updateMatrixWorld();
    camera.projectionMatrix.makePerspective((left - eye.x) * k, (r - eye.x) * k, (top - eye.y) * k, (b - eye.y) * k, n, 420, camera.coordinateSystem); camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }
  function draw() {
    look();
    world.scale.y = -1; world.updateMatrixWorld(); water.visible = false; u.uFlip.value = 1; renderer.setRenderTarget(mirror); renderer.render(scene, camera);
    world.scale.y = 1; world.updateMatrixWorld(); water.visible = true; u.uFlip.value = 0; renderer.setRenderTarget(null); renderer.render(scene, camera);
  }

  // Compile off the main thread where the browser can, so the first frame doesn't stall the page.
  measure(); look(); await renderer.compileAsync(scene, camera).catch(() => {});

  let seen = true, last = 0, clock = 0, lit = -1, car = -60, slow = 0, frames = 0, day = o.day, wave = -1, pointer = 0, touched = 0;
  function frame(now: number) {
    raf = 0; if (dead || !seen || document.hidden) return;
    const dt = Math.min((now - last) / 1000, 0.05); last = now; clock += dt; u.uTime.value = clock; u.uBuild.value += dt;
    if (u.uBuild.value > 2.5 && lit < 0) lit = 0; // the lights come on from Charminar outwards
    if (lit >= 0 && u.uFront.value < 400) { lit += dt; u.uFront.value = 6 + lit * lit * 26 + lit * 12; }
    if (u.uBuild.value > 3.2) { const edge = Math.max(-left, left + w / px) + 8; car += dt * 8.5; if (car < -edge || car > edge) car = -edge; u.uMove.value.x = car; }
    if (u.uFront.value >= 400 && !stage.dataset.built) stage.dataset.built = "true"; // every light is on
    u.uMove.value.y = 15 + Math.sin(clock * 0.06) * 14; u.uMove.value.z = Math.sin(clock * 0.9) * 0.12;
    u.uDay.value += Math.max(-dt / 1.3, Math.min(dt / 1.3, (day ? 1 : 0) - u.uDay.value));
    if (wave >= 0) { wave += dt; u.uWave.value.z = wave; u.uWave.value.w = Math.max(0, 1 - wave / 3.4); if (wave > 3.4) wave = -1; }
    const idle = now - touched > 4000; if (idle) pointer = 0; // with nobody at the wheel, we drift
    const scrolled = Math.min(scrollY / h, 1);
    eye.x = ease(eye.x, idle ? Math.sin(clock * 0.16) * 4 : eye.tx, 2.4, dt); eye.y = ease(eye.y, EYE + (idle ? 0 : eye.ty) + scrolled * 9, 2.4, dt); u.uPtr.value.z = ease(u.uPtr.value.z, pointer, 5, dt);
    draw();
    if (u.uBuild.value > 4 && dt < 0.05) { slow += dt; if (++frames === 50) { if (slow / 50 > 0.021 && quality > 0.5) { quality *= 0.78; measure(); } slow = frames = 0; } } // keep it smooth on modest phones
    raf = requestAnimationFrame(frame);
  }
  const wake = () => { if (!raf && !dead) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  const still = () => { u.uDay.value = day ? 1 : 0; draw(); };

  const offs: (() => void)[] = [], on = (t: EventTarget, e: string, f: (e: never) => void) => { t.addEventListener(e, f as EventListener, { passive: true }); offs.push(() => t.removeEventListener(e, f as EventListener)); };
  const resize = new ResizeObserver(() => { measure(); if (o.calm) still(); else if (seen) draw(); }); resize.observe(stage);
  on(canvas, "webglcontextlost", () => { dead = true; o.onLost(); });
  if (!o.calm) {
    const inView = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); }); inView.observe(stage); offs.push(() => inView.disconnect());
    on(document, "visibilitychange", wake);
    const point = (e: PointerEvent) => { const r = stage.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; return { x: left + x / px, y: top - y / px, fx: x / w - 0.5, fy: 0.5 - y / h }; };
    on(stage, "pointermove", (e: PointerEvent) => { const p = point(e); u.uPtr.value.x = p.x; u.uPtr.value.y = p.y; eye.tx = p.fx * 11; eye.ty = p.fy * 3; pointer = 1; touched = performance.now(); });
    on(stage, "pointerleave", () => { pointer = 0; });
    on(stage, "click", (e: MouseEvent) => {
      if ((e.target as Element).closest("a, button")) return;
      const p = point(e as PointerEvent), under = p.y < EYE - 0.6 ? (EYE * FAR) / (EYE - p.y) : 0, z = under ? FAR - under : SHORE_Z; // a tap on the lake ripples from where it lands
      wave = 0; u.uWave.value.set(p.x, Math.max(p.y, 0), 0, 1); u.uSplash.value.set(under ? eye.x + (p.x - eye.x) * (under / FAR) : p.x, Math.max(z, SHORE_Z), 1);
    });
  }
  draw(); o.onReady(); if (!o.calm) wake();
  return {
    setDay: (d) => { day = d; if (o.calm) still(); },
    destroy: () => { dead = true; cancelAnimationFrame(raf); resize.disconnect(); offs.forEach((f) => f()); scene.traverse((m) => { if (m instanceof Mesh || m instanceof Points) { m.geometry.dispose(); (m.material as ShaderMaterial).dispose(); } }); mark?.dispose(); mirror.dispose(); renderer.dispose(); },
  };
}
