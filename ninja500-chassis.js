import { componentTools } from "./mechanical-tags.js";
import * as THREE from "./vendor/three.module.js";
import {
  coolingFan,
  coolingMaterials,
  radiatorCore,
} from "./studio-cooling.js";

// The 960-pixel right elevation has axles (233,418) and (740,422).
// One drawing unit is a pixel in that photograph; positive Z is the exhaust side.
const SCALE = 1.375 / 507;
const TAU = Math.PI * 2;
const at = ([x, y, z]) =>
  new THREE.Vector3((x - 486.5) * SCALE, 0.306 + (418 - y) * SCALE, z * SCALE);
const AXLES = { front: [740, 422.8], rear: [233, 418] };
const clip = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function drawing(b) {
  const add = (k, geo, owner) => b.add(k, geo, owner);
  function rod(k, a, c, radius, end = radius, sides = 20, owner) {
    const p = at(a),
      q = at(c),
      axis = q.clone().sub(p);
    const o = add(
      k,
      new THREE.CylinderGeometry(
        end * SCALE,
        radius * SCALE,
        axis.length(),
        sides,
      ),
      owner,
    );
    o.position.copy(p).lerp(q, 0.5);
    o.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      axis.normalize(),
    );
    return o;
  }
  function shaft(k, x, y, z, r, d, seg = 24, owner) {
    return rod(k, [x, y, z - d * 0.5], [x, y, z + d * 0.5], r, r, seg, owner);
  }
  function tube(k, coords, r, steps = 26, owner) {
    const c = new THREE.CatmullRomCurve3(coords.map(at), false, "centripetal");
    return add(k, new THREE.TubeGeometry(c, steps, r * SCALE, 8, false), owner);
  }
  function ellipsoid(k, p, rad, owner) {
    const o = add(k, new THREE.SphereGeometry(1, 28, 16), owner);
    o.position.copy(at(p));
    o.scale.set(...rad.map((n) => n * SCALE));
    return o;
  }
  function plate(
    k,
    contour,
    z,
    depth,
    { holes = [], bevel = 0.55, owner, displacement } = {},
  ) {
    const path = (pts, hole) => {
      const shape = hole ? new THREE.Path() : new THREE.Shape();
      pts.forEach(([x, y], i) => {
        const v = at([x, y, 0]);
        if (i) shape.lineTo(v.x, v.y);
        else shape.moveTo(v.x, v.y);
      });
      shape.closePath();
      return shape;
    };
    const shape = path(contour, false);
    for (const h of holes) shape.holes.push(path(h, true));
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: depth * SCALE,
      bevelEnabled: bevel > 0,
      bevelThickness: bevel * SCALE,
      bevelSize: bevel * SCALE,
      bevelSegments: 2,
      curveSegments: 4,
      steps: 1,
    });
    if (displacement) {
      const pos = geo.getAttribute("position");
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i) / SCALE + 486.5,
          y = 418 - (pos.getY(i) - 0.306) / SCALE;
        pos.setZ(i, pos.getZ(i) + displacement(x, y) * SCALE);
      }
      geo.computeVertexNormals();
    }
    const o = add(k, geo, owner);
    o.position.z = (z - depth * 0.5) * SCALE;
    return o;
  }
  function grid(k, nu, nv, fn, owner, reverse = false) {
    const pos = [],
      uv = [],
      ix = [];
    for (let i = 0; i <= nu; i++)
      for (let j = 0; j <= nv; j++) {
        const u = i / nu,
          v = j / nv;
        const p = at(fn(u, v));
        pos.push(p.x, p.y, p.z);
        uv.push(u, v);
        if (i === nu || j === nv) continue;
        const a = i * (nv + 1) + j,
          b = a + nv + 1;
        if (reverse) ix.push(a, a + 1, b, a + 1, b + 1, b);
        else ix.push(a, b, a + 1, a + 1, b, b + 1);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(ix);
    g.computeVertexNormals();
    add(k, g, owner);
  }
  function ribbon(k, paths, owner, reverse = false) {
    const curves = paths.map(
      (path) =>
        new THREE.CatmullRomCurve3(
          path.map((v) => new THREE.Vector3(...v)),
          false,
          "centripetal",
        ),
    );
    grid(
      k,
      Math.max(16, paths[0].length * 4),
      10,
      (u, v) => {
        const controls = curves.map((c) => c.getPoint(u));
        return new THREE.CatmullRomCurve3(controls, false, "centripetal")
          .getPoint(v)
          .toArray();
      },
      owner,
      reverse,
    );
  }
  function turning(k, ax, ay, profile, segments = 96, owner) {
    // Profile points run around the complete axial/radial section in millimetres.
    const pos = [],
      uv = [],
      index = [];
    const axle = at([ax, ay, 0]),
      cols = profile.length;
    for (let i = 0; i <= segments; i++)
      for (let j = 0; j < cols; j++) {
        const a = (TAU * i) / segments,
          [z, r] = profile[j];
        pos.push(
          axle.x + Math.cos(a) * r * 0.001,
          axle.y + Math.sin(a) * r * 0.001,
          z * 0.001,
        );
        uv.push(i / segments, j / (cols - 1));
        if (i === segments || j === cols - 1) continue;
        const o = i * cols + j;
        index.push(o, o + cols, o + cols + 1, o, o + cols + 1, o + 1);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(index);
    g.computeVertexNormals();
    const normal = g.getAttribute("normal"),
      a = new THREE.Vector3(),
      c = new THREE.Vector3();
    for (let j = 0; j < cols; j++) {
      let k = segments * cols + j;
      a.fromBufferAttribute(normal, j);
      c.fromBufferAttribute(normal, k);
      a.add(c).normalize();
      normal.setXYZ(j, ...a.toArray());
      normal.setXYZ(k, ...a.toArray());
    }
    add(k, g, owner);
  }
  function bolt(x, y, z, r = 1.65, side = 1) {
    shaft("n5c-oxide", x, y, z, r * 1.2, 1, 14);
    shaft("n5c-hardware", x, y, z + side * 0.6, r, 1.26, 6);
    shaft("n5c-iron", x, y, z + side * 1.29, r * 0.42, 0.18, 6);
  }
  return {
    add,
    rod,
    shaft,
    tube,
    ellipsoid,
    plate,
    grid,
    ribbon,
    turning,
    bolt,
  };
}

function materials(b) {
  const defs = [
    ["n5c-iron", 0x393d40, 0.53, 0.38],
    ["n5c-enamel", 0x1d2022, 0.49, 0.28],
    ["n5c-case", 0x454949, 0.41, 0.44],
    ["n5c-recess", 0x131719, 0.12, 0.49],
    ["n5c-oxide", 0x393d41, 0.66, 0.32],
    ["n5c-hardware", 0xabb0b1, 0.81, 0.28],
    ["n5c-alloy", 0xaeb0b3, 0.76, 0.27],
    ["n5c-polish", 0xdadfe0, 0.9, 0.16],
    ["n5c-disc", 0xb6b9bd, 0.7, 0.31],
    ["n5c-roller", 0x8a8b84, 0.74, 0.3],
    ["n5c-header", 0x88765d, 0.8, 0.34],
    ["n5c-rubber", 0x272a2d, 0.04, 0.67],
    ["n5c-footrubber", 0x303338, 0.035, 0.76],
    ["n5c-orange", 0xf77e13, 0.24, 0.27],
    ["n5c-forklower", 0x35383a, 0.59, 0.31],
    ["n5c-satincan", 0x404448, 0.47, 0.4],
    ["n5c-cap", 0x898d90, 0.8, 0.3],
    ["n5c-tankcup", 0xdedcca, 0.1, 0.37],
  ];
  for (const [name, col, metal, rough] of defs)
    b.material(name, col, metal, rough);
}
function tireMaterial(b, front) {
  const key = front ? "n5c-front-tyre" : "n5c-rear-tyre";
  const mat = b.material(key, 0xb9bbba, 0.035, 0.68);
  if (typeof document === "undefined") {
    mat.color.setHex(0x303134);
    return key;
  }
  const c = document.createElement("canvas");
  c.width = 1536;
  c.height = 320;
  const ctx = c.getContext("2d");
  const gr = ctx.createLinearGradient(0, 0, 0, c.height);
  [
    [0, "#303235"],
    [0.12, "#414346"],
    [0.245, "#3b3c3e"],
    [0.38, "#515252"],
    [0.5, "#575858"],
    [0.62, "#525354"],
    [0.755, "#393b3d"],
    [0.88, "#414345"],
    [1, "#303235"],
  ].forEach(([p, v]) => gr.addColorStop(p, v));
  ctx.fillStyle = gr;
  ctx.fillRect(0, 0, c.width, c.height);
  const pd = ctx.getImageData(0, 0, c.width, c.height);
  let random = front ? 4683 : 4657;
  for (let i = 0; i < pd.data.length; i += 4) {
    random = (Math.imul(1664525, random) + 1013904223) | 0;
    const v = (random >>> 29) - 3;
    pd.data[i] += v;
    pd.data[i + 1] += v;
    pd.data[i + 2] += v;
  }
  ctx.putImageData(pd, 0, 0);
  ctx.lineCap = "round";
  const count = front ? 27 : 25,
    pitch = c.width / count;
  for (let i = -2; i < count + 2; i++)
    for (const side of [-1, 1]) {
      const x = (i + (side > 0 ? 0.45 : 0)) * pitch;
      const row = (v) => 160 + side * v;
      const stem = i % 3 === 0 ? 28 : 10;
      ctx.beginPath();
      ctx.moveTo(x, row(stem));
      ctx.bezierCurveTo(
        x + 4,
        row(37),
        x + pitch * 0.3,
        row(52),
        x + pitch * 0.69,
        row(79),
      );
      ctx.strokeStyle = "#656768";
      ctx.lineWidth = 3.8;
      ctx.stroke();
      ctx.strokeStyle = "#232627";
      ctx.lineWidth = 2.5;
      ctx.stroke();
      if ((i + 1) % 3) {
        ctx.beginPath();
        ctx.moveTo(x + pitch * 0.52, row(49));
        ctx.quadraticCurveTo(
          x + pitch * 0.64,
          row(63),
          x + pitch * 0.82,
          row(75),
        );
        ctx.lineWidth = 1.85;
        ctx.stroke();
      }
    }
  for (const side of [-1, 1]) {
    for (const v of [94, 108, 131]) {
      ctx.fillStyle = v === 108 ? "#494b4d" : "#303234";
      ctx.fillRect(0, 160 + side * v, c.width, 1.6);
    }
    const labels = [
      front ? "110/70 R17" : "150/60 R17",
      "M/C   RADIAL   TUBELESS",
      "ROTATION    ›",
    ];
    labels.forEach((t, j) => {
      ctx.save();
      ctx.translate((j + 0.3) * 512, 160 + side * 118);
      if (side > 0) ctx.rotate(Math.PI);
      ctx.textAlign = "center";
      ctx.font = "bold 10px sans-serif";
      ctx.fillStyle = "#535456";
      ctx.fillText(t, 0, 1);
      ctx.fillStyle = "#353638";
      ctx.fillText(t, 0, 0);
      ctx.restore();
    });
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.anisotropy = 4;
  mat.map = mat.bumpMap = map;
  mat.bumpScale = 0.00039;
  return key;
}
function wheel(b, d, front) {
  const key = front ? "front-rim" : "rear-rim",
    [x, y] = AXLES[front ? "front" : "rear"];
  const rad = front ? 293 : 306,
    w = front ? 55 : 75,
    lip = front ? 39 : 58;
  const q = [
    [lip * 0.88, 215],
    [lip * 1.03, 220],
    [w * 0.9, 237],
    [w, 249],
    [w * 0.98, 260],
    [w * 0.85, rad - 19],
    [w * 0.68, rad - 10],
    [w * 0.41, rad - 3],
    [w * 0.17, rad - 0.3],
    [0, rad],
  ];
  const tireId = front ? "front-tire" : "rear-tire";
  b.mechanic(tireId, () =>
    d.turning(tireMaterial(b, front), x, y, [
      ...q,
      ...q
        .slice(0, -1)
        .reverse()
        .map(([z, r]) => [-z, r]),
    ]),
  );
  const face = [
    [lip - 4, 192],
    [lip - 1, 196],
    [lip, 211],
    [lip + 1.7, 216],
    [lip + 1.7, 221],
    [lip - 1.8, 221.5],
    [lip - 3.5, 218],
    [lip - 5, 213],
    [lip - 10, 212],
    [lip * 0.57, 203],
    [lip * 0.48, 199],
    [0, 199],
  ];
  const rimSection = [
    ...face,
    ...face
      .slice(0, -1)
      .reverse()
      .map(([z, r]) => [-z, r]),
    [-lip + 4, 190],
    [-lip * 0.47, 189.5],
    [0, 188.5],
    [lip * 0.47, 189.5],
    [lip - 4, 192],
  ];
  d.turning(key, x, y, rimSection);
  d.shaft(key, x, y, 0, front ? 12.4 : 15, front ? 34 : 46, 40);
  for (const side of [-1, 1])
    d.shaft(
      "n5c-enamel",
      x,
      y,
      side * (front ? 17 : 23),
      front ? 9.8 : 14,
      3,
      32,
    );
  // Five slim cast spokes form a star. Their flanges flare gently into the rim.
  const radius = 199 / (SCALE * 1000),
    hub = front ? 10.8 : 13.4;
  for (let n = 0; n < 5; n++) {
    const angle = (TAU * n) / 5 + 0.47,
      cs = Math.cos(angle),
      sn = Math.sin(angle);
    const xy = (r, t) => [x + r * cs - t * sn, y - r * sn - t * cs];
    const points = [
      [hub, -6.2],
      [hub + 9, -4.1],
      [radius * 0.68, -1.65],
      [radius - 8, -1.74],
      [radius - 2, -2.75],
      [radius + 0.2, -4.1],
      [radius + 1, 4],
      [radius - 5, 2.5],
      [radius * 0.59, 1.9],
      [hub + 4, 4.9],
      [hub, 6],
    ];
    d.plate(
      key,
      points.map(([r, t]) => xy(r, t)),
      0,
      front ? 6.5 : 8.2,
      { bevel: 0.64 },
    );
    for (const sign of [-1, 1]) {
      const a = xy(hub - 1, 0),
        c = xy(radius * 0.8, 0);
      d.rod(
        key,
        [...a, sign * (front ? 9 : 15)],
        [...c, sign * 2],
        front ? 2.2 : 2.4,
        1.1,
        8,
      );
    }
  }
  const stemA = front ? -0.02 : 0.98,
    stem = (r, z) => [x + r * Math.cos(stemA), y - r * Math.sin(stemA), z];
  d.rod("n5c-rubber", stem(radius, 0), stem(radius - 5, 0), 1.3, 1.05, 12);
  d.rod(
    "n5c-hardware",
    stem(radius - 4.9, 0),
    stem(radius - 7.3, 0),
    1.0,
    0.84,
    10,
  );
  d.shaft("n5c-hardware", x, y, 0, 3.1, front ? 64 : 94, 16);
  b.mechanic(front ? "front-disc" : "rear-disc", () => disk(d, x, y, front));
}
function disk(d, x, y, front) {
  const R = (front ? 155 : 110) / (SCALE * 1000),
    z = front ? 17.9 : 28.3;
  const pos = (ang, r) => [x + r * Math.cos(ang), y - r * Math.sin(ang)];
  const circle = (cx, cy, r, n = 9) =>
    Array.from({ length: n }, (_, i) => [
      cx + r * Math.cos((i * TAU) / n),
      cy + r * Math.sin((i * TAU) / n),
    ]);
  const outer = Array.from({ length: 144 }, (_, j) => {
    const a = (TAU * j) / 144;
    return pos(a, R - (front ? 0.22 : 0.5) * (0.5 + 0.5 * Math.cos(a * 12)));
  });
  const innerRatio = front ? 0.8 : 0.735,
    inner = R * innerRatio;
  const holes = [circle(x, y, inner, 100)];
  for (let i = 0; i < (front ? 36 : 27); i++) {
    const a = (TAU * i) / (front ? 36 : 27);
    const rr = R * (front ? 0.877 + (i % 3) * 0.028 : 0.845 + (i % 3) * 0.044);
    const [cx, cy] = pos(a, rr);
    holes.push(circle(cx, cy, front ? 0.94 : 1.05, 8));
  }
  d.plate("n5c-disc", outer, z, 1.55, { holes, bevel: 0 });
  const mounts = front ? 8 : 5;
  const ring = Array.from({ length: 100 }, (_, j) => {
    const a = (TAU * j) / 100;
    return pos(a, inner + 1.1 + (front ? 1.9 : 0.8) * Math.cos(mounts * a));
  });
  const windows = [circle(x, y, R * 0.19, 36)];
  if (front)
    for (let i = 0; i < 6; i++) {
      const a = (TAU * i) / 6;
      windows.push([
        pos(a - 0.32, R * 0.29),
        pos(a + 0.26, R * 0.29),
        pos(a + 0.36, R * 0.425),
        pos(a + 0.26, R * 0.47),
        pos(a - 0.32, R * 0.47),
        pos(a - 0.38, R * 0.426),
      ]);
    }
  for (let j = 0; j < mounts; j++) {
    const a = (TAU * j) / mounts,
      half = (TAU / mounts) * 0.3;
    windows.push([
      pos(a - half * 0.73, inner * 0.62),
      pos(a + half * 0.73, inner * 0.62),
      pos(a + half, inner * 0.87),
      pos(a + half * 0.53, inner * 0.925),
      pos(a - half * 0.58, inner * 0.925),
      pos(a - half, inner * 0.87),
    ]);
    if (front) {
      const cc = pos(a + TAU / (mounts * 2), inner * 0.89);
      d.shaft("n5c-alloy", ...cc, z + 1.27, 2.03, 0.75, 14);
      d.shaft("n5c-recess", ...cc, z + 1.7, 1.2, 0.4, 12);
    }
  }
  d.plate(front ? "n5c-enamel" : "n5c-iron", ring, z - 0.37, 1.4, {
    holes: windows,
    bevel: 0,
  });
  for (let j = 0; j < 5; j++) {
    const p = pos((j * TAU) / 5 + 0.28, R * 0.55);
    d.bolt(...p, z + 0.78, 1.5);
  }
  if (front) {
    const ri = R * 0.467;
    const absCut = [circle(x, y, ri - 4.5, 60)];
    for (let j = 0; j < 45; j++) {
      const a = (TAU * j) / 45;
      absCut.push([
        pos(a, ri - 0.7),
        pos(a + 0.067, ri - 0.7),
        pos(a + 0.067, ri - 3),
        pos(a, ri - 3),
      ]);
    }
    d.plate("n5c-oxide", circle(x, y, ri, 90), z + 1.7, 0.42, {
      holes: absCut,
      bevel: 0,
    });
  }
}
function forkAndGuard(b, d) {
  const upper = [636, 163],
    lower = [740, 422.8],
    z = 30.3;
  const lerp = (t) => lower.map((n, i) => n + (upper[i] - n) * t);
  for (const side of [-1, 1]) {
    const where = (t) => [...lerp(t), side * z];
    d.rod("n5c-forklower", where(-0.006), where(0.437), 6.9, 8.9, 32);
    d.rod("n5c-oxide", where(0.41), where(0.44), 9.65, 9.35, 28);
    d.rod("n5c-rubber", where(0.438), where(0.456), 9.12, 8.99, 28);
    d.rod("n5c-polish", where(0.445), where(1.013), 7.56, 7.56, 32);
    d.rod("n5c-enamel", where(0.81), where(0.848), 9.1, 8.9, 28);
    d.rod("n5c-hardware", where(1.01), where(1.02), 7.55, 7.3, 24);
    d.rod("n5c-oxide", where(1.021), where(1.027), 4.4, 4.4, 6);
    d.shaft("n5c-forklower", 740, 422.8, side * z, 9.0, 14.7, 32);
    d.shaft("n5c-polish", 740, 422.8, side * (z + 8), 4.35, 2.4, 24);
    d.shaft("n5c-hardware", 740, 422.8, side * (z + 9.1), 3.35, 1.55, 6);
    d.shaft("n5c-oxide", 740, 422.8, side * (z + 10.0), 1.9, 0.45, 6);
  }
  for (const h of [0.818, 0.986]) {
    const [x, y] = lerp(h);
    d.ellipsoid("n5c-enamel", [x - 3, y, 0], [9, 5.9, 35]);
    for (const s of [-1, 1]) {
      d.rod(
        "n5c-case",
        [x - 6, y + 2, s * 29],
        [x + 7, y - 3, s * 29],
        3.8,
        3.8,
        16,
      );
      d.bolt(x - 5, y + 1, s * 35, 2.3, s);
    }
  }
  // The body-coloured upper blade has silver shoulder rails over a black trailing section.
  const crown = [
    [
      [647, 376, 0],
      [650, 359, 0],
      [663, 330, 0],
      [691, 306, 0],
      [716, 299.8, 0],
      [740, 300.8, 0],
      [773, 310, 0],
      [801, 323.2, 0],
    ],
    [
      [644, 376, 14],
      [649, 363, 17.8],
      [664, 334, 19.8],
      [692, 311, 20.8],
      [716, 304.2, 20.3],
      [742, 305, 20.6],
      [772, 314.4, 18.4],
      [800, 325, 3],
    ],
    [
      [643, 375, 17],
      [648, 366, 20.8],
      [664, 339, 22.6],
      [692, 317, 23.0],
      [716, 309.5, 22.3],
      [741, 313, 21.7],
      [769, 318.8, 19.6],
      [797, 325.5, 2.0],
    ],
  ];
  for (const s of [-1, 1]) {
    const signed = (rows) =>
      rows.map((row) => row.map(([x, y, z]) => [x, y, z * s]));
    // Black rear splash skirt meets the side of the fork at the lower mounting screws.
    const skirt = crown.map((row) => row.slice(0, 4));
    d.ribbon("n5c-recess", signed(skirt), undefined, s < 0);
    const blade = crown.map((row) => row.slice(3));
    d.ribbon("fender", signed(blade), undefined, s < 0);
    const outer = [
      [686, 317],
      [699, 312],
      [716, 309],
      [741, 312.8],
      [769, 318.6],
      [800, 324],
      [797, 326],
      [771, 325],
      [757, 329],
      [739, 340],
      [738, 351],
      [747, 376],
      [732, 372],
      [716, 362],
      [705, 340],
      [697, 329],
    ];
    const vent = [
      [724, 324],
      [735, 318.5],
      [749.2, 320.1],
      [738.2, 327.3],
      [725.2, 331],
    ];
    d.plate("fender", outer, s * 22.5, 1.8, {
      holes: [vent],
      bevel: 0.56,
      displacement: (x, y) =>
        s *
        (-19.8 * Math.pow(clip((x - 748) / 53, 0, 1), 1.85) +
          0.75 * Math.sin(((y - 309) / 52) * Math.PI)),
    });
    d.plate(
      "n5c-recess",
      [
        [646, 376],
        [652, 349],
        [672, 323],
        [688, 316],
        [703, 328],
        [710, 344],
        [692, 342],
        [676, 346],
        [662, 360],
      ],
      s * 21.1,
      1.5,
      { bevel: 0.45 },
    );
    d.plate(
      "n5c-case",
      [
        [710, 338],
        [723, 337],
        [734, 349],
        [731, 361],
        [716, 363],
        [710, 350],
      ],
      s * 27,
      2.3,
      { bevel: 0.6 },
    );
    d.shaft("n5c-rubber", 725, 357, s * 30.4, 10.1, 2.5, 36);
    d.shaft("n5c-orange", 725, 357, s * 32.0, 8.75, 1.25, 40);
    // Fine horizontal ribs interrupt the reflection on amber reflector glass.
    for (let j = -2; j <= 2; j++) {
      const dy = j * 2.15,
        half = Math.sqrt(7.8 * 7.8 - dy * dy);
      d.rod(
        "n5c-orange",
        [725 - half, 357 + dy, s * 32.61],
        [725 + half, 357 + dy, s * 32.62],
        0.22,
        0.22,
        6,
      );
    }
    d.bolt(717, 346, s * 26.0, 1.25, s);
  }
  const zc = 20.9;
  b.mechanic("front-caliper", () => {
    d.plate(
      "n5c-iron",
      [
        [691, 376],
        [696, 373],
        [702, 375],
        [704, 385],
        [699, 393],
        [695, 407],
        [689, 410],
        [683, 406],
        [685, 397],
        [680, 398],
        [680, 391],
        [686, 382],
      ],
      zc,
      8.8,
      { bevel: 1.15 },
    );
    for (const [x, y] of [
      [690, 384],
      [686, 399],
    ]) {
      d.shaft("n5c-case", x, y, zc + 4.5, 3.62, 2.5, 22);
      d.shaft("n5c-oxide", x, y, zc + 5.8, 2.83, 0.8, 12);
    }
    d.bolt(700, 379, 27.6, 1.62);
    d.bolt(683, 403, 27.6, 1.51);
  });
  d.tube(
    "n5c-rubber",
    [
      [691, 378, 26],
      [688, 368, 27],
      [676, 348, 28],
      [671, 323, 28],
      [661, 295, 26],
      [655, 263, 25],
      [649, 231, 15],
      [632, 198, 16],
    ],
    1.3,
    38,
  );
  d.tube(
    "n5c-rubber",
    [
      [719, 416, 30],
      [712, 403, 31],
      [700, 386, 29],
      [686, 355, 28],
      [674, 326, 27],
      [661, 291, 27],
      [652, 254, 16],
    ],
    0.75,
    26,
  );
}
function swingarmAndChain(b, drawing) {
  let d = componentTools(b, drawing, "swingarm");
  for (const s of [-1, 1]) {
    const z = s * 35;
    d.plate(
      "n5c-enamel",
      [
        [222, 409],
        [248, 404],
        [316, 392],
        [381, 375],
        [419, 368],
        [431, 378],
        [429, 392],
        [404, 399],
        [320, 411],
        [248, 426],
        [223, 425],
      ],
      z,
      8.5,
      { bevel: 1.15 },
    );
    d.plate(
      "n5c-iron",
      [
        [218, 409],
        [242, 407],
        [248, 414],
        [243, 425],
        [219, 426],
        [214, 423],
      ],
      s * 39.7,
      2.0,
      { bevel: 0.72 },
    );
    d.bolt(233, 418, s * 41.8, 3.22, s);
    d.bolt(420, 384, s * 40, 4.0, s);
    d.tube(
      "n5c-iron",
      [
        [310, 399, 27 * s],
        [343, 377, 24 * s],
        [378, 367, 15 * s],
        [408, 364, 9 * s],
      ],
      2.9,
      18,
    );
  }
  d.rod("n5c-enamel", [415, 382, -35], [415, 382, 35], 10.8);
  d = componentTools(b, drawing, "rear-suspension");
  d.rod("n5c-oxide", [341, 372, 0], [389, 305, 0], 5.7, 6.0, 20);
  const spring = [];
  for (let i = 0; i <= 95; i++) {
    const u = i / 95,
      ang = u * 6 * TAU;
    spring.push([
      345 + 38 * u + 4.8 * Math.cos(ang),
      367 - 53 * u + 3.4 * Math.cos(ang),
      6.4 * Math.sin(ang),
    ]);
  }
  d.tube("n5c-iron", spring, 1.31, 100);
  d = componentTools(b, drawing, "drivetrain");
  // The thin chain guard and black rectangular swingarm are clearly visible on the left elevation.
  d.plate(
    "n5c-recess",
    [
      [192, 361],
      [205, 354],
      [262, 354],
      [328, 350],
      [352, 342],
      [384, 343],
      [397, 352],
      [385, 363],
      [305, 364],
      [276, 376],
      [258, 380],
      [205, 371],
    ],
    -34.6,
    2.5,
    { bevel: 0.63 },
  );
  d.plate(
    "n5c-recess",
    [
      [268, 364],
      [290, 363],
      [274, 381],
      [265, 385],
      [257, 385],
    ],
    -35.2,
    2,
    { bevel: 0.55 },
  );
  const x = 233,
    y = 418,
    r = 37.5,
    z = -32.9,
    outer = [];
  const wheelP = (a, rr) => [x + Math.cos(a) * rr, y + Math.sin(a) * rr];
  for (let i = 0; i < 40; i++) {
    const a = (i * TAU) / 40;
    outer.push(
      wheelP(a, r - 1.3),
      wheelP(a + 0.016, r),
      wheelP(a + 0.065, r),
      wheelP(a + 0.09, r - 1.4),
    );
  }
  const holes = [
    Array.from({ length: 32 }, (_, i) => wheelP((i * TAU) / 32, 12.6)),
  ];
  for (let i = 0; i < 5; i++) {
    const a = (i * TAU) / 5 + 0.1;
    holes.push([
      wheelP(a - 0.33, r * 0.56),
      wheelP(a + 0.27, r * 0.58),
      wheelP(a + 0.4, r * 0.82),
      wheelP(a + 0.35, r * 0.86),
      wheelP(a - 0.34, r * 0.86),
      wheelP(a - 0.46, r * 0.78),
    ]);
  }
  d.plate("n5c-alloy", outer, z, 1.55, { holes, bevel: 0 });
  for (let i = 0; i < 5; i++) {
    const [px, py] = wheelP((i * TAU) / 5 + 0.28, r * 0.46);
    d.bolt(px, py, z - 1.1, 1.9, -1);
  }
  const A = new THREE.Vector2(233, 418),
    B = new THREE.Vector2(459, 392),
    rB = 12;
  // Circular tangencies give both runs the correct angle and keep the lower run out of the wheel.
  const axis = B.clone().sub(A),
    len = axis.length(),
    phi = Math.atan2(axis.y, axis.x),
    theta = Math.acos((r - rB) / len);
  const a0 = phi - theta,
    a1 = phi + theta;
  const curve = [];
  const circle = (q, rc, t) => [
    q.x + rc * Math.cos(t),
    q.y + rc * Math.sin(t),
    z,
  ];
  curve.push(circle(A, r, a0), circle(B, rB, a0));
  for (let j = 1; j <= 15; j++)
    curve.push(circle(B, rB, a0 + ((a1 - a0) * j) / 15));
  curve.push(circle(A, r, a1));
  for (let j = 1; j <= 38; j++)
    curve.push(circle(A, r, a1 + ((TAU + a0 - a1) * j) / 38));
  const plen = [0];
  for (let i = 1; i < curve.length; i++)
    plen.push(
      plen[i - 1] +
        Math.hypot(
          curve[i][0] - curve[i - 1][0],
          curve[i][1] - curve[i - 1][1],
        ),
    );
  const links = Math.round(plen.at(-1) / 4.32);
  const pt = (d0) => {
    let k = 1;
    while (k < plen.length - 1 && plen[k] < d0) k++;
    const t = (d0 - plen[k - 1]) / (plen[k] - plen[k - 1]);
    return [
      curve[k - 1][0] * (1 - t) + curve[k][0] * t,
      curve[k - 1][1] * (1 - t) + curve[k][1] * t,
    ];
  };
  let a = pt(0);
  for (let i = 0; i < links; i++) {
    const c = pt(((i + 1) * plen.at(-1)) / links);
    d.rod(
      i % 2 ? "n5c-roller" : "n5c-oxide",
      [...a, z - 1.0],
      [...c, z - 1.0],
      1.22,
      1.22,
      7,
    );
    d.shaft("n5c-roller", a[0], a[1], z - 1.8, 0.77, 1.4, 9);
    a = c;
  }
  d = componentTools(b, drawing, "rear-caliper");
  // Rear caliper is above the disc and inside the silencer on the exhaust side.
  d.plate(
    "n5c-case",
    [
      [238, 378],
      [249, 368],
      [261, 368],
      [269, 375],
      [268, 385],
      [262, 391],
      [249, 391],
      [245, 387],
      [237, 388],
    ],
    28.7,
    7.8,
    { bevel: 0.95 },
  );
  d.plate(
    "n5c-iron",
    [
      [242, 385],
      [254, 382],
      [266, 383],
      [272, 414],
      [263, 417],
      [256, 395],
      [245, 395],
    ],
    27.2,
    3,
    { bevel: 0.45 },
  );
  d.shaft("n5c-oxide", 253, 380, 33.8, 4.65, 2, 24);
  d.bolt(243, 380, 33.5, 1.6);
  d.bolt(262, 374, 33.5, 1.5);
  d.tube(
    "n5c-rubber",
    [
      [258, 373, 32],
      [280, 368, 33],
      [304, 374, 37],
      [346, 371, 39],
      [380, 365, 39],
      [415, 367, 38],
    ],
    1.13,
    31,
  );
}
function trellisAndUnderseat(d) {
  for (const s of [-1, 1]) {
    const point = (x, y, w) => [x, y, w * s];
    const main = point(622, 222, 20),
      pivot = point(420, 382, 36);
    d.rod("n5c-enamel", main, point(484, 343, 40), 5.5, 5);
    d.rod("n5c-enamel", point(484, 343, 40), pivot, 5.4, 5.7);
    d.rod("n5c-enamel", point(484, 343, 40), point(466, 293, 37), 4.6);
    d.rod("n5c-enamel", point(466, 293, 37), main, 4.5);
    d.rod("n5c-enamel", point(466, 293, 37), point(349, 291, 27), 4.35);
    d.rod("n5c-enamel", point(349, 291, 27), point(430, 357, 33), 3.5);
    d.rod("n5c-enamel", point(349, 291, 27), point(260, 203, 14), 3.5);
    d.rod("n5c-enamel", point(280, 220, 15), point(354, 284, 26), 2.6);
    d.plate(
      "n5c-enamel",
      [
        [350, 282],
        [438, 304],
        [469, 298],
        [486, 321],
        [461, 343],
        [417, 343],
        [396, 333],
        [373, 325],
        [360, 305],
      ],
      s * 22.4,
      9.0,
      { bevel: 1.4 },
    );
    d.tube(
      "n5c-rubber",
      [
        point(438, 325, 35),
        point(422, 333, 36),
        point(400, 330, 36),
        point(392, 317, 25),
        point(354, 306, 26),
      ],
      1.4,
      23,
    );
    d.plate(
      "n5c-enamel",
      [
        [445, 346],
        [437, 343],
        [417, 342],
        [404, 347],
        [403, 362],
        [396, 371],
        [414, 377],
        [419, 395],
        [412, 411],
        [408, 424],
        [422, 428],
        [436, 411],
        [439, 392],
        [448, 374],
      ],
      s * 40.5,
      5.5,
      { bevel: 0.8 },
    );
    for (const [x, y, r] of [
      [419, 352, 2],
      [444, 349, 2.1],
      [426, 376, 3.3],
      [425, 395, 3.6],
      [417, 414, 2.45],
    ])
      d.bolt(x, y, s * 44, r, s);
  }
  d.rod("n5c-enamel", [622, 224, 0], [639, 179, 0], 10.2);
  d.ellipsoid("n5c-recess", [435, 303, 0], [46, 20, 33]);
}
function engine(b, drawing) {
  let d = componentTools(b, drawing, "engine");
  // Parallel twin crankcase, staggered clutch and alternator covers in the side-panel cut-outs.
  const outline = [
    [428, 377],
    [445, 353],
    [466, 343],
    [486, 345],
    [505, 342],
    [524, 354],
    [533, 367],
    [541, 386],
    [536, 407],
    [520, 424],
    [500, 430],
    [464, 436],
    [446, 425],
    [431, 409],
  ];
  d.plate("n5c-case", outline, 0, 69, { bevel: 2 });
  d = componentTools(b, drawing, "engine-cover");
  d.plate(
    "n5c-iron",
    [
      [421, 385],
      [436, 365],
      [451, 354],
      [480, 350],
      [509, 351],
      [526, 365],
      [534, 384],
      [527, 403],
      [510, 414],
      [501, 427],
      [471, 434],
      [445, 426],
      [430, 413],
    ],
    34.8,
    3.8,
    { bevel: 1.5 },
  );
  d.shaft("n5c-oxide", 477, 393, 37.5, 32, 5, 52);
  d.ellipsoid("n5c-case", [477, 393, 40.7], [28.7, 30.3, 5.8]);
  const circle = (x, y, r, from, to, z, key) =>
    d.tube(
      key,
      Array.from({ length: 21 }, (_, i) => [
        x + Math.cos(from + ((to - from) * i) / 20) * r,
        y + Math.sin(from + ((to - from) * i) / 20) * r,
        z,
      ]),
      0.7,
      20,
    );
  circle(477, 393, 28.3, -1.6, 0.92, 43.3, "n5c-enamel");
  d.tube(
    "n5c-case",
    [
      [466, 365, 42],
      [467, 385, 47],
      [470, 401, 47],
      [476, 417, 43.3],
    ],
    1.35,
    17,
  );
  d.tube(
    "n5c-case",
    [
      [486, 367, 43],
      [500, 380, 44],
      [502, 400, 43],
      [489, 415, 42],
    ],
    1.0,
    16,
  );
  for (const [x, y] of [
    [449, 365],
    [460, 353],
    [483, 351],
    [501, 352],
    [515, 362],
    [523, 379],
    [523, 400],
    [511, 416],
    [484, 428],
    [464, 427],
    [449, 417],
    [443, 390],
  ])
    d.bolt(x, y, 40.2, 1.48);
  d.plate(
    "n5c-iron",
    [
      [439, 363],
      [453, 349],
      [464, 351],
      [462, 366],
      [451, 371],
      [443, 384],
      [438, 381],
    ],
    43.1,
    3,
    { bevel: 0.65 },
  );
  d.shaft("n5c-recess", 485, 361, 41.8, 3.35, 2.5, 18);
  d.shaft("n5c-oxide", 485, 361, 43.15, 2.9, 0.6, 6);
  d.plate(
    "n5c-iron",
    [
      [427, 362],
      [447, 346],
      [482, 345],
      [502, 358],
      [516, 369],
      [533, 383],
      [540, 408],
      [530, 427],
      [493, 431],
      [463, 427],
      [447, 408],
      [435, 403],
    ],
    -35.6,
    5.6,
    { bevel: 1 },
  );
  d.shaft("n5c-oxide", 510, 403, -39.0, 23.3, 4.1, 40);
  d.ellipsoid("n5c-case", [510, 403, -41.4], [20.2, 20.4, 4]);
  d.plate(
    "n5c-case",
    [
      [450, 360],
      [468, 349],
      [479, 352],
      [487, 365],
      [483, 380],
      [472, 392],
      [452, 393],
      [441, 384],
    ],
    -40.6,
    4.2,
    { bevel: 1.5 },
  );
  for (let i = 0; i < 3; i++)
    d.tube(
      "n5c-oxide",
      [
        [451, 369 + i * 6, -43.4],
        [465, 368 + i * 6, -43.9],
        [477 - i * 2, 368 + i * 6, -43.4],
      ],
      0.82,
      11,
    );
  for (const [x, y] of [
    [447, 359],
    [464, 348],
    [483, 349],
    [499, 363],
    [528, 381],
    [533, 396],
    [534, 415],
    [516, 427],
    [495, 426],
    [482, 411],
    [443, 390],
  ])
    d.bolt(x, y, -40.6, 1.5, -1);
  d = componentTools(b, drawing, "engine");
  d.plate(
    "n5c-case",
    [
      [458, 427],
      [480, 424],
      [521, 419],
      [542, 427],
      [539, 446],
      [529, 457],
      [464, 457],
      [450, 448],
    ],
    0,
    56,
    { bevel: 2 },
  );
  for (let i = 0; i < 6; i++)
    d.plate(
      "n5c-oxide",
      [
        [459 + i * 12, 441],
        [463 + i * 12, 440],
        [465 + i * 12, 454],
        [461 + i * 12, 455],
      ],
      0,
      52,
      { bevel: 0.6 },
    );
  d = componentTools(b, drawing, "engine-head");
  const cylinder = [
    [474, 344],
    [480, 317],
    [493, 294],
    [503, 286],
    [547, 292],
    [555, 304],
    [543, 347],
    [528, 362],
    [503, 362],
  ];
  d.plate("n5c-case", cylinder, 0, 53, { bevel: 2.6 });
  d.plate(
    "n5c-oxide",
    [
      [488, 308],
      [495, 293],
      [508, 286],
      [546, 289],
      [555, 299],
      [549, 311],
      [531, 315],
      [503, 309],
    ],
    0,
    63,
    { bevel: 2.7 },
  );
  for (const s of [-1, 1]) {
    d.plate(
      "n5c-case",
      [
        [490, 313],
        [496, 302],
        [547, 308],
        [545, 319],
      ],
      s * 29.3,
      3.7,
      { bevel: 1.1 },
    );
    d.plate(
      "n5c-oxide",
      [
        [491, 319],
        [495, 317],
        [542, 323],
        [540, 327],
      ],
      s * 27.6,
      2.5,
      { bevel: 0.5 },
    );
    d.tube(
      "n5c-rubber",
      [
        [506, 293, 24 * s],
        [499, 289, 25 * s],
        [486, 291, 29 * s],
        [476, 307, 31 * s],
        [466, 317, 31 * s],
        [456, 322, 31 * s],
      ],
      2.1,
      20,
    );
    d.rod("n5c-hardware", [509, 307, 31.5 * s], [507, 313, 31.5 * s], 1.55);
  }
  d = componentTools(b, drawing, "radiator");
  const core = (depth, down, side) => [
    601 + depth - 0.17 * down,
    334 + down,
    side,
  ];
  b.mechanic("radiator", () =>
    radiatorCore(b, {
      at: (q, y, z) => at(core(q, y, z)),
      width: 74,
      height: 56,
      depth: 7,
      rows: 30,
    }),
  );
  for (const s of [-1, 1]) {
    const z = s * 39;
    d.rod("cool-rail", core(0, -29, z), core(0, 29, z), 3.6, 3.55, 12);
    d.rod(
      "n5c-hardware",
      core(-2, -24, z),
      core(-2, -24, z + s * 6),
      1.5,
      1.5,
      8,
    );
  }
  d.rod("cool-rail", core(-1, -28, 37), core(-1, -34, 37), 3.4);
  d.rod("n5c-cap", core(-1, -34, 37), core(-1, -36, 37), 4.6, 4.6, 12);
  b.mechanic("cooling-fan", () => {
    const fan = (q, y, z) => core(q - 6.5, y + 1.5, z - 4);
    coolingFan(b, {
      at: (q, y, z) => at(fan(q, y, z)),
      rod: (key, a, end, radius) =>
        drawing.rod(key, fan(...a), fan(...end), radius, radius, 12),
      radius: 23.8,
      blades: 5,
    });
    drawing.tube(
      "n5c-rubber",
      [fan(-8, 0, 0), fan(-10, -12, -12), fan(-11, -21, -24)],
      0.63,
      10,
    );
  });
  d = componentTools(b, drawing, "coolant-hoses");
  for (const s of [-1, 1]) {
    d.tube(
      "n5c-rubber",
      [
        [600, 350, 36 * s],
        [587, 354, 38 * s],
        [566, 339, 35 * s],
        [557, 319, 35 * s],
        [539, 315, 32 * s],
      ],
      2.55,
      21,
    );
    d.rod("n5c-cap", [566, 339, 35 * s], [564, 336, 35 * s], 2.9, 2.9, 12);
  }
  // The duct remains attached to the frame when the fan or core is isolated.
  for (const s of [-1, 1]) {
    b.mechanic("frame", () =>
      drawing.plate(
        "n5c-recess",
        [
          [537, 308],
          [562, 303],
          [591, 310],
          [609, 327],
          [611, 345],
          [593, 360],
          [578, 376],
          [561, 372],
          [546, 349],
        ],
        s * 17.4,
        3.0,
        { bevel: 1 },
      ),
    );
    d.tube(
      "n5c-case",
      [
        [552, 317, 21 * s],
        [560, 326, 23 * s],
        [567, 341, 21 * s],
        [574, 351, 21 * s],
        [586, 357, 24 * s],
      ],
      1.95,
      16,
    );
    d.tube(
      "n5c-enamel",
      [
        [560, 315, 19 * s],
        [573, 322, 21 * s],
        [581, 336, 21 * s],
        [583, 351, 21 * s],
      ],
      1.95,
      15,
    );
    d.rod(
      "n5c-cap",
      [581, 336, 21 * s],
      [581.5, 338.2, 21 * s],
      2.02,
      2.08,
      12,
    );
    const engine = componentTools(b, drawing, "engine");
    engine.plate(
      "n5c-case",
      [
        [529, 392],
        [542, 389],
        [551, 397],
        [560, 412],
        [549, 421],
        [536, 421],
        [527, 409],
      ],
      s * 20.8,
      4,
      { bevel: 1.45 },
    );
    engine.rod(
      "n5c-enamel",
      [539, 391, 23 * s],
      [547, 412, 23 * s],
      3.3,
      3.8,
      12,
    );
  }
  d = componentTools(b, drawing, "headers");
  for (const z of [-15, 15])
    d.tube(
      "n5c-header",
      [
        [546, 317, z],
        [562, 322, z],
        [571, 338, z],
        [574, 359, z],
        [581, 403, z],
        [578, 429, z],
        [563, 442, z],
        [539, 446, z],
        [507, 448, z * 0.63],
        [483, 451, z * 0.32],
      ],
      4.9,
      40,
    );
  d.plate(
    "n5c-header",
    [
      [440, 447],
      [460, 440],
      [533, 441],
      [550, 448],
      [550, 459],
      [539, 466],
      [472, 466],
      [450, 461],
    ],
    0,
    48,
    { bevel: 2.1 },
  );
  for (const x of [472, 532])
    d.rod("n5c-cap", [x, 465, -22], [x, 465, 22], 1.07, 1.07, 12);
}
function muffler(d) {
  // Sections follow the oblique rolled end cap, deep black silencer and pressed alloy heat shield.
  const sections = [
    [219, 296, 191, 345, 66, 17],
    [223, 298, 195, 348, 66, 18.3],
    [258, 319, 223, 364, 65, 18.7],
    [307, 346, 278, 395, 61.8, 18],
    [335, 364, 308, 409, 59, 16],
    [349, 385, 330, 414, 56, 12],
    [354, 393, 343, 411, 53, 9],
  ];
  function sleeve(key, rows, power = 0.77) {
    const curves = [0, 2, 4].map(
      (offset) =>
        new THREE.CatmullRomCurve3(
          rows.map((r) => new THREE.Vector3(r[offset], r[offset + 1], 0)),
          false,
          "centripetal",
        ),
    );
    const fn = (u, v) => {
      const t = curves[0].getPoint(u),
        bottom = curves[1].getPoint(u),
        cross = curves[2].getPoint(u);
      const ang = v * TAU,
        c = Math.cos(ang),
        s = Math.sin(ang),
        f = 0.5 - 0.5 * Math.sign(c) * Math.abs(c) ** power;
      return [
        t.x + (bottom.x - t.x) * f,
        t.y + (bottom.y - t.y) * f,
        cross.x + cross.y * Math.sign(s) * Math.abs(s) ** power,
      ];
    };
    d.grid(key, Math.max(12, rows.length * 4), 40, fn);
    return fn;
  }
  function endFace(key, ring, reverse) {
    const points = Array.from({ length: 40 }, (_, i) => at(ring(i / 40)));
    const center = points
      .reduce((sum, p) => sum.add(p), new THREE.Vector3())
      .multiplyScalar(1 / 40);
    const vertices = [
      ...center.toArray(),
      ...points.flatMap((p) => p.toArray()),
    ];
    const uv = [0.5, 0.5],
      indices = [];
    points.forEach((p, i) => {
      const a = 1 + i,
        b = 1 + ((i + 1) % points.length);
      if (reverse) indices.push(0, b, a);
      else indices.push(0, a, b);
      uv.push(
        0.5 + 0.5 * Math.cos((i * TAU) / 40),
        0.5 + 0.5 * Math.sin((i * TAU) / 40),
      );
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    d.add(key, geo);
  }
  function joinRings(key, edge, next) {
    d.grid(key, 1, 40, (u, v) =>
      edge(v).map((x, i) => THREE.MathUtils.lerp(x, next(v)[i], u)),
    );
  }
  const barrel = sleeve("n5c-satincan", sections, 0.51);
  const rolled = sleeve(
    "n5c-cap",
    [
      [218, 295, 190, 345, 66, 17.2],
      [222, 296.7, 193.5, 347.2, 66, 18.0],
      [225, 298.5, 196.6, 348.7, 66, 18.8],
    ],
    0.57,
  );
  const rim = sleeve(
    "n5c-oxide",
    [
      [215.1, 300, 193.6, 340.1, 66, 13.3],
      [217, 301.6, 195.3, 341.4, 66, 13.1],
    ],
    0.62,
  );
  const bore = sleeve(
    "n5c-recess",
    [
      [215.7, 301.8, 195.9, 338.1, 66, 10.8],
      [219.7, 304.6, 199.9, 340.9, 66, 10.2],
      [228.7, 310.5, 208.9, 346.8, 65.5, 9.8],
    ],
    0.71,
  );
  joinRings(
    "n5c-cap",
    (v) => rolled(0, v),
    (v) => rim(0, v),
  );
  joinRings(
    "n5c-oxide",
    (v) => rim(0, v),
    (v) => bore(0, v),
  );
  endFace("n5c-recess", (v) => bore(1, v), false);
  endFace("n5c-satincan", (v) => barrel(1, v), true);
  const shield = [
    [
      [246, 310, 72],
      [283, 329, 70],
      [316, 347, 69],
      [341, 361, 66],
      [358, 384, 62],
      [380, 414, 57],
      [410, 431, 48],
      [434, 439, 43],
      [444, 442, 41],
    ],
    [
      [253, 318.5, 78],
      [288, 339, 78.3],
      [313, 351, 80.9],
      [335, 368, 80.4],
      [350, 390, 76.6],
      [372, 414, 67],
      [404, 431, 57],
      [432, 440, 48],
      [443, 444, 41.5],
    ],
    [
      [261, 323, 77.8],
      [289, 342, 79.1],
      [311, 356, 84.1],
      [317, 391, 85.7],
      [335, 407, 81.4],
      [365, 425, 70.5],
      [398, 438, 59.4],
      [426, 445.1, 48.5],
      [441, 447, 42.2],
    ],
    [
      [267, 327, 76.1],
      [291, 345, 77.4],
      [308.5, 359, 81.9],
      [308.5, 399.5, 81.3],
      [317, 411, 78.9],
      [358, 429.8, 68.5],
      [394, 444.2, 58.4],
      [421, 450.3, 47.1],
      [440, 448.1, 41],
    ],
  ];
  d.ribbon("muffler", shield);
  d.tube(
    "n5c-cap",
    [
      [308.3, 358.7, 81.2],
      [308.2, 376, 81.2],
      [308.5, 399.4, 81.2],
      [315.6, 408.7, 79],
      [328, 415.7, 77.8],
    ],
    0.66,
    19,
    "muffler",
  );
  d.rod("n5c-header", [460, 452, 18], [421, 447, 42], 5.6, 6.2, 22);
  d.tube(
    "n5c-header",
    [
      [422, 447, 42],
      [404, 441, 47],
      [384, 430, 49],
      [361, 411, 52],
      [346, 398, 53],
    ],
    6.6,
    23,
  );
  d.rod("n5c-cap", [401, 441, 47], [399, 440, 47.5], 7.1, 7.1, 22);
  d.bolt(331, 405, 80.1, 1.55);
  d.bolt(405, 437, 61, 1.5);
}
function controls(d) {
  for (const s of [-1, 1]) {
    // Rear passenger peg hangs from a black triangle directly below the short undertray.
    d.plate(
      "n5c-enamel",
      [
        [349, 289],
        [364, 291],
        [359, 304],
        [341, 316],
        [318, 339],
        [307, 338],
        [311, 325],
        [335, 306],
      ],
      s * 37,
      3.1,
      {
        holes: [
          [
            [344, 306],
            [351, 301],
            [346, 312],
            [326, 326],
          ],
        ],
        bevel: 0.8,
      },
    );
    d.plate(
      "n5c-iron",
      [
        [299, 308],
        [306, 305],
        [319, 317],
        [321, 333],
        [312, 337],
        [303, 326],
      ],
      s * 41.5,
      2.8,
      { bevel: 0.75 },
    );
    d.rod("n5c-alloy", [320, 332, s * 42], [300, 310, s * 64], 2.9, 3.2, 14);
    for (let j = 0; j < 6; j++) {
      const t = j / 7;
      d.rod(
        "n5c-footrubber",
        [317 - t * 16, 329 - t * 17, (45 + t * 15) * s],
        [316 - t * 16, 328 - t * 17, (46 + t * 15) * s],
        3.0,
        3.0,
        12,
      );
    }
    d.bolt(308, 333, s * 44.4, 2.6, s);
    // Small triangular heel guard and folding rider's peg.
    d.plate(
      "n5c-alloy",
      [
        [363, 360],
        [375, 358],
        [397, 364],
        [404, 367],
        [399, 373],
        [387, 374],
        [384, 384],
        [397, 384],
        [400, 388],
        [395, 391],
        [380, 390],
        [373, 379],
      ],
      s * 48.2,
      2.4,
      {
        holes: [
          [
            [371, 364],
            [380, 364],
            [394, 368],
            [387, 370],
            [379, 369],
          ],
        ],
        bevel: 0.63,
      },
    );
    d.plate(
      "n5c-iron",
      [
        [396, 370],
        [403, 368],
        [411, 374],
        [409, 399],
        [403, 412],
        [392, 417],
        [386, 411],
        [393, 402],
      ],
      s * 48.1,
      3.5,
      { bevel: 0.78 },
    );
    d.rod("n5c-alloy", [400, 414, s * 43], [390, 414, s * 71], 2.55, 3.45, 16);
    for (let i = 0; i < 8; i++) {
      const t = i / 8;
      d.rod(
        "n5c-hardware",
        [399 - t * 8.5, 414, (48 + t * 19) * s],
        [398.5 - t * 8.5, 414, (49 + t * 19) * s],
        2.85,
        2.9,
        10,
      );
    }
    d.rod(
      "n5c-hardware",
      [391, 414, s * 69],
      [387.5, 422, s * 70],
      1.05,
      1.2,
      10,
    );
    d.bolt(399, 409, s * 49.3, 1.7, s);
  }
  d.plate(
    "n5c-alloy",
    [
      [393, 413],
      [399, 411],
      [412, 418],
      [431, 420],
      [440, 421],
      [441, 425],
      [434, 425],
      [410, 422],
      [398, 418],
    ],
    53.6,
    1.7,
    { bevel: 0.56 },
  );
  d.rod("n5c-alloy", [437, 423, 54], [438, 423, 65], 1.85, 2.2, 16);
  d.tube(
    "n5c-hardware",
    [
      [397, 404, -49],
      [409, 404, -48],
      [435, 393, -45],
      [455, 387, -42],
    ],
    0.9,
    12,
  );
  d.rod("n5c-oxide", [387, 412, -53], [415, 427, -53], 1.4, 1.5, 13);
  d.rod("n5c-rubber", [415, 427, -54], [415, 427, -63.5], 2.1, 2.1, 14);
  d.rod("n5c-tankcup", [340, 310, 38], [340, 299, 38], 3.8, 3.9, 24);
  d.rod("n5c-enamel", [340, 298.9, 38], [340, 296.5, 38], 4.2, 4.2, 24);
  d.tube(
    "n5c-rubber",
    [
      [340, 309, 38],
      [342, 318, 37],
      [356, 323, 38],
      [373, 327, 39],
      [383, 337, 40],
      [390, 352, 43],
      [395, 370, 44],
    ],
    1.22,
    24,
  );
  // Stowed left-side stand with return spring and a forged foot.
  d.rod("n5c-enamel", [419, 430, -43], [349, 438, -48], 1.95, 1.8, 14);
  d.plate(
    "n5c-enamel",
    [
      [344, 434],
      [348, 433],
      [355, 437],
      [353, 441],
      [342, 442],
      [339, 440],
    ],
    -49.2,
    3.2,
    { bevel: 0.5 },
  );
}
export function buildNinja500Chassis(b) {
  materials(b);
  coolingMaterials(b);
  const d = drawing(b);
  b.mechanic("front-wheel", () => wheel(b, d, true));
  b.mechanic("rear-wheel", () => wheel(b, d, false));
  b.mechanic("front-suspension", () => forkAndGuard(b, d));
  swingarmAndChain(b, d);
  b.mechanic("frame", () => trellisAndUnderseat(d));
  engine(b, d);
  b.mechanic("exhaust", () => muffler(d));
  b.mechanic("controls", () => controls(d));
}
