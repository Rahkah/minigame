// Heron Bend: a procedurally generated hill town (terrain / river / stepped rows of houses / dam / trees / power lines)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PAL, C, G, rng, toon, flat, outline, textTexture, sprayText } from './style.js';

// ---------- 2D noise ----------
function hash2(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise2(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y); let fx = x - ix, fy = y - iy;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy), b = hash2(ix + 1, iy), c = hash2(ix, iy + 1), d = hash2(ix + 1, iy + 1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
export function fbm2(x, y, o = 4) { let a = 0.5, s = 0; for (let i = 0; i < o; i++) { s += a * vnoise2(x, y); x = x * 2.03 + 5.3; y = y * 2.03 + 1.7; a *= 0.5; } return s; }
function ridged(x, y) { let a = 0.55, s = 0; for (let i = 0; i < 5; i++) { const n = 1 - Math.abs(vnoise2(x, y) * 2 - 1); s += a * n * n; x = x * 2.1 + 3.1; y = y * 2.1 + 7.7; a *= 0.48; } return s; }
const sstep = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };

// ---------- River ----------
export const RIVER = [[-460, 14], [-220, 9], [-100, 3], [0, 0], [52, -6], [98, -16], [130, -40], [144, -90], [150, -170], [156, -460]];
export const RIVER_HW = 12;
export function riverInfo(x, z) {
  let best = 1e9, cross = 0, tx = 1, tz = 0;
  for (let i = 0; i < RIVER.length - 1; i++) {
    const [ax, az] = RIVER[i], [bx, bz] = RIVER[i + 1];
    const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
    let t = ((x - ax) * dx + (z - az) * dz) / L2; t = Math.max(0, Math.min(1, t));
    const px = ax + dx * t, pz = az + dz * t;
    const d = Math.hypot(x - px, z - pz);
    if (d < best) { best = d; cross = dx * (z - az) - dz * (x - ax); const L = Math.sqrt(L2); tx = dx / L; tz = dz / L; }
  }
  return { d: best, north: cross < 0, tx, tz };
}
export const SLOPE_N = 0.38, SLOPE_S = 0.24;
export const FLATS = []; // [{x,z,r,y}] flattened pads (lookout, roads)
export const MOUNT = { amp: 52, d0: 110, d1: 330 };
export function H(x, z) {
  let h0 = H0(x, z);
  for (const f of FLATS) { const k = sstep(f.r, f.r * 0.55, Math.hypot(x - f.x, z - f.z)); h0 = h0 + (f.y - h0) * k; }
  return h0;
}
function H0(x, z) {
  const { d, north } = riverInfo(x, z);
  let h;
  if (d < RIVER_HW) h = -2.6 * (1 - (d / RIVER_HW) ** 2);
  else {
    const k = north ? SLOPE_N : SLOPE_S; const dc = 88;
    h = d < dc ? (d - RIVER_HW) * k : (dc - RIVER_HW) * k + (d - dc) * 0.07;
  }
  const m = sstep(MOUNT.d0, MOUNT.d1, d);
  h += m * (ridged(x * 0.0055 + 3, z * 0.0055) * MOUNT.amp + 6);
  h += sstep(RIVER_HW, RIVER_HW + 14, d) * (fbm2(x * 0.045, z * 0.045) - 0.5) * 2.4;
  return h;
}
export const rowHeight = (d, north = true) => (d - RIVER_HW) * (north ? SLOPE_N : SLOPE_S);

// ---------- Batching: merge all static geometry with vertex colours to cut draw calls ----------
export class Batch {
  constructor() { this.geos = []; }
  add(geo, matrix, color) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.applyMatrix4(matrix);
    const c = C(color); const n = g.attributes.position.count; const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    this.geos.push(g);
  }
  build(material, { line = 0.03, cast = true, receive = true } = {}) {
    if (!this.geos.length) return new THREE.Group();
    const g = mergeGeometries(this.geos, false);
    const m = new THREE.Mesh(g, material); m.castShadow = cast; m.receiveShadow = receive;
    if (line) outline(m, line);
    return m;
  }
}
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), P = new THREE.Vector3();
export function mat(x, y, z, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) {
  E.set(rx, ry, rz); Q.setFromEuler(E); P.set(x, y, z); S.set(sx, sy, sz);
  return M4.clone().compose(P, Q, S);
}
const BOX = new THREE.BoxGeometry(1, 1, 1);
const BOX0 = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0); // base at y=0
const CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 12).translate(0, 0.5, 0);
const CYL6 = new THREE.CylinderGeometry(0.5, 0.5, 1, 6).translate(0, 0.5, 0);
const ICO1 = new THREE.IcosahedronGeometry(1, 1);
const ICO0 = new THREE.IcosahedronGeometry(1, 0);
function prism() { // gable roof: triangular prism, 1x1x1, base at y=0
  const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0, 1); s.lineTo(-0.5, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); g.translate(0, 0, -0.5); return g;
}
const PRISM = prism();
const HIP = new THREE.ConeGeometry(0.7071, 1, 4, 1).rotateY(Math.PI / 4).translate(0, 0.5, 0); // hip roof

