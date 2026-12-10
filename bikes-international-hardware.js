import { grid, skin, loft, panelId } from "./bikes-international-shapes.js";

export function frontMudguard(b, p) {
  const raw = p.specs["Llanta delantera"] || "120/70-17",
    m = raw.match(/(\d+)\/(\d+).*?(\d+)\s*$/);
  const tireRadius = m
    ? Number(m[3]) * 0.0254 + 2 * Number(m[1]) * 0.001 * Number(m[2]) * 0.01
    : 0.603;
  const tw = m ? Number(m[1]) * 0.001 : 0.12,
    ninja = p.intlId === "ninja500",
    x = p.frontX;
  const shape = (u, v) => {
    const a = 0.49 + u * (2.55 - 0.49),
      side = 2 * v - 1,
      abs = Math.abs(side),
      taper = 0.71 + 0.29 * Math.sin(u * Math.PI) ** 0.64;
    const tip =
      Math.max(0, 0.24 - u) / 0.24 + (0.65 * Math.max(0, u - 0.7)) / 0.3;
    const r =
      tireRadius +
      0.019 +
      0.037 * (1 - abs ** 2.7) +
      0.026 * (1 - abs) * Math.max(0, 1 - u * 2);
    return [
      x + r * Math.cos(a) - 0.032 * tip * abs ** 3,
      tireRadius + r * Math.sin(a) - 0.014 * abs,
      side * (tw + 0.02) * taper,
    ];
  };
  grid(b, "fender", 32, 16, shape);
  for (const s of [-1, 1]) {
    const edge = Array.from({ length: 7 }, (_, i) =>
      shape(i / 6, s > 0 ? 1 : 0).map((v, j) => (j === 2 ? Math.abs(v) : v)),
    );
    const below = edge.map(([x, y, z], i) => [
      x,
      y - (i > 1 && i < 5 ? 0.049 : 0.012),
      z - 0.001,
    ]);
    skin(b, "fender", [edge, below], s, { depth: 0.01 });
    const bottom = tireRadius,
      xx = p.frontX,
      wide = tw + 0.034;
    skin(
      b,
      "fender",
      [
        [
          [xx - 0.27, bottom + 0.48, wide * 0.94],
          [xx - 0.14, bottom + 0.54, wide],
          [xx + 0.07, bottom + 0.51, wide],
          [xx + 0.16, bottom + 0.43, wide * 0.9],
        ],
        [
          [xx - 0.22, bottom + 0.36, wide],
          [xx - 0.13, bottom + 0.32, wide + 0.014],
          [xx - 0.015, bottom + 0.35, wide + 0.012],
          [xx + 0.1, bottom + 0.32, wide],
        ],
        [
          [xx - 0.16, bottom + 0.2, wide - 0.002],
          [xx - 0.115, bottom + 0.146, wide + 0.003],
          [xx - 0.058, bottom + 0.21, wide + 0.003],
          [xx + 0.055, bottom + 0.24, wide - 0.013],
        ],
      ],
      s,
      { depth: 0.014 },
    );
    b.cyl(
      "intl-pin",
      xx - 0.086,
      bottom + 0.22,
      s * (wide + 0.01),
      0.013,
      0.015,
      8,
    );
  }
}
function display(b, p, x, y, z) {
  const color =
    p.intlId === "ninja500" || p.intlId === "klr" || p.intlId === "xr"
      ? "#acc3b1"
      : "#adcdd5";
  const w = p.sport ? 0.228 : 0.251,
    h = p.sport ? 0.126 : 0.141;
  b.box("intl-carbon", [x, y, z], [0.07, h, w], 0.48);
  b.box(
    "intl-satin",
    [x - 0.035, y + 0.012, z],
    [0.014, h * 0.87, w * 0.91],
    0.48,
  );
  if (typeof document === "undefined" || !b.add) {
    b.box(
      "cluster",
      [x - 0.042, y + 0.016, z],
      [0.009, h * 0.68, w * 0.78],
      0.48,
    );
    return;
  }
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 122;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const lcd = ["ninja500", "xr", "nkd", "klr", "xtz"].includes(p.intlId);
  ctx.fillStyle = lcd ? "#a3b0a3" : "#18232b";
  ctx.fillRect(0, 0, 256, 122);
  ctx.strokeStyle = lcd ? "#38423e" : "#7cb4c4";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(12, 45);
  ctx.lineTo(61, 21);
  ctx.lineTo(233, 21);
  ctx.stroke();
  ctx.fillStyle = lcd ? "#2f3936" : "#e3edf0";
  ctx.font = "bold 54px monospace";
  ctx.fillText("0", 94, 92);
  ctx.font = "15px sans-serif";
  ctx.fillText("km/h", 128, 86);
  ctx.fillStyle = lcd ? "#34423d" : "#9ccda9";
  ctx.fillText("N", 22, 79);
  ctx.font = "12px monospace";
  ctx.fillText("ODO     0000", 155, 112);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const mat = b.mat("intl-instrument-face", 0xffffff, 0.09, 0.42, {
    map,
    side: THREE.DoubleSide,
  });
  mat.addEventListener("dispose", () => map.dispose());
  const part = b.add(
    "intl-instrument-face",
    new THREE.PlaneGeometry(w * 0.8, h * 0.72),
    [x - 0.044, y + 0.018, z],
  );
  part.rotation.order = "ZYX";
  part.rotation.y = -Math.PI / 2;
  part.rotation.z = -0.45;
}
import * as THREE from "./vendor/three.module.js";
export function cockpit(b, p, steer) {
  const id = p.intlId,
    sport = p.body === "sport",
    trail = p.body === "trail",
    adventure = p.body === "adventure",
    classic = p.body === "commuter",
    scoot = p.body === "maxi";
  const y =
      steer.steerTop +
      (sport
        ? 0.014
        : classic
          ? 0.18
          : adventure
            ? 0.155
            : trail
              ? 0.16
              : 0.14),
    x = steer.forkX - (sport ? 0.045 : 0.083);
  const width = sport
    ? 0.661
    : adventure
      ? 0.83
      : trail
        ? 0.775
        : classic
          ? 0.71
          : scoot
            ? 0.66
            : 0.741;
  const mirrorWidth = sport
    ? 0.704
    : adventure
      ? 0.86
      : trail
        ? 0.795
        : classic
          ? 0.7
          : 0.77;
  b.tube(
    "intl-satin",
    [
      [x - 0.09, y, -width],
      [x - 0.016, y, -0.4],
      [x + 0.055, y - 0.105, -0.18],
      [x + 0.05, y - 0.11, 0],
      [x + 0.055, y - 0.105, 0.18],
      [x - 0.016, y, 0.4],
      [x - 0.09, y, width],
    ],
    0.021,
    32,
  );
  for (const side of [-1, 1]) {
    const inner = width - 0.18;
    b.rod(
      "intl-carbon",
      [x - 0.045, y, side * inner],
      [x - 0.09, y - 0.011, side * width],
      0.028,
      0.027,
      18,
    );
    for (let i = 0; i < 8; i++) {
      const t = i / 8;
      const z = inner + 0.017 + t * 0.147;
      b.rod(
        "intl-inlet",
        [x - 0.048 - 0.039 * t, y - 0.009 * t, side * z],
        [x - 0.05 - 0.039 * t, y - 0.009 * t, side * (z + 0.007)],
        0.029,
        0.029,
        14,
      );
    }
    b.rod(
      "intl-satin",
      [x - 0.09, y - 0.011, side * width],
      [x - 0.092, y - 0.011, side * (width + 0.02)],
      0.027,
      0.025,
    );
    b.box(
      "intl-inlet",
      [x - 0.033, y, side * (inner - 0.011)],
      [0.079, 0.065, 0.061],
      -0.07,
    );
    b.box(
      side === 1 ? "tail-light" : "intl-satin",
      [x - 0.069, y + 0.014, side * inner],
      [0.008, 0.02, 0.032],
      -0.07,
    );
    b.tube(
      "intl-pin",
      [
        [x + 0.01, y - 0.011, side * (inner - 0.012)],
        [x + 0.069, y - 0.018, side * (inner + 0.035)],
        [x + 0.043, y - 0.036, side * (width - 0.04)],
        [x + 0.012, y - 0.03, side * (width - 0.008)],
      ],
      0.01,
      14,
    );
    b.cyl(
      "intl-pin",
      x - 0.003,
      y + 0.007,
      side * (inner - 0.014),
      0.019,
      0.034,
      8,
    );
    const stem = sport
      ? [1.072, p.seat + 0.254, side * 0.252]
      : [x - 0.003, y + 0.025, side * (inner - 0.03)];
    const mirror = [
      sport ? 0.983 : x - 0.063,
      sport ? p.seat + 0.456 : y + 0.221,
      side * mirrorWidth,
    ];
    b.tube(
      "intl-carbon",
      [
        stem,
        [
          stem[0] - 0.025,
          (stem[1] + mirror[1]) * 0.5,
          side * ((Math.abs(stem[2]) + mirrorWidth) * 0.49),
        ],
        mirror,
      ],
      sport ? 0.017 : 0.012,
      16,
    );
    const mx = mirror[0],
      my = mirror[1],
      mz = Math.abs(mirror[2]);
    if (classic || trail) {
      b.ball("intl-carbon", mirror, [0.032, 0.064, 0.078]);
      b.ball("mirror", [mx - 0.021, my, side * mz], [0.017, 0.052, 0.065]);
    } else {
      skin(
        b,
        "intl-carbon",
        [
          [
            [mx - 0.052, my + 0.016, mz - 0.085],
            [mx - 0.01, my + 0.051, mz - 0.045],
            [mx + 0.04, my + 0.043, mz + 0.02],
            [mx + 0.044, my + 0.024, mz + 0.064],
          ],
          [
            [mx - 0.07, my - 0.005, mz - 0.078],
            [mx - 0.034, my + 0.002, mz - 0.038],
            [mx + 0.007, my - 0.001, mz + 0.036],
            [mx + 0.033, my + 0.01, mz + 0.069],
          ],
          [
            [mx - 0.062, my - 0.021, mz - 0.059],
            [mx - 0.036, my - 0.04, mz - 0.019],
            [mx + 0.008, my - 0.031, mz + 0.041],
            [mx + 0.038, my + 0.004, mz + 0.064],
          ],
        ],
        side,
        { depth: 0.021 },
      );
      const glass = b.ball(
        "mirror",
        [mx - 0.049, my, side * (mz + 0.003)],
        [0.014, 0.032, 0.073],
      );
      glass.rotation.y = -side * 0.46;
      glass.rotation.z = 0.13;
    }
    b.tube(
      "intl-inlet",
      [
        [x - 0.008, y - 0.025, side * inner],
        [x + 0.092, y - 0.11, side * 0.31],
        [x + 0.108, y - 0.29, side * 0.17],
        [x + 0.03, y - 0.44, side * 0.14],
      ],
      0.007,
      12,
    );
  }
  if (p.sport || p.body === "naked")
    b.rod(
      "intl-satin",
      [x + 0.025, y + 0.025, 0.425],
      [x + 0.025, y + 0.105, 0.425],
      0.04,
      0.037,
      12,
    );
  display(b, p, x + 0.175, y + 0.09, 0);
}
export function mechanics(b, p) {
  if (p.step) return;
  const street = p.body === "naked" || p.sport;
  if (street) {
    const h = p.seat,
      rx = p.rearX;
    loft(
      b,
      "intl-inlet",
      [
        [-1.34, h + 0.085, h + 0.165, 0.105],
        [-1.14, h - 0.026, h + 0.117, 0.164],
        [-0.95, h - 0.159, h + 0.059, 0.189],
        [-0.75, h - 0.268, h - 0.016, 0.19],
        [-0.51, h - 0.263, h - 0.026, 0.164],
        [-0.35, h - 0.15, h - 0.021, 0.13],
      ],
      0.64,
    );
    const raw = p.specs["Llanta trasera"] || "180/55-17",
      m = raw.match(/(\d+)\/(\d+).*?(\d+)\s*$/),
      rr = m
        ? Number(m[3]) * 0.0254 + 2 * Number(m[1]) * 0.001 * Number(m[2]) * 0.01
        : 0.63;
    const width = m ? +m[1] / 1000 : 0.17;
    grid(b, "intl-carbon", 22, 10, (u, v) => {
      const a = 0.32 + u * 1.48,
        s = v * 2 - 1,
        r = rr + 0.049 + 0.027 * (1 - s * s);
      return [rx + r * Math.cos(a), rr + r * Math.sin(a), s * (width + 0.018)];
    });
    b.tube(
      "intl-satin",
      [
        [rx - 0.07, rr + 0.17, -width - 0.045],
        [rx + 0.37, rr + 0.183, -width - 0.055],
        [-0.43, 0.878, -0.245],
      ],
      0.026,
      16,
    );
  }
  const small = p.cc < 160,
    boxer = p.intlId === "gs",
    sports = p.sport,
    width = small ? 0.212 : p.intlId.startsWith("panigale") ? 0.3 : 0.308;
  // A stepped crankcase, clutch cover, gallery bolts, water pump and hoses close the engine silhouette.
  for (const side of [-1, 1]) {
    const z = width,
      r = small ? 0.143 : 0.199;
    const cover = [
      [-0.35, 1.055, z * 0.75],
      [-0.17, 1.135, z * 0.98],
      [0.12, 1.127, z * 1.01],
      [0.32, 1.016, z * 0.94],
    ];
    const centre = [
      [-0.36, 0.94, z * 0.9],
      [-0.18, 0.98, z * 1.07],
      [0.1, 0.979, z * 1.06],
      [0.33, 0.944, z * 0.99],
    ];
    const under = [
      [-0.36, 0.79, z * 0.83],
      [-0.18, 0.7, z * 0.95],
      [0.09, 0.72, z],
      [0.29, 0.79, z * 0.88],
    ];
    skin(b, "intl-satin", [cover, centre, under], side, { depth: 0.027 });
    b.cyl("intl-inlet", -0.105, 0.895, side * (z + 0.016), r, 0.039, 36);
    b.cyl("engine", -0.105, 0.895, side * (z + 0.041), r * 0.93, 0.036, 40);
    const boss = small ? 0.073 : 0.111;
    b.cyl("intl-satin", 0.16, 0.998, side * (z + 0.025), boss, 0.053, 28);
    for (let j = 0; j < 8; j++) {
      const t = (j * Math.PI) / 4,
        xx = -0.105 + r * 0.87 * Math.cos(t),
        yy = 0.895 + r * 0.87 * Math.sin(t);
      b.cyl(
        "intl-pin",
        xx,
        yy,
        side * (z + 0.065),
        small ? 0.009 : 0.013,
        0.011,
        6,
      );
    }
    if (!boxer) {
      const top = small ? 1.29 : 1.38;
      b.rod(
        "engine",
        [0.03, 1.03, side * 0.05],
        [0.19, top, side * 0.1],
        small ? 0.11 : 0.158,
        small ? 0.105 : 0.148,
        13,
      );
      b.tube(
        "intl-inlet",
        [
          [0.23, top, side * 0.1],
          [0.32, top + 0.062, side * 0.12],
          [0.37, top + 0.028, side * 0.21],
          [0.41, top - 0.119, side * 0.254],
          [0.31, top - 0.238, side * 0.24],
        ],
        small ? 0.009 : 0.016,
        14,
      );
      if (!small)
        for (let i = 0; i < 4; i++) {
          const xx = 0.026 + i * 0.041;
          b.tube(
            "intl-satin",
            [
              [xx, 1.3, side * 0.21],
              [xx + 0.045, 1.4, side * 0.22],
              [xx + 0.093, 1.42, side * 0.18],
            ],
            0.011,
            8,
          );
        }
    }
    const rx = p.rearX,
      rz = side * (small ? 0.16 : 0.205);
    if (!small) {
      skin(
        b,
        "intl-satin",
        [
          [
            [rx, 0.66, Math.abs(rz)],
            [rx + 0.31, 0.72, Math.abs(rz) + 0.015],
            [rx + 0.69, 0.83, Math.abs(rz) + 0.01],
            [-0.37, 0.855, 0.217],
          ],
          [
            [rx, 0.618, Math.abs(rz) + 0.011],
            [rx + 0.34, 0.64, Math.abs(rz) + 0.029],
            [rx + 0.69, 0.697, Math.abs(rz) + 0.027],
            [-0.36, 0.76, 0.23],
          ],
          [
            [rx, 0.57, Math.abs(rz)],
            [rx + 0.36, 0.59, Math.abs(rz) + 0.014],
            [rx + 0.68, 0.626, Math.abs(rz) + 0.016],
            [-0.38, 0.697, 0.215],
          ],
        ],
        side,
        { depth: 0.04 },
      );
      b.cyl("intl-pin", -0.372, 0.774, side * 0.242, 0.057, 0.018, 12);
      b.cyl("intl-satin", -0.372, 0.774, side * 0.256, 0.033, 0.015, 6);
    }
    if (sports || p.body === "naked") {
      skin(
        b,
        "chassis",
        [
          [
            [-0.91, p.seat + 0.04, 0.17],
            [-0.69, p.seat - 0.024, 0.207],
            [-0.43, p.seat - 0.105, 0.231],
            [-0.32, p.seat - 0.14, 0.209],
          ],
          [
            [-0.89, p.seat - 0.01, 0.173],
            [-0.68, p.seat - 0.13, 0.222],
            [-0.43, p.seat - 0.23, 0.239],
            [-0.32, p.seat - 0.19, 0.211],
          ],
        ],
        side,
      );
      b.rod(
        "intl-satin",
        [-0.85, 1.15, side * 0.216],
        [-0.71, 1.1, side * 0.3],
        0.021,
      );
      b.rod(
        "intl-pin",
        [-0.71, 1.1, side * 0.3],
        [-0.73, 1.1, side * 0.396],
        0.016,
        0.016,
        10,
      );
      b.tube(
        "intl-satin",
        [
          [-0.99, p.seat + 0.035, side * 0.15],
          [-0.86, 1.18, side * 0.19],
          [-0.71, 1.1, side * 0.3],
          [-0.47, 1.35, side * 0.218],
        ],
        0.016,
      );
    }
  }
}
