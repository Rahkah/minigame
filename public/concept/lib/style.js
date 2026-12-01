// WATERLINE — stylized rendering kit
// Stepped toon lighting + coloured shadows + ink outlines + painterly noise + world-space waterline + film post.
// Every concept scene uses this; the production game can build on it directly.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export { THREE };
export const params = new URLSearchParams(location.search);
export const C = (hex) => new THREE.Color(hex);

// ---------- Palette (sRGB hex; THREE.Color converts to linear) ----------
export const PAL = {
  ink: '#2b2233',        // ink: outlines, text
  paper: '#f6ebd9',      // paper
  apricot: '#f4a259',    // apricot: sunlight
  peach: '#ffc59e',
  pink: '#f28ca3',       // dusk pink
  lavender: '#8e7cc3',   // lavender: shadows
  shadow: '#5b4f8f',
  mint: '#7fd1c1',       // soda mint: water
  teal: '#3c8c99',
  red: '#e2332a',        // waterline red
  tile: '#eef0ea',       // pale render
  glass: '#4f86a8',      // blue glass
  leaf: '#6a9a5b',
  leafDark: '#3f6e57',
  grass: '#9cbf6a',
  dirt: '#c8955a',
  stone: '#a99f95',
};

// ---------- Seeded random ----------
export function rng(seed = 1) {
  let s = Math.floor(seed) % 2147483647; if (s <= 0) s += 2147483646;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  r.range = (a, b) => a + (b - a) * r();
  r.int = (a, b) => Math.floor(a + (b - a + 1) * r());
  r.pick = (arr) => arr[Math.floor(r() * arr.length)];
  return r;
}

// ---------- Global uniforms (shared by reference across all stylized materials) ----------
export const G = {
  uTime: { value: 0 },
  uWaterline: { value: 12 },
  uWaterlineOn: { value: 1 },
  uWaterlineColor: { value: C(PAL.red) },
  uFogColor: { value: C('#f3b9a6') },
  uFogNear: { value: 40 },
  uFogFar: { value: 420 },
  uFogMax: { value: 0.9 },
  uRimColor: { value: C('#ffd9a8') },
  uRim: { value: 0.35 },
  uPaint: { value: 1.0 },
  uWobble: { value: 0.22 },
  uBelowTint: { value: 0 },
  uBelowColor: { value: C('#5fb8c4') },
  uCaustic: { value: 0 },
  uCausticColor: { value: C('#bff5e6') },
  uSurfaceY: { value: 0 },
  uLineW: { value: 0.15 },
  uHatch: { value: 1.0 },
  uDrip: { value: 0.55 },
  uDripF: { value: 7.0 },
};

export const GLSL_NOISE = /* glsl */`
float h31(vec3 p){ p = fract(p*0.3183099 + .1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float vnoise(vec3 x){
  vec3 i = floor(x); vec3 f = fract(x); f = f*f*(3.0-2.0*f);
  return mix(mix(mix(h31(i+vec3(0,0,0)),h31(i+vec3(1,0,0)),f.x),
                 mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),
                 mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float fbm3(vec3 p){ float a=0.5, s=0.0; for(int i=0;i<4;i++){ s+=a*vnoise(p); p=p*2.03+17.1; a*=0.5; } return s; }
float caustic(vec2 p, float t){
  vec2 i = p; float c = 1.0; float inten = .005;
  for (int n = 0; n < 4; n++) {
    float tt = t * (1.0 - (3.5 / float(n+1)));
    i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x));
    c += 1.0/length(vec2(p.x / (sin(i.x+tt)/inten), p.y / (cos(i.y+tt)/inten)));
  }
  c /= 4.0; c = 1.17 - pow(c, 1.4); return pow(abs(c), 8.0);
}
`;

const FOG_GLSL = /* glsl */`
vec3 applyFog(vec3 col, vec3 wp, float scale){
  float d = distance(wp, cameraPosition);
  float f = smoothstep(uFogNear, uFogFar, d);
  f = pow(f, 0.75) * uFogMax * scale;
  return mix(col, uFogColor, f);
}
`;

