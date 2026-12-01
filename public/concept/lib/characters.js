// Character blockouts: big heads, short limbs, flat colour blocks; read by silhouette and three colours
import * as THREE from 'three';
import { toon, outline } from './style.js';

const UP = new THREE.Vector3(0, 1, 0);
function part(g, geo, color, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, line = 0.016, side } = {}) {
  const m = new THREE.Mesh(geo, toon(color, { waterline: false, below: false, paint: 0.35, side }));
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.scale.set(sx, sy, sz);
  m.castShadow = true; m.receiveShadow = true;
  if (line) outline(m, line);
  g.add(m); return m;
}
function tube(g, a, b, r, color, line = 0.014) {
  const d = new THREE.Vector3().subVectors(b, a); const len = d.length();
  const m = part(g, new THREE.CylinderGeometry(r, r, len, 8), color, { line });
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(UP, d.normalize());
  return m;
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// pose: { armL, armR: [rx, rz] radians; lean: forward tilt }
export function makeKid(o = {}) {
  const c = {
    skin: '#f2c3a0', hair: '#2b2233', shirt: '#f4a259', bottom: '#3d5a80', shoes: '#f6ebd9', sock: '#ffffff',
    hairStyle: 'bob', bottomStyle: 'shorts', height: 1.6, ...o,
  };
  const g = new THREE.Group();
  const body = new THREE.Group(); g.add(body);
  // feet + legs
  for (const sx of [-1, 1]) {
    part(body, new THREE.BoxGeometry(0.12, 0.08, 0.24), c.shoes, { x: sx * 0.09, y: 0.04, z: 0.03 });
    if (c.bottomStyle === 'pants') tube(body, V(sx * 0.09, 0.08, 0), V(sx * 0.1, 0.74, 0), 0.075, c.bottom);
    else { tube(body, V(sx * 0.09, 0.08, 0), V(sx * 0.095, 0.72, 0), 0.052, c.skin); part(body, new THREE.CylinderGeometry(0.058, 0.058, 0.08, 8), c.sock, { x: sx * 0.09, y: 0.12 }); }
  }
  // bottoms
  if (c.bottomStyle === 'skirt') part(body, new THREE.CylinderGeometry(0.15, 0.24, 0.32, 14), c.bottom, { y: 0.74, sz: 0.85 });
  else part(body, new THREE.CylinderGeometry(0.165, 0.19, c.bottomStyle === 'pants' ? 0.22 : 0.26, 14), c.bottom, { y: 0.75, sz: 0.8 });
  // torso: baggy tee with a flared hem
  const torsoLen = c.long ? 0.56 : 0.46;
  part(body, new THREE.CylinderGeometry(0.15, 0.19, torsoLen, 14), c.shirt, { y: 0.86 + torsoLen / 2, sz: 0.74 });
  part(body, new THREE.SphereGeometry(0.16, 16, 10), c.shirt, { y: 0.86 + torsoLen - 0.04, sx: 1.3, sy: 0.55, sz: 0.82 });
  const shoulderY = 0.86 + torsoLen - 0.05;
  // arms
  const arms = {};
  for (const [sx, key] of [[-1, 'armL'], [1, 'armR']]) {
    const arm = new THREE.Group(); arm.position.set(sx * 0.2, shoulderY, 0); body.add(arm);
    part(arm, new THREE.CylinderGeometry(0.075, 0.085, 0.17, 10), c.sleeve ?? c.shirt, { y: -0.06, x: sx * 0.025, rz: sx * 0.25 });
    tube(arm, V(sx * 0.03, -0.08, 0), V(sx * 0.06, -0.47, 0.02), 0.042, c.armColor ?? c.skin);
    part(arm, new THREE.SphereGeometry(0.052, 10, 8), c.skin, { x: sx * 0.062, y: -0.5, z: 0.02 });
    const [rx, rz] = c[key] ?? [0, 0]; arm.rotation.set(rx, 0, rz * sx);
    arms[key] = arm;
  }
  // head
  const head = new THREE.Group(); head.position.set(0, shoulderY + 0.07, 0); body.add(head);
  part(head, new THREE.CylinderGeometry(0.05, 0.055, 0.1, 8), c.skin, { y: 0.02, line: 0 });
  part(head, new THREE.SphereGeometry(0.16, 22, 16), c.skin, { y: 0.19, sy: 1.04 });
  // face: dot eyes + blush
  for (const sx of [-1, 1]) {
    part(head, new THREE.SphereGeometry(0.018, 8, 6), '#2b2233', { x: sx * 0.058, y: 0.19, z: 0.148, sy: 1.5, line: 0 });
    part(head, new THREE.SphereGeometry(0.026, 8, 6), '#f28ca3', { x: sx * 0.095, y: 0.15, z: 0.128, sz: 0.4, line: 0 });
  }
  // hair
  const hs = c.hairStyle;
  if (hs === 'bob' || hs === 'bun') {
    part(head, new THREE.SphereGeometry(0.172, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.43), c.hair, { y: 0.2, z: -0.01, sx: 1.06, sz: 1.06 });
    part(head, new THREE.SphereGeometry(0.174, 22, 14, Math.PI * 0.62, Math.PI * 0.76, 0, Math.PI * 0.62), c.hair, { y: 0.2, z: -0.012, sx: 1.06, sz: 1.06 });
    if (hs === 'bob') part(head, new THREE.CylinderGeometry(0.178, 0.19, 0.2, 22, 1, true, Math.PI * 0.36, Math.PI * 1.28), c.hair, { y: 0.13, sz: 1.02, side: THREE.DoubleSide });
    part(head, new THREE.BoxGeometry(0.27, 0.05, 0.07), c.hair, { y: 0.315, z: 0.122, rx: 0.5 });
    if (hs === 'bun') part(head, new THREE.SphereGeometry(0.075, 12, 10), c.hair, { y: 0.36, z: -0.08 });
  } else if (hs === 'spiky') {
    part(head, new THREE.SphereGeometry(0.17, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.44), c.hair, { y: 0.21, sx: 1.05, sz: 1.05 });
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      part(head, new THREE.ConeGeometry(0.06, 0.16, 6), i % 2 ? c.hair : (c.hairTip ?? c.hair), { x: Math.sin(a) * 0.1, y: 0.33, z: Math.cos(a) * 0.1 - 0.02, rx: Math.cos(a) * 0.7, rz: -Math.sin(a) * 0.7 });
    }
  } else if (hs === 'cap') {
    part(head, new THREE.SphereGeometry(0.168, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.44), c.hair, { y: 0.2, sx: 1.04, sz: 1.04 });
  }
  // accessories
  for (const ex of c.extras ?? []) {
    if (ex === 'headphones') {
      part(body, new THREE.TorusGeometry(0.12, 0.022, 8, 20), '#2b2233', { y: shoulderY + 0.05, rx: Math.PI / 2 + 0.2, z: -0.01 });
      for (const sx of [-1, 1]) part(body, new THREE.CylinderGeometry(0.055, 0.055, 0.04, 14), '#e2332a', { x: sx * 0.12, y: shoulderY + 0.06, rz: Math.PI / 2 });
    }
    if (ex === 'walkman') part(body, new THREE.BoxGeometry(0.11, 0.14, 0.04), '#ffd34d', { x: 0.2, y: 0.78, z: 0.06, rz: 0.1 });
    if (ex === 'buckethat') {
      part(head, new THREE.CylinderGeometry(0.14, 0.17, 0.13, 16), c.hat ?? '#ffd34d', { y: 0.33 });
      part(head, new THREE.CylinderGeometry(0.25, 0.25, 0.02, 20), c.hat ?? '#ffd34d', { y: 0.27 });
    }
    if (ex === 'guitar') {
      const gc = new THREE.Group(); gc.position.set(0.02, 1.0, -0.2); gc.rotation.set(0.12, 0, -0.35); body.add(gc);
      part(gc, new THREE.CapsuleGeometry(0.16, 0.36, 6, 12), '#2b2233', { y: -0.1, sz: 0.4 });
      part(gc, new THREE.BoxGeometry(0.11, 0.62, 0.08), '#2b2233', { y: 0.45 });
      part(gc, new THREE.BoxGeometry(0.06, 0.06, 0.02), '#7fd1c1', { y: 0.2, z: -0.07, line: 0 });
      tube(body, V(-0.15, 1.3, 0.08), V(0.18, 0.82, 0.1), 0.018, '#2b2233', 0);
    }
    if (ex === 'watergun') part(arms.armR, new THREE.BoxGeometry(0.06, 0.08, 0.2), '#7fd1c1', { x: 0.06, y: -0.52, z: 0.09 });
    if (ex === 'fan') part(arms.armR, new THREE.CylinderGeometry(0.13, 0.13, 0.01, 18, 1, false, 0, Math.PI), '#f6ebd9', { x: 0.07, y: -0.58, z: 0.06, rx: Math.PI / 2 });
    if (ex === 'glasses') for (const sx of [-1, 1]) part(head, new THREE.TorusGeometry(0.035, 0.007, 6, 14), '#2b2233', { x: sx * 0.058, y: 0.19, z: 0.155, line: 0 });
    if (ex === 'camera') { part(body, new THREE.BoxGeometry(0.16, 0.1, 0.08), '#2b2233', { y: 0.98, z: 0.15 }); part(body, new THREE.CylinderGeometry(0.035, 0.035, 0.05, 12), '#9aa3ad', { y: 0.98, z: 0.2, rx: Math.PI / 2 }); }
    if (ex === 'walkmanHand') part(arms.armR, new THREE.BoxGeometry(0.1, 0.14, 0.04), '#ffd34d', { x: 0.07, y: -0.6, z: 0.03 });
    if (ex === 'bass') {
      const bg = new THREE.Group(); bg.position.set(0.02, 0.98, 0.17); bg.rotation.set(0, 0, 0.62); body.add(bg);
      part(bg, new THREE.CapsuleGeometry(0.13, 0.12, 6, 14), c.bassColor ?? '#e2332a', { y: -0.12, sz: 0.3, rz: 0.2 });
      part(bg, new THREE.BoxGeometry(0.045, 0.72, 0.03), '#3a2a20', { y: 0.38 });
      part(bg, new THREE.BoxGeometry(0.07, 0.12, 0.035), '#2b2233', { y: 0.78 });
      tube(body, V(-0.14, 1.3, 0.1), V(0.2, 0.86, 0.12), 0.016, '#2b2233', 0);
    }
    if (ex === 'mic') { const st = new THREE.Group(); st.position.set(0, 0, 0.32); body.add(st); part(st, new THREE.CylinderGeometry(0.012, 0.012, 1.45, 6), '#9aa3ad', { y: 0.72, line: 0.008 }); part(st, new THREE.SphereGeometry(0.04, 10, 8), '#2b2233', { y: 1.47, z: -0.05 }); part(st, new THREE.CylinderGeometry(0.16, 0.16, 0.02, 12), '#2b2233', { y: 0.01 }); }
  }
  if (c.lean) body.rotation.x = c.lean;
  g.scale.setScalar(c.height / 1.6);
  g.userData = { arms, head, body };
  return g;
}

