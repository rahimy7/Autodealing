// Jeep Grand Cherokee Limited 4x4 (WK2, 2020), modelled after the dealership's own unit (PL-297549)
// and its photos. The body is a car-factory loft with the vehicle's real measurements (4.82 m long,
// 2.915 m wheelbase, 265/60R18 tires); this file adds what makes it recognizable. Shapes are laid on
// the body with "unrolled" coordinates: s is the distance along the bumper from the center line,
// around the corner and down the side; y is the height.
import * as THREE from 'three';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;

export const GRAND_CHEROKEE = {
  doors: [0.87, -0.2, -1.02], handles: [-0.02, -0.86],
  L: 4.822, r: 0.388, tireW: 0.265, rimRatio: 0.64, archGap: 0.06, fx: 1.51, rx: -1.405,
  top: [[2.411, 1.05], [2.3, 1.085], [2.05, 1.13], [1.6, 1.175], [1.2, 1.205], [0.8, 1.22], [0, 1.225], [-1.4, 1.25], [-2.1, 1.265], [-2.411, 1.255]],
  bot: [[2.411, 0.34], [2.2, 0.29], [1.8, 0.25], [-1.8, 0.25], [-2.15, 0.33], [-2.411, 0.42]],
  hw: [[2.411, 0.9], [2.0, 0.935], [1.51, 0.945], [0.6, 0.93], [-0.6, 0.93], [-1.405, 0.95], [-2.0, 0.935], [-2.411, 0.9]],
  n: 4.2, wRatio: 0.56, tb: 0.09, endF: 0.105, endR: 0.07, py: 3.4, pz: 2.7, flare: 0.022, rocker: -0.66,
  grilles: [],
  cabin: {
    x0: 1.02, x1: -2.36, base: 0.91, top: 0.77, n: 4.6, rampR: 0.03, solid: true,
    roof: [[1.02, 1.21], [0.55, 1.49], [0.15, 1.685], [-0.2, 1.735], [-0.8, 1.745], [-1.5, 1.725], [-1.95, 1.68], [-2.1, 1.59], [-2.26, 1.36], [-2.36, 1.24]],
    roofBand: [0.1, -1.95], pillars: [],
  },
  rails: true, railLift: 0.03, chromeTrim: true, noBelt: true, noMirrors: true, trimY: 0.36, details: addDetails,
};

