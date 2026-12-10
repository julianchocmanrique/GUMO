import * as THREE from "./vendor/three.module.js";
import { suzukiReferences } from "./bikes-suzuki-profiles.js";

const TAU = Math.PI * 2;
const rounded = (v, power) => Math.sign(v) * Math.pow(Math.abs(v), power);
const limit = THREE.MathUtils.clamp;

export function suzukiStudioProfile(m) {
  if (m.brand !== "Suzuki") return null;
  const match = String(m.id || "").match(/^suzuki-(.+)-(202[67])-co$/);
  const ref =
    match &&
    Number(match[2]) === Number(m.year) &&
    suzukiReferences.get(match[1]);
  if (!ref) return null;
  return {
    suzukiId: ref.key,
    primary: ref.primary,
    trim: ref.trim,
    rimColor: ref.rimColor,
    description:
      "Reconstrucción exterior de la Suzuki " +
      m.model +
      " " +
      m.year +
      ". " +
      ref.note,
  };
}

// The three axes are anchored to the two tyre axles and the wheelbase in the edition's catalogue.
function bodyTools(b, p, w) {
  const k = (p.frontX - p.rearX) / 100;
  const world = ([x, y, z = 0]) => [
    p.rearX + x * k,
    w.rt.r + ((w.ft.r - w.rt.r) * x) / 100 + y * k,
    z * k,
  ];
  const tube = (key, path, r, steps = 22) =>
    b.tube(key, path.map(world), r * k, steps);
  const rod = (key, a, c, r, t = r, n = 18) =>
    b.rod(key, world(a), world(c), r * k, t * k, n);
  const orb = (key, at, size) =>
    b.ball(
      key,
      world(at),
      size.map((n) => n * k),
    );
  const cube = (key, at, size, angle = 0) =>
    b.box(
      key,
      world(at),
      size.map((n) => n * k),
      angle,
    );
  function grid(key, fn, nu, nv) {
    const pos = [],
      uv = [],
      indices = [];
    for (let i = 0; i <= nu; i++)
      for (let j = 0; j <= nv; j++) {
        const u = i / nu,
          v = j / nv;
        pos.push(...world(fn(u, v)));
        uv.push(u, v);
        if (i === nu || j === nv) continue;
        const a = i * (nv + 1) + j;
        indices.push(a, a + nv + 1, a + 1, a + nv + 1, a + nv + 2, a + 1);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    return b.add(key, g);
  }
  function loft(key, rows, exponent = 0.85) {
    const upper = new THREE.CatmullRomCurve3(
      rows.map(([x, h, l, z]) => new THREE.Vector3(x, h, z)),
      false,
      "centripetal",
    );
    const lower = new THREE.CatmullRomCurve3(
      rows.map(([x, h, l, z]) => new THREE.Vector3(x, l, z)),
      false,
      "centripetal",
    );
    return grid(
      key,
      (u, v) => {
        const top = upper.getPoint(u),
          bottom = lower.getPoint(u),
          t = v * TAU;
        return [
          top.x,
          (top.y + bottom.y) / 2 +
            ((top.y - bottom.y) / 2) * rounded(Math.cos(t), exponent),
          top.z * rounded(Math.sin(t), exponent),
        ];
      },
      Math.max(20, rows.length * 4),
      32,
    );
  }
  function panel(key, side, points, z, depth = 0.8, holes = []) {
    const width = typeof z === "function" ? z : () => z;
    const outer = points.map(([x, y]) => new THREE.Vector2(x, y));
    const inner = holes.map((loop) =>
      loop.map(([x, y]) => new THREE.Vector2(x, y)),
    );
    const faces = THREE.ShapeUtils.triangulateShape(outer, inner);
    const all = [...outer, ...inner.flat()];
    const coords = [],
      uv = [],
      ix = [];
    function vertex(px, py, pz) {
      coords.push(...world([px, py, pz * side]));
      uv.push(px * 0.02, py * 0.02);
      return coords.length / 3 - 1;
    }
    function tess(a, bp, c, back) {
      const u = 4,
        row = [];
      for (let j = 0; j <= u; j++) {
        const line = [];
        for (let q = 0; q <= u - j; q++) {
          const v = j / u,
            n = q / u,
            m = 1 - v - n;
          const x = m * a.x + v * bp.x + n * c.x,
            y = m * a.y + v * bp.y + n * c.y;
          line.push(vertex(x, y, width(x, y) - (back ? depth : 0)));
        }
        row.push(line);
      }
      for (let j = 0; j < u; j++)
        for (let q = 0; q < u - j; q++) {
          const emit = (a, b, c) =>
            back ? ix.push(a, c, b) : ix.push(a, b, c);
          emit(row[j][q], row[j + 1][q], row[j][q + 1]);
          if (q < u - j - 1)
            emit(row[j + 1][q], row[j + 1][q + 1], row[j][q + 1]);
        }
    }
    for (const [a, d, c] of faces) {
      tess(all[a], all[d], all[c], false);
      tess(all[a], all[d], all[c], true);
    }
    for (const loop of [outer, ...inner])
      for (let i = 0; i < loop.length; i++) {
        const a = loop[i],
          c = loop[(i + 1) % loop.length],
          az = width(a.x, a.y),
          cz = width(c.x, c.y);
        const a0 = vertex(a.x, a.y, az),
          b0 = vertex(c.x, c.y, cz),
          c0 = vertex(c.x, c.y, cz - depth),
          d0 = vertex(a.x, a.y, az - depth);
        ix.push(a0, b0, c0, a0, c0, d0);
      }
    if (side < 0)
      for (let i = 0; i < ix.length; i += 3)
        [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]];
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(coords, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(ix);
    g.computeVertexNormals();
    b.add(key, g);
    return width;
  }
  function plate(key, x, y, rx, ry, shape, z = 0, depth = 0.7) {
    // A domed face in the Y/Z plane. The centre projects to catch studio lights and stays visible head-on.
    const points = shape.map(([a, c]) => [
      x - 0.8 * Math.abs(a),
      y + c * ry,
      z + a * rx,
    ]);
    const pos = [],
      idx = [];
    for (const layer of [0, 0.62, 1])
      for (const [px, py, pz] of points) {
        pos.push(
          ...world([
            x + depth * (1 - layer * layer) - (x - px) * layer,
            y + (py - y) * layer,
            z + (pz - z) * layer,
          ]),
        );
      }
    for (let n = 0; n < 2; n++)
      for (let j = 0; j < points.length; j++) {
        const a = n * points.length + j,
          d = n * points.length + ((j + 1) % points.length);
        idx.push(
          a,
          d,
          a + points.length,
          d,
          d + points.length,
          a + points.length,
        );
      }
    return b.surface(key, pos, idx);
  }
  return { world, k, tube, rod, orb, cube, loft, panel, grid, plate };
}

const sideKey = (s) => (s < 0 ? "left-panel" : "right-panel");
const roundFace = Array.from({ length: 36 }, (_, i) => [
  Math.cos((i * TAU) / 36),
  Math.sin((i * TAU) / 36),
]);
const wingFace = [
  [-1, 0.54],
  [-0.65, 0.85],
  [-0.27, 0.55],
  [0, 0.56],
  [0.27, 0.55],
  [0.65, 0.85],
  [1, 0.54],
  [0.76, -0.39],
  [0.29, -0.67],
  [0, -0.82],
  [-0.29, -0.67],
  [-0.76, -0.39],
];
const shieldFace = [
  [-0.84, 0.8],
  [-0.46, 1],
  [0.6, 0.94],
  [0.95, 0.49],
  [0.7, -0.49],
  [0.15, -1],
  [-0.3, -0.95],
  [-0.78, -0.37],
];
const rectangle = [
  [-0.93, 0.92],
  [0.92, 0.92],
  [1, 0.68],
  [0.96, -0.76],
  [0.74, -0.94],
  [-0.74, -0.94],
  [-1, -0.68],
  [-1, 0.73],
];

function materials(b, ref) {
  const m = (key, color, met, rough, params = {}) =>
    b.mat(key, color, met, rough, { side: THREE.DoubleSide, ...params });
  m("su-accent", ref.accent, 0.44, 0.27);
  m("su-carbon", 0x272c30, 0.32, 0.42);
  m("su-recess", 0x131619, 0.13, 0.55);
  m("su-bright", 0xd2d9dc, 0.76, 0.22);
  m("su-optic", 0x54656b, 0.59, 0.17);
  m("su-warm", 0xa49c8e, 0.66, 0.33);
  m("su-lens", 0xe5edee, 0.26, 0.17, {
    emissive: 0xbbcbd0,
    emissiveIntensity: 0.32,
  });
  m("su-drl", 0xe1f0f6, 0.16, 0.16, {
    emissive: 0xb8d8e8,
    emissiveIntensity: 0.78,
  });
  m("su-amber", 0xf1993a, 0.18, 0.24);
  m("su-grain", 0x303335, 0.06, 0.82);
  m("su-screen", 0xa9c0ce, 0.22, 0.12, {
    transparent: true,
    opacity: 0.37,
    depthWrite: false,
  });
}

function seatAndTail(t, r) {
  const [ax, ay, bx, by, cx, cy, dx, dy] = r.seat;
  const trail = /enduro|motard|dual/.test(r.body),
    scooter = /scooter|maxi|underbone/.test(r.body),
    classic = /classic|utility/.test(r.body);
  const rearWidth = trail ? 6.6 : scooter ? 12.9 : classic ? 9.2 : 8.1;
  const depth = trail ? 2.0 : scooter ? 6.0 : classic ? 4.2 : 2.9;
  t.loft(
    "tail",
    [
      [ax - 2, ay - 0.5, ay - 1.2, 1],
      [ax + 1, ay, ay - 3.6, rearWidth * 0.66],
      [bx, by - 1.2, by - 7.4, rearWidth * 0.97],
      [cx, cy - 1.4, cy - 9.1, rearWidth],
      [dx, dy - 1, dy - 7, rearWidth * 0.74],
      [dx + 3, dy - 3, dy - 5, 2],
    ],
    0.66,
  );
  const seatRows = [
    [ax + 1, ay + 0.5, ay - 0.35, 1],
    [ax + 3, ay + 1, ay - depth * 0.5, rearWidth * 0.66],
    [bx - 1, by + 1, by - depth, rearWidth],
    [bx + 2, by + 0.3, by - depth, rearWidth * 0.97],
    [cx, cy + 0.8, cy - depth, rearWidth * 0.96],
    [dx - 2, dy + 0.9, dy - depth * 0.65, rearWidth * 0.7],
    [dx + 1, dy + 0.35, dy - 0.3, 2.1],
  ];
  t.loft("seat", seatRows, trail ? 0.9 : 0.62);
  for (const s of [-1, 1]) {
    const side = sideKey(s);
    const at = (a, y, z) => [a, y, z * s];
    t.tube(
      "su-grain",
      [
        at(ax + 4, ay - 0.4, rearWidth * 0.79),
        at(bx, by - 0.4, rearWidth),
        at(cx, cy - 0.4, rearWidth * 0.99),
        at(dx - 2, dy - 0.3, rearWidth * 0.75),
      ],
      0.19,
      26,
    );
    if (!classic && !scooter)
      t.panel(
        "tail",
        s,
        [
          [ax, ay - 1],
          [bx, by - 2],
          [cx + 4, cy - 5],
          [dx - 1, dy - 7],
          [cx - 2, cy - 8],
          [bx - 3, by - 6],
        ],
        (x, y) => rearWidth + 0.25 + 0.34 * Math.sin(x * 0.09),
        0.7,
      );
    if (
      classic ||
      scooter ||
      r.body === "dual" ||
      r.body === "travel" ||
      r.body === "adventure"
    )
      t.tube(
        classic ? "chrome" : "su-carbon",
        [
          at(ax - 3, ay, 1),
          at(ax - 3, ay + 1, rearWidth * 0.61),
          at(ax + 1, ay + 1.8, rearWidth),
          at(bx - 1, by - 1.0, rearWidth + 1.1),
        ],
        classic ? 0.8 : 1.05,
      );
    else
      t.panel(
        "su-carbon",
        s,
        [
          [ax + 2, ay - 1.3],
          [bx - 1, by - 2],
          [bx + 1, by - 3],
          [ax + 7, ay - 3],
        ],
        rearWidth + 0.65,
        0.37,
      );
  }
  t.loft(
    "tail-light",
    [
      [ax - 2, ay - 1.6, ay - 3.3, 0.85],
      [ax - 1, ay - 1.3, ay - 4.4, rearWidth * 0.67],
      [ax + 4, ay - 2.6, ay - 4.3, rearWidth * 0.72],
      [ax + 8, ay - 3.5, ay - 4.3, 1.2],
    ],
    0.64,
  );
  t.tube(
    "su-carbon",
    [
      [ax + 7, ay - 5, 0],
      [ax, ay - 7, 0],
      [ax - 6, ay - 11, 0],
      [ax - 9, ay - 16, 0],
    ],
    0.83,
  );
  t.cube("su-carbon", [ax - 9, ay - 14.5, 0], [0.72, 5.7, 7.7], -0.33);
  for (const s of [-1, 1]) {
    t.rod(
      "black",
      [ax - 4, ay - 8.2, 1.2 * s],
      [ax - 4, ay - 8.3, 8.1 * s],
      0.36,
    );
    t.orb("su-amber", [ax - 4.4, ay - 8.4, 8.8 * s], [1.05, 0.71, 1.15]);
  }
}

function tank(t, r) {
  const [x0, y0, xm, ym, xf, yf, base, z] = r.tank;
  const classic = /classic|utility|retro|cafe|hyper/.test(r.body);
  t.loft(
    "tank",
    [
      [x0 - 2, y0 - 1, y0 - 2.3, 1.4],
      [x0, y0 + 0.6, base + 2, z * 0.47],
      [x0 + (xm - x0) * 0.47, ym - 2.0, base - 0.6, z * 0.89],
      [xm, ym, base, z],
      [xm + (xf - xm) * 0.49, ym - 0.25, base + 1.3, z * 0.97],
      [xf - 1, yf + 1, base + 4, z * 0.68],
      [xf + 1, yf - 1, base + 5.2, 2],
    ],
    classic ? 0.98 : 0.76,
  );
  const capX = xm + 3,
    capY = ym + 0.18;
  t.rod(
    "su-bright",
    [capX, capY - 0.14, 0],
    [capX, capY + 0.05, 0],
    1.91,
    1.91,
    32,
  );
  t.rod(
    "su-carbon",
    [capX, capY + 0.06, 0],
    [capX, capY + 0.13, 0],
    1.48,
    1.48,
    24,
  );
  t.cube("su-bright", [capX, capY + 0.17, 0], [1.43, 0.12, 0.52], 0);
  for (const s of [-1, 1]) {
    const x = xf - (xf - xm) * 0.45,
      y = ym - (ym - base) * 0.3;
    const side = z * 0.97 * s;
    // Raised metallic rhombus on the shoulders, with the cut of Suzuki's stylised S.
    t.panel(
      "su-bright",
      s,
      [
        [x - 1.55, y + 0.72],
        [x - 0.38, y + 1.45],
        [x + 1.58, y + 0.65],
        [x + 1.08, y + 0.29],
        [x - 0.53, y + 0.61],
        [x + 0.56, y - 0.08],
        [x + 1.22, y - 0.44],
        [x + 0.13, y - 1.22],
        [x - 1.64, y - 0.58],
        [x - 1.21, y - 0.15],
        [x + 0.24, y - 0.44],
      ],
      Math.abs(side) + 0.33,
      0.12,
    );
  }
  if (!classic)
    for (const s of [-1, 1]) {
      t.panel(
        "su-carbon",
        s,
        [
          [x0, base + 6],
          [xm - 4, base + 7],
          [xm + 5, base + 7],
          [xm + 2, base + 3],
          [x0 + 5, base + 1],
        ],
        (x) => z * 0.87 + 0.68 * Math.sin(((x - x0) / (xm + 5 - x0)) * Math.PI),
        0.54,
      );
    }
}

function crop(points, score) {
  const result = [];
  for (let i = 0; i < points.length; i++) {
    const a = points[i],
      b = points[(i + 1) % points.length],
      sa = score(a),
      sb = score(b);
    if (sa >= 0) result.push(a);
    if (sa >= 0 !== sb >= 0) {
      const f = sa / (sa - sb);
      result.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
    }
  }
  return result;
}
function stripe(
  t,
  points,
  width,
  s,
  key,
  slope,
  baseline,
  thickness,
  start = -100,
  end = 150,
) {
  let clipped = crop(points, ([x, y]) => y - (baseline + slope * x));
  for (const side of [
    ([x, y]) => baseline + slope * x + thickness - y,
    ([x]) => x - start,
    ([x]) => end - x,
  ])
    if (clipped.length > 2) clipped = crop(clipped, side);
  if (clipped.length > 2)
    t.panel(key, s, clipped, (x, y) => width(x, y) + 0.4, 0.07);
}
function bodyCore(t, r) {
  if (!r.tank) return;
  const [start, , crown, peak, front, frontTop, base, z] = r.tank;
  const [tail, top, pillion, pTop, trough, saddle] = r.seat;
  const touring = /adventure|tour|travel/.test(r.body),
    full = /race|hyper/.test(r.body);
  const road = /naked|retro|cafe/.test(r.body);
  const width = road
    ? z * 0.74
    : full
      ? z * 0.8
      : touring
        ? z * 0.75
        : z * 0.66;
  t.loft(
    "su-recess",
    [
      [tail + 1, top - 2.2, top - 3.3, 1.6],
      [pillion - 2, pTop - 3.3, pTop - 6.6, width * 0.7],
      [trough, saddle - 1.9, saddle - 8.8, width * 0.81],
      [start + 6, base + 3, base - 5, width * 0.9],
      [crown, base + 5, base - 4, width],
      [front - 3, frontTop - 4, base + 2, width * 0.8],
      [front + 1, frontTop - 4, base + 5, 2.5],
    ],
    0.72,
  );
  if (touring || full) {
    const end = r.head[0];
    t.loft(
      "su-carbon",
      [
        [front - 4, frontTop - 2, base + 3, 3.4],
        [front + 2, frontTop, base + 5, width * 0.82],
        [end - 12, r.head[1] + 5, r.head[1] - 3, width * 0.89],
        [end - 6, r.head[1] + 3, r.head[1] - 4, width * 0.79],
        [end - 2, r.head[1], r.head[1] - 2.1, 2.1],
      ],
      0.72,
    );
  }
  if (road || touring || full)
    for (const s of [-1, 1]) {
      const frame = [
        [67, 32],
        [56, 26],
        [43, 20],
        [36, 14],
        [31, 11],
      ];
      t.tube(
        "su-carbon",
        frame.map(([x, y]) => [x, y, width * 0.96 * s]),
        1.48,
        27,
      );
      t.tube(
        "dark",
        [
          [67, 32],
          [54, 24.5],
          [41, 17.8],
          [32, 11.3],
        ].map(([x, y]) => [x, y, (width + 0.43) * s]),
        0.47,
        22,
      );
      t.orb("steel", [32, 12, (width + 1) * s], [1.25, 1.25, 0.44]);
      t.orb("su-recess", [32, 12, (width + 1.41) * s], [0.5, 0.5, 0.13]);
    }
}
// Closed cowl sections follow the rear cutout of the forward tyre and sweep inwards under the crankcase.
function fullFairings(t, r, s) {
  const [x, y, faceWidth] = r.head;
  const busa = r.key === "hayabusa",
    eight = r.key === "gsx-8r",
    gixxer = r.key.includes("gixxer"),
    litre = r.key === "gsx-r-1000r";
  const z = r.tank[7] + 0.25;
  if (s === 1) {
    t.loft(
      "belly",
      [
        [19, -0.3, -0.7, 0.8],
        [26, 0.2, -2.0, 4.6],
        [36, 0.9, -3.8, 8.0],
        [51, 2.4, -5.7, z * 0.76],
        [65, 5.0, -5.4, z * 0.8],
        [73.2, 6.5, -3.7, z * 0.72],
        [77.1, 5.9, -1.6, z * 0.57],
        [79.0, 4.3, 1.8, z * 0.33],
        [79.1, 3.7, 3.1, 1.1],
      ],
      0.8,
    );
    const noseWidth = busa ? 15 : faceWidth;
    t.loft(
      "nose",
      [
        [x - 28, y + 3.7, y + 2.2, 2.3],
        [x - 23, y + 6.2, y + 1.3, noseWidth * 0.49],
        [x - 16, y + 8.8, y - 0.45, noseWidth * 0.8],
        [x - 10, y + 8.1, y - 2.1, noseWidth * 0.98],
        [x - 5.3, y + 6.2, y - 3.5, noseWidth * 0.94],
        [x - 2.4, y + 3.2, y - 4.1, noseWidth * 0.78],
        [x + 0.6, y + 0.96, y - 3.1, noseWidth * 0.45],
        [x + 1.6, y - 0.65, y - 1.7, 1.1],
      ],
      busa ? 0.92 : 0.79,
    );
  }
  function ribbon(material, top, bottom, bulge, startCap = 0.55) {
    const a = new THREE.CatmullRomCurve3(
      top.map((v) => new THREE.Vector3(...v)),
      false,
      "centripetal",
    );
    const b = new THREE.CatmullRomCurve3(
      bottom.map((v) => new THREE.Vector3(...v)),
      false,
      "centripetal",
    );
    const shape = (u, v, depth = 0) => {
      const hi = a.getPoint(u),
        lo = b.getPoint(u),
        vv = limit(v, 0, 1);
      return [
        lo.x + (hi.x - lo.x) * vv,
        lo.y + (hi.y - lo.y) * vv,
        (lo.z +
          (hi.z - lo.z) * vv +
          bulge *
            Math.sin(Math.PI * vv) *
            (0.47 + 0.53 * Math.sin(Math.PI * u)) -
          depth) *
          s,
      ];
    };
    t.grid(material, (u, v) => shape(u, v), 40, 16);
    // The dark returns are the actual thickness and undersides of the air intakes.
    for (const edge of [0, 1])
      t.grid(material, (u, v) => shape(u, edge, v * startCap), 32, 2);
    for (const edge of [0, 1])
      t.grid(material, (u, v) => shape(edge, v, u * startCap), 2, 11);
    return shape;
  }
  const rear = busa ? 13 : eight ? 35 : 27,
    lowest = busa ? 17 : eight ? 25 : 23;
  const upper = ribbon(
    sideKey(s),
    [
      [rear, 32, z * 0.58],
      [35, 34, z * 0.81],
      [56, 39, z * 0.98],
      [76, 40, z * 0.98],
      [x - 15, y + 5, z * 0.87],
      [x - 6, y + 3, z * 0.66],
      [x + 1, y - 1, z * 0.18],
    ],
    [
      [rear + 3, 29, z * 0.59],
      [36, 27, z * 0.84],
      [55, lowest + 2, z * 1.04],
      [71, lowest + 6, z * 1.04],
      [x - 18, y - 5, z * 0.9],
      [x - 7, y - 4, z * 0.68],
      [x + 0.7, y - 2, z * 0.18],
    ],
    2.3,
  );
  const cheek = ribbon(
    sideKey(s),
    [
      [busa ? 30 : 37, busa ? 24 : 22, z * 0.56],
      [51, 27, z * 0.87],
      [67, 32, z * 1.02],
      [78, 34, z * 1.04],
      [87, 34, z * 0.94],
      [x - 7, y - 3, z * 0.63],
    ],
    [
      [busa ? 28 : 36, busa ? 2 : 2, z * 0.49],
      [47, 2, z * 0.91],
      [65, 5, z * 1.0],
      [77, 13, z * 0.91],
      [83, 21, z * 0.8],
      [x - 8, y - 4, z * 0.58],
    ],
    busa ? 3.15 : 2.38,
  );
  ribbon(
    "belly",
    [
      [22, 0, z * 0.25],
      [34, 2, z * 0.7],
      [48, 3.5, z * 0.91],
      [62, 5.6, z * 0.99],
      [73, 11, z * 0.88],
      [79, 15, z * 0.7],
    ],
    [
      [23, -1, z * 0.22],
      [34, -3.7, z * 0.56],
      [48, -5.4, z * 0.72],
      [62, -5.25, z * 0.77],
      [72, -3.1, z * 0.66],
      [77, 2, z * 0.48],
    ],
    1.65,
  );
  function swath(key, shape, u0, u1, lower, upper) {
    t.grid(
      key,
      (a, b) => {
        const v = lower(a) + (upper(a) - lower(a)) * b;
        const q = shape(u0 + (u1 - u0) * a, v);
        q[2] += 0.12 * s;
        return q;
      },
      28,
      4,
    );
  }
  const cavity = (u, v) => cheek(u, v);
  swath(
    "su-recess",
    cavity,
    0.16,
    0.83,
    (a) => 0.63 + 0.012 * Math.sin(a * Math.PI),
    (a) => 0.64 + 0.21 * Math.sin(a * Math.PI),
  );
  swath(
    "su-carbon",
    cheek,
    0.15,
    0.8,
    (a) => 0.79 + 0.016 * Math.sin(a * Math.PI),
    (a) => 0.795 + 0.12 * Math.sin(a * Math.PI),
  );
  if (gixxer) {
    swath(
      "su-accent",
      cheek,
      0.2,
      0.82,
      (a) => 0.45 + 0.18 * Math.sin(a * 3.3) - 0.16 * a,
      (a) =>
        0.47 +
        0.21 * Math.sin(a * 3.3) +
        0.045 * Math.sin(a * Math.PI) -
        0.16 * a,
    );
    swath(
      "su-accent",
      upper,
      0.29,
      0.77,
      (a) => 0.27 + 0.21 * a,
      (a) => 0.29 + 0.21 * a + 0.2 * Math.sin(Math.PI * a),
    );
  } else if (busa) {
    swath(
      "su-accent",
      cheek,
      0.15,
      0.78,
      (a) => 0.14 + 0.52 * a + 0.14 * Math.sin(a * Math.PI),
      (a) => 0.154 + 0.52 * a + 0.185 * Math.sin(a * Math.PI),
    );
    swath(
      "trim",
      cheek,
      0.4,
      0.88,
      (a) => 0.16 + 0.44 * a,
      (a) => 0.165 + 0.44 * a + 0.096 * Math.sin(Math.PI * a),
    );
  } else if (eight || litre) {
    swath(
      "trim",
      cheek,
      0.38,
      0.96,
      (a) => 0.06 + 0.06 * a,
      (a) => 0.08 + 0.5 * Math.sin(Math.PI * a) + 0.1 * a,
    );
    swath(
      "su-accent",
      upper,
      0.29,
      0.87,
      (a) => 0.29 + 0.2 * a,
      (a) => 0.3 + 0.2 * a + 0.13 * Math.sin(a * Math.PI),
    );
    if (eight) {
      for (const [u, v, lean] of [
        [0.47, 0.48, 0.12],
        [0.54, 0.45, -0.15],
        [0.64, 0.42, 0.12],
      ])
        swath(
          "su-accent",
          cheek,
          u,
          u + 0.075,
          (a) => v + lean * a,
          (a) => v + lean * a + 0.14 * Math.sin(Math.PI * a),
        );
    }
  } else {
    swath(
      "trim",
      upper,
      0.14,
      0.89,
      (a) => 0.14 + 0.28 * a,
      (a) => 0.18 + 0.28 * a + 0.25 * Math.sin(a * Math.PI),
    );
  }
  for (const [u, v] of [
    [0.25, 0.64],
    [0.55, 0.88],
    [0.81, 0.55],
  ]) {
    const point = upper(u, v);
    t.orb("su-carbon", point, [0.45, 0.45, 0.36]);
    point[2] += 0.22 * s;
    t.orb("su-bright", point, [0.24, 0.24, 0.18]);
  }
  // Sweep the side glass backwards from the nose in both X and Z; it stays legible in a three-quarter view.
  const headShape = (u, v) => {
    const at =
      x + 2.65 - (0.13 + 0.87 * u * u) * (busa ? 8.8 : 7.5) - (v - 0.5) * 1.1;
    const center = y + (busa ? 0.4 : 0.7) + u * (busa ? 3.15 : 2.8);
    return [
      at,
      center + (v - 0.5) * (busa ? 4.4 : 5.1) * (1 - 0.62 * u),
      s * (1.0 + u * faceWidth * 1.05 + 0.48 * Math.sin(Math.PI * v)),
    ];
  };
  t.grid("su-recess", headShape, 28, 10);
  const patch = (key, u0, u1, v0, v1, dx) =>
    t.grid(
      key,
      (u, v) => {
        const q = headShape(u0 + (u1 - u0) * u, v0 + (v1 - v0) * v);
        q[0] += dx;
        q[2] += 0.09 * s;
        return q;
      },
      20,
      6,
    );
  if (!busa && !eight) {
    patch("su-bright", 0.055, 0.95, 0.13, 0.88, 0.12);
    patch("su-optic", 0.09, 0.91, 0.18, 0.82, 0.22);
    for (const pos of [0.25, 0.49, 0.7]) {
      const pt = headShape(pos, 0.5);
      t.orb("su-bright", pt, [0.65, 0.85, 0.76]);
      pt[0] += 0.39;
      t.orb("su-lens", pt, [0.44, 0.56, 0.54]);
    }
  }
  const eyebrow = Array.from({ length: 14 }, (_, i) => {
    const q = headShape(i / 13, 0.89);
    q[0] += 0.27;
    return q;
  });
  t.tube("su-drl", eyebrow, busa ? 0.19 : 0.29, 24);
  if (litre)
    t.panel(
      "su-carbon",
      s,
      [
        [76, 34],
        [89, 36],
        [98, 35.8],
        [94, 33.4],
        [79, 32.8],
      ],
      z + 1.34,
      0.72,
    );
  // The small label occupies the raised side of the upper cheek.
  return (xx, yy) => {
    let u = 0.5;
    for (let i = 0; i < 5; i++) {
      const q = upper(u, 0.59);
      u = limit(u + (xx - q[0]) / (x - rear), 0, 1);
    }
    const low = upper(u, 0),
      high = upper(u, 1),
      v = limit((yy - low[1]) / (high[1] - low[1] || 1), 0.05, 0.95);
    return Math.abs(upper(u, v)[2]);
  };
}

function skin(t, r, s) {
  if (r.body === "race" || r.body === "hyper") return fullFairings(t, r, s);
  const adv = /adventure|travel|tour/.test(r.body),
    thin = /classic|utility|enduro|dual|motard/.test(r.body);
  const z = adv ? 12.3 : thin ? 8.8 : 11.5;
  const width = (x, y) => {
    const centre = adv ? 64 : 53;
    const flank =
      z +
      2.15 * Math.cos((x - centre) * 0.061) +
      1.4 * Math.cos((y - 30) * 0.117);
    const noseStart = adv ? r.head[0] - 20 : r.head[0] - 21;
    const taper = limit((x - noseStart) / (adv ? 22 : 21), 0, 0.94);
    const tail = limit((26 - x) / 56, 0, 0.57);
    const bulge = 2.12 * Math.cos((y - 30) * 0.13 + (x - centre) * 0.048);
    const crease = 1.05 * Math.tanh((y - 23 - 0.14 * x) * 0.68);
    return flank * (1 - 0.69 * taper - 0.28 * tail) + bulge + crease;
  };
  t.panel(sideKey(s), s, r.panel, width, 0.93);
  const gixxer = r.key.includes("gixxer"),
    silver = r.key === "gsx-8t" || r.key === "gsx-8tt";
  if (adv) {
    stripe(t, r.panel, width, s, "trim", 0.17, 16.4, 5.1);
    stripe(t, r.panel, width, s, "su-accent", -0.2, 48.3, 1.48, 49, 107);
    t.panel(
      "su-recess",
      s,
      [
        [62, 35],
        [75, 35],
        [79, 34],
        [72, 31],
        [64, 32],
      ],
      (x, y) => width(x, y) + 0.66,
      0.15,
    );
    if (r.body === "tour")
      t.panel(
        "belly",
        s,
        [
          [15, -1],
          [30, 1],
          [47, -4],
          [66, -3],
          [77, 5],
          [74, -5],
          [49, -8],
          [23, -6],
        ],
        z * 0.79,
        0.9,
      );
  } else if (silver) {
    t.panel(
      r.key === "gsx-8tt" ? "su-carbon" : "su-bright",
      s,
      [
        [65, 32],
        [79, 30],
        [77, 24],
        [73, 18],
        [69, 19],
      ],
      (x, y) => width(x, y) + 0.3,
      0.4,
    );
    t.orb(
      "su-recess",
      [72.8, 26, (width(72, 26) + 0.77) * s],
      [1.84, 1.85, 0.32],
    );
    t.orb(
      "su-bright",
      [72.8, 26, (width(72, 26) + 1.0) * s],
      [0.83, 0.83, 0.22],
    );
    if (r.key === "gsx-8tt")
      t.panel(
        "belly",
        s,
        [
          [31, -5],
          [53, -4],
          [70, 1],
          [77, 6],
          [80, -7],
          [48, -7],
        ],
        z * 0.92,
        0.88,
      );
  } else if (/enduro|motard/.test(r.body)) {
    t.panel(
      "trim",
      s,
      [
        [-12, 42],
        [9, 40],
        [21, 37],
        [25, 32],
        [25, 24],
        [18, 32],
        [4, 35],
      ],
      (x, y) => width(x, y) + 0.25,
      0.18,
    );
    stripe(t, r.panel, width, s, "su-carbon", 0.18, 21, 2.15, 37, 77);
  } else if (r.body === "classic" || r.body === "utility") {
    stripe(t, r.panel, width, s, "trim", 0.12, 22, 0.83);
    t.orb(
      "su-bright",
      [34, 25, (width(34, 25) + 0.75) * s],
      [0.45, 0.45, 0.28],
    );
  } else {
    stripe(t, r.panel, width, s, "su-carbon", 0.12, 21.5, 3.1);
    stripe(
      t,
      r.panel,
      width,
      s,
      "su-accent",
      -0.16,
      39.4,
      gixxer ? 1.75 : 0.85,
    );
    if (r.body === "dual")
      stripe(t, r.panel, width, s, "trim", -0.22, 39, 1.3, -20, 40);
    if (r.body === "naked" && r.key !== "gsx-s1000" && r.key !== "gsx-8s")
      t.panel(
        "su-carbon",
        s,
        [
          [24, -2],
          [39, -2],
          [58, 0],
          [64, 4],
          [67, -2],
          [52, -4],
          [29, -4],
        ],
        8.2,
        0.75,
      );
  }
  return width;
}

function lamps(t, r) {
  const [x, y, w, h, screenTop] = r.head;
  const style = r.lamp;
  const round = ["round", "split-round", "cafe-round"].includes(style);
  const faired = /race|hyper|tour|adventure|travel|scooter|maxi/.test(r.body);
  if (round) {
    if (style === "cafe-round")
      t.loft(
        "nose",
        [
          [x - 13, y + 7, y - 4, 1],
          [x - 9, y + 10, y - 7, w * 0.82],
          [x - 3, y + 9, y - 8, w],
          [x + 1, y + 6, y - 7, w * 0.77],
        ],
        0.72,
      );
    const a = style === "cafe-round" ? w * 0.73 : w;
    t.rod("nose", [x - 5.5, y, 0], [x - 1, y, 0], a * 0.75, a * 1.02, 48);
    t.rod("su-bright", [x - 1.1, y, 0], [x + 0.1, y, 0], a * 1.02, a, 48);
    t.plate("su-lens", x + 0.15, y, a * 0.89, a * 0.88, roundFace);
    for (const d of [-0.45, 0, 0.45])
      t.rod(
        d === 0 && style !== "round" ? "su-carbon" : "su-bright",
        [x + 0.6, y + a * d, -a * Math.sqrt(1 - d * d) * 0.82],
        [x + 0.6, y + a * d, a * Math.sqrt(1 - d * d) * 0.82],
        d === 0 && style !== "round" ? 0.55 : 0.13,
        0.14,
        8,
      );
  } else {
    const frontW = w * 0.94;
    if (r.body === "race" || r.body === "hyper") {
      // The continuous front cowl is made with its side fairings.
    } else if (faired && r.body !== "scooter" && r.body !== "maxi") {
      t.loft(
        "nose",
        [
          [x - (r.body === "hyper" ? 25 : 22), y + 3, y - 1, 2.4],
          [x - 15, y + 7, y - 4, w * 0.77],
          [x - 8, y + 8, y - 5, w * 0.99],
          [x - 3, y + 5, y - 5, w],
          [x + 0.6, y - 0.5, y - 2.0, w * 0.32],
        ],
        r.body === "hyper" ? 0.91 : 0.68,
      );
    } else {
      t.loft(
        "nose",
        [
          [x - 10, y + 3, y - 4, 2.7],
          [x - 7, y + h * 0.72, y - h * 0.69, w * 0.79],
          [x - 2, y + h * 0.74, y - h * 0.71, w * 0.98],
          [x + 0.55, y + h * 0.47, y - h * 0.43, w * 0.6],
        ],
        0.71,
      );
    }
    const stacked = /stack/.test(style);
    const sportWrap = r.body === "race" || r.body === "hyper";
    if (
      sportWrap &&
      (stacked || style === "hayabusa" || style === "vertical")
    ) {
      const hc = style === "hayabusa" ? h * 0.66 : h * 0.68,
        wc = style === "hayabusa" ? w * 0.35 : w * 0.42;
      t.orb("su-recess", [x + 0.55, y + 0.06, 0], [2.15, hc, wc]);
      for (const level of [0.39, -0.37]) {
        const yy = y + hc * level;
        t.orb("su-bright", [x + 2.1, yy, 0], [0.8, hc * 0.34, wc * 0.64]);
        t.orb("su-optic", [x + 2.55, yy, 0], [0.52, hc * 0.29, wc * 0.57]);
        t.orb(
          "su-lens",
          [x + 2.91, yy + 0.09, 0],
          [0.33, hc * 0.17, wc * 0.32],
        );
      }
    } else if (stacked) {
      t.plate("su-recess", x + 0.35, y, w * 0.59, h * 0.79, shieldFace);
      for (const level of [0.31, -0.3]) {
        const at = y + h * level,
          rz = w * 0.28,
          ry = h * 0.26;
        t.plate("su-bright", x + 0.68, at, rz, ry, rectangle);
        t.plate("su-lens", x + 0.92, at, rz * 0.74, ry * 0.7, roundFace);
      }
      for (const s of [-1, 1])
        t.tube(
          "su-drl",
          [
            [x - 4, y + h * 0.52, w * 0.97 * s],
            [x - 1.4, y + h * 0.34, w * 0.81 * s],
            [x + 0.3, y + h * 0.1, w * 0.61 * s],
          ],
          0.29,
          12,
        );
    } else if (style === "rectangle") {
      t.plate("su-carbon", x + 0.38, y, w * 0.81, h * 0.66, rectangle);
      t.plate("su-lens", x + 0.69, y, w * 0.71, h * 0.53, rectangle);
      t.rod(
        "su-carbon",
        [x + 1.22, y, -w * 0.7],
        [x + 1.22, y, w * 0.7],
        0.24,
        0.24,
        8,
      );
    } else if (style === "hayabusa") {
      t.plate("su-recess", x + 0.25, y, w * 0.42, h * 0.8, shieldFace);
      t.plate("su-lens", x + 0.84, y + 1, w * 0.28, h * 0.56, shieldFace);
      for (const s of [-1, 1]) {
        t.plate(
          "su-recess",
          x - 1.2,
          y + 1,
          w * 0.22,
          h * 0.32,
          shieldFace,
          s * w * 0.71,
        );
        t.tube(
          "su-drl",
          [
            [x - 3.9, y + 4.5, w * 0.92 * s],
            [x - 1.6, y + 3, w * 0.72 * s],
            [x - 0.4, y + 0.2, w * 0.61 * s],
          ],
          0.32,
          14,
        );
      }
    } else if (!sportWrap) {
      const wide = /wing|apron-v/.test(style);
      const outline = wide
        ? wingFace
        : style === "barlamp"
          ? rectangle
          : shieldFace;
      t.plate("su-carbon", x + 0.25, y, frontW * 0.92, h * 0.7, outline);
      t.plate("su-bright", x + 0.62, y, frontW * 0.81, h * 0.61, outline);
      t.plate("su-lens", x + 0.91, y, frontW * 0.75, h * 0.5, outline);
      if (wide)
        for (const s of [-1, 1])
          t.tube(
            "su-drl",
            [
              [x + 0.45, y + h * 0.22, w * 0.8 * s],
              [x + 0.97, y + h * 0.065, w * 0.54 * s],
              [x + 1.34, y - h * 0.15, w * 0.16 * s],
            ],
            0.22,
            14,
          );
    }
  }
  if (screenTop) {
    const width = w * (r.body === "hyper" ? 1.05 : 0.9),
      travel = /travel|adventure|tour|maxi/.test(r.body);
    const low = y + h * 0.49,
      baseX = x - (travel ? 5.2 : 4),
      lean = travel ? 0.35 : 0.68;
    const screen = (u, v) => {
      const a = u * 2 - 1,
        span = width * (0.81 + 0.19 * Math.sin(v * Math.PI));
      return [
        baseX - v * (screenTop - low) * lean - 1.8 * a * a,
        low + v * (screenTop - low) - v * v * a * a * 2.1,
        span * a,
      ];
    };
    t.grid("su-screen", screen, 28, 13);
    t.tube(
      "su-bright",
      Array.from({ length: 15 }, (_, i) => screen(i / 14, 1)),
      0.15,
      22,
    );
    for (const s of [0, 1]) {
      t.tube(
        "su-carbon",
        Array.from({ length: 7 }, (_, i) => screen(s, i / 7)),
        0.28,
        14,
      );
      for (const v of [0.1, 0.27])
        t.orb("su-bright", screen(s ? 0.9 : 0.1, v), [0.32, 0.32, 0.3]);
    }
  }
}

function mudguard(t, r, w) {
  const k = t.k,
    tire = w.ft.r / k,
    width = w.ft.w / k;
  const high = /enduro|motard|dual/.test(r.body);
  if (high) {
    const x0 = r.body === "dual" ? 68 : 71,
      x1 = r.body === "motard" ? 119 : 122;
    const y = r.head[1] - (r.body === "dual" ? 4 : 6);
    t.loft(
      "fender",
      [
        [x0, y - 3, y - 4, 1],
        [x0 + 7, y - 0.5, y - 3, 4.1],
        [87, y + 1, y - 1, 6.2],
        [98, y + 1.5, y - 0.6, 6.5],
        [111, y - 0.6, y - 1.8, 4.6],
        [x1, y - 4.4, y - 5.1, 0.4],
      ],
      0.62,
    );
    for (const s of [-1, 1])
      t.panel(
        "su-carbon",
        s,
        [
          [88, 8],
          [93, 8],
          [92, 22],
          [88, 25],
          [87, 18],
        ],
        width + 0.9,
        0.64,
      );
  } else {
    const classic = r.body === "classic" || r.body === "utility";
    const sweep =
      r.body === "hyper" ? [0.35, 2.81] : classic ? [0.34, 2.88] : [0.51, 2.64];
    const shape = (u, v) => {
      const a = sweep[0] + u * (sweep[1] - sweep[0]),
        z = (v * 2 - 1) * (width + 1.15);
      const section = 1.25 * (1 - Math.pow(Math.abs(v * 2 - 1), 1.8));
      const radius = tire + 1.0 + section;
      return [
        100 + Math.cos(a) * radius,
        Math.sin(a) * radius,
        z * (0.57 + 0.43 * Math.pow(Math.max(0, Math.sin(u * Math.PI)), 0.45)),
      ];
    };
    t.grid("fender", shape, 46, 16);
    for (const s of [-1, 1]) {
      t.tube(
        "fender",
        Array.from({ length: 14 }, (_, i) => shape(i / 13, s < 0 ? 0 : 1)),
        0.31,
      );
      if (!classic)
        t.panel(
          "fender",
          s,
          [
            [88, 18],
            [94, 20],
            [99, 16],
            [97, 6],
            [93, 4],
            [91, 11],
          ],
          width + 1.0,
          0.77,
        );
      t.orb("su-bright", [94, 10, (width + 1.62) * s], [0.43, 0.43, 0.19]);
    }
  }
}

function exhaust(t, r) {
  const [ix, iy, ox, oy, radius] = r.pipe;
  const high = /adventure|travel|dual|enduro|motard/.test(r.body);
  const short = /gsx-8[ttrs]|gsx-s1000$/.test(r.key);
  const classic = /classic|utility/.test(r.body),
    scoot = /scooter|maxi|underbone/.test(r.body);
  const flat = r.key === "hayabusa",
    twin = flat;
  const offset = flat
    ? 15.1
    : high
      ? 13.8
      : classic
        ? 10.9
        : scoot
          ? 11.3
          : 12.7;
  for (const side of twin ? [-1, 1] : [1]) {
    const p = (a, y, z) => [a, y, z * side];
    t.tube(
      "headers",
      [
        [55, -1, 1],
        [50, -3, 2],
        [40, -4, 6],
        [ix + 4, iy - 0.6, offset * 0.78],
        [ix, iy, offset],
      ].map(([a, y, z]) => p(a, y, z)),
      short ? 1.45 : 1.72,
      24,
    );
    const inlet = p(ix, iy, offset),
      outlet = p(ox, oy, offset + 1.7);
    const joint = (f, dz = 0) => [
      ix + (ox - ix) * f,
      iy + (oy - iy) * f,
      (offset + 1.7 * f + dz) * side,
    ];
    t.rod("su-carbon", inlet, joint(0.14), radius * 0.52, radius * 0.74, 20);
    t.rod(
      "muffler",
      joint(0.12),
      joint(0.84),
      radius * (classic ? 0.66 : 0.83),
      radius,
      classic ? 32 : flat ? 10 : 18,
    );
    t.rod(
      "muffler",
      joint(0.83),
      outlet,
      radius,
      radius * 0.91,
      classic ? 32 : 18,
    );
    for (const f of [0.2, 0.78])
      t.rod(
        "su-bright",
        joint(f - 0.012),
        joint(f + 0.012),
        radius * (0.82 + 0.18 * f),
        radius * (0.82 + 0.18 * f),
        22,
      );
    const dir = new THREE.Vector3(ox - ix, oy - iy, 1.7 * side).normalize();
    const advance = (n) =>
      outlet.map((v, i) => v + [dir.x, dir.y, dir.z][i] * n);
    t.rod(
      "su-bright",
      advance(-0.12),
      advance(0.55),
      radius * 0.98,
      radius * 0.92,
      flat ? 8 : 18,
    );
    t.rod(
      "su-recess",
      advance(0.56),
      advance(0.64),
      radius * 0.72,
      radius * 0.68,
      18,
    );
    if (!short) {
      const mid = [ix * 0.54 + ox * 0.46, iy * 0.54 + oy * 0.46, offset + 0.85];
      const shift = high ? 1.2 : 0.42;
      const top = [
        p(ix, iy + radius * 0.35, offset + radius * 0.6),
        p(mid[0], mid[1] + radius * 0.85 + shift, mid[2] + radius * 0.72),
        p(ox + 1, oy + radius * 0.57, offset + radius * 0.7),
      ];
      t.tube(
        classic || flat || r.key === "gsx-r-1000r" ? "su-bright" : "su-carbon",
        top,
        radius * 0.2,
        16,
      );
      for (const f of [0.22, 0.79]) {
        const pos = p(
          ix + (ox - ix) * f,
          iy + (oy - iy) * f,
          offset + radius * 0.84 + 1.1,
        );
        t.orb("su-bright", pos, [0.42, 0.42, 0.2]);
      }
    }
    if (r.key.includes("gixxer")) {
      const c = advance(0.7);
      for (const h of [-0.27, 0.27])
        t.orb(
          "su-recess",
          [c[0] - 0.36, c[1] + h * radius, c[2] + side * 0.27 * radius],
          [0.75, 0.95, 1.13],
        );
    }
  }
}

function scooter(t, r) {
  const under = r.body === "underbone",
    maxi = r.body === "maxi",
    address = r.key === "address-nm";
  const frontX = r.head[0],
    top = r.head[1];
  // Integrated sill and under-seat storage have physical width on both sides of the step-through.
  if (under) {
    t.loft(
      "center",
      [
        [27, 31, 26, 3],
        [41, 27, 15, 7.3],
        [54, 22, 13, 6.6],
        [64, 26, 13, 5.4],
        [73, 43, 19, 5.2],
        [78, 47, 32, 4.5],
      ],
      0.69,
    );
  } else {
    t.loft(
      "center",
      [
        [23, 12, 6, 7.8],
        [38, 10, 4, 11.9],
        [55, 9.4, 4.1, 12.4],
        [69, 10.2, 5, 11.3],
        [78, 17, 8, 10.5],
        [82, 26, 16, 6.9],
      ],
      0.48,
    );
    t.loft(
      "tail",
      [
        [r.seat[0] + 1, r.seat[1] - 3, r.seat[1] - 5, 4.1],
        [r.seat[0] + 7, r.seat[1] - 2, r.seat[1] - 11, 9.7],
        [2, r.seat[3] - 1, 26, 11.9],
        [25, r.seat[5] - 1, 17, 12.5],
        [44, r.seat[7] - 2, 12, 11.7],
        [48, r.seat[7] - 7, 10.7, 7.2],
      ],
      0.71,
    );
    t.loft(
      "su-carbon",
      [
        [3, 27, 22, 5.2],
        [17, 23, 12, 10.5],
        [35, 18, 8, 11.8],
        [48, 14, 7.2, 9.3],
        [54, 10, 8.6, 3.1],
      ],
      0.63,
    );
    for (const s of [-1, 1])
      for (const off of [4.2, 7.2, 9.5])
        t.tube(
          "su-grain",
          [
            [35, 10.12, off * s],
            [54, 9.9, off * s],
            [68, 10.75, off * s],
            [74, 13.8, off * s],
          ],
          0.25,
          16,
        );
  }
  const driveSide = -1;
  t.panel(
    "su-carbon",
    driveSide,
    [
      [-8, 9],
      [2, 14],
      [14, 12],
      [30, 8],
      [35, 4],
      [31, -1],
      [9, -2],
      [-5, 1],
    ],
    9.65,
    3.8,
  );
  for (const [x, y, a, c] of [
    [0, 5, 7.8, 6.0],
    [25, 5.1, 7.1, 4.6],
  ])
    t.orb("dark", [x, y, -10.0], [a, c, 2.1]);
  for (const x of [2, 7, 12, 17, 22])
    t.rod("su-carbon", [x, 5.1, -11.5], [x + 3.9, 7.2, -11.7], 0.21, 0.21, 8);
  if (!under)
    t.loft(
      "tail",
      [
        [2, r.seat[3] - 6, 23, 8],
        [16, r.seat[5] - 3, 19, 11.3],
        [32, r.seat[5] - 3, 11, 11.4],
        [42, r.seat[7] - 4, 10, 10],
        [52, 23, 9, 3.9],
      ],
      0.67,
    );
  const shoulder = under ? 6.2 : maxi ? 13 : 10.0;
  const topY = address || under ? top - 8 : top + 7;
  const apronX = under ? 95 : address ? 106 : maxi ? 103 : 101;
  const apronHeight = under
    ? 47
    : address
      ? 49
      : maxi
        ? 53
        : r.key === "avenis"
          ? 50
          : 51.5;
  t.loft(
    "nose",
    [
      [66, 14, 7, 2.1],
      [71, 37, 9.7, 7.0],
      [74, apronHeight, 13, shoulder * 0.74],
      [79, apronHeight + 2, 16, shoulder * 0.92],
      [85, apronHeight * 0.93, 19.6, shoulder],
      [apronX - 5, apronHeight - 10.5, 25.6, shoulder * 0.78],
      [apronX, apronHeight - 17, 27.7, 1.9],
    ],
    0.82,
  );
  for (const side of [-1, 1]) {
    const cap = [
      [72, 30],
      [75, apronHeight - 1],
      [81, apronHeight + 1],
      [91, apronHeight - 6],
      [apronX - 2, apronHeight - 13],
      [apronX, apronHeight - 17],
      [86, 32],
      [76, 22],
    ];
    const sw = (x, y) =>
      shoulder * (1 - limit((x - 85) / 19, 0, 0.84)) +
      0.8 * Math.sin((y - 23) * 0.1);
    t.panel("nose", side, cap, sw, 0.85);
    stripe(t, cap, sw, side, "su-carbon", -0.59, 93, 1.35, 75, 111);
  }
  for (const s of [-1, 1]) {
    const zf = (x, y) =>
      shoulder - 1.25 + 0.047 * (y - 18) + 0.75 * Math.sin((x - 67) * 0.14);
    t.panel(
      "nose",
      s,
      [
        [67, 8],
        [69, 23],
        [75, topY + 1],
        [82, topY],
        [frontX, topY - 5],
        [frontX + 2, topY - 12],
        [85, 25],
        [79, 16],
        [76, 9],
      ],
      zf,
      0.87,
    );
    t.panel(
      "su-carbon",
      s,
      [
        [71, 14],
        [73, 28],
        [75, topY - 4],
        [78, topY - 7],
        [78, 36],
        [75, 23],
      ],
      (x, y) => zf(x, y) + 0.23,
      0.22,
    );
    const sw = skin(t, r, s);
    stripe(t, r.panel, sw, s, "trim", -0.37, 41.1, 1.06, -24, 53);
    t.orb(
      "su-amber",
      [frontX - 6, topY - 8, (shoulder + 0.8) * s],
      [1.15, 0.86, 0.52],
    );
    if (maxi)
      t.tube(
        "su-carbon",
        [
          [64, 10.1, 11 * s],
          [76, 15, 11.3 * s],
          [82, 27, 12.5 * s],
        ],
        0.54,
      );
  }
}

function touringAccessories(t, r) {
  const isTrail = /adventure|travel/.test(r.body),
    isEnduro = /enduro|motard|dual/.test(r.body);
  if (isTrail || isEnduro || r.body === "tour") {
    for (const s of [-1, 1]) {
      if (isTrail || r.body === "tour") {
        t.tube(
          "su-carbon",
          [
            [64, 53, 12 * s],
            [67, 55, 17 * s],
            [72, 54, 19 * s],
            [76, 53, 17 * s],
          ],
          0.55,
        );
        t.panel(
          "su-carbon",
          s,
          [
            [64, 53],
            [67, 55],
            [73, 55],
            [77, 53],
            [74, 51],
            [68, 52],
          ],
          17.6,
          0.68,
        );
      }
      if (isTrail)
        t.tube(
          "steel",
          [
            [62, 26, 9 * s],
            [69, 22, 13.6 * s],
            [68, 9, 14 * s],
            [58, 1, 11.5 * s],
            [44, -2, 10 * s],
          ],
          0.57,
        );
    }
    if (isTrail)
      t.loft(
        "su-carbon",
        [
          [36, -1, -2, 4],
          [45, -1, -4, 9],
          [59, 0, -4, 10.4],
          [66, 4, -1, 9.7],
          [68, 6, 5, 2],
        ],
        0.55,
      );
  }
  if (r.body === "adventure" || r.body === "travel") {
    const y = r.head[1] - 1,
      long = r.key.includes("1050") ? 6.4 : 4.7;
    t.loft(
      "nose",
      [
        [70, y + 2, y, 4.7],
        [78, y + 3.8, y - 0.6, 10.3],
        [87, y + 1.1, y - 2.8, 9.6],
        [98, y - 3, y - 4.9, 5.9],
        [100 + long, y - 5.3, y - 5.85, 0.56],
      ],
      0.61,
    );
  }
  if (r.body !== "travel") return;
  const createCase = (key, cx, cy, cz, size) => {
    const [length, height, width] = size,
      half = length / 2;
    t.loft(
      key,
      [
        [cx - half, cy + height * 0.39, cy - height * 0.36, width * 0.79],
        [cx - half + 1.2, cy + height * 0.49, cy - height * 0.47, width * 0.98],
        [cx + half - 1.0, cy + height * 0.49, cy - height * 0.47, width],
        [cx + half, cy + height * 0.38, cy - height * 0.35, width * 0.81],
      ],
      0.24,
    );
  };
  for (const s of [-1, 1]) {
    const owner = s < 0 ? "case-left" : "case-right",
      outer = 22.0 * s;
    t.cube(owner, [0.5, 30.4, 16.3 * s], [27.4, 17.0, 10.7], -0.04);
    t.cube("su-carbon", [0.45, 38.6, 16.3 * s], [27.8, 1.15, 11.1], -0.04);
    t.cube("su-carbon", [0.45, 22.1, 16.3 * s], [27.6, 1.2, 10.85], -0.04);
    for (const dx of [-12, 13])
      for (const y of [23.3, 36.9])
        t.cube("su-carbon", [dx, y, outer], [2.9, 2.35, 0.45], -0.04);
    t.cube("su-bright", [0.4, 35.3, outer], [2.4, 1.5, 0.49]);
  }
  createCase("top-case", -9, 49.4, 0, [19.6, 13.0, 12]);
  t.cube("su-carbon", [-9, 55.75, 0], [20.1, 1.09, 23.7]);
  for (const s of [-1, 1])
    t.cube("su-carbon", [-9, 48.3, s * 12], [17.0, 1.0, 0.21]);
}

function decals(b, t, r, m, s, width) {
  const urban = /scooter|maxi|underbone/.test(r.body),
    classic = /classic|utility/.test(r.body);
  const full = /race|hyper/.test(r.body),
    adventure = /adventure|travel|tour/.test(r.body);
  let cx, cy, length, height;
  if (urban) {
    cx = 10;
    cy = 35;
    length = 17;
    height = 2.6;
  } else if (classic) {
    cx = 27;
    cy = 23;
    length = 7;
    height = 1.35;
  } else if (full) {
    cx = 73;
    cy = 32;
    length = 12;
    height = 2.1;
  } else if (adventure) {
    cx = 62;
    cy = 39;
    length = 13;
    height = 2.3;
  } else if (/enduro|motard|dual/.test(r.body)) {
    cx = 61;
    cy = 40;
    length = 14;
    height = 2.1;
  } else {
    cx = 69;
    cy = 33;
    length = 11;
    height = 1.9;
  }
  const id = "su-label-" + sideKey(s);
  if (typeof document === "undefined") return;
  const image = document.createElement("canvas");
  image.width = 512;
  image.height = 80;
  const ctx = image.getContext("2d");
  const luma =
    (r.primary >> 16) * 0.213 +
    ((r.primary >> 8) & 255) * 0.715 +
    (r.primary & 255) * 0.072;
  ctx.fillStyle = luma > 130 ? "#252c32" : "#e3e6e7";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "italic 700 53px Arial";
  const text =
    urban || classic
      ? m.model.replace(/ ABS| NM| FI/g, "").toUpperCase()
      : "SUZUKI";
  ctx.fillText(text, 256, 43, 498);
  const texture = new THREE.CanvasTexture(image);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const mat = b.mat(id, 0xffffff, 0.23, 0.36, {
    map: texture,
    transparent: true,
    alphaTest: 0.3,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  mat.addEventListener("dispose", () => texture.dispose());
  t.grid(
    id,
    (u, v) => {
      const a = cx + (s === 1 ? u - 0.5 : 0.5 - u) * length,
        y = cy + (v - 0.5) * height;
      return [a, y, (width(a, y) + 0.83) * s];
    },
    10,
    3,
  );
}
function sideDetails(t, r) {
  const faired = /race|hyper|tour/.test(r.body),
    classic = /classic|utility/.test(r.body);
  for (const s of [-1, 1]) {
    if (classic) {
      t.tube(
        "chrome",
        [
          [r.seat[0] + 1, r.seat[1] - 2, 5 * s],
          [r.seat[0] + 3, r.seat[1] + 1, 8.5 * s],
          [r.seat[2], r.seat[3] - 1, 9.4 * s],
        ],
        0.47,
      );
      t.tube(
        "steel",
        [
          [5, 3, 7.7 * s],
          [13, 25, 8.6 * s],
        ],
        1.23,
      );
      for (let i = 0; i < 8; i++) {
        const f = i / 8;
        t.rod(
          "su-bright",
          [5 + 8 * f, 3 + 22 * f, 7.7 * s],
          [5.4 + 8 * f, 3.82 + 22 * f, 7.7 * s],
          1.82,
          1.82,
          12,
        );
      }
    }
    if (!/scooter|maxi|underbone/.test(r.body)) {
      const height = faired ? 7 : 4;
      t.rod(
        "su-bright",
        [26, height + 8, 9 * s],
        [19, height + 1, 11.8 * s],
        0.56,
        0.67,
        12,
      );
      t.rod(
        "su-bright",
        [26, height + 8, 9 * s],
        [33, height - 2, 11 * s],
        0.59,
        0.74,
        12,
      );
      t.rod(
        "rubber",
        [32, height - 2, 10 * s],
        [32, height - 2, 14.4 * s],
        0.72,
        0.58,
        14,
      );
    }
    if (!classic)
      t.orb(
        "su-amber",
        [r.head[0] - 8, r.head[1] - 1, (r.head[2] + 1.2) * s],
        [1.1, 0.48, 0.68],
      );
    if (r.body === "retro" || r.body === "cafe") {
      // Bar-end mirror arms identify Suzuki's neo-retro roadsters.
      t.tube(
        "su-carbon",
        [
          [72, 52, 14 * s],
          [72, 52, 19.1 * s],
          [72.5, 55, 20 * s],
        ],
        0.45,
      );
      t.orb("black", [73, 56, 20 * s], [0.68, 2.4, 2.5]);
      t.orb("mirror", [72.46, 56, 20 * s], [0.15, 2.05, 2.13]);
    }
  }
}

export function buildSuzukiBody(b, p, w, steer, m) {
  const r = suzukiReferences.get(p.suzukiId);
  if (!r) return false;
  const t = bodyTools(b, p, w);
  materials(b, r);
  if (r.body === "travel" && !b.parts.some((v) => v.id === "top-case"))
    b.part("top-case", "Baúl superior", 0x353c40, 0.51, 0.39);
  if (r.body === "travel")
    for (const v of b.parts)
      if (/^case-/.test(v.id)) v.material.color.setHex(0x40484b);
  bodyCore(t, r);
  seatAndTail(t, r);
  if (r.tank) tank(t, r);
  if (!r.tank) scooter(t, r);
  for (const s of [-1, 1]) {
    const width = r.tank
      ? skin(t, r, s)
      : (x, y) =>
          11.5 -
          0.0024 * (x - 51) ** 2 * 0.21 +
          1.06 * Math.cos((y - 28) * 0.102) +
          1.25 * Math.sin((x - 21) * 0.042);
    decals(b, t, r, m, s, width);
  }
  lamps(t, r);
  mudguard(t, r, w);
  exhaust(t, r);
  touringAccessories(t, r);
  sideDetails(t, r);
  return true;
}

export function finishSuzukiBody(b, p) {
  if (!p.suzukiId) return;
  b.root.traverse((mesh) => {
    if (mesh.name?.startsWith("su-label-"))
      mesh.userData.paintId = mesh.name.slice("su-label-".length);
  });
}