export function makeBike(color = '#7fd1c1') {
  const g = new THREE.Group();
  for (const z of [-0.52, 0.52]) {
    part(g, new THREE.TorusGeometry(0.33, 0.028, 8, 28), '#2b2233', { y: 0.34, z, ry: Math.PI / 2 });
    part(g, new THREE.CylinderGeometry(0.04, 0.04, 0.06, 10), '#c9ced6', { y: 0.34, z, rz: Math.PI / 2, line: 0 });
  }
  const rear = V(0, 0.34, -0.52), crank = V(0, 0.3, -0.06), seat = V(0, 0.82, -0.22), head = V(0, 0.84, 0.36), front = V(0, 0.34, 0.52);
  tube(g, rear, crank, 0.022, color); tube(g, crank, seat, 0.026, color); tube(g, seat, rear, 0.02, color);
  tube(g, crank, head, 0.028, color); tube(g, seat.clone().add(V(0, -0.04, 0.04)), head.clone().add(V(0, -0.05, 0)), 0.024, color);
  tube(g, head, front, 0.024, color); tube(g, head, head.clone().add(V(0, 0.16, -0.04)), 0.022, '#c9ced6');
  tube(g, V(-0.24, 1.0, 0.32), V(0.24, 1.0, 0.32), 0.02, '#c9ced6');
  part(g, new THREE.BoxGeometry(0.13, 0.05, 0.25), '#2b2233', { y: 0.88, z: -0.24 });
  // basket
  part(g, new THREE.BoxGeometry(0.34, 0.2, 0.26), '#f6ebd9', { y: 0.9, z: 0.55 });
  part(g, new THREE.BoxGeometry(0.2, 0.08, 0.16), '#e2332a', { y: 1.03, z: 0.55, rz: 0.2 });
  return g;
}
