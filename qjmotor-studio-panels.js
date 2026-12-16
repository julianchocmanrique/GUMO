import * as T from "./vendor/three.module.js";
import { side, flank } from "./qjmotor-studio-chassis.js";

const curve = (points) =>
  new T.CatmullRomCurve3(
    points.map((p) => new T.Vector3(...p)),
    false,
    "centripetal",
  );
export function ribbons(d, key, rows, s, owner = key, n = 26) {
  const rails = rows.map(curve);
  const longitudinal = Array.from(
    { length: n + 1 },
    (_, i) =>
      new T.CatmullRomCurve3(
        rails.map((l) => l.getPoint(i / n)),
        false,
        "centripetal",
      ),
  );
  d.grid(
    key,
    n,
    12,
    (u, v) => side(longitudinal[Math.round(u * n)].getPoint(v).toArray(), s),
    owner,
  );
}

// The perimeter and apex of each cheek are traced in the model's side view.
// Depth falls smoothly from the crown to the front and rear attachment points.
export function fairing(d, spec) {
  const { outline, owner, depth, tip = 9, cy, cx, holes = [], finish } = spec;
  const spanX = Math.max(...outline.map((p) => Math.abs(p[0] - cx))),
    spanY = Math.max(...outline.map((p) => Math.abs(p[1] - cy)));
  const z = (x, y) =>
    depth -
    tip * (0.78 * ((x - cx) / spanX) ** 2 + 0.43 * ((y - cy) / spanY) ** 2) +
    ((y - cy) / spanY) * (spec.slope ?? 0);
  for (const s of [-1, 1]) {
    const paint = owner === "panels" ? flank(s) : owner;
    for (const [color, points, offset] of [
      [finish ?? paint, outline, 0],
      ...(spec.graphics ?? []),
    ]) {
      d.skin(color, points, s, z, {
        n: color === (finish ?? paint) ? 7 : 5,
        owner: paint,
        holes: color === (finish ?? paint) ? holes : [],
        thickness: color === (finish ?? paint) ? (spec.thickness ?? 3.6) : 0,
        offset: offset ?? 1.3,
      });
    }
    for (const [x, y, r] of spec.bolts ?? [])
      d.disc("iron", x, y, s * (z(x, y) + 0.5), r, 1.0, 10);
  }
  return z;
}
export function textDecal(
  ctx,
  label,
  key,
  pos,
  width,
  height,
  s,
  owner,
  angle = 0,
) {
  const { b, scale, world } = ctx;
  if (!b.mats[key]) b.decal(key, label, "italic bold 108px Arial", "#d6d7d8");
  const mesh = b.add(
    key,
    new T.PlaneGeometry(width * scale, height * scale),
    owner,
  );
  mesh.position.copy(world(side(pos, s)));
  mesh.rotation.order = "YXZ";
  mesh.rotation.y = s > 0 ? 0 : Math.PI;
  mesh.rotation.z = angle * s;
}
export function fender(d, key, stations, pieces = []) {
  const rails = curve(stations.map(([x, y, w]) => [x, y, w]));
  d.grid(key, 36, 16, (u, v) => {
    const p = rails.getPoint(u),
      t = 2 * v - 1;
    return [p.x, p.y + 3.2 * t * t, p.z * t];
  });
  for (const s of [-1, 1]) {
    d.grid(key, 36, 2, (u, v) => {
      const p = rails.getPoint(u);
      return [p.x, p.y + 3.1 + v * 1.25, s * (p.z - 0.5 * v)];
    });
    for (const [outline, w] of pieces)
      d.skin(key, outline, s, () => w, { n: 3, thickness: 1.25 });
  }
}
export function exhaust(d, dimensions) {
  return d.mechanic("exhaust", () => exhaustParts(d, dimensions));
}

function exhaustParts(
  d,
  { from, to, width, shield, tip = 1.5, pipe, high = false },
) {
  const [ax, ay, az] = from,
    [xx, yy, zz] = to;
  const delta = Math.hypot(xx - ax, yy - ay),
    nx = -(yy - ay) / delta,
    ny = (xx - ax) / delta;
  const sections = [
    [0, 0.57],
    [0.08, 0.89],
    [0.17, 1],
    [0.82, 1.02],
    [0.96, 0.94],
    [1, 0.85],
  ];
  const at = (t, h, z) => [
    ax + (xx - ax) * t + nx * h,
    ay + (yy - ay) * t + ny * h,
    az + (zz - az) * t + z,
  ];
  const p = (t, a, w) => {
    const n = Math.cos(a),
      v = Math.sin(a);
    return at(
      t,
      Math.sign(n) * Math.abs(n) ** 0.78 * w,
      Math.sign(v) * Math.abs(v) ** 0.78 * w * 0.82,
    );
  };
  for (let i = 0; i + 1 < sections.length; i++)
    d.grid(
      shield ? "plastic" : "muffler",
      5,
      28,
      (u, v) =>
        p(
          sections[i][0] * (1 - u) + sections[i + 1][0] * u,
          v * 2 * Math.PI,
          (sections[i][1] * (1 - u) + sections[i + 1][1] * u) * width,
        ),
      "muffler",
    );
  d.grid(
    "steel",
    2,
    30,
    (u, v) => p(0.99 + u * 0.015, v * 2 * Math.PI, width * (0.86 - 0.51 * u)),
    "muffler",
  );
  d.grid(
    "black",
    2,
    30,
    (u, v) => p(1.003 - u * 0.018, v * 2 * Math.PI, width * (0.36 - 0.31 * u)),
    "muffler",
  );
  if (shield) {
    const c = curve(shield.map(([t, h, w]) => [t, h, w]));
    d.grid("muffler", 31, 12, (u, v) => {
      const q = c.getPoint(u),
        th = 2 * v - 1;
      return at(q.x, q.y + q.z * th, width * (0.87 - 0.11 * th * th));
    });
  }
  if (pipe) d.tube(high ? "iron" : "pipe", pipe, tip + 1.0, 25);
}
export function controls(d, opt) {
  return d.mechanic("controls", () => controlParts(d, opt));
}

