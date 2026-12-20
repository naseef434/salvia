// Three colours, as everywhere else on the site: ink, white and the logo's gold. Every shade below is a mix of them.
const common = /* glsl */ `
  const vec3 INK = vec3(.0706), GOLD = vec3(.784, .663, .42), WHITE = vec3(1.);
  uniform float uTime, uDay, uBuild, uFront;
  uniform vec3 uCam, uPtr; uniform vec4 uWave, uMove; uniform vec2 uFocus;
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
  vec3 horizon() { return mix(mix(INK, GOLD, .3), vec3(.975, .96, .93), uDay); }
  // Where a point sits on the glass of the window we look through, which is what the pointer touches.
  vec2 glass(vec3 p) { return uCam.xy + (p.xy - uCam.xy) * uCam.z / (uCam.z - p.z); }
`;
const move = /* glsl */ `
  float land(float t) { float s = clamp((uBuild - t) / .7, 0., 1.) - 1.; return 1. + 2.2 * s * s * s + 1.2 * s * s; }
  vec3 drive(vec3 p, float m, float seed) {
    if (m > 2.5) return p + vec3(sin(uTime * .5 + seed * 9.) * 1.5, sin(uTime * .8 + seed * 17.) * .8, 0.);
    if (m > 1.5) return p + vec3(uMove.y, uMove.z, 0.);
    if (m > .5) return p + vec3(uMove.x, 0., 0.);
    return p;
  }
`;

export const cityVertex = /* glsl */ `
  attribute vec3 aC; attribute vec4 aD, aW; attribute float aM;
  varying vec3 vP, vN; varying vec4 vD, vW; varying vec2 vG;
  ${common}${move}
  void main() {
    float e = aD.x < 0. ? 1. : land(aD.x), on = step(.0001, e);
    vec3 p = aC + (position - aC) * vec3(mix(.3, 1., e), e, mix(.3, 1., e)) * on;
    p.y += (1. - e) * 3.2 * on;
    p = drive(p, aM, aD.z);
    vP = p; vN = normal; vD = aD; vW = aW; vG = glass(p);
    gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(p, 1.);
  }
`;

export const cityFragment = /* glsl */ `
  varying vec3 vP, vN; varying vec4 vD, vW; varying vec2 vG;
  uniform float uFlip;
  ${common}
  bool is(float k) { return abs(vD.y - k) < .5; }
  void main() {
    if (uFlip > .5 && vP.y < 0.) discard; // only what stands above the water is mirrored in it
    vec3 N = normalize(vN); float seed = vD.z, h = max(vP.y - vD.w, 0.);
    float on = 1. - smoothstep(uFront - 9., uFront, distance(vG, uFocus));
    vec2 q = vG - uPtr.xy; float near = uPtr.z * exp(-dot(q, q) / 42.);
    float w = distance(vG, uWave.xy), r = uWave.z * 44.;
    float ring = uWave.w * exp(-pow((w - r) / 4., 2.)), after = uWave.w * (1. - smoothstep(r - 4., r, w));

    float up = .5 + .5 * dot(N, normalize(vec3(-.35, -.5, .8)));           // floodlights, from below
    float sun = max(dot(N, normalize(vec3(-.55, .5, .67))), 0.);
    float flood = (.32 + .6 * exp(-h / 12.)) * (.16 + 1.05 * up * up) * mix(.16, 1., on) * (1. + near * .7 + ring * .9);
    vec3 night, day;
    if (is(1.)) { flood *= .92 + .28 * seed; night = GOLD * flood * 1.2; night = mix(night, WHITE, pow(clamp(flood - .6, 0., 1.), 1.4) * .5); day = mix(GOLD, WHITE, .22 + seed * .2) * (.55 + .58 * sun); }
    else if (is(2.)) { night = mix(WHITE, GOLD, .26) * min((flood * 1.1 + .05) * (.8 + .3 * seed), 1.); day = WHITE * (.7 + .04 * seed + .3 * sun); }
    else if (is(3.)) { night = mix(GOLD * 1.1, WHITE, .42) * mix(.1, 1., on) * (1. + near * .3); day = mix(INK, GOLD, .3); }
    else if (is(4.)) { night = INK * .62 + GOLD * .1 * up * exp(-h / 5.); day = mix(INK, GOLD, .16) * (.85 + .5 * sun); }
    else if (is(5.)) { night = mix(INK, GOLD, .09 + .07 * seed) * (.6 + .7 * up); day = mix(GOLD, WHITE, .4) * (.62 + .45 * sun); }
    else if (is(6.)) { night = GOLD * (.5 + .55 * sun); day = GOLD * (.68 + .42 * sun); }
    else if (is(7.)) {
      float lamp = abs(fract((vP.x - 1.) / 6. + .5) - .5) * 6.; float pool = exp(-lamp * lamp / 2.6) * on;
      float seam = step(.04, fract(vP.x / 1.6)); night = GOLD * (.13 + .5 * pool * (.4 + .6 * h)) * mix(.75, 1., seam); day = mix(GOLD, WHITE, .5) * (.7 + .28 * sun) * mix(.9, 1., seam);
    } else {
      night = mix(INK * .95, INK * 1.9, seed) * (.55 + .6 * up) + GOLD * (.13 * exp(-h / 3.5) * on + .16 * ring + .05 * near);
      day = mix(vec3(.95, .925, .87), mix(GOLD, INK, .18), seed * .75) * (.64 + .42 * sun);
    }
    night += WHITE * .035 * max(N.y, 0.);

    if (vW.z > 0. && abs(N.y) < .5) { // windows
      vec2 g = vW.xy / vW.zw + 64., id = floor(g), f = fract(g), aa = fwidth(g) * .75;
      float pane = smoothstep(.24 - aa.x, .24 + aa.x, f.x) * (1. - smoothstep(.76 - aa.x, .76 + aa.x, f.x)) * smoothstep(.2 - aa.y, .2 + aa.y, f.y) * (1. - smoothstep(.72 - aa.y, .72 + aa.y, f.y));
      vec2 cell = id + floor(seed * 971.) * vec2(3., 7.); float a = hash(cell), b = hash(cell + 11.3);
      float awake = hash(cell + floor(uTime * .05 + a * 9.) * 3.7);         // now and then someone goes to bed
      float want = on * (is(2.) ? 1.1 : .4) + near * .75 + ring * .9 + after * .45; // your house always has a light on
      float lit = smoothstep(-.05, .05, want - awake);
      night = mix(night, INK * .5, pane * .6 * (1. - lit));
      night = mix(night, mix(GOLD * 1.12, WHITE, b * .55) * (.62 + .38 * a), pane * lit);
      day = mix(day, mix(mix(INK, GOLD, .34), GOLD * 1.05, smoothstep(-.05, .05, near * .8 + ring - awake)), pane * .78);
    }
    float far = clamp((-vP.z - 12.) / 150., 0., 1.);
    vec3 c = mix(night, day, uDay); c = mix(c, horizon() * mix(.62, 1., uDay), far * mix(.55, .82, uDay));
    gl_FragColor = vec4(c + (hash(gl_FragCoord.xy) - .5) / 255., 1.);
  }
`;