// Ramp texture: shadow / mid / lit bands
function makeRamp(stops) {
  const n = 64; const data = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    const d = ((i + 0.5) / n) * 2 - 1;
    let v = stops[stops.length - 1][1];
    for (const [th, val] of stops) { if (d < th) { v = val; break; } }
    data.set([v * 255, v * 255, v * 255, 255], i * 4);
  }
  const t = new THREE.DataTexture(data, n, 1, THREE.RGBAFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true;
  return t;
}
export const RAMP = makeRamp([[0.02, 0.0], [0.32, 0.55], [9, 1.0]]);
export const RAMP_SOFT = makeRamp([[-0.1, 0.0], [0.15, 0.4], [0.5, 0.78], [9, 1.0]]);

const UNIFORM_DECL = Object.keys(G).map((k) => {
  const v = G[k].value;
  const t = typeof v === 'number' ? 'float' : 'vec3';
  return `uniform ${t} ${k};`;
}).join('\n');

// ---------- Main material: stepped toon ----------
// opts: { waterline=true, paint=1, fog=1, rim=1, emissive, vertexColors, ramp, below=true }
export function toon(color, opts = {}) {
  const m = new THREE.MeshToonMaterial({
    color: color ?? '#ffffff',
    gradientMap: opts.ramp ?? RAMP,
    vertexColors: !!opts.vertexColors,
    emissive: opts.emissive ?? '#000000',
    side: opts.side ?? THREE.FrontSide,
    transparent: !!opts.transparent,
    opacity: opts.opacity ?? 1,
    map: opts.map ?? null,
  });
  const local = {
    uPaintLocal: { value: opts.paint ?? 1 },
    uFogScale: { value: opts.fog ?? 1 },
    uRimLocal: { value: opts.rim ?? 1 },
    uWLLocal: { value: opts.waterline === false ? 0 : 1 },
    uBelowLocal: { value: opts.below === false ? 0 : 1 },
  };
  m.userData.local = local;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, G, local);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWorldPos;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 _wp = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          _wp = instanceMatrix * _wp;
        #endif
        vWorldPos = (modelMatrix * _wp).xyz;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <gradientmap_pars_fragment>', `
        ${UNIFORM_DECL}
        uniform float uPaintLocal; uniform float uFogScale; uniform float uRimLocal; uniform float uWLLocal; uniform float uBelowLocal;
        varying vec3 vWorldPos;
        ${GLSL_NOISE}
        ${FOG_GLSL}
        #ifdef USE_GRADIENTMAP
          uniform sampler2D gradientMap;
        #endif
        vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
          float dotNL = dot( normal, lightDirection );
          // hand-painted feel: wobble the terminator in world space
          float w = fbm3(vWorldPos * 0.9) - 0.5;
          dotNL += w * uWobble * uPaintLocal;
          vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
          return vec3( texture2D( gradientMap, coord ).r );
        }`)
      .replace('#include <opaque_fragment>', `
        {
          vec3 wp = vWorldPos;
          vec3 wN = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
          // 1) brush noise: broad value drift + vertical streaks
          float n1 = fbm3(wp * 0.33);
          float n2 = vnoise(wp * vec3(3.1, 0.45, 3.1));
          outgoingLight *= 1.0 + uPaint * uPaintLocal * ((n1 - 0.5) * 0.22 + (n2 - 0.5) * 0.09);
          // 2) rim light
          float rim = 1.0 - max(dot(normal, normalize(vViewPosition)), 0.0);
          rim = smoothstep(0.62, 0.78, rim) * max(wN.y * 0.5 + 0.5, 0.0);
          outgoingLight += uRimColor * rim * uRim * uRimLocal;
          // 3) underwater caustics
          if (uCaustic > 0.0) {
            float cs = caustic(wp.xz * 0.55, uTime * 0.6 + 23.0);
            cs = smoothstep(0.35, 0.55, cs);
            outgoingLight += uCausticColor * cs * uCaustic * max(wN.y, 0.0) * smoothstep(uSurfaceY, uSurfaceY - 30.0, wp.y + 30.0);
          }
          // 4) the waterline: one red painted line in world space
          float wy = wp.y + (vnoise(vec3(wp.x * 1.3, 0.0, wp.z * 1.3)) - 0.5) * 0.6 * uLineW;
          float dw = wy - uWaterline;
          float vertical = 1.0 - smoothstep(0.35, 0.75, abs(wN.y));
          float hwPix = fwidth(wy) * 1.4;
          float hw = mix(hwPix, uLineW, vertical);
          float stripe = 1.0 - smoothstep(hw, hw + fwidth(wy), abs(dw));
          // paint drips
          float col = vnoise(vec3((wp.x + wp.z) * uDripF, 0.0, 0.0));
          float dripLen = pow(max(col - 0.72, 0.0) / 0.28, 1.5) * uDrip;
          float drip = step(0.0, -dw) * step(-dw, dripLen) * step(0.72, col) * vertical;
          drip *= step(abs(fract((wp.x + wp.z) * uDripF) - 0.5), 0.22);
          // tint below the line (colour script / map mode)
          if (uBelowTint > 0.0 && dw < 0.0) {
            float hatch = step(0.62, fract((gl_FragCoord.x + gl_FragCoord.y) / 9.0));
            float lum = dot(outgoingLight, vec3(0.299, 0.587, 0.114));
            vec3 tinted = mix(outgoingLight, lum * uBelowColor * 1.9, 0.62);
            tinted = mix(tinted, uBelowColor, hatch * 0.18 * uHatch);
            outgoingLight = mix(outgoingLight, tinted, uBelowTint * uBelowLocal);
          }
          outgoingLight = mix(outgoingLight, uWaterlineColor, clamp(stripe + drip, 0.0, 1.0) * uWaterlineOn * uWLLocal);
          // 5) aerial perspective
          outgoingLight = applyFog(outgoingLight, wp, uFogScale);
        }
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'wl-toon-v3';
  return m;
}