function controlParts(d, opt) {
  const {
    base: [x, y],
    ends = [-12, -8, 65],
    mirrors = true,
    compact = false,
    guards = false,
  } = opt;
  for (const s of [-1, 1]) {
    const [dx, dy, estimate] = ends;
    const outer = Number.isFinite(d.halfWidth) ? d.halfWidth : estimate + 6;
    const headW = opt.compact ? 10.4 : 13.4;
    const w = !mirrors
      ? outer - 2.8
      : opt.single
        ? (2 * outer - headW - 2.8) / 1.98
        : (outer - headW) / 0.98;
    const pt = (xx, yy, z) => [x + xx, y + yy, z * s];
    d.tube(
      "iron",
      [
        pt(0, 2, 0),
        pt(-2, -2, 14),
        pt(dx * 0.57, dy - 2, w * 0.46),
        pt(dx, dy, w * 0.82),
      ],
      1.7,
      17,
    );
    d.rod(
      "rubber",
      pt(dx + 1, dy, w * 0.73),
      pt(dx - 4, dy + 1, w),
      3.15,
      3.05,
      14,
    );
    d.oval("plastic", pt(dx + 1, dy, w * 0.69), [4.0, 4.3, 4.2]);
    d.rod(
      "steel",
      pt(dx + 1, dy - 1, w * 0.66),
      pt(dx + 1, dy - 2, w * 0.98),
      0.85,
      1.0,
      10,
    );
    d.rod(
      "plastic",
      pt(dx - 4, dy + 1, w),
      pt(dx - 4.5, dy + 1, w + 2.8),
      3.15,
      3,
      12,
    );
    if (guards) {
      ribbons(
        d,
        "graphic",
        [
          [
            pt(dx + 8, dy - 3, w * 0.62),
            pt(dx + 9, dy - 5, w * 0.79),
            pt(dx + 5, dy - 4, w * 0.98),
            pt(dx - 1, dy - 3, w + 3),
          ].map((p) => side(p, s)),
          [
            pt(dx + 8, dy + 2, w * 0.62),
            pt(dx + 9, dy + 4, w * 0.8),
            pt(dx + 5, dy + 3, w * 0.99),
            pt(dx - 1, dy + 1, w + 3),
          ].map((p) => side(p, s)),
        ],
        s,
        "nose",
        12,
      );
    }
    if (mirrors && (!opt.single || s === opt.single)) {
      const h = compact ? 17 : (opt.mirrorH ?? 34),
        mx = opt.mirrorX ?? -6;
      d.tube(
        "black",
        [
          pt(dx + 1, dy - 2, w * 0.64),
          pt(dx + mx + 3, dy - h * 0.37, w * 0.74),
          pt(dx + mx, dy - h * 0.77, w * 0.86),
          pt(dx + mx - 3, dy - h, w * 0.95),
        ],
        1.15,
        14,
      );
      const head = pt(dx + mx - 6, dy - h - 3, w * 0.98);
      d.oval("plastic", head, [4, 7.2, headW], [0, 0, 0.38]);
      d.oval(
        "mirror",
        [head[0] - 2.7, head[1] - 0.4, head[2]],
        [2.1, 5.8, headW - 1.15],
        [0, 0, 0.36],
      );
    }
  }
  if (!opt.noGauge) {
    d.loft(
      "black",
      [
        [x - 6, y - 4, y + 4, 7],
        [x - 2, y - 9, y + 3, 16],
        [x + 6, y - 10, y + 1, 16],
        [x + 12, y - 5, y + 1, 8],
      ],
      0.56,
    );
    d.oval("smoke", [x + 3, y - 8, 0], [5, 1.7, 13], [0, 0, -0.17]);
  }
}
export function headlight(d, opt) {
  const { x, y, width: w, height: h, rake, form = "sport", eyes = 2 } = opt;
  const surf = (z, v, push = 0) => [
    x - rake * v - 6 * Math.pow(Math.abs(z) / w, 1.6) + push,
    y - v * h,
    z,
  ];
  const shapes = {
    dirt: [
      [0, 0],
      [0.64, 0.05],
      [0.95, 0.32],
      [0.8, 0.86],
      [0.37, 1],
      [0, 0.91],
    ],
    sport: [
      [0, 0.05],
      [0.6, 0],
      [1, 0.16],
      [0.83, 0.6],
      [0.37, 0.94],
      [0, 1],
    ],
    tower: [
      [0, 0],
      [0.85, 0.08],
      [0.99, 0.48],
      [0.72, 1],
      [0, 0.95],
    ],
    naked: [
      [0, 0],
      [0.71, 0.05],
      [1, 0.5],
      [0.74, 0.88],
      [0, 1],
    ],
    scooter: [
      [0, 0],
      [0.7, 0.04],
      [1, 0.48],
      [0.8, 1],
      [0, 0.92],
    ],
  };
  const lens = {
    dirt: [
      [0.05, 0.17],
      [0.55, 0.22],
      [0.74, 0.55],
      [0.58, 0.77],
      [0.13, 0.62],
    ],
    sport: [
      [0.055, 0.28],
      [0.45, 0.31],
      [0.88, 0.55],
      [0.76, 0.3],
      [0.39, 0.18],
    ],
    tower: [
      [0.09, 0.21],
      [0.54, 0.24],
      [0.76, 0.44],
      [0.69, 0.73],
      [0.25, 0.7],
      [0.09, 0.5],
    ],
    naked: [
      [0.05, 0.21],
      [0.53, 0.31],
      [0.88, 0.69],
      [0.64, 0.56],
      [0.23, 0.42],
    ],
    scooter: [
      [0.06, 0.24],
      [0.59, 0.39],
      [0.83, 0.67],
      [0.66, 0.28],
      [0.35, 0.19],
    ],
  };
  for (const s of [-1, 1]) {
    const outline = shapes[form],
      border = outline.map(([z, v]) => surf(z * w * s, v));
    const centre = surf(0.38 * w * s, 0.51, -0.8);
    for (let j = 0; j < border.length; j++) {
      const a = border[j],
        c = border[(j + 1) % border.length];
      d.grid("nose", 4, 4, (u, v) =>
        a.map((p, i) => (p * (1 - u) + c[i] * u) * (1 - v) + centre[i] * v),
      );
      d.grid(
        "plastic",
        5,
        3,
        (u, v) =>
          a.map(
            (p, i) =>
              p * (1 - u) + c[i] * u - (i === 0 ? (opt.depth ?? 11) * v : 0),
          ),
        "nose",
      );
    }
    const optical = lens[form].map(([z, v]) => surf(z * w * s, v, 1.05)),
      lc = surf(w * 0.44 * s, form === "dirt" ? 0.44 : 0.39, 1.35);
    for (let j = 0; j < optical.length; j++) {
      const a = optical[j],
        c = optical[(j + 1) % optical.length];
      d.grid(
        j % 3 ? "lens" : "steel",
        6,
        3,
        (u, v) =>
          a.map((p, i) => (p * (1 - u) + c[i] * u) * (1 - v) + lc[i] * v),
        "nose",
      );
    }
    if (eyes > 0) {
      const [ex, ey, ez] = surf(
        w * 0.43 * s,
        form === "tower" ? 0.46 : form === "dirt" ? 0.4 : 0.33,
        1.6,
      );
      d.oval(
        "smoke",
        [ex, ey, ez],
        [1.8, h * 0.065, w * 0.105],
        undefined,
        "nose",
      );
      d.oval(
        "led",
        [ex + 1.15, ey - 0.35, ez],
        [0.75, h * 0.035, w * 0.068],
        undefined,
        "nose",
      );
    }
    if (form !== "dirt") {
      const line = (
        form === "tower"
          ? [
              [0.17, 0.68],
              [0.46, 0.7],
              [0.7, 0.63],
            ]
          : [
              [0.14, 0.31],
              [0.45, 0.38],
              [0.78, 0.53],
            ]
      ).map(([z, v]) => surf(z * w * s, v, 1.9));
      d.tube("led", line, 0.8, 11, "nose");
    }
  }
}
export function screen(d, stations, owner = "nose") {
  const c = curve(stations);
  d.grid(
    "screen",
    21,
    14,
    (u, v) => {
      const p = c.getPoint(v),
        t = 2 * u - 1;
      return [p.x - 5 * t * t, p.y + 2.8 * t * t, p.z * t];
    },
    owner,
  );
  for (const s of [-1, 1])
    d.tube(
      "plastic",
      stations.map(([x, y, w]) => [x - 5, y + 2.8, s * w]),
      0.5,
      19,
      owner,
    );
}
export function plate(d, stations) {
  d.loft("black", stations, 0.54);
  const [x, y, , w] = stations[0];
  d.grid("black", 3, 2, (u, v) => [
    x + 1.2 - 10 * v,
    y + 2 + 25 * v,
    (u - 0.5) * 32,
  ]);
  for (const s of [-1, 1]) {
    d.rod(
      "black",
      [x + 3, y + 4, w * s],
      [x + 2, y + 5, (w + 11) * s],
      1.2,
      1.2,
      10,
    );
    d.oval("smoke", [x + 1, y + 5, (w + 14) * s], [3.5, 2, 4.75]);
  }
}