export const lightVertex = /* glsl */ `
  attribute vec4 aL; varying float vA, vT; uniform float uPx;
  ${common}${move}
  void main() {
    vec3 p = drive(position, aL.z, 0.); vT = aL.w;
    float on = aL.y < 0. ? smoothstep(2.4, 3., uBuild) : smoothstep(aL.y, aL.y + .35, uBuild);
    vA = on * (1. - uDay) * (aL.w > 1.5 ? .35 + .65 * pow(.5 + .5 * sin(uTime * 2.4 + position.x), 3.) : 1.);
    gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(p, 1.);
    gl_PointSize = aL.x * uPx * uCam.z / (uCam.z - p.z);
  }
`;
export const lightFragment = /* glsl */ `
  varying float vA, vT;
  ${common}
  void main() {
    float r = length(gl_PointCoord - .5) * 2., a = max(1. - r, 0.);
    gl_FragColor = vec4(mix(GOLD, WHITE, vT > .5 && vT < 1.5 ? .8 : .25 + .5 * smoothstep(.8, 1., a)) * vA * (pow(a, 3.) * .75 + smoothstep(.86, .95, a) * .6), 1.);
  }
`;

export const skyVertex = /* glsl */ `varying vec2 vUv; void main() { vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 1., 1.); }`;
export const skyFragment = /* glsl */ `
  varying vec2 vUv; uniform vec4 uGlass; uniform vec3 uMoon; uniform float uFlip, uPx;
  ${common}
  void main() {
    vec2 p = uGlass.xy + vUv * uGlass.zw - uCam.xy; if (uFlip > .5) p.y = -p.y;
    float y = max(p.y, 0.), t = smoothstep(0., 1., pow(clamp(y / 46., 0., 1.), .62));
    vec3 night = mix(horizon(), INK * .82, t);
    night += GOLD * .2 * exp(-pow((p.x - uFocus.x + uCam.x) / 30., 2.) - y / 13.) * smoothstep(0., 1., uFront / 40.);
    vec3 day = mix(vec3(.975, .96, .93), mix(WHITE, GOLD, .5), smoothstep(0., 1., y / 48.));
    float cloud = smoothstep(.5, .85, noise(vec2(p.x * .045 + uTime * .012, y * .2)) * .65 + noise(vec2(p.x * .13 - uTime * .01, y * .52 + 4.)) * .35) * smoothstep(3., 16., y);
    night += GOLD * .05 * cloud; day = mix(day, WHITE, cloud * .8);

    vec2 g = p / 1.9, id = floor(g), o = vec2(hash(id), hash(id + 7.1)) * .7 + .15; float s = hash(id + 3.3);
    float star = step(.72, s) * (1. - smoothstep(.0, 1.1 / (uPx * 1.9) + .012 * s, length(fract(g) - o))) * (.58 + .42 * sin(uTime * (.6 + s) + s * 40.)) * smoothstep(4., 22., y);
    night += WHITE * star * .85;

    vec2 m = p - uMoon.xy; float d = length(m), edge = 1. / uPx;
    night += mix(GOLD, WHITE, .75) * (.3 * exp(-d / (uMoon.z * 1.5)) + .09 * exp(-d / (uMoon.z * 5.)));
    day = mix(day, WHITE, .65 * exp(-d / (uMoon.z * 2.4)));
    float crater = noise(m * 1.15 / uMoon.z * 2. + 8.) * .13;
    float disc = 1. - smoothstep(uMoon.z - edge, uMoon.z + edge, d);
    vec3 c = mix(mix(night, WHITE * (.99 - crater), disc), mix(day, GOLD, disc), uDay);
    gl_FragColor = vec4(c + (hash(gl_FragCoord.xy + fract(uTime)) - .5) / 200., 1.);
  }
`;