// ---------- Unlit material (lit windows, signs, decals) ----------
export function flat(color, opts = {}) {
  const m = new THREE.MeshBasicMaterial({
    color: color ?? '#ffffff', map: opts.map ?? null,
    transparent: !!opts.transparent, side: opts.side ?? THREE.FrontSide,
    depthWrite: opts.depthWrite ?? true, opacity: opts.opacity ?? 1,
    polygonOffset: !!opts.decal, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    toneMapped: false,
  });
  const local = { uFogScale: { value: opts.fog ?? 1 } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, G, local);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWorldPos;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 _wp = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          _wp = instanceMatrix * _wp;
        #endif
        vWorldPos = (modelMatrix * _wp).xyz;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n${UNIFORM_DECL}\nuniform float uFogScale;\nvarying vec3 vWorldPos;\n${FOG_GLSL}`)
      .replace('#include <opaque_fragment>', `outgoingLight = applyFog(outgoingLight, vWorldPos, uFogScale);\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'wl-flat-v2';
  return m;
}

// ---------- Outlines: inverted hull, width scaled by distance to stay roughly constant on screen ----------
const smoothCache = new WeakMap();
function smoothGeo(geo) {
  if (smoothCache.has(geo)) return smoothCache.get(geo);
  const g = geo.clone();
  for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k);
  const m = mergeVertices(g, 1e-3);
  m.computeVertexNormals();
  smoothCache.set(geo, m);
  return m;
}
const outlineMats = new Map();
export function outlineMat(thick = 0.035, color = PAL.ink) {
  const key = thick + color;
  if (outlineMats.has(key)) return outlineMats.get(key);
  const m = new THREE.ShaderMaterial({
    uniforms: { ...G, uThick: { value: thick }, uInk: { value: C(color) } },
    vertexShader: /* glsl */`
      uniform float uThick; varying vec3 vWP;
      void main(){
        vec4 lp = vec4(position, 1.0); vec3 n = normal;
        #ifdef USE_INSTANCING
          lp = instanceMatrix * lp; n = mat3(instanceMatrix) * n;
        #endif
        vec4 wp = modelMatrix * lp;
        vec3 wn = normalize(mat3(modelMatrix) * n);
        float d = distance(wp.xyz, cameraPosition);
        wp.xyz += wn * uThick * clamp(d * 0.045, 0.35, 5.5);
        vWP = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */`
      ${UNIFORM_DECL}
      uniform vec3 uInk; varying vec3 vWP;
      ${FOG_GLSL}
      void main(){ gl_FragColor = vec4(applyFog(uInk, vWP, 1.0), 1.0); }`,
    side: THREE.BackSide,
  });
  outlineMats.set(key, m);
  return m;
}
export function outline(mesh, thick = 0.035, color = PAL.ink) {
  const g = smoothGeo(mesh.geometry);
  let o;
  if (mesh.isInstancedMesh) {
    o = new THREE.InstancedMesh(g, outlineMat(thick, color), mesh.count);
    o.instanceMatrix = mesh.instanceMatrix;
  } else {
    o = new THREE.Mesh(g, outlineMat(thick, color));
  }
  o.raycast = () => {};
  o.userData.isOutline = true;
  o.frustumCulled = !mesh.isInstancedMesh;
  mesh.add(o); // child inherits the transform; instanced outlines share the instanceMatrix
  return o;
}
// helper: mesh + shadows + outline
export function mk(geo, mat, { cast = true, receive = true, line = 0.035, lineColor } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = cast; m.receiveShadow = receive;
  if (line) outline(m, line, lineColor);
  return m;
}
// add an instanced mesh and its outline
export function addInstanced(parent, inst, line = 0.03, lineColor) {
  parent.add(inst);
  if (line) outline(inst, line, lineColor);
  return inst;
}

// ---------- Sky dome: banded gradient + sun glow + optional posterize ----------
export function sky({ top, mid, horizon, bottom, sunDir, sunColor = '#fff1c9', glow = 0.6, sunSize = 0.9993, steps = 0, stars = 0, h1 = [0.0, 0.22], h2 = [0.18, 0.7] }) {
  const u = {
    uTop: { value: C(top) }, uMid: { value: C(mid) }, uHorizon: { value: C(horizon) }, uBottom: { value: C(bottom ?? horizon) },
    uSunDir: { value: sunDir.clone().normalize() }, uSunColor: { value: C(sunColor) },
    uGlow: { value: glow }, uSunSize: { value: sunSize }, uSteps: { value: steps }, uStars: { value: stars },
    uH1: { value: new THREE.Vector2(...h1) }, uH2: { value: new THREE.Vector2(...h2) },
  };
  const m = new THREE.ShaderMaterial({
    uniforms: u, side: THREE.BackSide, depthWrite: false,
    vertexShader: `varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p.xyww; }`,
    fragmentShader: /* glsl */`
      uniform vec3 uTop, uMid, uHorizon, uBottom, uSunDir, uSunColor; uniform float uGlow, uSunSize, uSteps, uStars; uniform vec2 uH1, uH2;
      varying vec3 vDir;
      ${GLSL_NOISE}
      void main(){
        vec3 d = normalize(vDir); float h = d.y;
        float hh = h + (vnoise(d * 6.0) - 0.5) * 0.03;
        if (uSteps > 0.0) hh = floor(hh * uSteps + 0.5) / uSteps;
        vec3 c = mix(uHorizon, uMid, smoothstep(uH1.x, uH1.y, hh));
        c = mix(c, uTop, smoothstep(uH2.x, uH2.y, hh));
        if (h < 0.0) c = mix(uHorizon, uBottom, smoothstep(0.0, -0.15, h));
        float s = max(dot(d, uSunDir), 0.0);
        c += uSunColor * (pow(s, 6.0) * 0.35 + pow(s, 40.0) * 0.6) * uGlow;
        c = mix(c, uSunColor * 1.6, smoothstep(uSunSize, uSunSize + 0.0004, s));
        if (uStars > 0.0) {
          vec3 q = d * 260.0; vec3 id = floor(q);
          float st = step(0.985, h31(id)) * smoothstep(0.35, 0.0, length(fract(q) - 0.5));
          c += vec3(st) * uStars * smoothstep(0.05, 0.3, h);
        }
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(2000, 48, 24), m);
  mesh.frustumCulled = false; mesh.renderOrder = -10;
  mesh.userData.uniforms = u;
  return mesh;
}

// ---------- Water: flat colour + fresnel sky + horizontal brush glints ----------
export function water({ shallow = PAL.mint, deep = PAL.teal, skyCol = '#f6b8b0', glint = '#fff3dc', size = 1200, y = 0, streak = 1 } = {}) {
  const u = { ...G, uShallow: { value: C(shallow) }, uDeep: { value: C(deep) }, uSky: { value: C(skyCol) }, uGlint: { value: C(glint) }, uStreak: { value: streak } };
  const m = new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: `varying vec3 vWP; void main(){ vec4 wp = modelMatrix * vec4(position,1.0); vWP = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }`,
    fragmentShader: /* glsl */`
      ${UNIFORM_DECL}
      uniform vec3 uShallow, uDeep, uSky, uGlint; uniform float uStreak;
      varying vec3 vWP;
      ${GLSL_NOISE}
      ${FOG_GLSL}
      void main(){
        vec3 V = normalize(cameraPosition - vWP);
        float fres = pow(1.0 - max(V.y, 0.0), 4.0);
        float n = fbm3(vec3(vWP.x * 0.05, 0.0, vWP.z * 0.12));
        vec3 c = mix(uShallow, uDeep, smoothstep(0.35, 0.65, n));
        c = mix(c, uSky, clamp(fres * 0.85, 0.0, 0.85));
        float g = vnoise(vec3(vWP.x * 0.22 + uTime * 0.05, 3.0, vWP.z * 2.4));
        float g2 = vnoise(vec3(vWP.x * 0.6, 7.0, vWP.z * 5.0 + uTime * 0.1));
        float lines = step(0.74, g) * step(0.4, g2);
        float dark = step(0.8, vnoise(vec3(vWP.x * 0.18, 11.0, vWP.z * 1.8)));
        c = mix(c, uDeep * 0.8, dark * 0.35 * uStreak);
        c = mix(c, uGlint, lines * 0.75 * uStreak);
        c = applyFog(c, vWP, 1.0);
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), m);
  mesh.rotation.x = -Math.PI / 2; mesh.position.y = y; mesh.receiveShadow = false;
  mesh.userData.uniforms = u;
  return mesh;
}

// ---------- Lights: warm key + cool violet hemisphere (shadows never go grey) ----------
export function lights(scene, { sunDir, sunColor = '#ffd2a0', sunI = 2.6, skyCol = '#9d8fd6', groundCol = '#d38e74', hemiI = 1.15, shadowBox = 120, shadowRes = 4096, target = new THREE.Vector3() }) {
  const hemi = new THREE.HemisphereLight(skyCol, groundCol, hemiI);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(sunColor, sunI);
  sun.position.copy(target).add(sunDir.clone().normalize().multiplyScalar(300));
  sun.target.position.copy(target);
  sun.castShadow = true;
  sun.shadow.mapSize.set(shadowRes, shadowRes);
  const s = sun.shadow.camera; s.left = -shadowBox; s.right = shadowBox; s.top = shadowBox; s.bottom = -shadowBox; s.near = 10; s.far = 700;
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04;
  scene.add(sun, sun.target);
  return { hemi, sun };
}

// ---------- Post: grade + paper + grain + vignette + halftone + chromatic aberration ----------
const GradeShader = {
  uniforms: {
    tDiffuse: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 },
    uGrain: { value: 0.06 }, uVignette: { value: 0.35 }, uPaper: { value: 1.0 }, uCA: { value: 0.0025 },
    uSat: { value: 1.08 }, uLift: { value: new THREE.Vector3(0.03, 0.01, 0.05) }, uGain: { value: new THREE.Vector3(1.0, 0.98, 0.96) },
    uGamma: { value: 1.0 }, uShadowTint: { value: new THREE.Vector3(0.36, 0.3, 0.56) }, uHighTint: { value: new THREE.Vector3(1.0, 0.92, 0.8) },
    uSplit: { value: 0.18 }, uHalftone: { value: 0 }, uHalfSize: { value: 7 }, uPost: { value: 1 }, uPosterize: { value: 0 },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse; uniform vec2 uRes; uniform float uTime, uGrain, uVignette, uPaper, uCA, uSat, uGamma, uSplit, uHalftone, uHalfSize, uPost, uPosterize;
    uniform vec3 uLift, uGain, uShadowTint, uHighTint;
    varying vec2 vUv;
    ${GLSL_NOISE}
    float hash2(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){
      vec2 uv = vUv; vec2 dc = uv - 0.5; float r2 = dot(dc, dc);
      vec3 col;
      col.r = texture2D(tDiffuse, uv - dc * uCA * r2 * 4.0).r;
      col.g = texture2D(tDiffuse, uv).g;
      col.b = texture2D(tDiffuse, uv + dc * uCA * r2 * 4.0).b;
      if (uPost < 0.5) { gl_FragColor = vec4(texture2D(tDiffuse, uv).rgb, 1.0); return; }
      vec3 lw = vec3(0.299, 0.587, 0.114);
      float l = dot(col, lw);
      col = mix(vec3(l), col, uSat);
      col = col * uGain + uLift * (1.0 - col);
      col = pow(max(col, 0.0), vec3(1.0 / uGamma));
      l = dot(col, lw);
      col = mix(col, col * uShadowTint * 2.0, (1.0 - smoothstep(0.0, 0.55, l)) * uSplit);
      col = mix(col, col * uHighTint * 1.08, smoothstep(0.55, 1.0, l) * uSplit);
      if (uPosterize > 0.0) col = floor(col * uPosterize + 0.5) / uPosterize;
      // halftone, only in the darks
      if (uHalftone > 0.0) {
        vec2 p = gl_FragCoord.xy; float a = 0.785;
        vec2 q = mat2(cos(a), -sin(a), sin(a), cos(a)) * p / uHalfSize;
        float dd = length(fract(q) - 0.5);
        float rad = (1.0 - l) * 0.62;
        float dotm = 1.0 - smoothstep(rad - 0.06, rad + 0.06, dd);
        col = mix(col, col * vec3(0.72, 0.66, 0.86), dotm * uHalftone * (1.0 - smoothstep(0.25, 0.6, l)));
      }
      // paper: fibres + blotches
      vec2 fp = gl_FragCoord.xy;
      float fib = vnoise(vec3(fp.x * 0.9, fp.y * 0.08, 1.0)) * 0.5 + vnoise(vec3(fp * 0.35, 2.0)) * 0.5;
      float blot = fbm3(vec3(fp * 0.004, 3.0));
      col *= 1.0 - uPaper * ((fib - 0.5) * 0.07 + (blot - 0.5) * 0.08);
      // grain
      float g = hash2(fp + fract(uTime) * 91.7) - 0.5;
      col += g * uGrain * (0.6 + 0.4 * (1.0 - l));
      // violet vignette
      float v = smoothstep(0.2, 0.9, length(dc * vec2(1.0, 0.85)) * 1.3);
      col = mix(col, col * vec3(0.62, 0.55, 0.78), v * uVignette);
      gl_FragColor = vec4(col, 1.0);
    }`,
};

export function makeRenderer({ w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio, 2) } = {}) {
  const r = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  r.setPixelRatio(dpr); r.setSize(w, h);
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
  r.toneMapping = THREE.NoToneMapping;
  r.outputColorSpace = THREE.SRGBColorSpace;
  document.body.appendChild(r.domElement);
  return r;
}