// ---------- Colours ----------
const WALLS = ['#f3efe6', '#eef0ea', '#f6e3cf', '#f5bcb4', '#a9dccd', '#b4d2ef', '#ffe08a', '#efd2b3', '#f1ece4', '#d2c1ec', '#9fd3c7', '#f7c99a'];
const OLD_WALLS = ['#efe6d6', '#e9dfcc', '#d9cdb8', '#c9b49a'];
const ROOF_TILE = ['#5d6577', '#6b6f80', '#4f586b', '#7a6f73'];
const ROOF_RED = ['#b55d4c', '#c46f55', '#a6564a'];
const GLASS = ['#4f86a8', '#5a9bb5', '#41708f', '#6aa9b8'];
const LEAF = ['#7fae63', '#6aa35e', '#93be6a', '#5f9a62', '#a3c76f', '#57906a'];

// toon material driven by vertex colours
export function vcToon(opts = {}) { return toon('#ffffff', { vertexColors: true, ...opts }); }

// ---------- Sign / paint-mark textures ----------
const SIGNS = [
  ['PHOTO STUDIO', '#6b3a5e', '#ffe9a8'], ['BARBER', '#2f6db0', '#ffffff'], ['GROCERY', '#2f8f6b', '#ffffff'], ['VIDEO', '#2b2233', '#ffd34d'],
  ['BAKERY', '#f28ca3', '#2b2233'], ['BIKES', '#e5a031', '#2b2233'], ['BOOKS', '#3b4f9a', '#ffffff'], ['SODA', '#3fa7c6', '#ffffff'],
  ['KARAOKE', '#8e3fb0', '#ffe14d'], ['POST', '#2f7d4a', '#ffffff'], ['NOODLES', '#2b2233', '#fff1c4'], ['RECORDS', '#ffd34d', '#2b2233'],
  ['LAUNDRY', '#7fd1c1', '#2b2233'], ['CAFE', '#f4a259', '#2b2233'],
];
const signTexCache = new Map();
export function signTexture(text, bg, fg) {
  const key = text + bg; if (signTexCache.has(key)) return signTexCache.get(key);
  const t = textTexture((g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.strokeStyle = fg; g.globalAlpha = 0.6; g.lineWidth = 6; g.strokeRect(10, 10, w - 20, h - 20); g.globalAlpha = 1;
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    const size = Math.min(140, (w - 90) / (text.length * 0.78));
    g.font = `${size}px "Bungee", "Archivo Black", sans-serif`;
    g.fillText(text, w / 2, h / 2 + 6);
    // weathering
    for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.12})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
  }, 1024, 256);
  signTexCache.set(key, t); return t;
}
// condemned mark: a spray-painted X in a circle with the flood date
let condemnTex = null;
export function condemnTexture() {
  if (condemnTex) return condemnTex;
  condemnTex = textTexture((g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.strokeStyle = '#d8281f'; g.lineCap = 'round'; g.globalAlpha = 0.92;
    g.lineWidth = 15; g.beginPath(); g.ellipse(w / 2, h * 0.44, w * 0.38, h * 0.36, 0.1, 0.2, Math.PI * 2.05); g.stroke();
    g.lineWidth = 19; g.beginPath(); g.moveTo(w * 0.3, h * 0.22); g.lineTo(w * 0.7, h * 0.66); g.moveTo(w * 0.7, h * 0.22); g.lineTo(w * 0.3, h * 0.66); g.stroke();
    sprayText(g, '8·15', w / 2, h * 0.9, 40, '#d8281f', '"Permanent Marker", sans-serif', 7);
  }, 256, 256);
  return condemnTex;
}
const levelTexCache = new Map();
export function levelTexture(label = '156.5') {
  if (levelTexCache.has(label)) return levelTexCache.get(label);
  const t = textTexture((g, w, h) => {
    g.clearRect(0, 0, w, h);
    sprayText(g, label, w * 0.45, h * 0.46, 118, '#d8281f', '"Permanent Marker", sans-serif', 11);
    g.fillStyle = '#d8281f'; g.beginPath(); g.moveTo(w * 0.83, h * 0.25); g.lineTo(w * 0.97, h * 0.25); g.lineTo(w * 0.9, h * 0.62); g.fill();
  }, 512, 192);
  levelTexCache.set(label, t); return t;
}

