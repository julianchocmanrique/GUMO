import * as T from "./vendor/three.module.js";

const both = { side: T.DoubleSide };
const lerp = T.MathUtils.lerp;
const V = (a) => new T.Vector3(...a);
const signed = (point, side) => [point[0], point[1], point[2] * side];
const path = (points) =>
  new T.CatmullRomCurve3(points.map(V), false, "centripetal");
const PI = Math.PI;
export const panelId = (side) => (side > 0 ? "right-panel" : "left-panel");

export function prepare(b, p) {
  for (const [key, color, metal, rough] of [
    ["carbon", 0x22262a, 0.24, 0.43],
    ["inlet", 0x101316, 0.13, 0.71],
    ["satin", 0x343a41, 0.57, 0.39],
    ["reflector", 0x717e88, 0.88, 0.24],
    ["lens", 0x303c49, 0.49, 0.15],
    ["diode", 0xd5e8ed, 0.32, 0.21],
    ["pin", 0x9ba7af, 0.83, 0.28],
    ["ivory", 0xe4e6e1, 0.32, 0.31],
    ["accent", p.trim, 0.39, 0.31],
    ["flank", p.flank ?? p.primary, 0.47, 0.32],
    ["titanium", 0x99968a, 0.75, 0.35],
    ["honeycomb", 0x383b3c, 0.38, 0.49],
    ["reflective-amber", 0xd27828, 0.38, 0.22],
    ["marking", p.marking ?? 0xe4e6e7, 0.28, 0.39],
  ])
    b.mat("intl-" + key, color, metal, rough, both);
  b.mat("intl-screen", 0xa4bdcd, 0.08, 0.14, {
    ...both,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
  });
  b.mat("intl-clear", 0x8296a4, 0.42, 0.13, {
    ...both,
    transparent: true,
    opacity: 0.13,
    depthWrite: false,
  });
}
export function grid(b, key, nu, nv, point, reverse = false) {
  const pos = [],
    index = [];
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) pos.push(...point(i / nu, j / nv));
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i,
        c = a + nu + 1;
      if (reverse) index.push(a, c, a + 1, a + 1, c, c + 1);
      else index.push(a, a + 1, c, a + 1, c + 1, c);
    }
  return b.surface(key, pos, index);
}
// Longitudinal lofts use spline-interpolated section heights and a slightly pinched lower half.
export function loft(b, key, sections, exponent = 0.74) {
  const middle = path(
    sections.map(([x, low, high]) => [x, (low + high) / 2, (high - low) / 2]),
  );
  const width = path(sections.map(([x, , , w]) => [x, w, 0]));
  const steps = (sections.length - 1) * 6;
  grid(b, key, 36, steps, (u, v) => {
    const q = middle.getPoint(v),
      w = width.getPoint(v).y,
      a = u * 2 * PI,
      c = Math.cos(a),
      s = Math.sin(a);
    return [
      q.x,
      q.y + q.z * Math.sign(c) * Math.pow(Math.abs(c), exponent),
      w * (0.92 + 0.08 * c) * Math.sign(s) * Math.pow(Math.abs(s), exponent),
    ];
  });
  for (const [i, back] of [
    [0, true],
    [sections.length - 1, false],
  ]) {
    const [x, lo, hi, w] = sections[i];
    grid(
      b,
      key,
      36,
      1,
      (u, v) => {
        const a = u * 2 * PI,
          c = Math.cos(a),
          s = Math.sin(a);
        return [
          x,
          (lo + hi) / 2 +
            ((v * (hi - lo)) / 2) * Math.sign(c) * Math.abs(c) ** exponent,
          v * w * (0.92 + 0.08 * c) * Math.sign(s) * Math.abs(s) ** exponent,
        ];
      },
      back,
    );
  }
}
// A spline surface and its tucked return skin give the fairing a lip and a genuinely closed section.
export function skin(
  b,
  key,
  rows,
  side,
  { depth = 0.018, back = "intl-inlet", steps = 22 } = {},
) {
  const curves = rows.map(path),
    n = 10;
  const point = (u, v) => {
    const strip = new T.CatmullRomCurve3(
      curves.map((row) => row.getPoint(u)),
      false,
      "centripetal",
    );
    return signed(strip.getPoint(v).toArray(), side);
  };
  grid(b, key, steps, n, point, side < 0);
  if (depth > 0) {
    const inner = (u, v) => {
      const q = point(u, v);
      q[2] -= side * depth;
      return q;
    };
    grid(b, back, steps, 3, inner, side > 0);
    for (const t of [0, 1]) {
      grid(b, key, steps, 1, (u, v) => {
        const q = point(u, t);
        q[2] -= side * v * depth;
        return q;
      });
      grid(b, key, n, 1, (u, v) => {
        const q = point(t, u);
        q[2] -= side * v * depth;
        return q;
      });
    }
  }
  return point;
}
export function stripe(b, key, side, coords, width = 0.014) {
  const c = path(coords);
  grid(b, key, 24, 1, (u, v) => {
    const a = c.getPoint(u),
      der = c.getTangent(u),
      len = Math.hypot(der.x, der.y) || 1;
    return [
      a.x - (der.y / len) * width * (v - 0.5),
      a.y + (der.x / len) * width * (v - 0.5),
      side * a.z,
    ];
  });
}
function rounded(points, amount) {
  const out = new T.Shape(),
    last = points[points.length - 1],
    first = points[0];
  out.moveTo(lerp(first[0], last[0], amount), lerp(first[1], last[1], amount));
  for (let i = 0; i < points.length; i++) {
    const cur = points[i],
      n = points[(i + 1) % points.length];
    out.quadraticCurveTo(
      ...cur,
      lerp(cur[0], n[0], amount),
      lerp(cur[1], n[1], amount),
    );
    out.lineTo(lerp(n[0], cur[0], amount), lerp(n[1], cur[1], amount));
  }
  out.closePath();
  return out;
}
// Coordinates are [transverse, height] on the compound-curved front fascia.
function facePatch(b, key, edge, to3, holes = [], inset = 0) {
  const s = rounded(edge, 0.18);
  for (const h of holes) s.holes.push(rounded(h, 0.19));
  const g = new T.ShapeGeometry(s, 4),
    points = g.attributes.position,
    array = [],
    faces = [],
    indices = new Map(),
    steps = 4;
  function idx(a, c) {
    const id = a.toFixed(5) + "/" + c.toFixed(5);
    if (indices.has(id)) return indices.get(id);
    const i = array.length / 3,
      q = to3(a, c, inset);
    array.push(...q);
    indices.set(id, i);
    return i;
  }
  for (let t = 0; t < g.index.count; t += 3) {
    const ids = [g.index.getX(t), g.index.getX(t + 1), g.index.getX(t + 2)],
      a = ids.map((i) => [points.getX(i), points.getY(i)]),
      rows = [];
    for (let j = 0; j <= steps; j++) {
      rows[j] = [];
      for (let k = 0; k <= steps - j; k++) {
        const u = j / steps,
          v = k / steps;
        rows[j][k] = idx(
          a[0][0] * (1 - u - v) + a[1][0] * u + a[2][0] * v,
          a[0][1] * (1 - u - v) + a[1][1] * u + a[2][1] * v,
        );
      }
    }
    for (let j = 0; j < steps; j++)
      for (let k = 0; k < steps - j; k++) {
        faces.push(rows[j][k], rows[j + 1][k], rows[j][k + 1]);
        if (k < steps - j - 1)
          faces.push(rows[j][k + 1], rows[j + 1][k], rows[j + 1][k + 1]);
      }
  }
  g.dispose();
  b.surface(key, array, faces);
}
const mirrorContour = (outline, side) => outline.map(([z, y]) => [z * side, y]);
export function fascia(b, config) {
  const {
    x,
    y,
    w,
    h,
    rake = 0.38,
    wrap = 0.26,
    outline,
    eyes = [],
    projectors = 1,
    drl = null,
    key = "nose",
    depth = 0.065,
  } = config;
  const xyz = (u, v, offset = 0) => [
    x - rake * h * v - wrap * Math.abs(u) ** 1.6 - 0.036 * v * v + offset,
    y + h * v,
    w * u,
  ];
  const holes = eyes.length
    ? [mirrorContour(eyes, 1), mirrorContour(eyes, -1)]
    : [];
  facePatch(b, key, outline, xyz, holes);
  function edgeWall(edge, dist, material) {
    const pts = rounded(edge, 0.18).getPoints(4);
    grid(b, material, pts.length - 1, 1, (u, v) => {
      const q = pts[Math.round(u * (pts.length - 1))];
      return xyz(q.x, q.y, -v * dist);
    });
  }
  edgeWall(outline, depth, "intl-carbon");
  for (const eye of holes) {
    edgeWall(eye, 0.035, "intl-inlet");
    facePatch(b, "intl-lens", eye, xyz, [], -0.028);
    const side = Math.sign(eye[0][0]),
      abs = eye.map(([z, v]) => [Math.abs(z), v]),
      avg = abs.reduce(
        (s, v) => [s[0] + v[0] / abs.length, s[1] + v[1] / abs.length],
        [0, 0],
      );
    const ylo = Math.min(...abs.map((a) => a[1])),
      yhi = Math.max(...abs.map((a) => a[1])),
      zl = Math.min(...abs.map((a) => a[0])),
      zh = Math.max(...abs.map((a) => a[0]));
    for (let j = 0; j < projectors; j++) {
      const frac = projectors === 1 ? 0.5 : j === 0 ? 0.36 : 0.7,
        z = lerp(zl, zh, frac),
        q = xyz(side * z, avg[1] + (frac - 0.5) * 0.23, -0.016),
        radius = Math.min(
          (yhi - ylo) * h * 0.34,
          (zh - zl) * w * (projectors === 1 ? 0.34 : 0.21),
        );
      b.ball("intl-reflector", q, [radius * 0.43, radius, radius * 1.22]);
      b.ball(
        "intl-lens",
        [q[0] + radius * 0.27, q[1], q[2]],
        [radius * 0.32, radius * 0.78, radius * 0.86],
      );
      b.ball(
        "intl-diode",
        [
          q[0] + radius * 0.49,
          q[1] + radius * 0.13,
          q[2] - side * radius * 0.15,
        ],
        [radius * 0.12, radius * 0.25, radius * 0.34],
      );
    }
    facePatch(b, "intl-clear", eye, xyz, [], 0.002);
    if (drl)
      b.tube(
        "intl-diode",
        drl.map(([z, y]) => xyz(side * z, y, 0.008)),
        config.drlWidth ?? 0.009,
        14,
      );
  }
  return xyz;
}
export function shield(
  b,
  baseX,
  baseY,
  height,
  width,
  rake,
  { tint = "intl-screen", top = 0.79 } = {},
) {
  const at = (u, v) => {
    const s = u * 2 - 1,
      k = Math.abs(s);
    return [
      baseX - rake * v - 0.081 * s * s + 0.019 * Math.sin(v * PI),
      baseY + height * v - 0.041 * k ** 2 - 0.057 * v * k ** 3,
      s * width * lerp(1, top, v),
    ];
  };
  grid(b, tint, 20, 12, at);
  b.tube(
    "intl-satin",
    Array.from({ length: 20 }, (_, i) => at(i / 19, 0)),
    0.007,
    20,
  );
  for (const side of [-1, 1])
    for (const v of [0.12, 0.43]) {
      const q = at(side > 0 ? 0.925 : 0.075, v);
      b.ball("intl-pin", q, [0.01, 0.01, 0.011]);
    }
}
export function badge(
  b,
  key,
  word,
  center,
  size,
  side,
  { color = "#e9eae4", italic = true, angle = 0, weight = 700 } = {},
) {
  if (typeof document === "undefined" || typeof b.add !== "function") return;
  const can = document.createElement("canvas");
  can.width = 512;
  can.height = 128;
  const ctx = can.getContext("2d");
  if (!ctx) return;
  ctx.fillStyle = color;
  ctx.font = (italic ? "italic " : "") + weight + " 94px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(word, 256, 69, 480);
  const tex = new T.CanvasTexture(can);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  const label = "mark:" + key + ":" + word + ":" + side;
  const mat = b.mat(label, 0xffffff, 0.13, 0.39, {
    map: tex,
    transparent: true,
    alphaTest: 0.19,
    depthWrite: false,
    side: T.FrontSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });
  mat.addEventListener("dispose", () => tex.dispose());
  const geom = new T.PlaneGeometry(...size),
    mesh = b.add(label, geom, signed(center, side));
  mesh.rotation.order = "ZYX";
  mesh.rotation.y = side > 0 ? 0 : PI;
  mesh.rotation.z = angle * side;
}
export function frontLabel(b, key, origin, rad) {
  const [x, y, z] = origin;
  b.rod(key, [x - 0.04, y, z], [x + 0.005, y, z], rad, rad, 36);
  b.rod(
    "intl-reflector",
    [x + 0.006, y, z],
    [x + 0.013, y, z],
    rad * 0.87,
    rad * 0.87,
    36,
  );
  b.ball("intl-lens", [x + 0.011, y, z], [0.022, rad * 0.77, rad * 0.77]);
}
export function rack(b, x, y, w, length = 0.38) {
  for (const side of [-1, 1])
    b.tube(
      "intl-satin",
      [
        [x + length, y - 0.08, side * w * 0.68],
        [x + length * 0.8, y, side * w],
        [x, y, side * w],
        [x - 0.045, y, side * w * 0.62],
      ],
      0.017,
    );
  for (const dx of [0, 0.1, 0.2])
    b.rod("intl-satin", [x + dx, y, -w], [x + dx, y, w], 0.012);
}
export function plateAndSignals(b, backX, backY, wide = 0.27) {
  const mount = [backX - 0.16, backY - 0.27, 0];
  b.tube(
    "intl-inlet",
    [[backX + 0.13, backY - 0.025, 0], [backX - 0.03, backY - 0.12, 0], mount],
    0.029,
    9,
  );
  b.box("intl-satin", mount, [0.028, 0.154, 0.255], -0.29);
  for (const side of [-1, 1]) {
    b.rod(
      "intl-carbon",
      [backX - 0.07, backY - 0.14, side * 0.033],
      [backX - 0.07, backY - 0.14, side * (wide - 0.03)],
      0.011,
    );
    b.ball(
      "intl-carbon",
      [backX - 0.07, backY - 0.14, side * wide],
      [0.04, 0.024, 0.044],
    );
    b.ball(
      "intl-reflective-amber",
      [backX - 0.096, backY - 0.14, side * wide],
      [0.017, 0.015, 0.035],
    );
  }
}
export function pegDetails(b, side, x, y, z) {
  for (let i = 0; i < 5; i++)
    b.rod(
      "intl-carbon",
      [x, y, side * (z + i * 0.014)],
      [x, y, side * (z + i * 0.014 + 0.006)],
      0.024,
      0.024,
      12,
    );
}
