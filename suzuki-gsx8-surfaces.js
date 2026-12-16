import { addEngineSkins } from "./suzuki-gsx8-detail.js";
import * as T from "./vendor/three.module.js";
import { studioBuilder } from "./r6-studio-model.js";
import { rallyTools } from "./kove-450-rally-geometry.js";
import { referenceProfiles } from "./suzuki-gsx8-profiles.js";
import { addSuzukiRunning } from "./suzuki-gsx8-running.js";

const sides = [-1, 1],
  tau = Math.PI * 2;
const ids = [
  "tank",
  "nose",
  "left-panel",
  "right-panel",
  "tail",
  "seat",
  "fender",
  "belly",
  "front-rim",
  "rear-rim",
  "muffler",
];
const labels = [
  "Depósito",
  "Máscara del faro",
  "Carenado izquierdo",
  "Carenado derecho",
  "Colín",
  "Tapizado",
  "Guardabarros delantero",
  "Quilla",
  "Rin delantero",
  "Rin trasero",
  "Protector del escape",
];
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
function setup(b, r, c) {
  for (let i = 0; i < ids.length; i++) {
    const id = ids[i];
    if (id === "belly" && !r.belly) continue;
    const seat = id === "seat",
      metal = id.includes("rim") || id === "muffler";
    const m = b.paint(id, labels[i], parseInt(c.colors[i], 16), {
      roughness: seat ? 0.83 : metal ? 0.38 : 0.275,
      metalness: seat ? 0.02 : metal ? 0.63 : 0.32,
      clearcoat: seat ? 0 : metal ? 0.18 : 0.61,
      clearcoatRoughness: 0.22,
    });
    if (seat) b.grain(m, 7, 4, 0.00025);
  }
  for (const [name, color, metal = 0.3, rough = 0.45] of [
    ["frame", 0x24262b, 0.47, 0.44],
    ["engine", 0x303539, 0.6, 0.48],
    ["cast", 0x373c40, 0.54, 0.43],
    ["case", 0x454749, 0.58, 0.47],
    ["mutedCase", 0x26292b, 0.36, 0.64],
    ["poly", 0x202228, 0.13, 0.61],
    ["tyre", 0x242425, 0.02, 0.8],
    ["tread", 0x36363a, 0.03, 0.77],
    ["radiator", 0x292b2c, 0.59, 0.52],
    ["cooler", 0x484c4a, 0.67, 0.47],
    ["spring", 0x787c79, 0.61, 0.41],
    ["anodized", 0x34383d, 0.65, 0.31],
    ["gold", 0xc99542, 0.73, 0.28],
    ["bolt", 0x9d9da1, 0.7, 0.3],
    ["bronze", 0x998e76, 0.66, 0.35],
    ["aluminium", 0xb5b6b8, 0.74, 0.34],
    ["polished", 0xd5d8d9, 0.89, 0.22],
    ["chain", 0x66635b, 0.69, 0.44],
    ["exhaust", 0x8b785d, 0.79, 0.4],
    ["rubber", 0x17191c, 0.08, 0.77],
    ["lens", 0xa8b7c5, 0.73, 0.16],
    ["crystal", 0xd7e2e9, 0.53, 0.15],
    ["lightBody", 0x242931, 0.53, 0.27],
    ["tailLens", 0x911d25, 0.25, 0.27],
    ["indicator", 0xb68849, 0.31, 0.25],
    ["stitch", 0x5b5a5a, 0.12, 0.7],
    ["dashboard", 0x41545c, 0.32, 0.24],
  ])
    b.material(name, color, metal, rough);
  b.material("screen", 0xb5c3ce, 0.16, 0.18, {
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
  });
  b.material("glass", 0xb5c7d3, 0.16, 0.15, {
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
  });
}
function bounds(poly) {
  const x = poly.map((p) => p[0]),
    y = poly.map((p) => p[1]);
  return [Math.min(...x), Math.max(...x), Math.min(...y), Math.max(...y)];
}
function intervals(poly, x) {
  const ys = [];
  poly.forEach(([ax, ay], i) => {
    const [bx, by] = poly[(i + 1) % poly.length];
    if ((ax <= x && bx > x) || (bx <= x && ax > x))
      ys.push(lerp(ay, by, (x - ax) / (bx - ax)));
  });
  ys.sort((a, b) => a - b);
  return [ys[0], ys.at(-1)];
}
function shapeField(
  poly,
  w,
  exponent = 0.68,
  stationWidth = (t) => 0.25 + 0.75 * Math.sin(Math.PI * t) ** 0.42,
) {
  const [xmin, xmax] = bounds(poly);
  function at(x) {
    const t = Math.max(0.001, Math.min(0.999, (x - xmin) / (xmax - xmin)));
    const [top, bottom] = intervals(poly, lerp(xmin, xmax, t));
    return { top, bottom, z: w * stationWidth(t), t };
  }
  function depth(x, y) {
    const { top, bottom, z } = at(x);
    const n = Math.min(
      0.999,
      Math.abs((2 * y - top - bottom) / (bottom - top || 1)),
    );
    return z * Math.max(0.001, 1 - n ** (2 / exponent)) ** (exponent / 2);
  }
  return { at, depth, xmin, xmax, exp: exponent };
}
function volume(d, key, poly, w, exp, profile, id = key) {
  const sh = shapeField(poly, w, exp, profile);
  d.grid(
    key,
    72,
    32,
    (u, v) => {
      const x = lerp(sh.xmin + 0.02, sh.xmax - 0.02, u),
        { top, bottom, z } = sh.at(x),
        a = tau * v,
        c = Math.cos(a),
        s = Math.sin(a);
      return [
        x,
        (top + bottom) / 2 -
          ((bottom - top) / 2) * Math.sign(c) * Math.abs(c) ** exp,
        z * Math.sign(s) * Math.abs(s) ** exp,
      ];
    },
    id,
  );
  for (const side of [0, 1]) {
    const x = side ? sh.xmax - 0.02 : sh.xmin + 0.02,
      { top, bottom, z } = sh.at(x);
    d.grid(
      key,
      26,
      2,
      (u, v) => {
        const a = tau * u,
          c = Math.cos(a),
          s = Math.sin(a);
        return [
          x,
          (top + bottom) / 2 -
            ((bottom - top) / 2) * v * Math.sign(c) * Math.abs(c) ** exp,
          z * v * Math.sign(s) * Math.abs(s) ** exp,
        ];
      },
      id,
    );
  }
  return sh;
}
function illustration(b, material, name, mesh, id, draw) {
  if (typeof document === "undefined") return;
  const g = mesh.geometry,
    ps = g.attributes.uv;
  if (!ps) return;
  const canvas = document.createElement("canvas");
  canvas.width = 1152;
  canvas.height = 648;
  const c = canvas.getContext("2d");
  if (!c) return;
  c.scale(1.5, 1.5);
  draw(c);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 8;
  b.material(name, 0xffffff, 0.2, 0.39, {
    map: tex,
    transparent: true,
    alphaTest: 0.28,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });
  const clone = g.clone(),
    uv = clone.attributes.uv;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, (uv.getX(i) * 720) / 768, 1 - ((1 - uv.getY(i)) * 480) / 432);
  b.add(name, clone, id);
}
function text(c, t, x, y, w, h, color, side, slant = 0) {
  c.save();
  c.translate(x, y);
  if (side < 0) {
    c.translate(w, 0);
    c.scale(-1, 1);
  }
  c.transform(1, slant, -0.13, 1, 0, 0);
  c.fillStyle = color;
  c.font = "900 " + h + "px Arial, sans-serif";
  c.scale(w / c.measureText(t).width, 1);
  c.fillText(t, 0, 0);
  c.restore();
}
function stripe(c, col, pts) {
  c.fillStyle = col;
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fill();
}
function outlineArt(b, d, key, poly, s, dep, draw, name) {
  const mesh = d.skin(key, poly, s, (x, y) => dep(x, y) + 0.22, {
    n: 9,
    owner: key,
  });
  illustration(b, key, name, mesh, key, draw);
  b.root.remove(mesh);
  mesh.geometry.dispose();
}
const fadeWidth = (t) => 0.18 + 0.82 * Math.sin(Math.PI * t) ** 0.45;
const saddleWidth = (t) => 0.39 + 0.58 * Math.sin(Math.PI * t) ** 0.32;
function bodySolids(b, d, r, c, unit) {
  const k = c.file,
    twin = k.startsWith("gsx8"),
    retro = k === "gsx8-t" || k === "gsx8-tt",
    racer = k === "gsx8-r" || k === "1000-r" || k === "hayabusa-2026",
    busa = k === "hayabusa-2026";
  const tw = (busa ? 0.205 : retro ? 0.172 : racer ? 0.184 : 0.175) / unit;
  const tank = volume(
    d,
    "tank",
    r.tank,
    tw,
    busa ? 0.82 : retro ? 0.88 : 0.66,
    (t) => 0.22 + 0.78 * Math.sin(Math.PI * t) ** 0.47,
  );
  const tail = volume(
    d,
    "tail",
    r.tail,
    (busa ? 0.152 : retro ? 0.119 : 0.124) / unit,
    0.65,
    fadeWidth,
  );
  const seat = volume(
    d,
    "seat",
    r.seat,
    (busa ? 0.151 : 0.143) / unit,
    0.63,
    saddleWidth,
  );
  const [tx0, tx1, ty0] = bounds(r.tank),
    [sx0, sx1] = bounds(r.seat);
  const gap = [];
  for (let i = 0; i < 11; i++) {
    const x = lerp(tx0 + 0.8, tx1 - 1, i / 10),
      a = tank.at(x);
    gap.push([x, a.bottom - 5, a.bottom + 8, a.z * 0.79]);
  }
  d.loft("poly", gap, 0.61);
  const base = [];
  for (let i = 0; i < 12; i++) {
    const x = lerp(sx0 + 1, sx1 - 1, i / 11),
      a = seat.at(x);
    base.push([x, a.bottom - 2, a.bottom + 3.5, a.z * 0.89]);
  }
  d.loft("poly", base, 0.68);
  const capX = lerp(tx0, tx1, 0.64),
    capY = tank.at(capX).top - 0.1;
  d.rod("poly", [capX, capY, 0], [capX, capY - 1, 0], 5.0, 4.8, 29, "tank");
  d.rod(
    "aluminium",
    [capX, capY - 0.8, 0],
    [capX, capY - 1.1, 0],
    4.2,
    3.9,
    29,
    "tank",
  );
  d.rod(
    "cast",
    [capX, capY - 1.0, 0],
    [capX, capY - 1.4, 0],
    2.9,
    2.9,
    21,
    "tank",
  );
  for (const s of sides) {
    const art = (ctx) => {
      const dark =
        busa || k === "gsx8-tt" || k === "1000-r" ? "#dededf" : "#24282b";
      text(
        ctx,
        "SUZUKI",
        lerp(tx0, tx1, 0.47),
        ty0 + (retro ? 13 : 15),
        retro ? 39 : 27,
        retro ? 5.9 : 4.8,
        dark,
        s,
        0.025,
      );
      if (k === "gsx8-tt") {
        for (const [delta, col] of [
          [0, "#a92a32"],
          [9, "#e5a831"],
        ])
          stripe(ctx, col, [
            [425 + delta, 126],
            [432 + delta, 125],
            [444 + delta, 153],
            [437 + delta, 155],
          ]);
      }
    };
    outlineArt(b, d, "tank", r.tank, s, tank.depth, art, "tank-art" + s);
    const tailTop = tail.at(lerp(tail.xmin, tail.xmax, 0.31));
    const ax = lerp(tail.xmin, tail.xmax, 0.29);
    outlineArt(
      b,
      d,
      "tail",
      r.tail,
      s,
      tail.depth,
      (c2) => {
        text(
          c2,
          retro ? (k === "gsx8-tt" ? "8TT" : "8T") : "SUZUKI",
          ax,
          tailTop.top + 6,
          retro ? 10 : 14,
          4,
          "#c2c8ce",
          s,
        );
      },
      "tail-art" + s,
    );
    const seam = [];
    for (let i = 2; i < 37; i++) {
      const x = lerp(sx0, sx1, i / 38),
        a = seat.at(x),
        y = lerp(a.top, a.bottom, 0.54);
      seam.push([x, y, s * (seat.depth(x, y) + 0.13)]);
    }
    d.tube("stitch", seam, 0.24, 50, "seat");
    if (retro) {
      const a = seat.at(sx0 + 23);
      d.tube(
        "stitch",
        Array.from({ length: 17 }, (_, i) => {
          const z = -a.z + (i * a.z) / 8;
          return [
            sx0 + 23,
            a.top + (a.bottom - a.top) * 0.25 * (Math.abs(z) / a.z) ** 2,
            z,
          ];
        }),
        0.32,
        22,
        "seat",
      );
    }
  }
  const pan = r.panel,
    [px0, px1, py0, py1] = bounds(pan);
  const z = (x) => Math.max(0.1, Math.min(0.99, (x - px0) / (px1 - px0)));
  const pdepth = (x, y) =>
    (retro ? 29 : 34) +
    (retro ? 3 : 11) * Math.sin(Math.PI * z(x)) -
    (y - py0) * (0.012 + (busa ? 0.006 : 0.002)) +
    2 * Math.sin(((y - py0) / (py1 - py0)) * Math.PI);
  const vents =
    k === "gsx8-r"
      ? [
          [
            [451, 151],
            [489, 146],
            [524, 140],
            [532, 144],
            [503, 151],
            [476, 157],
            [453, 158],
          ],
        ]
      : k === "1000-r"
        ? [
            [
              [412, 182],
              [425, 171],
              [450, 165],
              [470, 165],
              [462, 172],
              [438, 182],
              [428, 190],
            ],
          ]
        : busa
          ? [
              [
                [450, 243],
                [463, 212],
                [482, 192],
                [503, 185],
                [490, 204],
                [470, 232],
              ],
              [
                [422, 254],
                [436, 240],
                [454, 234],
                [445, 245],
                [431, 255],
              ],
            ]
          : [];
  for (const s of sides) {
    const id = s > 0 ? "right-panel" : "left-panel";
    const m = d.skin(id, pan, s, pdepth, {
      holes: vents,
      n: 8,
      thickness: 3.3,
    });
    for (const vent of vents)
      d.skin("radiator", vent, s, (x, y) => pdepth(x, y) - 3.7, {
        owner: id,
        n: 4,
      });
    if (retro) {
      const cx = 458,
        cy = 186;
      d.skin(
        "cast",
        [
          [442, 168],
          [477, 173],
          [472, 178],
          [446, 173],
        ],
        s,
        (x, y) => pdepth(x, y) + 0.45,
        { owner: id },
      );
      d.disc("poly", cx, cy, s * (pdepth(cx, cy) + 0.8), 7.2, 1.3, 28);
      d.disc("aluminium", cx, cy, s * (pdepth(cx, cy) + 1.5), 6.1, 0.45, 28);
      d.disc("cast", cx, cy, s * (pdepth(cx, cy) + 1.9), 5.25, 0.45, 28);
    }
    illustration(b, id, "panel-art" + s, m, id, (ctx) => {
      if (retro) {
        text(ctx, "8", 455, 189, 5.6, 7.4, "#e2e5e6", s);
        return;
      }
      if (k === "gsx8-r") {
        stripe(ctx, "#2389c6", [
          [444, 180],
          [457, 174],
          [474, 172],
          [491, 174],
          [500, 176],
          [489, 178],
          [472, 178],
          [460, 183],
          [477, 183],
          [489, 181],
          [485, 186],
          [471, 192],
          [456, 196],
          [462, 187],
          [448, 187],
        ]);
        text(ctx, "8R", 456, 203, 32, 13, "#247ab9", s, -0.21);
        text(ctx, "SUZUKI", 434, 117, 38, 6.2, "#23282b", s, 0.18);
      } else if (busa) {
        text(ctx, "隼", 505, 243, 44, 36, "#929398", s, -0.12);
        stripe(ctx, "#a82a3f", [
          [394, 285],
          [439, 266],
          [490, 237],
          [539, 207],
          [561, 190],
          [557, 196],
          [506, 237],
          [457, 268],
          [400, 288],
        ]);
      } else if (k === "1000-r") {
        stripe(ctx, "#193d8e", [
          [404, 179],
          [431, 161],
          [472, 156],
          [509, 150],
          [502, 158],
          [471, 165],
          [432, 168],
        ]);
        stripe(ctx, "#ae2738", [
          [416, 178],
          [432, 170],
          [449, 168],
          [439, 173],
          [422, 180],
        ]);
        text(ctx, "1000", 418, 191, 22, 6, "#23292d", s, 0.13);
        text(ctx, "SUZUKI", 474, 151, 38, 6.8, "#e6eaf0", s, 0.12);
      } else if (k === "gsx8-s") {
        text(ctx, "8S", 497, 178, 30, 19, "#dfe7e9", s, -0.02);
      } else {
        text(
          ctx,
          k === "1000-gx" ? "GX" : "GSX-S",
          k === "1000-gx" ? 481 : 449,
          k === "1000-gx" ? 163 : 193,
          k === "1000-gx" ? 34 : 29,
          9,
          "#202d44",
          s,
          0.14,
        );
      }
    });
  }
  if (r.belly) {
    const [x0, x1, y0, y1] = bounds(r.belly);
    const dep = (x, y) =>
      30 +
      6 * Math.sin(Math.PI * Math.max(0, Math.min(1, (x - x0) / (x1 - x0)))) -
      (y - y0) * 0.045;
    for (const s of sides) {
      const m = d.skin("belly", r.belly, s, dep, { n: 6, thickness: 3 });
      if (k === "gsx8-r")
        illustration(b, "belly", "belly-art" + s, m, "belly", (ctx) =>
          text(ctx, "SUZUKI", 423, 267, 53, 9.6, "#171d24", s, 0.035),
        );
    }
    const lower = r.belly
      .filter(([x, y]) => y > y1 - 7)
      .sort((a, b) => a[0] - b[0]);
    if (lower.length > 1) {
      d.grid("belly", 25, 8, (u, v) => {
        const x = lerp(lower[0][0], lower.at(-1)[0], u);
        const ab = intervals(
          r.belly,
          Math.min(x1 - 0.07, Math.max(x0 + 0.07, x)),
        );
        return [
          x,
          ab[1] - 0.2 + 1.6 * Math.sin(Math.PI * v),
          (2 * v - 1) * dep(x, ab[1]),
        ];
      });
    }
  }
  // Formed heat shields follow the measured original outlet on each machine.
  const mp = r.muffler,
    [mx0, mx1, my0, my1] = bounds(mp);
  for (const s of busa ? sides : [1]) {
    const mw = (x, y) =>
      (busa ? 46 : rrType(k) ? 44 : 34) +
      3.5 *
        Math.sin((Math.PI * (x - mx0)) / (mx1 - mx0)) *
        (1 - Math.min(1, Math.abs(2 * y - my1 - my0) / (my1 - my0)));
    d.skin("muffler", mp, s, mw, { n: 6, thickness: 7 });
    const a = mp[0],
      h = mp.at(-1);
    d.tube(
      "aluminium",
      [
        [a[0] + 1, a[1] + 1, s * (mw(a[0], a[1]) + 1)],
        [
          lerp(a[0], h[0], 0.46),
          lerp(a[1], h[1], 0.46),
          s * (mw((a[0] + h[0]) / 2, (a[1] + h[1]) / 2) + 1.5),
        ],
        [h[0] + 1, h[1] - 1, s * mw(h[0], h[1])],
      ],
      0.85,
      16,
      "muffler",
    );
    for (const u of [0.28, 0.81]) {
      const x = lerp(mx0, mx1, u),
        [ya, yb] = intervals(mp, x);
      d.disc(
        "bolt",
        x,
        lerp(ya, yb, 0.63),
        s * (mw(x, lerp(ya, yb, 0.63)) + 0.8),
        1.25,
        1,
        7,
      );
    }
    if (busa || rrType(k)) {
      const core = [];
      for (let i = 0; i < 13; i++) {
        const x = lerp(mx0 + 0.6, mx1 - 0.5, i / 12),
          [y0, y1] = intervals(mp, x);
        core.push([
          x,
          y0 - 0.4,
          y1 + 1.8,
          9 + 3 * Math.sin((i / 12) * Math.PI),
        ]);
      }
      const shifted = rallyTools(
        b,
        ([x, y, z]) => c.P([x, y, z + s * 35]),
        unit,
      );
      shifted.loft("cast", core, 0.69, "muffler");
    }
  }
}
const rrType = (k) => k === "1000-r";
function faceGrid(d, material, id, fn, x0, y0, extent, depth = 0) {
  const [w, h] = extent;
  d.grid(
    material,
    22,
    12,
    (u, v) => fn((u - 0.5) * 2 * w, x0, y0 + (v - 0.5) * 2 * h, depth),
    id,
  );
}
function lenses(d, id, xc, yc, w, h, flat, slant, ovalFace = false) {
  const contour = (a) => {
    const s = Math.sin(a),
      co = Math.cos(a);
    return [
      w * Math.sign(co) * Math.abs(co) ** (ovalFace ? 0.69 : 1),
      h * Math.min(flat, Math.sign(s) * Math.abs(s) ** (ovalFace ? 0.73 : 1)),
    ];
  };
  const ring = (key, ratioA, ratioB, da, db) =>
    d.grid(
      key,
      58,
      5,
      (u, v) => {
        const [z, y] = contour(u * tau),
          r = lerp(ratioA, ratioB, v);
        return [xc + lerp(da, db, v) - y * r * slant, yc + y * r, z * r];
      },
      id,
    );
  ring("poly", 0.89, 1, -6, -0.4);
  ring("aluminium", 1, 0.95, -0.4, 0.7);
  ring("lightBody", 0.95, 0.86, 0.7, 0.1);
  ring("lens", 0.86, 0, 0.2, -3.1);
  for (const sign of [-1, 1])
    for (let i = 0; i < 7; i++) {
      const x = ((i - 3) / 3.55) * w;
      const ymax = h * Math.sqrt(Math.max(0.01, 1 - (x / w) ** 2)) * 0.63,
        top = sign < 0 ? -0.8 * ymax : 1.2;
      const lo = sign < 0 ? -1.5 : ymax * 0.78;
      d.grid(
        i % 2 ? "lens" : "crystal",
        4,
        6,
        (u, v) => {
          const z = x + (u - 0.5) * w * 0.19,
            y = lerp(top, lo, v);
          return [
            xc - y * slant - 0.7 + 1.5 * Math.sin(u * Math.PI),
            yc + y,
            z,
          ];
        },
        id,
      );
    }
  d.rod(
    "lightBody",
    [xc + 0.5, yc + 1, -w * 0.91],
    [xc + 0.5, yc + 1, w * 0.91],
    Math.max(0.6, h * 0.092),
    Math.max(0.6, h * 0.092),
    14,
    id,
  );
  d.rod(
    "crystal",
    [xc + 0.8, yc - 1.15, -w * 0.84],
    [xc + 0.8, yc - 1.15, w * 0.84],
    Math.max(0.4, h * 0.045),
    Math.max(0.4, h * 0.045),
    11,
    id,
  );
  ring("glass", 0.91, 0, 1.1, 2.25);
}
function frontAndCockpit(b, d, r, c, unit) {
  const k = c.file,
    retro = k === "gsx8-t" || k === "gsx8-tt",
    tt = k === "gsx8-tt",
    racer = k === "1000-r" || k === "gsx8-r",
    busa = k === "hayabusa-2026",
    tour = k === "1000-gx",
    naked = !retro && !racer && !busa && !tour;
  const [x0, x1, y0, y1] = bounds(r.nose),
    [hx, hy] = r.head,
    headWd = (retro ? 0.08 : busa ? 0.146 : racer ? 0.115 : 0.093) / unit;
  const [rx, ry, fx, fy] = r.axles;
  const sx = r.fork[0],
    sy = r.fork[1];
  const noseGap = () => 0.38;
  if (retro) {
    const radius = 0.08 / unit,
      cx = tt ? x1 - 2 : x1 - 1;
    for (const s of sides) {
      d.rod(
        "frame",
        [sx + 1, sy + 16, s * 17],
        [cx - 11, hy, s * 15],
        1.75,
        2.15,
        15,
        "nose",
      );
      d.disc("bolt", cx - 8, hy, s * 14, 2.0, 1.2, 8);
    }
    d.grid("nose", 48, 18, (u, v) => {
      const a = u * tau,
        t = lerp(0.23, 1, v);
      return [
        cx - 13 + v * 12,
        hy + radius * Math.min(0.78, Math.sin(a)) * t,
        radius * Math.cos(a) * t,
      ];
    });
    lenses(d, "nose", cx, hy, radius, radius, 0.82, -0.11);
    if (tt) {
      for (const s of sides) {
        const f = (u, v) => {
          const angle = lerp(-1.22, 1.25, u);
          const near = [
            cx - 1 + Math.sin(angle) * 1.0,
            hy + radius * Math.sin(angle),
            s * radius * Math.cos(angle),
          ];
          const ea = [
            lerp(cx - 21, cx - 10, Math.cos(angle)),
            hy + (radius + 8) * Math.sin(angle) - 3,
            s * (radius + 10) * Math.cos(angle),
          ];
          return near.map((n, i) => lerp(n, ea[i], v));
        };
        d.grid("nose", 36, 11, f);
        const dep = (x, y) => 23 + 3 * Math.sin(((y - 91) / 62) * Math.PI);
        const sidePoly = [
          [459, 80],
          [467, 75],
          [485, 83],
          [513, 95],
          [529, 103],
          [532, 111],
          [527, 146],
          [517, 154],
          [484, 152],
          [475, 140],
          [470, 115],
        ];
        const mm = d.skin("nose", sidePoly, s, dep, { thickness: 3.5, n: 7 });
        illustration(b, "nose", "retro-cowl" + s, mm, "nose", (ctx) => {
          for (const [off, col] of [
            [0, "#b12c38"],
            [5, "#e5a72c"],
          ])
            stripe(ctx, col, [
              [484 + off, 99],
              [489 + off, 99],
              [503 + off, 116],
              [499 + off, 116],
            ]);
        });
      }
      d.grid(
        "screen",
        33,
        16,
        (u, v) => {
          const w = 2 * u - 1;
          return [
            lerp(505, 466, v) - 5 * w * w,
            lerp(97, 70, v) + 10 * w * w,
            w * lerp(24, 21, v),
          ];
        },
        "nose",
      );
    }
  } else {
    const centerCurve = (u, v, s) => {
      const hSpan = y1 - y0,
        z = v * headWd;
      const yy = y0 + hSpan * u + 3.6 * v * v;
      const x =
        lerp(x0 + (x1 - x0) * 0.51, x1, u) +
        9 * Math.sin(u * Math.PI) -
        (busa ? 13 : racer ? 17 : 10) * v ** 1.8;
      return [x, yy, s * z * (0.61 + 0.43 * Math.sin(0.4 + Math.PI * u * 0.8))];
    };
    for (const s of sides) {
      d.grid("nose", 38, 18, (u, v) => centerCurve(u, v, s));
      const under = d.skin(
        "nose",
        r.nose,
        s,
        (x, y) =>
          headWd *
          (0.72 +
            0.18 * Math.sin((Math.PI * (x - x0)) / (x1 - x0)) -
            0.22 * Math.max(0, (x - x1 + 14) / 14)),
        { n: 8, thickness: 4 },
      );
      d.grid(
        "poly",
        33,
        10,
        (u, v) => {
          const p = centerCurve(u, 1, s);
          return [p[0] - v * 9, p[1] + v * 3, p[2] * lerp(1, 0.49, v)];
        },
        "nose",
      );
      if (busa || racer || tour) {
        const mouth = (u, v) => {
          const w = lerp(0.28, 0.98, u),
            a = lerp(-1, 1, v);
          const xx = lerp(x1 - 4, x1 - (busa ? 25 : 17), u) + 2.1 * (1 - a * a);
          return [
            xx,
            hy +
              4 -
              (busa ? 7 : 8) * u +
              (busa ? 6 : 3.4) * a * Math.sin(Math.PI * u) ** 0.62,
            s * w * headWd,
          ];
        };
        d.grid("poly", 28, 9, mouth, "nose");
        d.grid(
          "radiator",
          28,
          9,
          (u, v) => {
            const p = mouth(u * 0.9 + 0.05, v * 0.58 + 0.22);
            p[0] += 0.37;
            return p;
          },
          "nose",
        );
        if (busa)
          d.grid(
            "crystal",
            32,
            4,
            (u, v) => {
              const w = lerp(0.41, 0.93, u);
              return [
                x1 - 3 - 18 * u,
                hy + 3 - 12 * u + v * 1.3,
                s * w * headWd,
              ];
            },
            "nose",
          );
      }
    }
    const ly = busa ? hy + 2 : hy + 0.6;
    const hPoint = Math.min(0.9, Math.max(0.2, (ly - y0) / (y1 - y0)));
    const lx = centerCurve(hPoint, 0, 1)[0] + 1.7;
    // The vertically stacked projectors grow out of a single black carrier.
    for (const sign of sides)
      d.grid(
        "lightBody",
        26,
        13,
        (u, v) => {
          const level = lerp(
            Math.max(0, hPoint - 0.37),
            Math.min(0.99, hPoint + 0.32),
            u,
          );
          const p = centerCurve(
            level,
            v * (0.24 + 0.1 * Math.sin(Math.PI * u)),
            sign,
          );
          p[0] += 0.55;
          return p;
        },
        "nose",
      );
    if (busa) {
      lenses(d, "nose", lx - 2, ly + 1, 6.8, 9.4, 0.91, -0.32, true);
      d.grid(
        "crystal",
        15,
        4,
        (u, v) => [lx - 5 - 1.2 * v, ly - 9.3 + 2.1 * v, (u - 0.5) * 12],
        "nose",
      );
    } else {
      for (const [j, dy] of [
        [0, -5.5],
        [1, 4.5],
      ]) {
        const w = naked ? 5.9 : racer ? 5.3 : 6.0,
          h = naked ? 4.5 : 4.0;
        lenses(d, "nose", lx + j * 0.8, ly + dy, w, h, 0.9, -0.19, true);
      }
    }
    if (racer || busa || tour) {
      const ytop = tour
          ? ry - (r.dims[3] - 0.31) / unit + 2
          : racer
            ? k === "1000-r"
              ? 60
              : 48
            : 83,
        xtop = tour ? x0 + 67 : racer ? (k === "1000-r" ? 488 : 499) : 499;
      const lowX = busa ? x1 - 32 : racer ? x1 - 28 : x1 - 21,
        lowY = hy - (busa ? 21 : 17);
      const ws = (u, v) => {
        const w = 2 * u - 1;
        return [
          lerp(lowX, xtop, v) -
            Math.abs(w) ** 2 * 9 +
            2.3 * Math.sin(v * Math.PI),
          lerp(lowY, ytop, v) + Math.abs(w) ** 2 * 9,
          w * headWd * lerp(0.7, 0.61, v),
        ];
      };
      d.grid("screen", 35, 28, ws, "nose");
      d.grid(
        "poly",
        32,
        9,
        (u, v) => {
          const p = ws(u, 0.33 * v);
          p[0] -= 1.2;
          return p;
        },
        "nose",
      );
      d.tube(
        "aluminium",
        Array.from({ length: 13 }, (_, i) => ws(i / 12, 1)),
        0.37,
        22,
        "nose",
      );
    }
  }
  // Separate crown, control reservoirs, levers, switchgear and upper display.
  for (const s of sides) {
    d.tube(
      "anodized",
      [
        [sx - 3, sy + 7, 0],
        [sx - 3, sy + 5, s * 13],
        [sx - 8, sy - 3, s * 20],
        [sx - 13, sy - 9, s * 32],
        [sx - 22, sy - 6, s * 49],
      ],
      2.15,
      24,
    );
    d.rod(
      "rubber",
      [sx - 13, sy - 8, s * 33],
      [sx - 22, sy - 5, s * 53],
      3.05,
      3.1,
      18,
    );
    d.oval("frame", [sx - 14, sy - 8, s * 31], [4.3, 4.5, 4.2]);
    d.rod(
      "cast",
      [sx - 5, sy + 3, s * 14],
      [sx - 4, sy + 10, s * 13],
      3.7,
      4.1,
    );
    d.tube(
      "aluminium",
      [
        [sx - 9, sy - 7, s * 25],
        [sx - 7, sy - 9, s * 34],
        [sx - 13, sy - 7, s * 48],
        [sx - 21, sy - 5, s * 53],
      ],
      0.82,
      15,
    );
    d.tube(
      "rubber",
      [
        [sx - 11, sy - 10, s * 28],
        [sx - 2, sy - 9, s * 16],
        [sx + 8, sy + 10, s * 10],
        [sx + 14, sy + 28, s * 15],
      ],
      0.82,
      18,
    );
    const mx = r.mirror[0],
      my = Math.max(r.mirror[1], ry - (r.dims[3] - 0.3149) / unit + 6.4),
      mz = r.dims[2] / (2 * unit) - (retro ? 5 : 6),
      start = retro
        ? [sx - 21, sy - 5, 53]
        : racer || busa || tour
          ? [x0 + (x1 - x0) * 0.56, hy - 11, headWd * 0.7]
          : [sx - 13, sy - 6, 33];
    const end = [mx, my + 4, mz - 3];
    d.tube(
      "frame",
      [
        [start[0], start[1], s * start[2]],
        [
          lerp(start[0], mx, 0.45),
          lerp(start[1], my, 0.32),
          s * lerp(start[2], mz, 0.57),
        ],
        [mx - 1, my + 7, s * (mz - 4)],
        [end[0], end[1], s * end[2]],
      ],
      1.3,
      19,
    );
    const dx = retro ? 4 : 6.2,
      dz = retro ? 6.9 : 9,
      dy = retro ? 6.1 : 5.2;
    d.oval(
      "poly",
      [mx, my, s * (mz - 4)],
      [dx, dy, dz],
      [0.14, s * 0.37, -0.34],
    );
    d.oval(
      "polished",
      [mx - dx * 0.71, my - 0.1, s * (mz - 4.3)],
      [dx * 0.28, dy * 0.85, dz * 0.76],
      [0.13, s * 0.37, -0.34],
    );
    const by = retro ? hy + 2 : hy + 10,
      bx = retro ? sx + 10 : hx - 7;
    d.rod(
      "poly",
      [bx, by, s * headWd * 0.83],
      [bx - 1, by, s * (headWd + 7)],
      1.05,
      1.2,
      11,
    );
    d.oval("lightBody", [bx, by, s * (headWd + 9)], [3.1, 1.9, 4.4]);
    d.oval("lens", [bx + 1.6, by, s * (headWd + 9.5)], [1.4, 1.45, 3.4]);
  }
  const dash = (u, v, y) => [
    sx + 5 + v * 12 - y,
    sy + 4 - v * 13 - y,
    (u - 0.5) * (retro ? 20 : 25),
  ];
  d.grid("poly", 5, 5, (u, v) => dash(u, v, 0));
  d.grid("dashboard", 5, 5, (u, v) =>
    dash(lerp(0.07, 0.93, u), lerp(0.1, 0.9, v), 0.48),
  );
  d.rod("aluminium", [sx + 2, sy + 8, -20], [sx + 2, sy + 8, 20], 3.6, 3.6, 18);
}
function fenderAndTail(d, r, c, unit) {
  const [rx, ry, fx, fy] = r.axles;
  const rf = 0.2999 / unit;
  const [x0, x1, y0] = bounds(r.fender);
  const f = (u, v) => {
    const a = lerp(0.98, 2.86, u),
      w = 2 * v - 1;
    const rr = rf + (3.0 + 1.45 * (1 - w * w));
    return [fx + rr * Math.cos(a), fy - rr * Math.sin(a), w * 13.2];
  };
  d.grid("fender", 38, 15, f);
  for (const s of sides) {
    const dep = (x, y) =>
      13 + 2.5 * Math.exp(-(((x - fx) / 22) ** 2)) - 0.035 * (y - y0);
    d.skin("fender", r.fender, s, dep, { n: 6, thickness: 1.8 });
    for (const [x, y] of [
      [fx - 4, fy - 22],
      [fx - 11, fy - 31],
    ])
      d.disc("bolt", x, y, s * (dep(x, y) + 0.5), 1.05, 1, 8);
  }
  const [bx0, bx1, by0, by1] = bounds(r.tail);
  const end = fx + (0.2999 - r.dims[1]) / unit - 2;
  const top = by0 + 14;
  d.loft(
    "poly",
    [
      [end + 6, top + 18, top + 24, 2],
      [end + 14, top + 13, top + 20, 5],
      [bx0 - 10, top + 9, top + 14, 5],
      [bx0 + 12, top + 4, top + 14, 7],
      [bx0 + 26, top + 3, top + 11, 7],
    ],
    0.64,
  );
  const plate = (u, v) => [end + 10 - v * 8, top + 21 + v * 21, (u - 0.5) * 25];
  d.grid("poly", 4, 5, plate);
  d.loft(
    "tailLens",
    [
      [bx0 - 1, by0 + 5, by0 + 8, 3],
      [bx0 + 1, by0 + 5, by0 + 9, 10],
      [bx0 + 6, by0 + 7, by0 + 11, 13],
    ],
    0.7,
    "tail",
  );
  for (const s of sides) {
    d.rod(
      "poly",
      [end + 10, top + 19, s * 2],
      [end + 13, top + 18, s * 16],
      1.1,
      1.3,
    );
    d.oval("lens", [end + 12, top + 18, s * 18], [3, 1.4, 4.7]);
    d.skin(
      "tailLens",
      [
        [end + 8, top + 27],
        [end + 13, top + 27],
        [end + 12, top + 29],
        [end + 7, top + 29],
      ],
      s,
      () => 12.2,
      { thickness: 1 },
    );
  }
}
export function buildSuzukiSurface(config) {
  const r = referenceProfiles[config.file],
    b = studioBuilder();
  if (!r) throw new Error("Referencia Suzuki desconocida.");
  const [rx, ry, fx, fy] = r.axles,
    wb = r.dims[0],
    unit = wb / (fx - rx);
  const rearRadius = config.file.startsWith("gsx8")
      ? 0.3149
      : config.file === "1000-r"
        ? 0.3204
        : 0.3109,
    frontRadius = 0.2999;
  const P = ([x, y, z]) =>
    new T.Vector3(
      (x - (fx + rx) / 2) * unit,
      rearRadius +
        (ry - y) * unit +
        ((x - rx) / (fx - rx)) * (frontRadius - rearRadius + (fy - ry) * unit),
      z * unit,
    );
  const cfg = { ...config, P },
    d = rallyTools(b, P, unit),
    scale = (fx - rx) / 323;
  const std = rallyTools(
    b,
    ([x, y, z]) =>
      P([rx + (x - 228) * scale, ry + (y - 257) * scale, z * scale]),
    unit * scale,
  );
  setup(b, r, cfg);
  addSuzukiRunning(b, d, () => std, P, r, cfg);
  bodySolids(b, d, r, cfg, unit);
  frontAndCockpit(b, d, r, cfg, unit);
  fenderAndTail(d, r, cfg, unit);
  b.mechanic("engine-cover", () =>
    addEngineSkins(b, std, config.file.startsWith("gsx8")),
  );
  b.root.name = config.name;
  b.finish();
  const a = new T.Vector3(),
    u = new T.Vector3(),
    v = new T.Vector3();
  b.root.traverse((obj) => {
    if (!obj.isMesh) return;
    const g = obj.geometry,
      ps = g.attributes.position,
      idx = g.index,
      ic = idx ? idx.count : ps.count;
    let clean;
    const ix = (k) => (idx ? idx.getX(k) : k);
    for (let i = 0; i < ic; i += 3) {
      a.fromBufferAttribute(ps, ix(i));
      u.fromBufferAttribute(ps, ix(i + 1)).sub(a);
      v.fromBufferAttribute(ps, ix(i + 2)).sub(a);
      if (u.cross(v).lengthSq() < 1e-24) {
        if (!clean) clean = Array.from({ length: i }, (_, j) => ix(j));
      } else if (clean) clean.push(ix(i), ix(i + 1), ix(i + 2));
    }
    if (clean) g.setIndex(clean);
  });
  return {
    root: b.root,
    parts: b.parts,
    dispose: b.dispose,
    description: config.description,
    mechanicalSources: mechanicalSources(config.file),
  };
}

function mechanicalSources(file) {
  const page = {
    "gsx8-r": "2026gsx-8r",
    "gsx8-s": "2026gsx-8s",
    "gsx8-t": "2027gsx-8t",
    "gsx8-tt": "2026gsx-8tt",
    "1000-r": "2027gsx-r1000r",
    "1000-s": "2026gsx-s1000",
    "1000-gx": "2026gsx-s1000gx",
    "hayabusa-2026": "2026hayabusa",
  }[file];
  if (!page) return undefined;
  const source = {
    label: "Suzuki Global · Motor y refrigeración",
    url: `https://www.globalsuzuki.com/motorcycle/smgs/products/${page}/`,
  };
  return {
    engine: source,
    "engine-head": source,
    "engine-cover": source,
    cooling: source,
  };
}