// ---------- Houses ----------
// build one house in local space (front faces +z) into the batches
function addHouse(B, r, M, o) {
  const { w, dpt, floors, kind, wall, lit } = o;
  const fh = 3.0; const hgt = floors * fh;
  const put = (geo, x, y, z, sx, sy, sz, color, ry = 0, rx = 0) => B.solid.add(geo, M.clone().multiply(mat(x, y, z, ry, sx, sy, sz, rx)), color);
  // walls
  put(BOX0, 0, 0, 0, w, hgt, dpt, wall);
  // floor bands
  if (kind === 'tile') for (let f = 1; f < floors; f++) put(BOX0, 0, f * fh - 0.12, 0, w + 0.12, 0.22, dpt + 0.12, '#d9d2c4');
  // windows
  const nWin = Math.max(1, Math.floor(w / 2.6));
  for (let f = 0; f < floors; f++) {
    for (let i = 0; i < nWin; i++) {
      const x = (i - (nWin - 1) / 2) * (w / nWin);
      const isDoor = f === 0 && i === Math.floor(nWin / 2) && kind !== 'tall';
      const ww = isDoor ? 1.5 : Math.min(1.5, w / nWin * 0.55), wh = isDoor ? 2.3 : 1.35;
      const y = isDoor ? 0 : f * fh + 0.9;
      const litOn = !isDoor && r() < lit;
      const col = isDoor ? r.pick(['#6b4a3a', '#3d5a80', '#8c3b2e']) : r.pick(GLASS);
      if (litOn) B.lit.add(BOX0, M.clone().multiply(mat(x, y, dpt / 2 + 0.03, 0, ww, wh, 0.06)), r.pick(['#ffd27a', '#ffc46b', '#ffe3a1']));
      else B.glass.add(BOX0, M.clone().multiply(mat(x, y, dpt / 2 + 0.03, 0, ww, wh, 0.06)), col);
      // window sills
      if (!isDoor) put(BOX0, x, y - 0.12, dpt / 2 + 0.05, ww + 0.3, 0.12, 0.16, '#ffffff');
      // shutters / AC units
      if (!isDoor && f > 0 && r() < 0.18) put(BOX0, x + ww * 0.5 + 0.55, y - 0.1, dpt / 2 + 0.35, 0.9, 0.6, 0.55, '#f2f2ee');
      if (!isDoor && f === 1 && r() < 0.25) put(BOX0, x, y - 0.05, dpt / 2 + 0.25, ww + 0.2, wh + 0.1, 0.06, '#5e8c7a');
    }
    // balconies
    if (f > 0 && kind === 'tile' && r() < 0.45) {
      put(BOX0, 0, f * fh - 0.15, dpt / 2 + 0.6, w * 0.7, 0.2, 1.2, '#e8e2d6');
      put(BOX0, 0, f * fh + 0.05, dpt / 2 + 1.15, w * 0.7, 0.9, 0.12, r.pick(['#f6f2ea', '#9fc9c2', '#e8b4a8']));
    }
  }
  // roof
  if (kind === 'old') {
    put(PRISM, 0, hgt, 0, w + 1.0, 2.2, dpt + 1.2, r.pick(ROOF_TILE));
  } else if (kind === 'red') {
    put(PRISM, 0, hgt, 0, dpt + 1.0, 1.9, w + 0.9, r.pick(ROOF_RED), Math.PI / 2);
  } else {
    // flat roof + parapet + water tank + washing line
    put(BOX0, 0, hgt, 0, w + 0.2, 0.25, dpt + 0.2, '#d8d0c2');
    put(BOX0, 0, hgt, dpt / 2, w + 0.2, 0.9, 0.18, wall);
    put(BOX0, -w / 2, hgt, 0, 0.18, 0.9, dpt + 0.2, wall);
    put(BOX0, w / 2, hgt, 0, 0.18, 0.9, dpt + 0.2, wall);
    if (r() < 0.7) { const tx = r.range(-w / 4, w / 4); put(CYL, tx, hgt + 1.0, -dpt / 4, 1.3, 1.6, 1.3, r.pick(['#dfe3e6', '#c7ccd1', '#3f7fb0'])); put(BOX0, tx, hgt, -dpt / 4, 1.2, 1.0, 1.2, '#a9a49b'); }
    if (r() < 0.35) put(BOX0, w / 4, hgt, -dpt / 4, w * 0.35, 2.4, dpt * 0.35, wall);
    if (r() < 0.3) {
      for (let k = 0; k < 4; k++) put(BOX0, -w / 3 + k * 0.7, hgt + 0.9, dpt * 0.1, 0.5, 0.75, 0.04, r.pick(['#f28ca3', '#ffd34d', '#7fd1c1', '#ffffff', '#e2332a', '#6f8fd8']));
      put(BOX0, -w / 3 + 1.0, hgt + 1.65, dpt * 0.1, 3.2, 0.04, 0.04, '#55505a');
    }
  }
  return hgt;
}