function textTexture(text, { font, w = 512, h = 128, color = '#eef1f4', spacing = '0px' }) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const g = cv.getContext('2d');
  g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color;
  if ('letterSpacing' in g) g.letterSpacing = spacing;
  g.fillText(text, w / 2, h / 2, w * 0.98);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function honeycomb() {
  const cv = document.createElement('canvas');
  cv.width = 192; cv.height = 256;
  const g = cv.getContext('2d');
  g.fillStyle = '#020203'; g.fillRect(0, 0, 192, 256);
  g.strokeStyle = '#34383e'; g.lineWidth = 7;
  const r = 27, h = Math.sqrt(3) * r;
  for (let c = -1; c < 6; c++) for (let k = -1; k < 7; k++) {
    const cx = c * r * 1.5 + 8, cy = k * h + (c % 2 ? h / 2 : 0);
    g.beginPath();
    for (let i = 0; i < 6; i++) g.lineTo(cx + r * Math.cos(i * Math.PI / 3), cy + r * Math.sin(i * Math.PI / 3));
    g.closePath(); g.stroke();
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

function addDetails({ car, B, C, M, spec, tube }) {
  const own = {
    cladding: new THREE.MeshStandardMaterial({ color: 0x26292e, metalness: 0.1, roughness: 0.62 }),
    mesh: new THREE.MeshStandardMaterial({ map: honeycomb(), metalness: 0.4, roughness: 0.5 }),
    lens: new THREE.MeshPhysicalMaterial({ color: 0x3d434a, metalness: 0.9, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.02 }),
    amber: new THREE.MeshPhysicalMaterial({ color: 0xff7a12, metalness: 0.1, roughness: 0.2, clearcoat: 1, emissive: 0x7a2c00, emissiveIntensity: 0.5 }),
    red: new THREE.MeshPhysicalMaterial({ color: 0xb00816, metalness: 0.15, roughness: 0.14, clearcoat: 1, emissive: 0x8a0010, emissiveIntensity: 0.7 }),
    clear: new THREE.MeshPhysicalMaterial({ color: 0xaeb4ba, metalness: 0.7, roughness: 0.2, clearcoat: 1 }),
  };
  own.liner = new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 1, side: THREE.DoubleSide });
  Object.assign(M, own);

  // ---- the bumper contour at a height, cached every centimeter
  const cache = new Map();
  const v3 = new THREE.Vector3();
  function contour(front, k) {
    const key = (front ? 'f' : 'r') + k;
    if (cache.has(key)) return cache.get(key);
    const y = k / 100, sgn = front ? 1 : -1, zone = front ? B.ef : B.er, reach = 1.0;
    const pts = [];
    const add = (x) => {
      const sec = B.section(x);
      const yn = (y - sec.yw) / ((y >= sec.yw ? sec.hu : sec.hd) * Math.max(sec.sy, 1e-5));
      if (Math.abs(yn) > 1) return;
      B.rawPoint(sec, B.thetaForY(yn), v3);
      pts.push([x, Math.abs(v3.z)]);
    };
    for (let i = 0; i <= 150; i++) add(sgn * B.hL * (1 - zone * (i / 150) ** 3.2));
    const x0 = B.hL * (1 - zone);
    for (let i = 1; i <= 40; i++) add(sgn * (x0 - (reach * i) / 40));
    if (pts.length) pts.unshift([pts[0][0], 0]);
    let s = 0;
    const out = pts.map((p, i) => { if (i) s += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]); return [s, p[0], p[1]]; });
    cache.set(key, out);
    return out;
  }
  function onContour(arr, s) {
    let lo = 0, hi = arr.length - 1;
    if (s >= arr[hi][0]) return [arr[hi][1], arr[hi][2]];
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (arr[m][0] <= s) lo = m; else hi = m; }
    const t = (s - arr[lo][0]) / (arr[hi][0] - arr[lo][0] || 1);
    return [lerp(arr[lo][1], arr[hi][1], t), lerp(arr[lo][2], arr[hi][2], t)];
  }
  const wrapAt = (front, s, y) => {
    const f = y * 100, k = Math.floor(f), a = Math.abs(s);
    const p = onContour(contour(front, k), a), q = onContour(contour(front, k + 1), a);
    return [lerp(p[0], q[0], f - k), lerp(p[1], q[1], f - k)];
  };
  const wrap = (front, s, y, lift = 0) => {
    const [x, z] = wrapAt(front, s, y), a = Math.abs(s);
    const [x1, z1] = wrapAt(front, a + 0.01, y), [x2, z2] = wrapAt(front, Math.max(0, a - 0.01), y);
    let nx = Math.abs(z1 - z2), nz = Math.abs(x1 - x2);
    const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
    const g = Math.sign(s) || 1;
    return new THREE.Vector3(x + (front ? 1 : -1) * nx * lift, y, g * (z + nz * lift));
  };
  const side = (x, y, sgn, lift = 0) => {
    const sec = B.section(x);
    const yn = clamp((y - sec.yw) / ((y >= sec.yw ? sec.hu : sec.hd) * sec.sy), -1, 1);
    B.rawPoint(sec, B.thetaForY(yn), v3);
    return new THREE.Vector3(x, y, sgn * (Math.abs(v3.z) + lift));
  };

  // ---- cabin surface
  const ringAt = (x) => {
    const R = C.rings;
    let i = R.findIndex((r) => r.x <= x);
    if (i <= 0) i = i < 0 ? R.length - 1 : 1;
    const a = R[i - 1], b = R[i], t = clamp((x - a.x) / (b.x - a.x || 1), 0, 1);
    return { x, yb: lerp(a.yb, b.yb, t), zb: lerp(a.zb, b.zb, t), hh: lerp(a.hh, b.hh, t) };
  };
  const cabinAt = (x, th, lift) => {
    const p = new THREE.Vector3(), q = new THREE.Vector3(), r = new THREE.Vector3();
    C.point(ringAt(x), th, p); C.point(ringAt(x - 0.01), th, q); C.point(ringAt(x), th + 0.01, r);
    const n = r.sub(p).cross(q.sub(p)).normalize();
    if (n.y < 0 && Math.abs(n.y) > Math.abs(n.z)) n.negate();
    if (n.z * p.z < 0 && Math.abs(n.z) > 0.3) n.negate();
    return p.addScaledVector(n, lift);
  };
  const cabTheta = (yn) => Math.asin(clamp(yn, 0, 1) ** (C.nC / 2));

  // ---- a smooth patch from a (u, v) → point map, always facing outward
  function patch(map, nu, nv, mat, flipUV = false) {
    const pos = [], uv = [], idx = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const p = map(i / nu, j / nv);
      pos.push(p.x, p.y, p.z); uv.push(flipUV ? 1 - i / nu : i / nu, j / nv);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1;
      idx.push(a, b, c, b, c + 1, c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    const m = Math.floor(nv / 2) * (nu + 1) + Math.floor(nu / 2);
    const P = new THREE.Vector3().fromBufferAttribute(g.attributes.position, m).sub(new THREE.Vector3(0, 0.7, 0));
    P.x *= 0.45;
    if (P.dot(new THREE.Vector3().fromBufferAttribute(g.attributes.normal, m)) < 0) {
      for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
      g.setIndex(idx); g.computeVertexNormals();
    }
    const mesh = new THREE.Mesh(g, mat);
    car.add(mesh);
    return mesh;
  }
  function outline(map, radius, mat, n = 26) {
    const pts = [];
    for (let i = 0; i < n; i++) pts.push(map(i / n, 0));
    for (let i = 0; i < n; i++) pts.push(map(1, i / n));
    for (let i = 0; i < n; i++) pts.push(map(1 - i / n, 1));
    for (let i = 0; i < n; i++) pts.push(map(0, 1 - i / n));
    const clean = pts.filter((p, i) => i === 0 || p.distanceTo(pts[i - 1]) > 0.0015);
    const curve = new THREE.CatmullRomCurve3(clean, true, 'centripetal');
    car.add(new THREE.Mesh(new THREE.TubeGeometry(curve, clean.length * 2, radius, 7, true), mat));
  }
  // rounded box in (s, y); `round` is the corner radius, `skew` leans the sides
  const box = (front, s0, s1, y0, y1, round, lift, skew = 0) => (u, v) => {
    const vv = 0.5 - 0.5 * Math.cos(Math.PI * v), h = y1 - y0, d = Math.min(vv, 1 - vv) * h;
    const inset = d < round ? round - Math.sqrt(Math.max(0, round ** 2 - (round - d) ** 2)) : 0;
    const k = skew * (vv - 0.5);
    return wrap(front, lerp(s0 + inset, s1 - inset, u) + k, y0 + h * vv, lift);
  };
  // band between two height curves along s
  const band = (front, sgn, s0, s1, lo, hi, lift) => (u, v) => {
    const s = lerp(s0, s1, u);
    return wrap(front, sgn * s, lerp(lo(s), hi(s), v), lift);
  };
  const label = (map, text, opts, flipUV) => {
    const mat = new THREE.MeshStandardMaterial({ map: textTexture(text, opts), transparent: true, metalness: 0.55, roughness: 0.25, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    M['label' + text + (flipUV ? 'b' : '')] = mat;
    return patch(map, 24, 4, mat, flipUV);
  };
  const JEEP = { font: '700 118px "Avenir Next", "Nunito", "Trebuchet MS", Arial, sans-serif', w: 320, h: 160 };
  const PLATE = { font: '800 64px "Eurostile", "Arial Black", Arial, sans-serif', w: 900, h: 96, spacing: '10px', color: '#c9ced4' };

  // ================================================================ front
  // seven slots, on a black panel
  patch(box(true, -0.655, 0.655, 0.715, 0.955, 0.05, 0.002), 60, 14, M.gloss);
  for (let k = -3; k <= 3; k++) {
    const c = k * 0.181, w = Math.abs(k) === 3 ? 0.062 : 0.069, y0 = 0.728 + Math.abs(k) * 0.004;
    const m = box(true, c - w, c + w, y0, 0.946, 0.028, 0.006, k * 0.004);
    patch(m, 8, 14, own.mesh);
    outline(box(true, c - w, c + w, y0, 0.946, 0.028, 0.009, k * 0.004), 0.0072, M.chrome);
  }
  for (const g of [1, -1]) {
    // headlamps wrap the corner; the amber marker closes them on the side
    const t = (s) => clamp((s - 0.675) / 0.53, 0, 1);
    const lo = (s) => lerp(0.805, 0.86, t(s) ** 1.6) , hi = (s) => lerp(0.945, 0.985, t(s)) - 0.05 * Math.max(0, t(s) - 0.8) / 0.2;
    patch(band(true, g, 0.675, 1.205, lo, hi, 0.005), 40, 10, own.lens);
    outline(band(true, g, 0.675, 1.205, lo, hi, 0.007), 0.0055, M.chrome);
    patch(band(true, g, 1.09, 1.195, (s) => lo(s) + 0.008, (s) => hi(s) - 0.008, 0.008), 8, 6, own.amber);
    // daytime strip along the lower edge, and the projector
    const strip = [];
    for (let i = 0; i <= 24; i++) { const s = lerp(0.7, 1.07, i / 24); strip.push(wrap(true, g * s, lo(s) + 0.02, 0.008)); }
    car.add(tube(strip, 0.0045, M.head, 60));
    patch(band(true, g, 0.71, 0.85, (s) => lo(s) + 0.038, (s) => hi(s) - 0.016, 0.007), 12, 5, own.clear); // turn signal
    for (const [s, r] of [[0.96, 0.046]]) {
      const y = (lo(s) + hi(s)) / 2 + 0.012, p = wrap(true, g * s, y, 0.004), n = wrap(true, g * s, y, 0.104).sub(p).normalize();
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.004, 10, 40), M.chrome);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(r * 0.94, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, 0.3), M.glass);
      for (const o of [ring, eye]) { o.position.copy(p); o.lookAt(p.clone().add(n)); car.add(o); }
    }
    // fog lamps with their chrome frames
    const f0 = (s) => lerp(0.555, 0.585, (s - 0.76) / 0.25), f1 = (s) => lerp(0.625, 0.675, (s - 0.76) / 0.25);
    patch(band(true, g, 0.76, 1.01, f0, f1, 0.004), 16, 6, M.gloss);
    outline(band(true, g, 0.76, 1.01, f0, f1, 0.006), 0.0095, M.chrome);
    const fp = wrap(true, g * 0.87, 0.612, 0.006), fn = wrap(true, g * 0.87, 0.612, 0.1).sub(fp).normalize();
    const fog = new THREE.Mesh(new THREE.CircleGeometry(0.026, 24), own.clear);
    fog.position.copy(fp); fog.lookAt(fp.clone().add(fn)); car.add(fog);
  }
  // lower intake, chrome line above and skid plate below
  const inW = (v) => lerp(0.68, 0.56, v);
  patch((u, v) => wrap(true, lerp(-inW(v), inW(v), u), lerp(0.375, 0.485, v), 0.004), 50, 8, own.mesh).material = M.trim;
  const line = (y, w, drop, lift = 0.008) => Array.from({ length: 41 }, (_, i) => { const s = lerp(-w, w, i / 40), e = Math.max(0, (Math.abs(s) / w - 0.82) / 0.18); return wrap(true, s, y - drop * e, lift); });
  car.add(tube(line(0.488, 0.7, 0.1), 0.0065, M.chrome, 120), tube(line(0.372, 0.6, -0.02, 0.012), 0.014, M.chrome, 120));
  // emblem over the grille
  label((u, v) => wrap(true, lerp(0.115, -0.115, u), lerp(0.97, 1.025, v), 0.012), 'Jeep', JEEP);

  // ================================================================ rear
  for (const g of [1, -1]) {
    const t = (s) => clamp((s - 0.56) / 0.68, 0, 1);
    const lo = (s) => lerp(1.0, 1.02, t(s)), hi = (s) => lerp(1.125, 1.16, Math.min(1, t(s) * 2)) - 0.035 * t(s) ** 3;
    patch(band(false, g, 0.56, 1.24, lo, hi, 0.006), 44, 10, own.red);
    outline(band(false, g, 0.56, 1.24, lo, hi, 0.006), 0.005, M.tailHousing);
    const l2 = (s) => lerp(0.98, 0.935, Math.min(1, t(s) * 2.2));
    patch(band(false, g, 0.6, 1.16, l2, lo, 0.005), 36, 5, own.clear);
    // light guides inside the lamp
    for (const k of [0.3, 0.7]) {
      const pts = [];
      for (let i = 0; i <= 30; i++) { const s = lerp(0.6, 1.16, i / 30); pts.push(wrap(false, g * s, lerp(lo(s), hi(s), k), 0.008)); }
      car.add(tube(pts, 0.0065, M.tail, 80));
    }
    patch(box(false, g > 0 ? 0.77 : -0.95, g > 0 ? 0.95 : -0.77, 0.535, 0.59, 0.012, 0.005), 12, 6, own.red);
    // tailgate shut line
    const cut = [];
    for (let i = 0; i <= 24; i++) { const y = lerp(0.68, 1.16, i / 24); cut.push(wrap(false, g * lerp(0.7, 0.82, Math.min(1, (i / 24) * 1.4)), y, 0.0015)); }
    car.add(tube(cut, 0.0035, M.tunnel, 60));
  }
  patch(box(false, -0.4, 0.4, 0.945, 0.99, 0.02, 0.003), 30, 5, M.trim); // plate light recess
  patch((u, v) => wrap(false, lerp(-0.74, 0.74, u), lerp(0.625, 0.665, v), 0.008), 40, 4, own.cladding);
  const step = Array.from({ length: 41 }, (_, i) => wrap(false, lerp(-0.74, 0.74, i / 40), 0.62, 0.012));
  car.add(tube(step, 0.011, M.chrome, 120));
  patch((u, v) => wrap(false, lerp(-1.02, 1.02, u), lerp(0.43, 0.52, v), 0.004), 60, 6, own.cladding);
  const gate = Array.from({ length: 31 }, (_, i) => wrap(false, lerp(-0.7, 0.7, i / 30), 0.68, 0.0015));
  car.add(tube(gate, 0.0035, M.tunnel, 60));
  label((u, v) => wrap(false, lerp(-0.13, 0.13, u), lerp(1.055, 1.165, v), 0.007), 'Jeep', { ...JEEP, w: 320, h: 150 });
  label((u, v) => wrap(false, lerp(0.5, 0.68, u), lerp(0.755, 0.79, v), 0.006), 'LIMITED', { ...PLATE, w: 420 });
  label((u, v) => wrap(false, lerp(-0.68, -0.54, u), lerp(0.745, 0.785, v), 0.006), '4x4', { ...PLATE, w: 260 });
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.16, 28, 1, true).rotateZ(Math.PI / 2), M.chrome);
  pipe.material.side = THREE.DoubleSide;
  pipe.position.set(-2.27, 0.36, 0.56); car.add(pipe);

  // ================================================================ glass
  const F = 0.835, cTh = Math.acos(F ** (C.nC / 2));
  const across = (xa, xb, th0, lift) => (u, v) => cabinAt(lerp(xa, xb, v), lerp(th0, Math.PI - th0, u), lift);
  patch(across(0.95, 0.17, cTh, 0.004), 40, 30, M.glass);                       // windshield
  patch(across(-2.03, -2.325, cTh, 0.004), 40, 24, M.glass);                   // tailgate glass
  const roofTh = Math.acos(0.6 ** (C.nC / 2));
  patch(across(0.02, -0.56, roofTh, 0.003), 24, 14, M.gloss);                  // panoramic roof, two panes
  patch(across(-0.64, -1.36, roofTh, 0.003), 24, 14, M.gloss);
  const X0 = 0.74, X1 = -1.93, TOP = 0.8;
  const sill = () => 0.075;
  const head = (x) => { const k = clamp((-1.5 - x) / 0.43, 0, 1); return lerp(TOP, sill() + 0.03, k ** 1.5); };
  const glassSide = (g, xa, xb, lift, grow = 0) => (u, v) => {
    const x = lerp(xa, xb, u);
    const th = cabTheta(lerp(sill() - grow, head(x) + grow, v));
    return cabinAt(x, g > 0 ? th : Math.PI - th, lift);
  };
  for (const g of [1, -1]) {
    patch(glassSide(g, X0, X1, 0.004), 90, 14, M.glass);
    outline(glassSide(g, X0, X1, 0.006, 0.012), 0.0075, M.chrome, 60);
    for (const [a, b] of [[-0.14, -0.26], [-1.0, -1.1]]) patch(glassSide(g, a, b, 0.007), 4, 12, M.gloss);
  }
  // roof spoiler with the third brake light
  {
    const pr = new THREE.Shape();
    pr.moveTo(0, 0); pr.quadraticCurveTo(-0.2, 0.004, -0.36, -0.045); pr.lineTo(-0.352, -0.075); pr.quadraticCurveTo(-0.18, -0.07, 0, -0.07); pr.closePath();
    const W = 1.12, g = new THREE.ExtrudeGeometry(pr, { depth: W, steps: 24, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.008, bevelSegments: 3 });
    g.translate(0, 0, -W / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { // the tips sweep forward and follow the roof's crown
      const e = Math.abs(p.getZ(i)) / (W / 2);
      p.setX(i, p.getX(i) * (1 - 0.22 * e ** 4)); p.setY(i, p.getY(i) - 0.045 * e ** 3);
    }
    g.computeVertexNormals();
    const top = ringAt(-1.86), sp = new THREE.Mesh(g, M.paint);
    sp.position.set(-1.86, top.yb + top.hh + 0.006, 0);
    const bl = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.018, 0.26), own.red);
    bl.position.set(-1.86 - 0.362, top.yb + top.hh - 0.052, 0);
    const wiper = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.42, 4, 8).rotateX(Math.PI / 2), M.trim);
    const wp = cabinAt(-2.285, Math.PI / 2, 0.02);
    wiper.position.set(wp.x, wp.y, -0.16);
    car.add(sp, bl, wiper);
  }

  // ================================================================ sides
  const R = spec.r + spec.archGap;
  for (const ax of [spec.fx, spec.rx]) { // wheel-well liners: nothing shows through the arches
    const liner = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.004, R + 0.004, 1.7, 40, 1, true, Math.PI / 2, Math.PI).rotateX(Math.PI / 2), own.liner);
    const wall = new THREE.Mesh(new THREE.BoxGeometry(R * 2, R + 0.1, 1.1), own.liner);
    liner.position.set(ax, spec.r, 0); wall.position.set(ax, spec.r + R / 2 - 0.06, 0);
    car.add(liner, wall);
  }
  for (const g of [1, -1]) {
    // chrome mirror caps over black stems
    const mg = new THREE.SphereGeometry(1, 32, 20), mp = mg.attributes.position, pw = (v) => Math.sign(v) * Math.abs(v) ** 0.55;
    for (let i = 0; i < mp.count; i++) mp.setXYZ(i, pw(mp.getX(i)) * 0.062 - 0.012 * mp.getZ(i) * g, pw(mp.getY(i)) * 0.072, pw(mp.getZ(i)) * 0.112);
    mg.computeVertexNormals();
    const mr = ringAt(0.62), mx = 0.62, my = mr.yb + 0.1, mz = mr.zb + 0.135;
    const cap = new THREE.Mesh(mg, M.chrome), under = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.03, 0.2), M.trim);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.185, 0.115).rotateY(-Math.PI / 2), M.glass);
    cap.position.set(mx, my, g * mz); under.position.set(mx, my - 0.07, g * (mz - 0.07)); pane.position.set(mx - 0.066, my, g * mz);
    car.add(cap, under, pane);
    // hood shut line, from the cowl to the lamp
    const hood = [];
    for (let i = 0; i <= 30; i++) {
      const x = lerp(1.0, 2.2, i / 30), sec = B.section(x), want = lerp(0.79, 0.67, (i / 30) ** 2);
      let a = 0.2, b = Math.PI / 2;
      for (let k = 0; k < 22; k++) { const m = (a + b) / 2; B.rawPoint(sec, m, v3); if (v3.z > want) a = m; else b = m; }
      B.rawPoint(sec, a, v3); hood.push(new THREE.Vector3(v3.x, v3.y + 0.001, g * v3.z));
    }
    car.add(tube(hood, 0.0035, M.tunnel, 60));
    for (const ax of [spec.fx, spec.rx]) {
      const at = (u, v) => {
        const a = lerp(-0.1, Math.PI + 0.1, u), rr = R - 0.004 + 0.052 * v;
        const x = ax + Math.cos(a) * rr, y = spec.r + Math.sin(a) * rr;
        return side(x, y, g, 0.003 + 0.011 * Math.sin(Math.PI * Math.min(1, 0.25 + v * 0.75)));
      };
      patch(at, 60, 5, own.cladding);
    }
    // lower door molding with its highlight, and the model name on the front door
    patch((u, v) => { const x = lerp(0.8, -0.86, u); return side(x, 0.535 + 0.045 * v, g, 0.004 + 0.014 * Math.sin(Math.PI * v)); }, 50, 8, M.paint);
    const sl = Array.from({ length: 31 }, (_, i) => side(lerp(0.92, -0.84, i / 30), 0.385, g, 0.006));
    car.add(tube(sl, 0.0065, M.chrome, 60));
    label((u, v) => side(lerp(0.14, 0.72, u), lerp(0.603, 0.643, v), g, 0.004), 'GRAND CHEROKEE', PLATE, g < 0);
  }
}

