import * as T from "./vendor/three.module.js";
import { r6PanelDrafts } from "./r6-2014-body.js";
import { periodShapes, periodYears } from "./r6-period-profiles.js";
const clamp = T.MathUtils.clamp,
  mix = T.MathUtils.lerp,
  U = 1.38 / 590;
const lerpPoint = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
const ellipse = (x, y, w, h, n = 32) =>
  Array.from({ length: n }, (_, i) => [
    x + w * Math.cos((i * 2 * Math.PI) / n),
    y + h * Math.sin((i * 2 * Math.PI) / n),
  ]);
function reader(shape, radius) {
  const [rearX, rearY, frontX, frontY] = shape.axles;
  return ([x, y, z = 0]) => {
    const t = (x - rearX) / (frontX - rearX);
    return new T.Vector3(
      -292 * U + t * 1.38,
      mix(0.315, radius, t) - (y - mix(rearY, frontY, t)) * shape.yScale,
      z * U,
    );
  };
}
function roundCorners(poly, cut = 0.1) {
  return poly.flatMap((p, i) => {
    const a = lerpPoint(p, poly.at(i - 1), cut),
      b = lerpPoint(p, poly[(i + 1) % poly.length], cut);
    return [a, lerpPoint(lerpPoint(a, p, 0.5), lerpPoint(p, b, 0.5), 0.5), b];
  });
}
function label(d, key, side, at, width, owner, slant = 0) {
  if (typeof document === "undefined") return;
  const [cx, top, w, h] = at;
  d.grid(
    key,
    (u, v) => {
      const f = side > 0 ? u : 1 - u,
        x = cx + w * f,
        y = top + v * h + f * slant;
      return [x, y, side * (width(x, y) + 1.1)];
    },
    20,
    6,
    owner,
    side > 0,
  );
}
function tankAndTail(b, d, S, e) {
  const first = e.shape === "first",
    late = e.shape === "fourth",
    tail = S.tail.map((a) => [...a]);
  if (first && !e.ledTail) {
    tail[0][0] -= 5;
    tail[1][2] += 5;
    tail[2][3] += 3;
  }
  const tailWidth = d.shell("tail", tail, late ? 0.71 : 0.73);
  d.shell("seat", S.saddle, 0.63);
  d.shell("seat", S.pillion, 0.68);
  const tankWidth = d.shell("tank", S.tank, late ? 0.82 : 0.78);
  if (late) {
    for (const s of [-1, 1]) {
      for (let n = 0; n < 3; n++) {
        const x = 248 + n * 3.3,
          y = 27 + n * 0.6;
        const outline = [
          [x - 2, y + 2.1],
          [x + 3, y - 1.4],
          [x + 6, y - 1.9],
          [x + 1, y + 2.2],
        ];
        d.panel("frameDark", s, outline, (xx, yy) => tankWidth(xx, yy) + 0.58, {
          owner: "tank",
          step: 0.9,
        });
      }
    }
  }
  const [cx, cy] = S.cap;
  for (const [mat, rise, r] of [
    ["black", 0.3, 11],
    ["brushed", 0.8, 10.4],
    ["frame", 1.15, 7.4],
  ]) {
    d.rod(mat, [cx, cy - rise, 0], [cx, cy - rise - 0.55, 0], r, r, "tank", 40);
  }
  d.rod(
    "brushed",
    [cx, cy - 2.05, -3.4],
    [cx, cy - 2.05, 3.4],
    1.3,
    1.3,
    "tank",
  );
  const [tx, ty] = S.rearLight;
  for (const s of [-1, 1]) {
    // Molded tank seams, surface graphics, and a small raised tuning-fork medallion.
    const q = S.tank,
      lo = q[0][0],
      span = q.at(-1)[0] - lo;
    if (first) {
      const coast = [
        [0.05, 0.42],
        [0.22, 0.54],
        [0.37, 0.69],
        [0.55, 0.74],
        [0.65, 0.78],
        [0.54, 0.94],
        [0.24, 0.9],
        [0.1, 0.72],
      ];
      const tankPoly = coast.map(([u, v]) => {
        const x = lo + u * span,
          i = q.findIndex((row) => row[0] >= x),
          a = q[Math.max(0, i - 1)],
          c = q[Math.max(0, i)],
          f = (x - a[0]) / (c[0] - a[0] || 1);
        return [x, mix(mix(a[1], c[1], f), mix(a[2], c[2], f), v)];
      });
      d.panel(
        "periodAccent",
        s,
        roundCorners(tankPoly),
        (x, y) => tankWidth(x, y) + 0.55,
        { owner: "tank", step: 2 },
      );
      label(
        d,
        "yamahaInk",
        s,
        [lo + span * 0.37, q[3][1] + 8, span * 0.31, 5.5],
        tankWidth,
        "tank",
        1.6,
      );
    } else {
      const x = lo + span * 0.68,
        idx = 4,
        y = q[idx][1] + (q[idx][2] - q[idx][1]) * 0.4,
        z = s * tankWidth(x, y);
      d.rod("brushed", [x, y, z], [x, y, z + s * 1.3], 6.4, 6.4, "tank", 28);
      d.rod(
        "blackGloss",
        [x, y, z + s * 1.35],
        [x, y, z + s * 1.62],
        5.6,
        5.6,
        "tank",
        26,
      );
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3,
          source = (u, v) => [
            x + u * Math.cos(a) - v * Math.sin(a),
            y + u * Math.sin(a) + v * Math.cos(a),
            z + s * 1.7,
          ];
        d.rod("brushed", source(0, 2), source(0, -1), 0.38, 0.38, "tank", 6);
        for (const sign of [-1, 1])
          d.tube(
            "brushed",
            [source(0, 0), source(sign, -1.7), source(sign, -2.9)],
            0.36,
            "tank",
          );
      }
    }
    if (!first) {
      // Concave lower knee recess between the painted tank and frame rails.
      const knots = late
        ? [
            [0.015, 0.32],
            [0.12, 0.54],
            [0.35, 0.65],
            [0.6, 0.57],
            [0.82, 0.48],
            [0.93, 0.51],
            [0.79, 0.73],
            [0.53, 0.9],
            [0.29, 0.98],
            [0.1, 0.9],
          ]
        : [
            [0.01, 0.48],
            [0.16, 0.62],
            [0.39, 0.7],
            [0.6, 0.66],
            [0.87, 0.54],
            [0.85, 0.69],
            [0.55, 0.87],
            [0.3, 0.95],
            [0.08, 0.87],
          ];
      const rows = S.tank,
        points = knots.map(([u, v]) => {
          const xx = lo + u * span,
            ii = rows.findIndex((r) => r[0] >= xx),
            a = rows[ii - 1],
            c = rows[ii],
            f = (xx - a[0]) / (c[0] - a[0]);
          return [xx, mix(mix(a[1], c[1], f), mix(a[2], c[2], f), v)];
        });
      d.panel(
        "knee",
        s,
        roundCorners(points, 0.18),
        (x, y) => tankWidth(x, y) + 1.15,
        { owner: "tank", depth: 1.25, step: 1.8 },
      );
      const [ax, ay] = points[3],
        [bx, by] = points[5];
      for (let k = 0; k < 3; k++) {
        const f = 0.16 * k + 0.14,
          x = mix(ax, bx, f),
          y = mix(ay, by, f) + 1.8;
        d.rod(
          "frameDark",
          [x - 4, y + 2, s * (tankWidth(x - 4, y + 2) + 1.45)],
          [x + 3, y, s * (tankWidth(x + 3, y) + 1.45)],
          0.43,
          0.32,
          "tank",
          7,
        );
      }
    }
    {
      const off = late ? 4 : 8;
      const tailSurface = (u, v) => [
        tx + (late ? 8 : 7) * u + (late ? 2 : 6) * v,
        ty - 2 + off * v,
        s * (3 + u * (late ? 16 : 23)),
      ];
      d.grid("black", tailSurface, 15, 7, "tail", s < 0);
      d.grid(
        "tailLens",
        (u, v) => {
          const a = tailSurface(u * 0.88 + 0.06, v * 0.67 + 0.16);
          return [a[0] - 0.6, a[1], a[2]];
        },
        15,
        8,
        "tail",
        s < 0,
      );
      if (e.ledTail) {
        for (let j = 0; j < (late ? 3 : 5); j++)
          for (let k = 0; k < 2; k++) {
            const at = tailSurface(
              0.14 + j * (late ? 0.29 : 0.16),
              0.29 + k * 0.3,
            );
            at[0] -= 0.82;
            d.orb("periodRedLed", at, [0.92, 1.12, 1.27], [0, 0, 0], "tail");
          }
      }
    }
    if (late) {
      // Two contrasting lateral air channels in the R1-derived rear body.
      const silk = [
        [34, 18],
        [51, 18],
        [66, 22],
        [83, 32],
        [96, 44],
        [84, 43],
        [61, 32],
        [46, 24],
      ];
      d.panel(
        "innerCowl",
        s,
        roundCorners(silk),
        (x, y) => tailWidth(x, y) + 0.55,
        { owner: "tail", step: 1.8, depth: 1 },
      );
      d.panel(
        "periodAccent",
        s,
        [
          [38, 15],
          [61, 17],
          [74, 20],
          [90, 31],
          [82, 29],
          [66, 22],
        ],
        (x, y) => tailWidth(x, y) + 0.64,
        { owner: "tail", step: 2 },
      );
    } else {
      const [x0, t0] = tail[1],
        [x1, t1] = tail[4],
        le = x1 - x0;
      d.panel(
        "periodAccent",
        s,
        roundCorners([
          [x0, t0 + 2],
          [x0 + le * 0.29, t0 + 5],
          [x1, t1 + 8],
          [x1 - 8, t1 + 8],
          [x0 + le * 0.22, t0 + 8],
        ]),
        (x, y) => tailWidth(x, y) + 0.4,
        { owner: "tail", step: 2 },
      );
    }
  }
  if (!e.race) {
    const z = late ? 15 : 21,
      end = [tx - 14, ty + (late ? 34 : 42), 0];
    for (const s of [-1, 1]) {
      d.rod("black", [tx + 12, ty + 9, s * z], [end[0], end[1], s * 9], 2, 2.8);
      d.rod(
        "black",
        [end[0] + 3, end[1] - 10, s * 8],
        [end[0] + 4, end[1] - 9, s * 48],
        2.1,
        2.9,
      );
      d.orb("black", [end[0] + 4, end[1] - 9, s * 49], [8.7, 4.5, 5.9]);
      d.orb("amber", [end[0] + 2.6, end[1] - 9, s * 51], [6, 3, 4.7]);
    }
    d.grid(
      "black",
      (u, v) => [end[0] - v * 7, end[1] + v * 12, (u - 0.5) * 54],
      12,
      5,
    );
    d.grid(
      "periodPlate",
      (u, v) => [end[0] - 0.6 - v * 6.3, end[1] + 1.1 + v * 9, (u - 0.5) * 47],
      10,
      4,
    );
  }
}
function lowerBody(b, d, S, e) {
  const first = e.shape === "first",
    last = e.shape === "fourth";
  const head = S.nose,
    [fx, fy, w, h] = head;
  const smooth = (t) => {
    t = clamp(t, 0, 1);
    return t * t * (3 - 2 * t);
  };
  // The fairing narrows around the fork, bows over the radiator and contracts
  // around the rear engine mount. A crease runs aft from the intake lip.
  const frontTaper = (x) => 1 - 0.95 * smooth((x - fx + w * 0.41) / (w * 0.43));
  const press = (x, y) => (y - fy - (fx - x) * 0.31) / h;
  const viewport = (x, y) => {
    const q = press(x, y),
      sweep = (x - fx + w * 0.91) / w;
    const crown = 64 + 19 * Math.exp((-sweep * sweep) / 0.65);
    const fold =
      11 * Math.exp(-(((q - 0.24) / 0.18) ** 2)) -
      10 * Math.exp(-(((q - 0.56) / 0.19) ** 2)) +
      4 * Math.exp(-(((q - 0.85) / 0.26) ** 2));
    return (crown + fold - 10 * smooth((q - 0.97) / 0.67)) * frontTaper(x);
  };
  const topWidth = (x, y) =>
    viewport(x, y) +
    frontTaper(x) * (8.5 + 3 * Math.exp(-((press(x, y) / 0.3) ** 2)));
  const bottomLevel = (x) =>
    S.keel.at(-1)[1] +
    (x - S.keel.at(-1)[0]) * (e.shape === "second" ? 0.2 : 0.02);
  const hullWidth = (x, y) =>
    54 +
    13 * Math.exp(-(((x - fx + w * 1.45) / (w * 0.69)) ** 2)) +
    6 * Math.exp(-(((y - bottomLevel(x) + h * 0.4) / (h * 0.25)) ** 2)) -
    16 * smooth((y - bottomLevel(x) + 13) / 18);
  const aft = S.keel.reduce((p, n) => (p[0] < n[0] ? p : n)),
    fore = S.keel.reduce((p, n) => (p[0] > n[0] ? p : n));
  d.shell(
    "belly",
    [
      [aft[0], aft[1] - 1, aft[1] + 1, 1],
      [
        mix(aft[0], fore[0], 0.18),
        mix(aft[1], fore[1], 0.18) - 5,
        mix(aft[1], fore[1], 0.18) + 1,
        45,
      ],
      [
        mix(aft[0], fore[0], 0.65),
        mix(aft[1], fore[1], 0.65) - 13,
        mix(aft[1], fore[1], 0.65) + 1,
        57,
      ],
      [fore[0] - 3, fore[1] - 11, fore[1], 46],
      [fore[0], fore[1] - 2, fore[1], 1],
    ],
    0.68,
  );
  for (const s of [-1, 1]) {
    const owner = s > 0 ? "right-panel" : "left-panel",
      main = roundCorners(S.main, 0.1),
      duct = roundCorners(S.duct, 0.17),
      vent = roundCorners(S.vent, 0.16);
    d.panel("intake", s, duct, (x, y) => viewport(x, y) - 7.9, { step: 3 });
    d.panel("frameDark", s, vent, (x, y) => hullWidth(x, y) - 13, { step: 3 });
    d.panel(owner, s, main, viewport, {
      holes: [duct],
      depth: 6.0,
      edge: "innerCowl",
      step: 3.2,
    });
    d.panel("belly", s, roundCorners(S.keel), hullWidth, {
      holes: [vent],
      depth: 8,
      edge: "innerCowl",
      step: 3.1,
    });
    d.panel("nose", s, roundCorners(S.wing), topWidth, {
      depth: 5.7,
      edge: "innerCowl",
      step: 2.8,
    });
    // Interior vanes sit inside the cutout and expose its depth from 3/4.
    for (let k = 0; k < (last ? 3 : 2); k++) {
      const u = (k + 1) / (last ? 4 : 3);
      const xa = Math.min(...duct.map((p) => p[0])),
        xb = Math.max(...duct.map((p) => p[0])),
        x = mix(xa, xb, u);
      const crossings = [];
      for (let t = 0; t < duct.length; t++) {
        const a = duct[t],
          c = duct[(t + 1) % duct.length];
        if (a[0] < x !== c[0] < x)
          crossings.push(mix(a[1], c[1], (x - a[0]) / (c[0] - a[0])));
      }
      if (crossings.length >= 2) {
        const top = Math.min(...crossings),
          bottom = Math.max(...crossings);
        d.rod(
          "frameDark",
          [x - 2, top + 1, s * (viewport(x, top) - 4.3)],
          [x + 1, bottom - 1, s * (viewport(x, bottom) - 2.4)],
          1.3,
          1.12,
          owner,
          12,
        );
      }
    }
    // The rolled forward lip around an opening catches the studio light.
    const ridge = S.duct
      .slice(1, 5)
      .map(([x, y]) => [x, y, s * (viewport(x, y) + 0.5)]);
    d.tube(owner, ridge, 1.05, owner);
    const patch = (
      poly,
      mat = "periodAccent",
      target = owner,
      width = viewport,
      lift = 0.68,
    ) =>
      d.panel(mat, s, roundCorners(poly, 0.07), (x, y) => width(x, y) + lift, {
        owner: target,
        step: 2.4,
      });
    if (first) {
      const top = [
        [480, 158],
        [503, 156],
        [551, 164],
        [579, 171],
        [551, 183],
        [524, 193],
        [507, 184],
        [515, 177],
      ];
      const bottom = [
        [397, 198],
        [428, 182],
        [451, 174],
        [456, 176],
        [450, 191],
        [439, 204],
        [457, 215],
        [488, 229],
        [503, 236],
        [496, 248],
        [465, 238],
        [422, 216],
      ];
      if (e.year <= 2000) {
        patch(bottom);
        patch(top, "periodKeyline");
      } else {
        patch([
          [423, 182],
          [452, 168],
          [479, 157],
          [490, 158],
          [468, 172],
          [450, 188],
          [445, 199],
          [436, 202],
          [427, 198],
        ]);
        patch(top, e.year === 2002 ? "periodAccent" : "periodKeyline");
      }
    } else if (!last) {
      if (e.year === 2005) {
        patch([
          [358, 195],
          [385, 206],
          [414, 219],
          [430, 218],
          [431, 240],
          [436, 258],
          [420, 254],
          [392, 232],
        ]);
        patch(
          [
            [358, 199],
            [382, 215],
            [412, 235],
            [430, 243],
            [436, 258],
            [419, 250],
            [394, 233],
          ],
          "periodKeyline",
          owner,
          viewport,
          0.96,
        );
      } else {
        patch([
          [406, 158],
          [449, 156],
          [501, 164],
          [520, 170],
          [497, 181],
          [477, 185],
          [453, 188],
          [433, 183],
          [420, 174],
        ]);
        patch(
          [
            [351, 192],
            [364, 198],
            [384, 217],
            [411, 238],
            [391, 227],
          ],
          "periodKeyline",
        );
      }
    } else {
      if (
        e.scheme === "delta" ||
        e.scheme === "icon" ||
        e.scheme === "speedblock"
      ) {
        const top =
          e.scheme === "icon"
            ? [
                [242, 92],
                [272, 81],
                [296, 80],
                [320, 80],
                [302, 85],
                [279, 92],
                [264, 99],
                [250, 102],
              ]
            : [
                [256, 85],
                [273, 78],
                [290, 76],
                [318, 76],
                [309, 79],
                [283, 84],
                [264, 92],
                [252, 95],
              ];
        patch(top);
        if (e.scheme === "speedblock")
          patch(
            [
              [203, 109],
              [216, 101],
              [241, 90],
              [267, 80],
              [277, 80],
              [255, 90],
              [236, 99],
              [218, 106],
            ],
            "periodKeyline",
          );
      }
    }
    const textOwner = e.shape === "fourth" ? "periodR6" : "r6Ink";
    label(d, textOwner, s, S.logo, viewport, owner, -1.8);
    label(
      d,
      "yamahaInk",
      s,
      S.letter,
      hullWidth,
      "belly",
      e.shape === "second" ? 8 : 0.7,
    );
    const anchors = [S.main[4], S.main[8], S.main.at(-3), S.keel[4], S.wing[3]];
    for (let i = 0; i < anchors.length; i++) {
      const [x, y] = anchors[i],
        wid = i === 3 ? hullWidth : i === 4 ? topWidth : viewport,
        key = i === 3 ? "belly" : i === 4 ? "nose" : owner,
        sz = wid(x, y);
      d.rod(
        "brushed",
        [x, y, s * (sz + 0.15)],
        [x, y, s * (sz + 0.7)],
        1.65,
        1.65,
        key,
        14,
      );
      d.rod(
        "black",
        [x, y, s * (sz + 0.72)],
        [x, y, s * (sz + 0.82)],
        0.59,
        0.59,
        key,
        6,
      );
    }
    if (!last) {
      const [x, y] = S.upper,
        z = viewport(x, y);
      d.orb("black", [x, y, s * (z + 2)], [6.9, 4.1, 4.5], [0, 0, 0], owner);
      d.orb(
        "amber",
        [x + 1, y, s * (z + 5.9)],
        [5.1, 3.0, 2.9],
        [0, 0, 0],
        owner,
      );
    }
  }
}
function frontEnd(b, d, S, e) {
  const last = e.shape === "fourth",
    early = e.shape === "first",
    [xTip, yTip, w, h] = S.nose;
  // A frontal coordinate is a half-face width and a vertical fraction. The
  // curved visor lip recedes around the fork as it approaches the side fairing.
  const front = (s, a, v, recess = 0) => [
    xTip -
      w *
        (0.4 * Math.max(0, 1 - v) ** 1.62 + 0.33 * a * a + 0.06 * a * (1 - v)) +
      recess,
    yTip - h * (1 - v) + h * (0.14 * a * a - 0.05 * (1 - a) * v),
    s * a * 77,
  ];
  const border = roundCorners(
    [
      [0, 0.01],
      [0.31, 0.07],
      [0.6, 0.18],
      [0.81, 0.32],
      [0.95, 0.48],
      [1, 0.62],
      [1.02, 0.83],
      [0.96, 0.95],
      [0.78, 0.99],
      [0.52, 1.0],
      [0.23, 1.01],
      [0, 0.98],
    ],
    0.15,
  );
  const lamp = last
    ? [
        [0.41, 0.86],
        [0.55, 0.8],
        [0.79, 0.63],
        [0.9, 0.58],
        [0.89, 0.65],
        [0.82, 0.72],
        [0.64, 0.84],
        [0.48, 0.89],
      ]
    : early
      ? [
          [0.17, 0.69],
          [0.28, 0.62],
          [0.5, 0.54],
          [0.74, 0.48],
          [0.88, 0.48],
          [0.94, 0.55],
          [0.94, 0.65],
          [0.88, 0.74],
          [0.67, 0.82],
          [0.45, 0.81],
          [0.25, 0.77],
        ]
      : [
          [0.14, 0.74],
          [0.3, 0.69],
          [0.56, 0.58],
          [0.87, 0.47],
          [0.95, 0.47],
          [0.92, 0.6],
          [0.8, 0.72],
          [0.6, 0.83],
          [0.38, 0.84],
          [0.21, 0.81],
        ];
  const duct = last
    ? [
        [0, 0.67],
        [0.35, 0.72],
        [0.31, 0.85],
        [0.19, 1.0],
        [0, 1.0],
      ]
    : [
        [0, 0.82],
        [0.22, 0.85],
        [0.18, 0.95],
        [0.09, 0.98],
        [0, 0.98],
      ];
  const thick = e.shape === "first" ? 4.8 : 3.5;
  for (const s of [-1, 1]) {
    const p = (a, v, depth) => front(s, a, v, depth),
      cut = (key, shape, offset = 0, options = {}) =>
        d.trim(key, shape, (a, v) => p(a, v, offset), {
          owner: "nose",
          step: 0.048,
          flip: s > 0,
          ...options,
        });
    const cleanLamp = roundCorners(lamp, last ? 0.12 : 0.22),
      window = [cleanLamp];
    const skin = roundCorners(
      [
        ...border
          .filter(([a, v]) => a > 0.012 || v < 0.05)
          .filter(([a, v]) => !(v > 0.97 && a < (last ? 0.23 : 0.1))),
        ...[...duct].reverse().slice(0, -1),
        duct[0],
      ],
      0.02,
    );
    // The center opening runs to the lower lip, forming a real opening between
    // the two cowls. Separate reflective bowls sit behind the upper openings.
    cut("nose", skin, 0, { holes: window });
    const inward = (loop, distance, mat) => {
      for (let i = 0; i < loop.length; i++) {
        const a = loop[i],
          c = loop[(i + 1) % loop.length];
        d.grid(
          mat,
          (u, v) => {
            const [x, y] = lerpPoint(a, c, u);
            return p(x, y, -v * distance);
          },
          3,
          2,
          "nose",
          s < 0,
        );
      }
    };
    inward(duct, 12, "innerCowl");
    cut("intake", duct, -12);
    {
      inward(cleanLamp, thick, "blackGloss");
      cut("blackGloss", cleanLamp, -thick);
      if (last) {
        const strip = [
          [0.42, 0.858],
          [0.54, 0.819],
          [0.72, 0.73],
          [0.842, 0.64],
          [0.889, 0.62],
          [0.812, 0.693],
          [0.73, 0.76],
          [0.55, 0.846],
          [0.45, 0.876],
        ];
        cut("positionLight", roundCorners(strip, 0.15), 0.14);
      } else {
        // Different-size chrome bowls and black aperture rims are visible
        // beyond the tinted polycarbonate, including the side lamp fluting.
        for (const [z, v, rad] of [
          [0.43, 0.718, early ? 8.2 : 6.8],
          [0.72, 0.636, early ? 9.6 : 8.4],
        ]) {
          const a = p(z, v, -2.4);
          const ring = (key, shift, r, depth) =>
            d.rod(
              key,
              [a[0] + shift, a[1], a[2]],
              [a[0] + shift + depth, a[1] - 0.12, a[2] + s * 0.35],
              r,
              r * 0.94,
              "nose",
              32,
            );
          ring("black", 0, rad + 0.8, 1.0);
          ring("reflectDark", 0.9, rad, 1.1);
          ring("brushed", 1.8, rad * 0.78, 0.35);
          ring("projector", 2.0, rad * 0.6, 1.0);
          d.orb(
            "periodLampSpark",
            [a[0] + 2.9, a[1] - 1.0, a[2] - s * 0.7],
            [0.68, 1.12, 1.32],
            [0, 0, 0],
            "nose",
          );
        }
        for (let k = 0; k < 4; k++) {
          const a = p(0.8 + k * 0.021, 0.575, -0.3),
            c = p(0.73 + k * 0.022, 0.705, -0.3);
          d.rod("reflectDark", a, c, 0.51, 0.43, "nose", 8);
        }
        cut("periodGlass", cleanLamp, 0.5);
      }
    }
    if (last) {
      // The optical projectors are below the position-light strips. Their
      // nacelles and the side air duct remain open on the street version.
      const aa = p(0.72, 0.96, -2.6);
      d.orb(
        "innerCowl",
        [aa[0] - 2, aa[1] + 4.2, aa[2]],
        [12, 12, 13],
        [0, 0, 0],
        "nose",
      );
      {
        d.rod(
          "blackGloss",
          aa,
          [aa[0] + 2, aa[1] + 3, aa[2] + s * 0.5],
          7.2,
          7,
          "nose",
          32,
        );
        d.rod(
          "brushed",
          [aa[0] + 2, aa[1] + 3, aa[2] + s * 0.5],
          [aa[0] + 2.4, aa[1] + 3, aa[2] + s * 0.5],
          5.6,
          5.6,
          "nose",
          32,
        );
        d.orb(
          "projector",
          [aa[0] + 2.7, aa[1] + 3.1, aa[2] + s * 0.5],
          [2.0, 5.15, 5.15],
          [0, 0, 0],
          "nose",
        );
      }
      if (e.year === 2018 || e.year === 2019)
        cut(
          "innerCowl",
          roundCorners(
            [
              [0, 0.1],
              [0.19, 0.12],
              [0.29, 0.23],
              [0.39, 0.52],
              [0.42, 0.78],
              [0.35, 0.71],
              [0, 0.67],
            ],
            0.08,
          ),
          0.31,
        );
      if (e.year === 2017)
        cut(
          "periodAccent",
          roundCorners(
            [
              [0.21, 0.2],
              [0.32, 0.25],
              [0.42, 0.42],
              [0.45, 0.72],
              [0.42, 0.83],
              [0.38, 0.7],
              [0.35, 0.47],
            ],
            0.1,
          ),
          0.38,
        );
    }
    // Wrap the flank around to the mask, with a dark inner liner under the
    // shoulder. This joins the front and side in orbit and from the saddle.
    for (const [key, v0, v1] of [
      ["nose", 0.38, 0.97],
      ["innerCowl", 0.69, 0.95],
    ]) {
      d.grid(
        key,
        (u, v) => {
          const ya = mix(v0, v1, v),
            f = p(0.98, ya, key === "innerCowl" ? -4 : 0.04),
            end = [
              xTip - w * (0.97 + 0.43 * (1 - v)),
              yTip - h * (0.28 - 0.42 * v),
              s * (key === "innerCowl" ? 69 : 77 + 3 * Math.sin(v * Math.PI)),
            ];
          return lerpPoint(f, end, u);
        },
        26,
        12,
        "nose",
        s < 0,
      );
    }
  }
  const [sx, sy] = S.screen;
  const wind = (v, z) => {
    const a = Math.abs(z),
      low = front(z < 0 ? -1 : 1, a * 0.64, 0.42 + 0.1 * a, -0.2);
    return [
      mix(sx - w * 0.07 * a * a, low[0], v) - w * 0.012 * Math.sin(Math.PI * v),
      mix(sy + h * 0.27 * a * a, low[1], v),
      z * mix(40, 50, v),
    ];
  };
  d.grid("windscreen", (u, v) => wind(v, 2 * u - 1), 42, 30, "nose");
  d.tube(
    "windrim",
    Array.from({ length: 19 }, (_, i) => wind(0, i / 9 - 1)),
    0.72,
    "nose",
  );
  for (const s of [-1, 1]) {
    d.tube(
      "innerCowl",
      Array.from({ length: 8 }, (_, j) => wind(j / 7, s)),
      1.65,
      "nose",
    );
    if (!e.race) {
      const base = wind(0.55, s),
        tip = [base[0] - w * 0.23, base[1] - h * 0.31, s * 108];
      d.orb("black", base, [5.0, 5.0, 5.4], [0, 0, 0], "nose");
      d.tube(
        "black",
        [
          base,
          [mix(base[0], tip[0], 0.44), mix(base[1], tip[1], 0.48), s * 79],
          tip,
        ],
        2.6,
        "nose",
      );
      d.orb("black", tip, [12.0, 5.5, 15.2], [0, s * 0.18, -0.24], "nose");
      d.orb(
        "reflectDark",
        [tip[0] - 1.4, tip[1] - 0.8, tip[2] + s * 0.2],
        [10.4, 4.55, 13.3],
        [0, s * 0.18, -0.24],
        "nose",
      );
      if (last)
        d.orb(
          "periodLens",
          [tip[0] + 1.6, tip[1] - 1, tip[2] + s * 1.8],
          [10.4, 2.4, 10.8],
          [0, s * 0.18, -0.24],
          "nose",
        );
    }
  }
  // A round tachometer and a separate rectangular LCD, under the windscreen.
  const gx = sx + 4,
    gy = sy + h * 0.69;
  d.orb("black", [gx, gy, 0], [7.0, 14, 30], [0, 0, 0.3]);
  d.orb("frameDark", [gx - 1.8, gy - 1.4, -6], [4.2, 12, 14], [0, 0, 0.3]);
  d.orb("black", [gx - 2.35, gy - 1.1, -6], [3.65, 11.2, 12.8], [0, 0, 0.31]);
  for (let i = 0; i < 18; i++) {
    const a = ((i / 17) * 1.5 + 0.22) * Math.PI,
      at = (r) => [gx - 4.3, gy + Math.cos(a) * r * 0.7, -6 + Math.sin(a) * r];
    d.rod(
      i > 14 ? "red" : "white",
      at(10),
      at(i % 3 === 0 ? 7.9 : 8.9),
      0.42,
      0.42,
      "nose",
      7,
    );
  }
  d.rod(
    "red",
    [gx - 4.7, gy, -6],
    [gx - 4.8, gy + 2, -13],
    0.54,
    0.3,
    "nose",
    7,
  );
  d.orb("display", [gx - 2.5, gy + 0.4, 14], [3.7, 7.55, 10.9], [0, 0, 0.32]);
}
function exhaust(b, e) {
  const S = periodShapes[e.shape],
    d = r6PanelDrafts(b, reader(S, e.frontRadius), U),
    late = e.shape === "fourth";
  // End cap, shell and inlet are located on the exhaust side of the drawing.
  // The first two road generations carry their silencer up beside the rear
  // wheel. The 2017-21 outlet instead emerges low beside the swingarm.
  const [inlet, outlet, elbow, top] =
    e.shape === "first"
      ? [
          [267, 230, 77],
          [142, 163, 91],
          [334, 270, 67],
          [290, 218, 69],
        ]
      : e.shape === "second"
        ? [
            [274, 213, 78],
            [202, 157, 91],
            [327, 251, 65],
            [281, 184, 66],
          ]
        : [
            [145, 171, 77],
            [64, 142, 89],
            [183, 187, 66],
            [122, 137, 68],
          ];
  const line = (t) => lerpPoint(inlet, outlet, t),
    rad = late ? 21.5 : 23.6;
  d.tube(
    "brushed",
    [elbow, lerpPoint(elbow, inlet, 0.35), lerpPoint(elbow, inlet, 0.7), inlet],
    late ? 9.8 : 9.1,
  );
  d.rod("cast", line(-0.04), line(0.06), 12, rad * 0.95, "muffler", 36);
  d.rod("muffler", line(0.035), line(0.95), rad * 0.94, rad, "muffler", 52);
  d.rod(
    "brushed",
    line(0.041),
    line(0.062),
    rad * 0.96,
    rad * 0.96,
    "muffler",
    48,
  );
  d.rod("muffler", line(0.946), line(0.99), rad + 0.55, rad - 1, "muffler", 48);
  d.rod("brushed", line(0.99), line(1.0), rad - 1, rad * 0.84, "muffler", 48);
  d.rod(
    "cast",
    line(1.001),
    line(1.003),
    rad * 0.77,
    rad * 0.77,
    "muffler",
    48,
  );
  d.rod(
    "intake",
    line(1.004),
    line(1.005),
    rad * 0.52,
    rad * 0.52,
    "muffler",
    40,
  );
  d.rod(
    "brushed",
    line(0.44),
    line(0.465),
    rad + 0.19,
    rad + 0.23,
    "muffler",
    52,
  );
  d.rod("alu", line(0.45), top, 2.65, 3.4);
  d.rod("brushed", top, [top[0], top[1], top[2] + 3], 2.9, 2.9, "muffler", 8);
}
function buildBody(b, e) {
  const S = periodShapes[e.shape],
    d = r6PanelDrafts(b, reader(S, e.frontRadius), U);
  tankAndTail(b, d, S, e);
  lowerBody(b, d, S, e);
  frontEnd(b, d, S, e);
}
export function periodStudy(year) {
  const row = periodYears[year];
  if (!row) return;
  const [shape, finish, color, lower, rim, ink, fender, keyline, scheme] = row,
    race = year === 2021;
  const frontRadius = year < 2005 ? 0.2879 : 0.3;
  return {
    year,
    shape,
    color,
    lower,
    rim,
    ink,
    scheme,
    race,
    frontRadius,
    periodBody: buildBody,
    mufflerBody: exhaust,
    wheelbase: shape === "fourth" ? 1375 : year === 2005 ? 1385 : 1380,
    rotor: year <= 2004 ? 0.149 : year === 2005 ? 0.155 : 0.16,
    frontMarking: year < 2005 ? "120/60  ZR 17  M/C" : undefined,
    pistonCap:
      year <= 2004 ? 0x466283 : shape === "fourth" ? 0xbac0c3 : undefined,
    name: periodShapes[shape].code + " · " + finish,
    configure(b) {
      b.mats.fender.color.setHex(fender);
      if (year === 2003)
        (b.mats["left-panel"].color.setHex(0x292b31),
          b.mats["right-panel"].color.setHex(0x292b31));
      for (const id of [
        "left-panel",
        "right-panel",
        "nose",
        "tank",
        "tail",
        "fender",
      ]) {
        const m = b.mats[id];
        m.metalness = 0.28;
        m.roughness = 0.27;
        m.clearcoat = 0.7;
        m.clearcoatRoughness = 0.22;
      }
      if (shape === "first") b.mats.gold.color.setHex(0x797c81);
      if (shape === "fourth")
        b.mats.gold.color.setHex(year < 2020 ? 0xb38943 : 0x38393c);
      b.material("periodAccent", ink, 0.28, 0.34);
      b.material("periodKeyline", keyline, 0.37, 0.35);
      b.material("periodRedLed", 0xb7101c, 0.1, 0.23, {
        emissive: 0x5e0712,
        emissiveIntensity: 0.36,
      });
      b.material("periodLens", 0x8b826e, 0.27, 0.21);
      b.material("periodGlass", 0x6c8293, 0.18, 0.18, {
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      });
      b.material("periodLampSpark", 0xdee0df, 0.18, 0.22);
      b.material("periodPlate", 0xafb0ab, 0.18, 0.46);
      b.decal(
        "periodR6",
        "R6",
        "italic bold 139px Arial",
        year >= 2020 ? "#253782" : "#d1d3d5",
      );
    },
  };
}