// ---------- Build the town ----------
export function buildTown(scene, opts = {}) {
  const r = rng(opts.seed ?? 20020721);
  const root = new THREE.Group(); scene.add(root);
  const B = { solid: new Batch(), glass: new Batch(), lit: new Batch(), stone: new Batch(), tree: new Batch(), farTree: new Batch(), crane: new Batch() };
  const decals = []; // {tex, matrix, w, h}
  const houses = [];

  // terrain
  const tw = 1100, td = 900, segX = 300, segZ = 260;
  const tgeo = new THREE.PlaneGeometry(tw, td, segX, segZ).rotateX(-Math.PI / 2).translate(0, 0, -260);
  const pos = tgeo.attributes.position; const col = new Float32Array(pos.count * 3);
  const cSand = C('#d8c49c'), cG1 = C(PAL.grass), cG2 = C('#86b062'), cG3 = C('#5f9154'), cDirt = C(PAL.dirt), cHigh = C('#4f7f6a'), cRock = C('#9b8f86'), tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i); const h = H(x, z); pos.setY(i, h);
    const { d } = riverInfo(x, z);
    const n = fbm2(x * 0.03, z * 0.03), n2 = fbm2(x * 0.11 + 9, z * 0.11);
    tmp.copy(cG1).lerp(cG2, sstep(0.4, 0.6, n)).lerp(cG3, sstep(0.55, 0.75, n2) * 0.7);
    // terrace stripes
    const terr = (Math.floor(h / 1.6) % 2 === 0) ? 1 : 0;
    if (d > 20 && d < 140) tmp.lerp(cG3, terr * 0.18 * sstep(0.45, 0.6, fbm2(x * 0.01, z * 0.01)));
    tmp.lerp(cDirt, sstep(0.62, 0.72, fbm2(x * 0.02 + 4, z * 0.02)) * sstep(18, 30, d) * 0.85);
    tmp.lerp(cHigh, sstep(30, 80, h) * 0.8);
    tmp.lerp(cRock, sstep(0.6, 0.7, n2) * sstep(40, 70, h) * 0.6);
    tmp.lerp(cSand, 1 - sstep(RIVER_HW - 1, RIVER_HW + 3.5, d));
    col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b;
  }
  tgeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  tgeo.computeVertexNormals();
  const terrain = new THREE.Mesh(tgeo, vcToon({ paint: 1.4 }));
  terrain.receiveShadow = true; terrain.castShadow = true;
  root.add(terrain);

  // find the point on a row (distance d from the river) at a given x, north or south bank
  function rowPoint(x, d, north = true) {
    const z0 = riverZ(x);
    let lo = 0, hi = 260, dir = north ? -1 : 1;
    const f = (t) => riverInfo(x, z0 + dir * t).d - d;
    if (f(hi) < 0) return null;
    for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (f(m) < 0) lo = m; else hi = m; }
    const z = z0 + dir * hi;
    const inf = riverInfo(x, z);
    if (inf.north !== north) return null;
    return { x, z };
  }
  function faceAngle(x, z) { // face the river (down the distance gradient)
    const e = 0.5; const gx = riverInfo(x + e, z).d - riverInfo(x - e, z).d; const gz = riverInfo(x, z + e).d - riverInfo(x, z - e).d;
    return Math.atan2(-gx, -gz);
  }
  const occupied = [];
  const free = (x, z, rad) => occupied.every((o) => Math.hypot(o.x - x, o.z - z) > o.r + rad);

  const lit = opts.lit ?? 0.12;
  const rows = opts.rows ?? [17, 28, 39, 50, 61, 72];
  for (let ri = 0; ri < rows.length; ri++) {
    const d = rows[ri];
    let x = -95 + r.range(0, 6);
    while (x < (opts.maxX ?? 120)) {
      const w = r.range(6, 10.5), dpt = r.range(6, 7.6);
      const p = rowPoint(x, d, true);
      x += w + r.range(0.6, 3.2);
      if (!p) continue;
      if (r() < 0.08) { x += r.range(4, 10); continue; } // leave a gap
      if (!free(p.x, p.z, Math.max(w, dpt) * 0.5)) continue;
      const ang = faceAngle(p.x, p.z);
      // foundation: floor sits at the highest corner
      const cs = [[-w / 2, -dpt / 2], [w / 2, -dpt / 2], [-w / 2, dpt / 2], [w / 2, dpt / 2]].map(([lx, lz]) => {
        const cx = p.x + lx * Math.cos(ang) + lz * Math.sin(ang), cz = p.z - lx * Math.sin(ang) + lz * Math.cos(ang); return H(cx, cz);
      });
      const floorY = Math.max(...cs) + 0.15, low = Math.min(...cs) - 1.2;
      const M = mat(p.x, floorY, p.z, ang);
      // stone plinth
      B.stone.add(BOX0, M.clone().multiply(mat(0, low - floorY, 0, 0, w + 1.6, floorY - low, dpt + 1.6)), r.pick(['#b3a898', '#a69a8a', '#c0b5a3']));
      B.stone.add(BOX0, M.clone().multiply(mat(0, -0.05, 0, 0, w + 1.9, 0.2, dpt + 1.9)), '#cfc5b5');
      const kindRoll = r();
      const kind = d < 30 && kindRoll < 0.45 ? 'old' : kindRoll < 0.18 ? 'red' : 'tile';
      const floors = kind === 'old' ? r.int(1, 2) : r.int(2, d < 45 ? 4 : 3);
      const wall = kind === 'old' ? r.pick(OLD_WALLS) : r.pick(WALLS);
      const hgt = addHouse(B, r, M, { w, dpt, floors, kind, wall, lit });
      occupied.push({ x: p.x, z: p.z, r: Math.max(w, dpt) * 0.5 });
      houses.push({ x: p.x, z: p.z, ang, w, dpt, floorY, hgt, row: ri, M, kind, floors });
      // shop sign
      if (ri <= 2 && r() < 0.5) {
        const [t, bg, fg] = r.pick(SIGNS);
        decals.push({ tex: signTexture(t, bg, fg), M: M.clone().multiply(mat(0, 3.0 - 0.55, dpt / 2 + 0.12, 0, Math.min(w * 0.85, 7), 1.4, 1)), board: true });
      }
      // paint marks: condemned X / flood level
      if (floorY + hgt > G.uWaterline.value && floorY < G.uWaterline.value && r() < 0.55) {
        const yLocal = G.uWaterline.value - floorY + 0.75;
        decals.push({ tex: levelTexture('156.5'), M: M.clone().multiply(mat(r.range(-w / 4, w / 4), yLocal, dpt / 2 + 0.1, 0, 2.6, 0.98, 1)) });
      }
      if (floorY < G.uWaterline.value - 2 && r() < 0.3) {
        decals.push({ tex: condemnTexture(), M: M.clone().multiply(mat(-w / 2 - 0.02, r.range(1.0, 2.0), r.range(-1, 1), -Math.PI / 2, 2.0, 2.0, 1)) });
      }
    }
  }
  // a few houses on the near (south) bank
  for (const d of (opts.southRows ?? [18, 27])) {
    let x = -110;
    while (x < 30) {
      const w = r.range(6, 9.5), dpt = r.range(6, 8);
      const p = rowPoint(x, d, false); x += w + r.range(1, 5);
      if (!p || r() < 0.2) continue;
      if (opts.corridor && opts.corridor(p.x, p.z, false)) continue;
      if (!free(p.x, p.z, Math.max(w, dpt) * 0.5)) continue;
      const ang = faceAngle(p.x, p.z);
      const floorY = H(p.x, p.z) + 0.6;
      const M = mat(p.x, floorY, p.z, ang);
      B.stone.add(BOX0, M.clone().multiply(mat(0, -4, 0, 0, w + 1.4, 4, dpt + 1.4)), '#b3a898');
      addHouse(B, r, M, { w, dpt, floors: r.int(1, 3), kind: r() < 0.5 ? 'old' : 'tile', wall: r.pick(WALLS), lit });
      occupied.push({ x: p.x, z: p.z, r: Math.max(w, dpt) * 0.5 });
    }
  }

  // landmark: the riverside bandstand
  {
    const p = rowPoint(-36, 19, true); const ang = faceAngle(p.x, p.z);
    const fy = H(p.x, p.z) + 0.4; const M = mat(p.x, fy, p.z, ang);
    const OCT = new THREE.CylinderGeometry(1, 1, 1, 8).translate(0, 0.5, 0);
    const CONE8 = new THREE.ConeGeometry(1, 1, 8).translate(0, 0.5, 0);
    B.stone.add(OCT, M.clone().multiply(mat(0, -3, 0, 0, 7.2, 4.2, 7.2)), '#b8ab97');
    B.solid.add(OCT, M.clone().multiply(mat(0, 1.0, 0, 0, 7.0, 0.25, 7.0)), '#e8e0d0');
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * Math.PI * 2; B.solid.add(CYL, M.clone().multiply(mat(Math.sin(a) * 6.2, 1.2, Math.cos(a) * 6.2, 0, 0.42, 4.2, 0.42)), '#f6f2ea'); }
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * Math.PI * 2, a2 = (i + 1.5) / 8 * Math.PI * 2; const mx = (Math.sin(a) + Math.sin(a2)) * 3.1, mz = (Math.cos(a) + Math.cos(a2)) * 3.1; B.solid.add(BOX0, M.clone().multiply(mat(mx, 1.25, mz, (a + a2) / 2 + Math.PI / 2, 4.6, 0.9, 0.12)), '#f6f2ea'); }
    B.solid.add(OCT, M.clone().multiply(mat(0, 5.3, 0, 0, 7.4, 0.55, 7.4)), '#f4a259');
    B.solid.add(CONE8, M.clone().multiply(mat(0, 5.8, 0, 0, 8.2, 3.6, 8.2)), '#3f8d9b');
    B.solid.add(ICO1, M.clone().multiply(mat(0, 9.6, 0, 0, 0.45, 0.45, 0.45)), '#ffd34d');
    occupied.push({ x: p.x, z: p.z, r: 10 });
  }
  // the high school (above the line, top of the hill) + clock tower
  {
    const p = rowPoint(-5, 80, true); const ang = faceAngle(p.x, p.z);
    const fy = H(p.x, p.z) + 0.3; const M = mat(p.x, fy, p.z, ang);
    B.stone.add(BOX0, M.clone().multiply(mat(0, -4, 0, 0, 34, 4.3, 14)), '#b8ab97');
    B.solid.add(BOX0, M.clone().multiply(mat(0, 0, 0, 0, 30, 9, 9)), '#f3efe6');
    for (let f = 0; f < 3; f++) for (let i = 0; i < 9; i++) B.glass.add(BOX0, M.clone().multiply(mat(-12.5 + i * 3.1, f * 3 + 0.9, 4.53, 0, 1.8, 1.4, 0.06)), r.pick(GLASS));
    for (let f = 1; f < 3; f++) B.solid.add(BOX0, M.clone().multiply(mat(0, f * 3 - 0.2, 4.9, 0, 30.5, 0.25, 0.9)), '#2e8c8f');
    B.solid.add(BOX0, M.clone().multiply(mat(0, 9, 0, 0, 30.4, 0.6, 9.4)), '#d8d0c2');
    B.solid.add(BOX0, M.clone().multiply(mat(0, 9.5, -0.5, 0, 4.2, 5.5, 4.2)), '#f3efe6');
    B.solid.add(HIP, M.clone().multiply(mat(0, 15, -0.5, 0, 5.4, 3.2, 5.4)), '#4f586b');
    B.solid.add(CYL, M.clone().multiply(mat(0, 12.6, 1.62, 0, 2.6, 0.12, 2.6, Math.PI / 2)), '#fffaf0');
    B.solid.add(BOX0, M.clone().multiply(mat(0, 12.6, 1.78, 0, 0.12, 1.0, 0.05)), '#2b2233');
    B.solid.add(BOX0, M.clone().multiply(mat(0.32, 12.6, 1.78, 0, 0.65, 0.12, 0.05)), '#2b2233');
    decals.push({ tex: signTexture('HERON BEND HIGH', '#f3efe6', '#2e6f8f'), M: M.clone().multiply(mat(0, 9.05, 4.75, 0, 9, 1.5, 1)), board: true });
    occupied.push({ x: p.x, z: p.z, r: 17 });
  }
  // old factory chimney
  {
    const p = rowPoint(-70, 30, true);
    const fy = H(p.x, p.z);
    B.solid.add(new THREE.CylinderGeometry(0.9, 1.6, 1, 12).translate(0, 0.5, 0), mat(p.x, fy - 1, p.z, 0, 1, 26, 1), '#c9b8a3');
    for (const y of [17, 21]) B.solid.add(new THREE.CylinderGeometry(1.1, 1.15, 1, 12).translate(0, 0.5, 0), mat(p.x, fy + y, p.z, 0, 1, 1.4, 1), '#f4a259');
    occupied.push({ x: p.x, z: p.z, r: 4 });
  }

  // stone arch bridge
  {
    const bx = opts.bridgeX ?? -14; const z0 = riverZ(bx);
    const len = 2 * RIVER_HW + 12;
    const s = new THREE.Shape(); s.moveTo(-len / 2, -3); s.lineTo(len / 2, -3); s.lineTo(len / 2, 4.6); s.lineTo(-len / 2, 4.6); s.lineTo(-len / 2, -3);
    for (const cx of [-8, 0, 8]) { const hole = new THREE.Path(); hole.moveTo(cx - 3.2, -3); hole.lineTo(cx - 3.2, 0.6); hole.absarc(cx, 0.6, 3.2, Math.PI, 0, true); hole.lineTo(cx + 3.2, -3); hole.lineTo(cx - 3.2, -3); s.holes.push(hole); }
    const g = new THREE.ExtrudeGeometry(s, { depth: 5, bevelEnabled: false }).translate(0, 0, -2.5);
    const M = mat(bx, 0, z0, Math.PI / 2 + 0.05);
    B.stone.add(g, M, '#b9ae9e');
    B.stone.add(BOX0, M.clone().multiply(mat(0, 4.6, 2.3, 0, len, 0.9, 0.35)), '#cfc5b5');
    B.stone.add(BOX0, M.clone().multiply(mat(0, 4.6, -2.3, 0, len, 0.9, 0.35)), '#cfc5b5');
  }

  // the dam (under construction: monoliths at uneven heights) + tower cranes
  const dam = opts.dam ?? { x0: 92, x1: 205, z: -100 };
  {
    const n = 16; const segW = (dam.x1 - dam.x0) / n;
    for (let i = 0; i < n; i++) {
      const x = dam.x0 + (i + 0.5) * segW;
      const top = G.uWaterline.value + 6 - (i % 3 === 1 ? 5 : 0) - (i > 10 ? 3 : 0) + (i === 6 ? 2 : 0);
      const base = Math.min(H(x, dam.z), 0) - 3;
      const hh = top - base;
      if (hh < 1) continue;
      // trapezoid section, sloped face downstream
      const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(16, 0); s.lineTo(4, hh); s.lineTo(0, hh); s.lineTo(0, 0);
      const g = new THREE.ExtrudeGeometry(s, { depth: segW - 0.35, bevelEnabled: false });
      B.solid.add(g, mat(x + segW / 2 - 0.175, base, dam.z, Math.PI / 2, 1, 1, 1), i % 2 ? '#d9d4cb' : '#cfc9bf');
      for (let k = 3; k < hh; k += 3) B.solid.add(BOX0, mat(x, base + k, dam.z + 0.05, 0, segW - 0.6, 0.18, 0.2), '#bdb5a9');
    }
    // tower cranes
    for (const [cx, h, ry] of [[78, 44, 0.4], [118, 52, -0.9], [152, 40, 2.2]]) {
      const by = Math.max(H(cx, dam.z - 6), 0);
      const M = mat(cx, by, dam.z - 6, ry);
      B.crane.add(BOX0, M.clone().multiply(mat(0, 0, 0, 0, 1.6, h, 1.6)), '#f2b134');
      B.crane.add(BOX0, M.clone().multiply(mat(9, h, 0, 0, 34, 1.3, 1.2)), '#f2b134');
      B.crane.add(BOX0, M.clone().multiply(mat(-1.5, h - 1, 0, 0, 2.6, 2.4, 2.4)), '#e8e2d6');
      B.crane.add(BOX0, M.clone().multiply(mat(-8, h - 1.5, 0, 0, 4, 2.4, 2.6)), '#7a7f88');
      B.crane.add(BOX0, M.clone().multiply(mat(0, h + 1.3, 0, 0, 0.8, 4.5, 0.8)), '#f2b134');
      B.crane.add(BOX0, M.clone().multiply(mat(19, h - 9, 0, 0, 0.08, 9, 0.08)), '#3a3a40');
      B.crane.add(BOX0, M.clone().multiply(mat(19, h - 10, 0, 0, 1.6, 1.2, 1.6)), '#2b2233');
    }
  }

  // trees: scattered in town, dense up the slope
  const nearTrees = opts.trees ?? 420;
  for (let i = 0; i < nearTrees * 3 && B.tree.geos.length < nearTrees * 4; i++) {
    const x = r.range(-160, 140), z = r.range(-150, 90);
    const { d, north } = riverInfo(x, z);
    if (d < RIVER_HW + 2.5) continue;
    if (!free(x, z, 2.2)) continue;
    if ((opts.noTree ?? []).some((k) => Math.hypot(k.x - x, k.z - z) < k.r)) continue;
    if (opts.corridor && opts.corridor(x, z, north)) continue;
    const density = north ? sstep(30, 95, d) * 0.9 + 0.18 : 0.55;
    if (r() > density) continue;
    const s = r.range(0.8, 1.5) * (north ? 1 : 1.1);
    const y = H(x, z);
    B.tree.add(CYL6, mat(x, y - 0.3, z, 0, 0.35 * s, 2.4 * s, 0.35 * s), '#7a5a48');
    const leaf = r.pick(LEAF);
    const nb = r.int(2, 4);
    for (let k = 0; k < nb; k++) {
      const a = r() * 6.28, rr = r.range(0, 1.1) * s;
      B.tree.add(ICO1, mat(x + Math.cos(a) * rr, y + 2.6 * s + r.range(0, 1.3) * s, z + Math.sin(a) * rr, r() * 3, 1.5 * s * r.range(0.8, 1.2), 1.3 * s * r.range(0.8, 1.15), 1.5 * s * r.range(0.8, 1.2)), leaf);
    }
  }
  // far hillside trees
  for (let i = 0; i < (opts.farTrees ?? 0); i++) {
    const x = r.range(-450, 450), z = r.range(-520, -60);
    const { d } = riverInfo(x, z);
    if (d < 90) continue;
    const y = H(x, z);
    if (y < G.uWaterline.value + 1) continue;
    const s = r.range(2.5, 5);
    B.farTree.add(ICO0, mat(x, y + s * 0.6, z, r() * 3, s, s * 1.2, s), r.pick(['#4f8158', '#3f6e57', '#5b8c55', '#2f5c4f']));
  }

  // streets: concrete lanes between rows
  const streetBatch = new Batch();
  for (let i = 0; i < rows.length - 1; i++) {
    const sd = (rows[i] + rows[i + 1]) / 2 + 0.3;
    let prev = null;
    for (let x = -100; x <= (opts.maxX ?? 120) + 4; x += 2.5) {
      const p = rowPoint(x, sd, true); if (!p) { prev = null; continue; }
      const y = H(p.x, p.z) + 0.1;
      if (prev) {
        const dx = p.x - prev.x, dz = p.z - prev.z, len = Math.hypot(dx, dz);
        streetBatch.add(BOX0, mat((p.x + prev.x) / 2, (y + prev.y) / 2 - 0.6, (p.z + prev.z) / 2, Math.atan2(dx, dz), 3.6, 0.8, len + 0.3), i % 2 ? '#cbbfae' : '#c4b8a8');
      }
      prev = { x: p.x, z: p.z, y };
    }
  }
  root.add(streetBatch.build(vcToon({ paint: 1.8 }), { line: 0, cast: false }));

  // merge batches into meshes
  root.add(B.solid.build(vcToon(), { line: 0.03 }));
  root.add(B.stone.build(vcToon({ paint: 1.6 }), { line: 0.03 }));
  root.add(B.glass.build(vcToon({ rim: 2.5, paint: 0.3 }), { line: 0 }));
  root.add(B.lit.build(flatVC(), { line: 0, cast: false }));
  root.add(B.tree.build(vcToon({ paint: 1.2, waterline: false }), { line: 0.025 }));
  root.add(B.farTree.build(vcToon({ paint: 0.8 }), { line: 0.02, cast: false }));
  root.add(B.crane.build(vcToon({ waterline: false }), { line: 0.025 }));

  // decals
  for (const dcl of decals) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), dcl.board ? toon('#ffffff', { map: dcl.tex, waterline: true, paint: 0.4 }) : flat('#ffffff', { map: dcl.tex, transparent: true, decal: true, depthWrite: false }));
    m.applyMatrix4(dcl.M);
    if (dcl.board) { m.castShadow = true; m.receiveShadow = true; }
    root.add(m);
  }

  return { root, houses, rowPoint, faceAngle, occupied, terrain, r };
}