export function makePost(renderer, scene, camera, { bloom = 0.35, bloomThreshold = 0.92, bloomRadius = 0.6, grade = {} } = {}) {
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  const rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  let bloomPass = null;
  if (bloom > 0) { bloomPass = new UnrealBloomPass(new THREE.Vector2(size.x / 2, size.y / 2), bloom, bloomRadius, bloomThreshold); composer.addPass(bloomPass); }
  composer.addPass(new OutputPass());
  const gradePass = new ShaderPass(GradeShader);
  gradePass.uniforms.uRes.value.copy(size);
  for (const [k, v] of Object.entries(grade)) {
    const u = gradePass.uniforms[k]; if (!u) continue;
    if (Array.isArray(v)) u.value.set(...v); else u.value = v;
  }
  composer.addPass(gradePass);
  return { composer, gradePass, bloomPass };
}

// ---------- Text textures (signs, paint marks, handwriting) ----------
export const UI_FONTS = [['40px "Bungee"', 'ABC'], ['40px "Permanent Marker"', '156.5'], ['700 40px "Caveat"', 'abc'], ['500 40px "Caveat"', 'abc'], ['40px "Special Elite"', 'abc'], ['40px "Abril Fatface"', 'W'], ['40px "Archivo Black"', 'A'], ['40px "Patrick Hand"', 'a']];
export async function fontsReady(list = UI_FONTS) {
  try { await Promise.all(list.map(([f, t]) => document.fonts.load(f, t))); } catch (e) { console.warn('font', e); }
}
export function textTexture(drawFn, w = 512, h = 256) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); drawFn(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
// spray-paint look: jittered overprints + speckle
export function sprayText(g, text, x, y, size, color, font = '"Permanent Marker"', seed = 3) {
  const r = rng(seed);
  g.save(); g.fillStyle = color; g.font = `${size}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.globalAlpha = 0.18; for (let i = 0; i < 10; i++) g.fillText(text, x + r.range(-3, 3), y + r.range(-3, 3));
  g.globalAlpha = 0.95; g.fillText(text, x, y);
  g.globalAlpha = 0.5; for (let i = 0; i < 60; i++) { g.beginPath(); g.arc(x + r.range(-size, size) * 1.2, y + r.range(-size, size) * 0.7, r.range(0.5, 2.2), 0, 7); g.fill(); }
  g.restore();
}

// ---------- Ready signal (the screenshot script waits for it) ----------
export function done(renderFn, frames = 3) {
  let i = 0;
  const step = () => { renderFn(); if (++i < frames) requestAnimationFrame(step); else { window.__ready = true; } };
  requestAnimationFrame(step);
}
