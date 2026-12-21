import { componentTools } from "./mechanical-tags.js";
import * as T from "./vendor/three.module.js";
import {
  coolingFan,
  coolingMaterials,
  radiatorCore,
} from "./studio-cooling.js";
const tau = 2 * Math.PI;
function revolved(points, sections = 104) {
  const g = new T.LatheGeometry(
    points.map(([z, r]) => new T.Vector2(r, z)),
    sections,
  );
  g.rotateX(Math.PI / 2);
  return g;
}
function tireMaterial(b, radius, width, front) {
  const key = front ? "hcFrontTire" : "hcRearTire";
  const m = b.material(key, 0x292b2d, 0.025, 0.74);
  if (typeof document === "undefined") return key;
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 256;
  const ctx = c.getContext("2d");
  if (!ctx) return key;
  ctx.fillStyle = "#b0b0b0";
  ctx.fillRect(0, 0, 1024, 256);
  // Cross section occupies the texture height from bead to bead, with crown at .5.
  for (let i = -1; i <= 24; i++)
    for (const side of [-1, 1]) {
      const x = i * 45 + (side > 0 ? 20 : 0);
      for (const [shift, length, start] of [
        [0, 44, 0.46],
        [16, 24, 0.38],
      ]) {
        ctx.beginPath();
        ctx.moveTo(x + shift, 128 + side * 5);
        ctx.bezierCurveTo(
          x + shift + 5,
          128 + side * 17,
          x + shift + 20,
          128 + side * 32,
          x + shift + length,
          128 + side * 54,
        );
        ctx.strokeStyle = "#585858";
        ctx.lineWidth = 3.2;
        ctx.lineCap = "round";
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x + shift + 3, 128 + side * (6 + start));
        ctx.bezierCurveTo(
          x + shift + 10,
          128 + side * 21,
          x + shift + 24,
          128 + side * 36,
          x + shift + length + 1.2,
          128 + side * 52,
        );
        ctx.strokeStyle = "#c2c2c2";
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
  const bump = new T.CanvasTexture(c);
  bump.wrapS = T.RepeatWrapping;
  bump.anisotropy = 6;
  m.bumpMap = bump;
  m.bumpScale = 0.0013;
  return key;
}
function wheel(b, d, project, scale, front, radius) {
  const x = front ? 699 : 244,
    y = front ? 462 : 458,
    center = project([x, y, 0]),
    width = front ? 0.12 : 0.16,
    bead = 0.2159;
  const rim = front ? "front-rim" : "rear-rim",
    key = tireMaterial(b, radius, width, front),
    half = width * 0.5;
  const wheelSurface = (k, g, offset = 0, owner = k) => {
    const obj = b.add(k, g, owner);
    obj.position.copy(center);
    obj.position.z += offset;
    return obj;
  };
  const side = [
    [0.755, 0],
    [0.9, 0.15],
    [0.987, 0.35],
    [1, 0.48],
    [0.97, 0.62],
    [0.86, 0.75],
    [0.68, 0.86],
    [0.48, 0.938],
    [0.23, 0.986],
    [0, 1],
  ];
  const profile = [
    ...side.map(([z, a]) => [-half * z, bead + (radius - bead) * a]),
    ...side
      .slice(0, -1)
      .reverse()
      .map(([z, a]) => [half * z, bead + (radius - bead) * a]),
  ];
  const ringCurve = new T.SplineCurve(profile.map((p) => new T.Vector2(...p)));
  const tireId = front ? "front-tire" : "rear-tire";
  b.mechanic(tireId, () =>
    wheelSurface(
      key,
      revolved(
        ringCurve.getPoints(42).map((p) => p.toArray()),
        104,
      ),
    ),
  );
  // Curved tread grooves continue around the whole tyre, independently of
  // texture support. They follow the crown and stop short of the sidewalls.
  const treadProfile = [
    [0, 1],
    [0.23, 0.986],
    [0.48, 0.938],
    [0.68, 0.86],
    [0.86, 0.75],
    [0.97, 0.62],
  ];
  function surfaceRadius(z) {
    const f = Math.abs(z) / half;
    let j = 1;
    while (j < treadProfile.length - 1 && treadProfile[j][0] < f) j++;
    const [f0, v0] = treadProfile[j - 1],
      [f1, v1] = treadProfile[j];
    return (
      bead +
      (radius - bead) * (v0 + (v1 - v0) * Math.min(1, (f - f0) / (f1 - f0)))
    );
  }
  const pos = [],
    idx = [],
    uv = [];
  const grooves = front ? 24 : 22;
  for (let i = 0; i < grooves; i++)
    for (const sign of [-1, 1])
      for (const short of [false, true]) {
        const start = pos.length / 3;
        for (let j = 0; j <= 15; j++) {
          const f = j / 15,
            z =
              sign *
              half *
              ((short ? 0.34 : 0.065) + (short ? 0.47 : 0.78) * f);
          const ang =
            (tau * (i + (sign > 0 ? 0.38 : 0) + (short ? 0.3 : 0))) / grooves +
            0.16 * f +
            0.064 * f * f;
          const h = surfaceRadius(z) + 0.00046;
          const wd =
            (short ? 0.001 : 0.00135) *
            Math.max(0.15, Math.sin(Math.PI * f) ** 0.45);
          for (const t of [-1, 1]) {
            const theta = ang + (t * wd) / h;
            pos.push(h * Math.cos(theta), h * Math.sin(theta), z);
            uv.push(f, (t + 1) / 2);
          }
          if (j) {
            const k = start + j * 2;
            idx.push(k - 2, k, k - 1, k - 1, k, k + 1);
          }
        }
      }
  const groovesGeometry = new T.BufferGeometry();
  groovesGeometry.setAttribute(
    "position",
    new T.Float32BufferAttribute(pos, 3),
  );
  groovesGeometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  groovesGeometry.setIndex(idx);
  groovesGeometry.computeVertexNormals();
  b.mechanic(tireId, () => wheelSurface("hcTread", groovesGeometry));
  const bed = front ? 0.04445 : 0.05715;
  wheelSurface(
    rim,
    revolved([
      [-bed, bead - 0.006],
      [-bed - 0.001, bead + 0.003],
      [-bed + 0.0035, bead + 0.005],
      [-bed + 0.006, bead - 0.003],
      [-bed * 0.66, bead - 0.01],
      [0, bead - 0.016],
      [bed * 0.66, bead - 0.01],
      [bed - 0.006, bead - 0.003],
      [bed - 0.0035, bead + 0.005],
      [bed + 0.001, bead + 0.003],
      [bed, bead - 0.006],
      [bed * 0.58, bead - 0.022],
      [0, bead - 0.027],
      [-bed * 0.58, bead - 0.022],
      [-bed, bead - 0.006],
    ]),
  );
  const radial = ([r, w], a) => [
    x + (r * Math.cos(a) - w * Math.sin(a)) / scale,
    y - (r * Math.sin(a) + w * Math.cos(a)) / scale,
  ];
  // Five Y-shaped cast spokes on the 2024-on CBR500R. The two slender arms
  // emerge from one web; their roots and the wheel rim have separate thickness.
  const contour = [
    [0.036, -0.011],
    [0.065, -0.015],
    [0.11, -0.026],
    [0.191, -0.062],
    [0.201, -0.064],
    [0.201, -0.057],
    [0.125, -0.012],
    [0.111, -0.002],
    [0.121, 0.003],
    [0.197, 0.04],
    [0.202, 0.048],
    [0.195, 0.052],
    [0.11, 0.016],
    [0.073, 0.011],
    [0.039, 0.012],
  ];
  for (let i = 0; i < 5; i++) {
    const p = contour.map((v) => radial(v, (i * tau) / 5 + 0.16));
    for (const s of [-1, 1])
      d.skin(
        rim,
        p,
        s,
        (xx, yy) => {
          const r = Math.hypot(xx - x, yy - y) * scale;
          return (
            (0.006 +
              0.015 * Math.exp(-((r - 0.052) ** 2) / 0.0013) +
              0.004 * Math.exp(-((r - 0.18) ** 2) / 0.001)) /
            scale
          );
        },
        { n: 3, thickness: 3.9 },
      );
  }
  wheelSurface(
    rim,
    revolved(
      [
        [-0.052, 0.016],
        [-0.052, 0.031],
        [-0.039, 0.044],
        [-0.019, 0.052],
        [0.019, 0.052],
        [0.039, 0.044],
        [0.052, 0.031],
        [0.052, 0.016],
        [-0.052, 0.016],
      ],
      60,
    ),
  );
  function hole(cx, cy, r, n = 8) {
    const h = new T.Path();
    for (let j = 0; j < n; j++) {
      const a = (-tau * j) / n;
      j
        ? h.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a))
        : h.moveTo(cx + r * Math.cos(a), cy + r * Math.sin(a));
    }
    h.closePath();
    return h;
  }
  function ring(ro, ri, teeth = 0) {
    const shape = new T.Shape(),
      n = teeth ? teeth * 6 : 120;
    for (let j = 0; j < n; j++) {
      const a = (tau * j) / n,
        rr = teeth ? ro - (j % 6 === 0 || j % 6 === 5 ? 0.004 : 0) : ro;
      j
        ? shape.lineTo(rr * Math.cos(a), rr * Math.sin(a))
        : shape.moveTo(rr * Math.cos(a), rr * Math.sin(a));
    }
    shape.closePath();
    shape.holes.push(hole(0, 0, ri, 60));
    return shape;
  }
  function polarCut(shape, r, holeRadius, count, phase = 0) {
    for (let j = 0; j < count; j++) {
      const a = (tau * (j + phase)) / count;
      shape.holes.push(hole(Math.cos(a) * r, Math.sin(a) * r, holeRadius));
    }
  }
  function metalPlate(k, shape, z, thickness) {
    const g = new T.ExtrudeGeometry(shape, {
      depth: thickness,
      bevelEnabled: false,
      curveSegments: 3,
    });
    g.translate(0, 0, -thickness / 2);
    return wheelSurface(k, g, z);
  }
  for (const s of front ? [-1, 1] : [1]) {
    const disc = front
      ? s < 0
        ? "front-disc-left"
        : "front-disc-right"
      : "rear-disc";
    b.mechanic(disc, () => {
      const ro = front ? 0.148 : 0.12,
        ri = front ? 0.109 : 0.069,
        z = (front ? 0.06 : 0.075) * s;
      const swept = ring(ro, ri);
      polarCut(swept, ro - 0.008, 0.0028, 20, 0.25);
      polarCut(swept, ro - 0.02, 0.0027, 20, 0.64);
      metalPlate("hcMetal", swept, z, 0.0045);
      const carrier = ring(ri + 0.004, 0.028);
      for (let j = 0; j < 5; j++) {
        const hole = new T.Path(),
          a = (tau * (j + 0.23)) / 5;
        const wedge = front
          ? [
              [0.056, -0.17],
              [0.058, 0.12],
              [0.084, 0.27],
              [0.099, 0.29],
              [0.104, 0.18],
              [0.101, -0.19],
              [0.096, -0.25],
              [0.07, -0.25],
            ]
          : [
              [0.034, -0.17],
              [0.034, 0.17],
              [0.05, 0.27],
              [0.059, 0.25],
              [0.063, 0.15],
              [0.061, -0.2],
              [0.054, -0.25],
              [0.045, -0.26],
            ];
        wedge.forEach(([r, p], k) => {
          const x = r * Math.cos(a + p),
            y = r * Math.sin(a + p);
          if (k) hole.lineTo(x, y);
          else hole.moveTo(x, y);
        });
        hole.closePath();
        carrier.holes.push(hole);
      }

      metalPlate("hcDie", carrier, z + 0.0003 * s, 0.0042);
      for (let j = 0; j < 5; j++) {
        const a = (tau * j) / 5 + 0.32,
          rr = front ? 0.048 : 0.039;
        d.disc(
          "hcBolt",
          x + (Math.cos(a) * rr) / scale,
          y - (Math.sin(a) * rr) / scale,
          (z + 0.003 * s) / scale,
          1.9,
          1.0,
          6,
        );
      }
      if (front) {
        const sensor = ring(0.067, 0.054);
        polarCut(sensor, 0.061, 0.0033, 26);
        metalPlate("hcBlack", sensor, z - 0.0033 * s, 0.0015);
      }
    });
  }
  if (!front)
    b.mechanic("drivetrain", () => {
      const cog = ring(0.107, 0.032, 41);
      polarCut(cog, 0.069, 0.016, 5, 0.54);
      metalPlate("hcDie", cog, -0.084, 0.005);
    });
  d.disc("hcDie", x, y, 0, 7.0, (front ? 0.146 : 0.197) / scale, 21);
  for (const s of [-1, 1])
    d.disc("hcBolt", x, y, (front ? 25 : 31) * s, 3.3, 1.8, 8);
}
function engine(b, drawing, project) {
  let d = componentTools(b, drawing, "engine");
  d.loft(
    "hcEngine",
    [
      [405, 407, 451, 15],
      [423, 384, 458, 36],
      [445, 372, 463, 47],
      [471, 367, 459, 47],
      [501, 357, 438, 43],
      [514, 358, 417, 31],
      [519, 368, 401, 18],
    ],
    0.61,
  );
  d.loft(
    "hcDie",
    [
      [451, 380, 427, 25],
      [463, 359, 420, 37],
      [477, 349, 409, 42],
      [492, 346, 399, 43],
      [507, 355, 389, 32],
    ],
    0.57,
  );
  componentTools(b, drawing, "engine-head").loft(
    "hcUnder",
    [
      [468, 351, 376, 23],
      [479, 339, 364, 39],
      [498, 336, 359, 38],
      [513, 340, 358, 22],
    ],
    0.63,
  );
  const cover = componentTools(b, drawing, "engine-cover");
  const exhaust = componentTools(b, drawing, "headers");
  for (const s of [-1, 1]) {
    for (const [x, y, r, z] of [
      [465, 417, 33, 47],
      [441, 406, 15, 43],
      [485, 398, 10, 45],
      [444, 438, 14, 42],
    ]) {
      cover.disc("hcUnder", x, y, z * s, r, 5.2, 34);
      cover.disc("hcEngine", x, y, (z + 2.4) * s, r * 0.96, 3.4, 34);
      cover.disc("hcDie", x, y, (z + 4.3) * s, r * 0.75, 2.2, 34);
      for (let i = 0; i < (r > 25 ? 10 : 5); i++) {
        const a = (tau * i) / (r > 25 ? 10 : 5);
        cover.disc(
          "hcBolt",
          x + Math.cos(a) * (r - 2.6),
          y + Math.sin(a) * (r - 2.6),
          (z + 4.1) * s,
          1.25,
          0.95,
          6,
        );
      }
    }
    cover.oval("hcEngine", [465, 417, 52 * s], [28, 27, 6], [0, 0, -0.06]);
    cover.disc("hcDie", 465, 417, 58 * s, 11.3, 1.5, 32);
    cover.disc("hcEngine", 465, 417, 59 * s, 10.4, 1.1, 32);
    for (const [x, y] of [
      [442, 397],
      [452, 392],
      [477, 392],
      [485, 409],
      [478, 440],
      [447, 436],
    ]) {
      const dx = x - 465,
        dy = y - 417;
      cover.tube(
        "hcDie",
        [
          [x, y, 53 * s],
          [465 + dx * 0.82, 417 + dy * 0.82, 55 * s],
          [465 + dx * 0.66, 417 + dy * 0.66, 56 * s],
        ],
        0.75,
        8,
      );
    }
    for (let i = 0; i < 5; i++)
      d.rod(
        "hcDie",
        [476 + i * 1.8, 368 - i * 3.6, 38 * s],
        [499 + i * 0.35, 378 - i * 3.7, 39 * s],
        0.9,
        1.0,
        9,
      );
    d.tube(
      "hcHose",
      [
        [458, 378, 36],
        [461, 368, 36],
        [469, 360, 36],
        [480, 357, 37],
        [492, 362, 39],
        [496, 378, 42],
      ].map(([x, y, z]) => [x, y, s * z]),
      2.1,
      20,
    );
    exhaust.tube(
      "hcExPipe",
      [
        [502, 363, 11],
        [516, 372, 12],
        [529, 390, 12],
        [534, 414, 13],
        [527, 446, 12],
        [511, 474, 11],
        [488, 490, 10],
      ].map(([x, y, z]) => [x, y, z * s]),
      4.8,
      31,
    );
  }
  exhaust.loft(
    "hcExPipe",
    [
      [378, 483, 493, 13],
      [396, 486, 499, 22],
      [422, 490, 504, 22],
      [477, 491, 505, 23],
      [495, 485, 497, 16],
    ],
    0.63,
  );
  d = componentTools(b, drawing, "radiator");
  const core = (depth, down, side) => [
    577 + depth - 0.115 * down,
    402 + down,
    side,
  ];
  b.mechanic("radiator", () =>
    radiatorCore(b, {
      at: (q, y, z) => project(core(q, y, z)),
      width: 81,
      height: 89,
      rows: 33,
      depth: 8,
    }),
  );
  for (const side of [-1, 1]) {
    const z = side * 41.8;
    d.rod("cool-rail", core(-1.3, -43, z), core(-1, 43, z), 4.1, 3.6, 14);
    d.rod("hcDie", core(-2, -34, z), core(-2, -34, z + side * 6), 2.2, 1.9, 10);
  }
  d.rod("cool-rail", core(0, -43, 36), core(0, -49, 36), 4.4);
  d.rod("hcDie", core(0, -49, 36), core(0, -51, 36), 4.9, 4.6, 14);
  b.mechanic("cooling-fan", () => {
    const fan = (q, y, z) => core(q - 7, y - 8, z - 5);
    coolingFan(b, {
      at: (q, y, z) => project(fan(q, y, z)),
      rod: (key, a, end, r) =>
        drawing.rod(key, fan(...a), fan(...end), r, r, 12),
      radius: 27,
      blades: 5,
    });
    drawing.tube(
      "hcHose",
      [fan(-8, 0, 0), fan(-10, 8, -17), fan(-14, 16, -28)],
      0.62,
      11,
    );
  });
  d = componentTools(b, drawing, "coolant-hoses");
  d.tube(
    "hcHose",
    [
      [566, 438, 36],
      [555, 451, 36],
      [539, 455, 29],
      [523, 438, 26],
      [515, 418, 28],
    ],
    3.2,
    24,
  );
}
function suspension(b, drawing) {
  let d = componentTools(b, drawing, "swingarm");
  for (const s of [-1, 1]) {
    d.skin(
      "hcBlack",
      [
        [239, 446],
        [272, 439],
        [315, 429],
        [355, 422],
        [388, 422],
        [406, 432],
        [405, 448],
        [369, 454],
        [318, 457],
        [253, 471],
        [239, 470],
      ],
      s,
      () => 29,
      { n: 4, thickness: 10 },
    );
    d.skin(
      "hcDie",
      [
        [235, 454],
        [267, 449],
        [314, 438],
        [358, 432],
        [380, 432],
        [374, 442],
        [319, 447],
        [260, 462],
        [235, 465],
      ],
      s,
      () => 30.2,
      { n: 4 },
    );
    d.skin(
      "hcBlack",
      [
        [385, 396],
        [401, 380],
        [434, 365],
        [478, 341],
        [498, 340],
        [476, 354],
        [446, 376],
        [423, 406],
        [413, 440],
        [416, 460],
        [403, 478],
        [387, 478],
        [380, 453],
      ],
      s,
      (x, y) => 39 + 0.028 * (y - 388),
      { n: 4, thickness: 5 },
    );
    d.tube(
      "hcBlack",
      [
        [274, 298, 29],
        [300, 318, 32],
        [340, 346, 35],
        [380, 374, 33],
        [399, 389, 32],
      ].map(([x, y, z]) => [x, y, z * s]),
      4.3,
      20,
    );
    d.tube(
      "hcUnder",
      [
        [401, 389, 30],
        [442, 364, 28],
        [496, 332, 30],
        [572, 295, 31],
        [603, 279, 32],
      ].map(([x, y, z]) => [x, y, z * s]),
      6.9,
      20,
    );
    d = componentTools(b, drawing, "front-suspension");
    const A = [699, 462, 27 * s],
      B = [602, 252, 27 * s],
      pos = (f) => A.map((n, i) => n + f * (B[i] - n));
    d.rod("hcDie", pos(0), pos(0.17), 6.4, 7.3, 22);
    d.rod("hcChrome", pos(0.11), pos(0.47), 4.9, 4.9, 24);
    d.rod("hcBlack", pos(0.425), pos(1), 6.7, 7.3, 24);
    d.rod("hcDie", pos(0.425), pos(0.45), 7.1, 7.4, 20);
    d.rod("hcSatin", pos(0.97), pos(1.025), 6.6, 6.6, 22);
    d = componentTools(
      b,
      drawing,
      s < 0 ? "front-caliper-left" : "front-caliper-right",
    );
    d.oval("hcBlack", [657, 448, 22 * s], [6.7, 12.4, 3.5], [0, 0, -0.23]);
    d.oval("hcDie", [655, 448, 25 * s], [5.4, 9.0, 2.4], [0, 0, -0.23]);
    for (const [x, y] of [
      [658, 442],
      [653, 453],
      [647, 447],
    ])
      d.disc("hcBolt", x, y, 27.6 * s, 1.65, 1.6, 7);
    d.tube(
      "hcHose",
      [
        [655, 449, 24],
        [650, 440, 29],
        [647, 418, 30],
        [644, 390, 31],
        [638, 362, 30],
        [625, 326, 32],
        [615, 289, 27],
      ].map(([x, y, z]) => [x, y, z * s]),
      1.1,
      28,
    );
    d = componentTools(b, drawing, "front-suspension");
    d.disc("hcBolt", 697, 460, 27.6 * s, 1.65, 1.6, 7);
    d.rod("hcDie", [661, 428, 26 * s], [661, 428, 33 * s], 4.9, 5.5, 16);
    d.disc("hcAmber", 661, 428, 34 * s, 4.7, 1.4, 24);
    d.skin(
      "fender",
      [
        [671, 366],
        [688, 363],
        [704, 365],
        [708, 373],
        [697, 381],
        [696, 396],
        [699, 424],
        [696, 438],
        [691, 440],
        [687, 422],
        [682, 394],
      ],
      s,
      () => 23.5,
      { n: 4, thickness: 2.2 },
    );
    d.disc("hcBolt", 694, 427, 24.2 * s, 1.6, 1.4, 6);
    d = componentTools(b, drawing, "frame");
    d.skin(
      "hcSatin",
      [
        [287, 352],
        [294, 350],
        [305, 362],
        [321, 350],
        [344, 356],
        [346, 362],
        [330, 372],
        [310, 387],
        [297, 396],
        [291, 392],
        [301, 383],
        [318, 362],
        [308, 368],
      ],
      s,
      () => 36,
      { n: 4, thickness: 3 },
    );
    d.skin(
      "hcSatin",
      [
        [355, 411],
        [368, 413],
        [387, 430],
        [396, 438],
        [403, 448],
        [409, 451],
        [405, 459],
        [397, 459],
        [389, 449],
        [379, 441],
        [371, 433],
      ],
      s,
      () => 45,
      { n: 4, thickness: 2.6 },
    );
    d.rod("hcDie", [386, 449, 45 * s], [380, 454, 69 * s], 2.7, 2.5, 13);
    for (let j = 0; j < 8; j++)
      d.rod(
        "hcSatin",
        [384 - j * 0.45, 449 + j * 0.36, (48 + j * 2.5) * s],
        [383.6 - j * 0.45, 449.3 + j * 0.36, (49 + j * 2.5) * s],
        2.8,
        2.6,
        8,
      );
    d.rod("hcDie", [301, 388, 35 * s], [294, 392, 52 * s], 2.8, 2.35, 10);
    for (const [x, y, z] of [
      [321, 351, 37],
      [343, 359, 37],
      [399, 452, 48],
      [389, 429, 47],
      [405, 392, 44],
    ])
      d.disc("hcBolt", x, y, z * s, 2.1, 1.5, 8);
    d = componentTools(b, drawing, "swingarm");
  }
  d = componentTools(b, drawing, "front-suspension");
  d.rod("hcBlack", [602, 256, -32], [602, 256, 32], 5.7, 5.7, 17);
  d.rod("hcDie", [623, 304, -30], [623, 304, 30], 5.8, 5.8, 18);
  d.loft(
    "fender",
    [
      [612, 396, 402, 6],
      [617, 383, 398, 18],
      [635, 369, 386, 20],
      [657, 359, 377, 22],
      [678, 355, 370, 23],
      [701, 355, 371, 23],
      [720, 358, 371, 20],
      [738, 365, 372, 13],
      [744, 368, 370, 4],
    ],
    0.62,
  );
  d = componentTools(b, drawing, "rear-suspension");
  d.rod("hcDie", [341, 398, 0], [386, 359, 0], 5.6, 7.1, 16);
  const spring = [];
  for (let j = 0; j < 115; j++) {
    const f = j / 114,
      a = f * tau * 8;
    spring.push([
      350 + 29 * f + 4.8 * Math.sin(a),
      390 - 25 * f + 4.8 * Math.sin(a),
      6.5 * Math.cos(a),
    ]);
  }
  d.tube("hcBlack", spring, 1.9, 113);
  d = componentTools(b, drawing, "drivetrain");
  for (const y of [434, 482])
    d.tube(
      "hcExPipe",
      [
        [245, y, -28],
        [285, y - 3, -29],
        [334, y - 9, -29],
        [375, y - 16, -28],
        [406, y - 19, -28],
      ],
      1.6,
      27,
    );
  d.tube(
    "hcBlack",
    [
      [244, 423, -29],
      [276, 421, -30],
      [317, 417, -30],
      [370, 414, -28],
    ],
    2.6,
    15,
  );
}
function muffler(d) {
  // Oblique two-port outlet, dark inner can and the bright right-hand shield
  // are independent surfaces; neither side of the motorcycle is mirrored here.
  const shape = (row, v) => {
    const [xt, yt, xb, yb, z, w] = row,
      c = Math.cos(v * tau),
      sn = Math.sin(v * tau),
      f = 0.5 - 0.5 * Math.sign(c) * Math.abs(c) ** 0.65;
    return [
      xt + (xb - xt) * f,
      yt + (yb - yt) * f,
      z + w * Math.sign(sn) * Math.abs(sn) ** 0.62,
    ];
  };
  const interpolate = (a, c, k) => a.map((n, i) => n + (c[i] - n) * k);
  function sleeve(k, rows, owner = k) {
    for (let i = 0; i < rows.length - 1; i++)
      d.grid(
        k,
        3,
        32,
        (u, v) => interpolate(shape(rows[i], v), shape(rows[i + 1], v), u),
        owner,
      );
  }
  const can = [
    [243, 376, 213, 416, 52, 11],
    [249, 378, 216, 423, 53, 12],
    [271, 387, 239, 438, 53, 13],
    [304, 422, 278, 461, 50, 13],
    [333, 452, 309, 482, 46, 10],
    [347, 467, 326, 488, 43, 8],
  ];
  const collar = [
    [241, 375, 211, 414, 52, 11],
    [247, 376, 213, 421, 53, 12.5],
    [254, 380, 221, 425, 53, 12.6],
  ];
  sleeve("hcBlack", can);
  sleeve("hcSatin", collar);
  const rim = [240, 378, 214, 414, 52, 8.5],
    deep = [245, 385, 219, 420, 52, 7.7];
  d.grid("hcSatin", 3, 32, (u, v) =>
    interpolate(shape(collar[0], v), shape(rim, v), u),
  );
  d.grid("hcUnder", 3, 32, (u, v) =>
    interpolate(shape(rim, v), shape(deep, v), u),
  );
  const p = [(deep[0] + deep[2]) / 2, (deep[1] + deep[3]) / 2, deep[4]];
  d.oval("hcUnder", p, [6.2, 17, 8], [0, 0, -0.5]);
  d.rod("hcSatin", [223, 402, 43], [223, 402, 61], 0.9, 0.9, 12);
  d.skin(
    "muffler",
    [
      [265, 380],
      [275, 383],
      [290, 399],
      [313, 416],
      [338, 438],
      [367, 463],
      [390, 476],
      [391, 487],
      [381, 492],
      [354, 484],
      [327, 475],
      [308, 470],
      [302, 463],
      [299, 447],
      [288, 421],
    ],
    1,
    (x, y) => 55 + 13 * Math.exp(-(((x - 311) / 50) ** 2)) + 0.038 * (y - 443),
    { n: 6, thickness: 2.2 },
  );
  d.skin(
    "hcUnder",
    [
      [326, 455],
      [333, 457],
      [351, 470],
      [348, 471],
      [331, 462],
    ],
    1,
    () => 66.5,
    { n: 3, owner: "muffler" },
  );
  d.disc("hcBolt", 353, 480, 62.5, 2.4, 2.6, 6);
  d.tube(
    "hcExPipe",
    [
      [341, 478, 46],
      [361, 488, 40],
      [388, 491, 28],
      [408, 493, 11],
    ],
    7.3,
    18,
  );
}
function undertail(d) {
  d.loft(
    "hcBlack",
    [
      [274, 353, 355, 3],
      [289, 354, 359, 16],
      [307, 363, 371, 22],
      [320, 377, 389, 26],
      [332, 397, 417, 26],
      [339, 414, 435, 19],
    ],
    0.73,
  );
  d.loft(
    "hcUnder",
    [
      [318, 357, 366, 14],
      [338, 362, 379, 28],
      [359, 369, 388, 30],
      [377, 377, 395, 23],
      [394, 378, 392, 14],
    ],
    0.64,
  );
  d.tube(
    "hcHose",
    [
      [385, 412, 42],
      [392, 418, 44],
      [398, 430, 41],
      [403, 442, 39],
    ],
    1.7,
    16,
  );
  d.oval("hcSatin", [385, 407, 43], [7.4, 7.1, 3.0], [0, 0, -0.04]);
  d.rod("hcUnder", [377.3, 400.0, 43], [391.6, 400.0, 43], 1.3, 1.6, 10);
  d.loft(
    "hcUnder",
    [
      [155, 303, 309, 12],
      [171, 299, 306, 12],
      [193, 293, 299, 11],
      [220, 284, 292, 9],
      [239, 277, 286, 9],
    ],
    0.58,
  );
  d.skin(
    "hcUnder",
    [
      [220, 277],
      [239, 277],
      [234, 287],
      [184, 303],
      [169, 311],
      [164, 327],
      [153, 337],
      [145, 351],
      [137, 351],
      [147, 321],
      [154, 306],
      [173, 298],
    ],
    1,
    () => 3.7,
    { n: 4, thickness: 7.4 },
  );
  d.grid("hcBlack", 3, 5, (u, v) => [
    145 - 16 * v,
    340 + 43 * v,
    (u - 0.5) * 51,
  ]);
  d.grid("hcTaillight", 2, 1, (u, v) => [
    131 + 2 * v,
    379 - 5 * v,
    (u - 0.5) * 26,
  ]);
  for (const s of [-1, 1]) {
    d.rod("hcBlack", [157, 308, s * 5], [156, 309, s * 35], 2.1, 2.6, 13);
    d.oval("hcUnder", [154, 309, 38 * s], [6.6, 4.3, 5.0], [0, 0, -0.1]);
    d.oval("hcGlass", [150.5, 309, 38.5 * s], [3.6, 3.0, 4.4]);
    d.disc("hcTaillight", 149, 337, 16 * s, 4.5, 1.2, 20);
  }
}
export function buildCbrRunningGear(
  b,
  d,
  project,
  scale,
  frontRadius,
  rearRadius,
) {
  coolingMaterials(b);
  b.mechanic("front-wheel", () =>
    wheel(b, d, project, scale, true, frontRadius),
  );
  b.mechanic("rear-wheel", () =>
    wheel(b, d, project, scale, false, rearRadius),
  );
  suspension(b, d);
  engine(b, d, project);
  b.mechanic("exhaust", () => muffler(d));
  undertail(d);
}