function flatVC() { const m = flat('#ffffff'); m.vertexColors = true; return m; }
export function riverZ(x) {
  for (let i = 0; i < RIVER.length - 1; i++) {
    const [ax, az] = RIVER[i], [bx, bz] = RIVER[i + 1];
    if (x >= ax && x <= bx) return az + (bz - az) * (x - ax) / (bx - ax);
  }
  return x < RIVER[0][0] ? RIVER[0][1] : RIVER[RIVER.length - 1][1];
}

// ---------- Utility poles + catenary wires ----------
export function poles(root, pts, { h = 9, sag = 0.9, color = PAL.ink, thick = 0.05 } = {}) {
  const B = new Batch();
  const tops = [];
  for (const [x, z, yOverride] of pts) {
    const y = yOverride ?? H(x, z);
    B.add(CYL6, mat(x, y - 0.5, z, 0, 0.32, h + 0.5, 0.32), '#6e6259');
    B.add(BOX0, mat(x, y + h - 0.8, z, Math.atan2(1, 0), 2.6, 0.18, 0.18), '#5c524b');
    tops.push(new THREE.Vector3(x, y + h - 0.65, z));
  }
  const g = new THREE.Group();
  g.add(B.build(vcToon({ waterline: false }), { line: 0.02 }));
  const wireMat = flat(color, { fog: 0.8 });
  for (let i = 0; i < tops.length - 1; i++) {
    for (const off of [-1.1, 0, 1.1]) {
      const a = tops[i].clone(), b = tops[i + 1].clone();
      const dir = b.clone().sub(a); const side = new THREE.Vector3(-dir.z, 0, dir.x).normalize().multiplyScalar(off);
      a.add(side); b.add(side);
      const curve = new THREE.CatmullRomCurve3([a, a.clone().lerp(b, 0.25).add(new THREE.Vector3(0, -sag * 0.75, 0)), a.clone().lerp(b, 0.5).add(new THREE.Vector3(0, -sag, 0)), a.clone().lerp(b, 0.75).add(new THREE.Vector3(0, -sag * 0.75, 0)), b]);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, thick, 4), wireMat));
    }
  }
  root.add(g);
  return tops;
}