// Ten straight spokes in five pairs: machined faces over dark pockets.
export function grandCherokeeRim(Ri, M) {
  const g = new THREE.Group();
  const dark = new THREE.MeshStandardMaterial({ color: 0x3c4148, metalness: 0.9, roughness: 0.35 });
  const bar = (w0, w1, r0, r1, depth) => {
    const s = new THREE.Shape();
    s.moveTo(r0, -w0 / 2); s.lineTo(r1, -w1 / 2); s.lineTo(r1, w1 / 2); s.lineTo(r0, w0 / 2); s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.003, bevelSegments: 2 });
  };
  const back = bar(Ri * 0.15, Ri * 0.13, Ri * 0.16, Ri * 0.95, 0.03), face = bar(Ri * 0.075, Ri * 0.095, Ri * 0.24, Ri * 0.94, 0.008);
  for (let k = 0; k < 5; k++) for (const e of [1, -1]) {
    const a = (k / 5) * Math.PI * 2 + Math.PI / 2;
    for (const [geo, mat, z] of [[back, dark, 0], [face, M.rim, 0.032]]) {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(-Math.sin(a) * e * Ri * 0.14, Math.cos(a) * e * Ri * 0.14, z);
      m.rotation.z = a + e * 0.055;
      g.add(m);
    }
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(Ri * 0.31, Ri * 0.34, 0.036, 40).rotateX(Math.PI / 2), dark);
  hub.position.z = 0.016;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(Ri * 0.95, Ri * 0.035, 10, 72), M.rim);
  ring.position.z = 0.02;
  g.add(hub, ring);
  return g;
}