export const waterVertex = /* glsl */ `varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`;
export const waterFragment = /* glsl */ `
  varying vec3 vP; uniform sampler2D uMirror; uniform vec2 uSize; uniform vec4 uGlass; uniform vec3 uSplash; uniform float uShore;
  ${common}
  void main() {
    vec2 uv = gl_FragCoord.xy / uSize, w = vP.xz; float d = uCam.z - w.y, down = clamp((uShore - uv.y) / uShore, 0., 1.);
    float a = noise(vec2(w.x * .32, w.y * .95) + vec2(uTime * .12, -uTime * .4)), b = noise(vec2(w.x * .8, w.y * 1.5) + vec2(-uTime * .22, uTime * .55));
    vec2 rip = vec2(a * .7 + b * .3, a * .45 + b * .55) - .5;
    float sd = distance(w * vec2(1., .8), uSplash.xy * vec2(1., .8)), sr = uWave.z * 17.;
    float splash = uSplash.z * uWave.w * exp(-pow((sd - sr) / 1.6, 2.)); rip += splash * .9 * sin((sd - sr) * 2.4);
    float k = 120. / max(d, 14.);
    vec2 off = vec2(rip.x * .012, rip.y * .03) * (.3 + .4 * k);
    vec3 c = vec3(0.); // lights stretch towards you, so the mirror is read up and down more than across
    for (int i = -2; i <= 2; i++) { float f = float(i); c += texture2D(uMirror, vec2(uv.x + off.x, min(uv.y + off.y + f * .0075 * (.5 + a), uShore - .001))).rgb * (i == 0 ? .3 : abs(f) < 1.5 ? .22 : .13); }
    vec3 night = c * mix(.78, .3, smoothstep(.0, .55, down)); night = mix(night, INK, smoothstep(.1, .95, down) * .9);
    night += GOLD * .05 * smoothstep(.62, .9, b) * (1. - down) + GOLD * splash * .12;
    vec3 day = mix(c, mix(WHITE, GOLD, .16), .34); day = mix(day, WHITE, smoothstep(.05, .72, down)); day += .05 * smoothstep(.6, .9, b) * (1. - down);
    gl_FragColor = vec4(mix(night, day, uDay) + (hash(gl_FragCoord.xy + fract(uTime)) - .5) / 220., 1.);
  }
`;

export const signVertex = /* glsl */ `
  varying vec2 vUv; varying vec2 vG; uniform float uAt; uniform vec3 uFoot;
  ${common}${move}
  void main() { float e = land(uAt); vec3 p = uFoot + (position - uFoot) * e; vUv = uv; vG = glass(p); gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(p, 1.); }
`;
export const signFragment = /* glsl */ `
  varying vec2 vUv, vG; uniform sampler2D uMark;
  ${common}
  void main() {
    vec4 t = texture2D(uMark, vUv); if (t.a < .02) discard;
    float on = 1. - smoothstep(uFront - 9., uFront, distance(vG, uFocus));
    gl_FragColor = vec4(mix(t.rgb * mix(.3, 1.18, on), t.rgb * .82, uDay), t.a);
  }
`;