// ---------- Clouds: clusters of squashed spheres, toon lit ----------
export function clouds(root, list, { color = '#fff4ec', fog = 0.25, seed = 5 } = {}) {
  const r = rng(seed); const B = new Batch();
  for (const [x, y, z, s] of list) {
    const n = r.int(7, 12);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + r() * 0.5;
      const rx = Math.cos(a) * s * r.range(0.4, 1.3), rz = Math.sin(a) * s * r.range(0.1, 0.4);
      const rad = s * r.range(0.35, 0.65) * (1 - Math.abs(Math.cos(a)) * 0.35);
      B.add(ICO1, mat(x + rx, y + r.range(0, 0.3) * s + rad * 0.3, z + rz, 0, rad * 1.1, rad * 0.85, rad), color);
    }
    B.add(ICO1, mat(x, y + s * 0.55, z, 0, s * 0.7, s * 0.6, s * 0.5), color);
  }
  const m = B.build(vcToon({ fog, waterline: false, paint: 0.6, rim: 2.0, ramp: undefined }), { line: 0, cast: false, receive: false });
  root.add(m); return m;
}

// ---------- Egrets ----------
export function egrets(root, list, color = '#ffffff') {
  const B = new Batch();
  const wing = new THREE.BufferGeometry();
  wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.35, 0, 0, -0.35, 1.6, 0.35, -0.1, 0, 0, 0.35, -1.6, 0.35, -0.1, 0, 0, -0.35, 0, 0, 0.6, 0, -0.05, -0.9, 0.12, 0, 0], 3));
  wing.computeVertexNormals();
  for (const [x, y, z, s, ry] of list) B.add(wing, mat(x, y, z, ry, s, s, s), color);
  const m = B.build(flatVC(), { line: 0, cast: false });
  m.material.side = THREE.DoubleSide; root.add(m); return m;
}
