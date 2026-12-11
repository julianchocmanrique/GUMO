import {
  badge,
  fascia,
  grid,
  loft,
  prepare,
  skin,
} from "./bikes-international-shapes.js";
import { buildATR, buildSRK, buildSRT } from "./bikes-qjmotor-platforms.js";

const editions = {
  "qjmotor-cov-125-2027-co": {
    key: "cov125-sm",
    kind: "cov",
    primary: 0xe9e9e4,
    accent: 0xab1529,
    livery: "blanco-rojo-colombia",
    forkUpper: "silver",
    forkOffset: 0.53,
    cylinders: 1,
    spokes: 36,
    headerColor: 0x756e63,
    engineColor: 0x6d7174,
  },
  "qjmotor-cov-125-x-2027-co": {
    key: "cov125-x-enduro",
    kind: "cov",
    primary: 0xd2262b,
    accent: 0xa91224,
    livery: "rojo-enduro-colombia",
    forkUpper: "steel",
    forkOffset: 0.54,
    cylinders: 1,
    spokes: 36,
    enduro: true,
    headerColor: 0x565451,
  },
  "qjmotor-srv-300-2027-co": {
    key: "srv300-chain",
    kind: "srv",
    primary: 0x9d8975,
    accent: 0x87827c,
    livery: "beige-colombia",
    forkUpper: "silver",
    forkOffset: 0.58,
    cylinders: 2,
    vee: true,
    spokes: 10,
    headerColor: 0x252628,
  },
  "qjmotor-srv-300-a-2027-co": {
    key: "srv300a-belt",
    kind: "srv",
    primary: 0xba111d,
    accent: 0x303236,
    livery: "rojo-colombia",
    forkUpper: "black",
    forkOffset: 0.58,
    cylinders: 2,
    vee: true,
    spokes: 10,
    finalDrive: "belt",
    headerColor: 0x252628,
  },
  "qjmotor-atr-200-2027-co": {
    key: "atr200-cvt",
    kind: "atr",
    primary: 0xaaa9a1,
    accent: 0x9b9f42,
    livery: "gris-lima-colombia",
    cylinders: 1,
    parts: { center: 0x292c2f, muffler: 0x999b99 },
  },
  "qjmotor-srk-500s-2027-co": {
    key: "srk500s-naked",
    kind: "srk-naked",
    primary: 0xce1a23,
    accent: 0x333539,
    livery: "rojo-colombia",
    cylinders: 2,
    engineColor: 0x79664b,
    parts: { nose: 0x24262b, muffler: 0x92938c },
  },
  "qjmotor-srk-450-rr-2027-co": {
    key: "srk450rr-i4",
    kind: "srk-rr",
    primary: 0x28292c,
    accent: 0xbc1d2b,
    livery: "negro-rojo-colombia",
    cylinders: 4,
    engineColor: 0x877456,
    parts: { muffler: 0x313136, belly: 0x323338 },
  },
  "qjmotor-srt-600-sx-2027-co": {
    key: "srt600sx",
    kind: "srt",
    primary: 0xb7222c,
    accent: 0xa82028,
    livery: "rojo-gris-colombia",
    cylinders: 2,
    engineColor: 0x756248,
    lowFender: true,
    pannierFrames: true,
    wireWheels: true,
    spokes: 36,
    parts: {
      fender: 0x96989a,
      tail: 0x303238,
      nose: 0x383a40,
      muffler: 0x353639,
    },
  },
  "qjmotor-srt-800-rx-2027-co": {
    key: "srt800rx",
    kind: "srt",
    primary: 0x9d9e9e,
    accent: 0xbd1927,
    livery: "plata-rojo-colombia",
    cylinders: 2,
    engineColor: 0x76624f,
    wireWheels: true,
    spokes: 36,
    rimColor: 0xad762a,
    parts: {
      "left-panel": 0xcc1c27,
      "right-panel": 0xcc1c27,
      fender: 0xc4222e,
      nose: 0x45464a,
      tail: 0x34363b,
      muffler: 0x747778,
    },
  },
  "qjmotor-srt500rx-2027-co": {
    key: "srt500rx",
    kind: "srt",
    primary: 0xc41823,
    accent: 0x36383c,
    livery: "rojo-grafito-colombia",
    cylinders: 2,
    wireWheels: true,
    spokes: 36,
    pannierFrames: true,
    rimColor: 0xbb782c,
    parts: {
      fender: 0xc51a24,
      nose: 0x3d4044,
      tail: 0x36383c,
      muffler: 0x67696b,
    },
  },
};

export function getQJMotorProfile(m) {
  const edition = editions[m.id];
  if (!edition) return null;
  const ownCockpit = edition.kind === "cov" || edition.kind === "srv";
  return {
    ...edition,
    rimColor: edition.rimColor ?? 0x24272a,
    trim: edition.accent,
    parts:
      edition.kind === "cov"
        ? { seat: 0xab1425, muffler: 0xaaafb0 }
        : edition.kind === "srv"
          ? {
              seat: 0x232629,
              muffler: 0x222426,
              "left-panel": 0x292d2e,
              "right-panel": 0x292d2e,
            }
          : edition.parts,
    description: `Reconstrucción exterior de la QJMOTOR ${m.model} ${m.year} de Colombia. Las ruedas, los frenos, la distancia entre ejes y la altura del asiento usan la ficha del distribuidor. La carrocería y los detalles se trazaron a partir de sus fotografías de referencia.`,
    ownCockpit,
    ownFender: ownCockpit || (edition.kind === "srt" && !edition.lowFender),
    intlOwnExhaust: true,
  };
}

const sides = [-1, 1];
const flank = (s) => (s > 0 ? "right-panel" : "left-panel");

function handlebar(b, steer, { rise, spread, mirrorSide }) {
  const x = steer.forkX;
  const y = steer.steerTop + rise;
  for (const s of sides) {
    b.tube(
      "black",
      [
        [x, steer.steerTop + 0.064, 0],
        [x - 0.03, steer.steerTop + 0.074, s * 0.19],
        [x - 0.1, y - 0.04, s * spread * 0.65],
        [x - 0.21, y, s * spread * 0.9],
      ],
      0.025,
    );
    b.rod(
      "rubber",
      [x - 0.19, y, s * (spread - 0.2)],
      [x - 0.25, y + 0.014, s * spread],
      0.039,
      0.036,
    );
    b.box(
      "black",
      [x - 0.18, y - 0.026, s * (spread - 0.21)],
      [0.1, 0.092, 0.085],
      -0.06,
    );
    b.tube(
      "silver",
      [
        [x - 0.11, y + 0.013, s * (spread - 0.2)],
        [x - 0.065, y + 0.024, s * (spread - 0.11)],
        [x - 0.095, y + 0.024, s * (spread - 0.01)],
      ],
      0.011,
      14,
    );
    if (mirrorSide && s !== mirrorSide) continue;
    b.rod(
      "black",
      [x - 0.17, y + 0.033, s * (spread - 0.24)],
      [x - 0.26, y + 0.29, s * (spread - 0.07)],
      0.014,
    );
    const mirror = [x - 0.262, y + 0.318, s * (spread - 0.065)];
    b.ball("black", mirror, [0.037, 0.076, 0.092]);
    b.ball(
      "mirror",
      [mirror[0] - 0.025, mirror[1], mirror[2]],
      [0.014, 0.066, 0.08],
    );
  }
}

function fasteners(b, points, s) {
  for (const [x, y, z] of points)
    b.cyl("intl-pin", x, y, s * z, 0.012, 0.009, 8);
}

function fenderArc(b, key, wheelX, wheel, { gap, start, end, width }) {
  grid(b, key, 40, 16, (u, v) => {
    const theta = start + u * (end - start);
    const cross = 2 * v - 1;
    const radius = wheel.r + gap + 0.02 * (1 - cross ** 2);
    return [
      wheelX + Math.cos(theta) * radius,
      wheel.r + Math.sin(theta) * radius - 0.008 * Math.abs(cross) ** 3,
      cross * wheel.w * width,
    ];
  });
}

function covBody(b, p, wheels, steer) {
  const h = p.seat;
  const noseX = steer.forkX + 0.205;
  const brightForkGuard = p.enduro ? "intl-accent" : "intl-ivory";
  loft(
    b,
    "tank",
    [
      [-0.4, h - 0.19, h - 0.09, 0.081],
      [-0.16, h - 0.18, h + 0.016, 0.153],
      [0.12, h - 0.24, h + 0.135, 0.238],
      [0.48, h - 0.26, h + 0.16, 0.257],
      [0.73, h - 0.19, h + 0.105, 0.174],
      [0.84, h - 0.13, h + 0.053, 0.095],
    ],
    0.62,
  );
  b.rod("black", [0.44, h + 0.142, 0], [0.44, h + 0.174, 0], 0.059, 0.055, 26);
  loft(
    b,
    "seat",
    [
      [-1.54, h + 0.061, h + 0.144, 0.073],
      [-1.26, h + 0.012, h + 0.154, 0.137],
      [-1.02, h - 0.022, h + 0.105, 0.146],
      [-0.55, h - 0.043, h + 0.034, 0.16],
      [-0.18, h - 0.058, h, 0.151],
      [0.17, h - 0.017, h + 0.024, 0.136],
      [0.47, h + 0.056, h + 0.072, 0.071],
    ],
    0.54,
  );
  loft(
    b,
    "tail",
    [
      [-1.99, h + 0.075, h + 0.099, 0.044],
      [-1.69, h + 0.073, h + 0.105, 0.103],
      [-1.32, h + 0.018, h + 0.09, 0.149],
      [-0.96, h - 0.091, h + 0.043, 0.148],
      [-0.59, h - 0.155, h - 0.033, 0.106],
    ],
    0.5,
  );
  for (const s of sides) {
    const key = flank(s);
    skin(
      b,
      key,
      [
        [
          [-0.26, h - 0.04, 0.145],
          [0.12, h + 0.037, 0.231],
          [0.62, h + 0.123, 0.269],
          [0.99, h + 0.065, 0.135],
        ],
        [
          [-0.28, h - 0.09, 0.151],
          [0.18, h - 0.095, 0.279],
          [0.58, h + 0.022, 0.326],
          [0.88, h - 0.049, 0.212],
        ],
        [
          [-0.22, h - 0.105, 0.133],
          [0.12, h - 0.426, 0.215],
          [0.43, h - 0.353, 0.29],
          [0.78, h - 0.148, 0.212],
        ],
      ],
      s,
    );
    skin(
      b,
      key,
      [
        [
          [-1.65, h + 0.112, 0.073],
          [-1.12, h + 0.013, 0.195],
          [-0.53, h - 0.032, 0.196],
          [-0.31, h - 0.06, 0.127],
        ],
        [
          [-1.53, h + 0.066, 0.106],
          [-1.12, h - 0.098, 0.24],
          [-0.64, h - 0.187, 0.214],
          [-0.33, h - 0.123, 0.14],
        ],
        [
          [-1.4, h + 0.015, 0.116],
          [-1.02, h - 0.33, 0.226],
          [-0.67, h - 0.41, 0.23],
          [-0.3, h - 0.175, 0.178],
        ],
      ],
      s,
    );
    skin(
      b,
      "intl-accent",
      [
        [
          [-1.47, h + 0.059, 0.133],
          [-1.15, h - 0.032, 0.227],
          [-0.81, h - 0.074, 0.223],
          [-0.54, h - 0.053, 0.2],
        ],
        [
          [-1.32, h - 0.01, 0.161],
          [-1.06, h - 0.139, 0.249],
          [-0.82, h - 0.117, 0.234],
          [-0.54, h - 0.061, 0.2],
        ],
      ],
      s,
      { depth: 0, steps: 14 },
    );
    skin(
      b,
      "intl-accent",
      [
        [
          [0.23, h - 0.107, 0.294],
          [0.445, h - 0.063, 0.322],
          [0.65, h + 0.005, 0.304],
          [0.9, h + 0.028, 0.213],
        ],
        [
          [0.44, h - 0.185, 0.299],
          [0.57, h - 0.109, 0.325],
          [0.7, h - 0.046, 0.286],
          [0.9, h + 0.017, 0.213],
        ],
      ],
      s,
      { depth: 0, steps: 14 },
    );
    b.rod(
      "chassis",
      [0.91, h + 0.085, s * 0.09],
      [noseX + 0.149, h + 0.143, s * 0.09],
      0.027,
    );
    fasteners(
      b,
      [
        [0.585, h + 0.013, 0.322],
        [-0.98, h - 0.175, 0.25],
      ],
      s,
    );
    const z = s * 0.192;
    b.rod(
      brightForkGuard,
      [p.frontX + 0.016, wheels.ft.r + 0.07, z],
      [p.frontX - 0.16, wheels.ft.r + 0.6, z],
      0.056,
      0.036,
      18,
    );
  }
  loft(
    b,
    "fender",
    [
      [noseX - 0.33, h + 0.056, h + 0.11, 0.116],
      [noseX - 0.075, h + 0.101, h + 0.18, 0.16],
      [noseX + 0.15, h + 0.121, h + 0.187, 0.157],
      [noseX + 0.42, h + 0.049, h + 0.106, 0.138],
      [p.frontX + 0.46, h - 0.007, h + 0.024, 0.036],
    ],
    0.61,
  );
  fascia(b, {
    x: noseX + 0.1,
    y: h + 0.19,
    w: 0.204,
    h: 0.38,
    rake: 0.63,
    wrap: 0.07,
    outline: [
      [0, 0],
      [0.72, 0.17],
      [1, 0.74],
      [0.75, 1],
      [-0.75, 1],
      [-1, 0.74],
      [-0.72, 0.17],
    ],
    eyes: [
      [0.078, 0.22],
      [0.55, 0.29],
      [0.79, 0.63],
      [0.6, 0.79],
      [0.08, 0.69],
    ],
    drl: [
      [0.12, 0.33],
      [0.35, 0.36],
      [0.54, 0.49],
      [0.64, 0.65],
    ],
  });
  b.box("black", [noseX - 0.33, h + 0.465, 0], [0.12, 0.09, 0.22], 0.35);
  b.box("cluster", [noseX - 0.366, h + 0.513, 0], [0.082, 0.012, 0.175], 0.35);
  handlebar(b, steer, { rise: 0.12, spread: 0.74, mirrorSide: -1 });
  const out = [-1.58, h - 0.13, 0.254];
  const inlet = [-0.77, h - 0.54, 0.27];
  b.tube(
    "headers",
    [[0.16, 0.47, 0.07], [-0.34, 0.48, 0.19], [-0.56, h - 0.71, 0.26], inlet],
    0.043,
    21,
  );
  b.rod("muffler", inlet, out, 0.069, 0.101, 22);
  b.rod("dark", out, [-1.628, h - 0.108, 0.254], 0.101, 0.087, 22);
  b.rod(
    "black",
    [-1.613, h - 0.116, 0.254],
    [-1.634, h - 0.105, 0.254],
    0.047,
    0.042,
    18,
  );
  b.box("tail-light", [-1.855, h + 0.09, 0], [0.059, 0.033, 0.18], -0.19);
  b.box("black", [-1.962, h - 0.035, 0], [0.055, 0.25, 0.22], -0.39);
}

function srvBody(b, p, { ft, rt }, steer) {
  const h = p.seat;
  loft(
    b,
    "tank",
    [
      [-0.36, h - 0.061, h + 0.097, 0.112],
      [-0.17, h - 0.049, h + 0.273, 0.231],
      [0.13, h - 0.008, h + 0.381, 0.278],
      [0.43, h + 0.021, h + 0.423, 0.283],
      [0.67, h + 0.067, h + 0.403, 0.23],
      [0.82, h + 0.13, h + 0.29, 0.115],
    ],
    0.69,
  );
  b.rod("steel", [0.49, h + 0.408, 0], [0.49, h + 0.438, 0], 0.063, 0.066, 26);
  loft(
    b,
    "seat",
    [
      [-1.38, h + 0.124, h + 0.207, 0.124],
      [-1.13, h + 0.096, h + 0.225, 0.185],
      [-0.99, h - 0.019, h + 0.139, 0.193],
      [-0.77, h - 0.127, h + 0.03, 0.212],
      [-0.5, h - 0.133, h, 0.224],
      [-0.27, h - 0.093, h + 0.056, 0.168],
      [-0.1, h - 0.013, h + 0.077, 0.087],
    ],
    0.51,
  );
  fenderArc(b, "tail", p.rearX, rt, {
    gap: 0.035,
    start: 0.58,
    end: 2.76,
    width: 1.025,
  });
  fenderArc(b, "fender", p.frontX, ft, {
    gap: 0.046,
    start: 0.72,
    end: 2.5,
    width: 1.08,
  });
  for (const s of sides) {
    b.rod(
      "chassis",
      [0.81, h + 0.142, s * 0.078],
      [steer.forkX, steer.steerTop - 0.026, s * 0.095],
      0.058,
    );
    skin(
      b,
      flank(s),
      [
        [
          [-1.12, h + 0.025, 0.172],
          [-0.83, h - 0.103, 0.211],
          [-0.5, h - 0.109, 0.214],
          [-0.31, h - 0.085, 0.196],
        ],
        [
          [-1.08, h - 0.088, 0.21],
          [-0.78, h - 0.183, 0.245],
          [-0.51, h - 0.21, 0.253],
          [-0.291, h - 0.193, 0.234],
        ],
        [
          [-0.98, h - 0.142, 0.181],
          [-0.78, h - 0.329, 0.215],
          [-0.5, h - 0.328, 0.225],
          [-0.33, h - 0.242, 0.205],
        ],
      ],
      s,
    );
    b.panel(
      "intl-satin",
      s,
      [
        [-0.08, h - 0.147],
        [0.395, h - 0.093],
        [0.436, h - 0.213],
        [0.348, h - 0.289],
        [0.007, h - 0.308],
      ],
      0.241,
      { bevel: 0.014, thickness: 0.034 },
    );
    b.tube(
      "black",
      [
        [-1.96, h - 0.135, s * 0.17],
        [-1.58, h - 0.034, s * 0.168],
        [-1.16, h + 0.014, s * 0.155],
      ],
      0.027,
    );
    const isAutomatic = p.finalDrive === "belt";
    badge(
      b,
      "tank",
      isAutomatic ? "QJ" : "QJMOTOR",
      [0.42, h + 0.261, s * 0.291],
      isAutomatic ? [0.142, 0.11] : [0.43, 0.097],
      s,
      { italic: !isAutomatic, color: isAutomatic ? "#25262a" : "#e6e3dd" },
    );
    fasteners(
      b,
      [
        [-0.78, h - 0.183, 0.255],
        [0.72, h - 0.21, 0.224],
      ],
      s,
    );
  }
  const lampX = steer.forkX + 0.192;
  const lampY = steer.steerTop - 0.074;
  b.rod("nose", [lampX - 0.13, lampY, 0], [lampX, lampY, 0], 0.115, 0.153, 36);
  b.rod(
    "black",
    [lampX - 0.008, lampY, 0],
    [lampX + 0.027, lampY, 0],
    0.155,
    0.148,
    38,
  );
  b.ball("intl-lens", [lampX + 0.022, lampY, 0], [0.032, 0.128, 0.127]);
  for (const offset of [-0.044, 0.044])
    b.rod(
      "intl-diode",
      [lampX + 0.043, lampY + offset, -0.079],
      [lampX + 0.043, lampY + offset, 0.079],
      0.009,
    );
  b.ball("intl-clear", [lampX + 0.036, lampY, 0], [0.026, 0.129, 0.128]);
  b.rod(
    "black",
    [steer.forkX - 0.065, steer.steerTop + 0.063, 0],
    [steer.forkX - 0.065, steer.steerTop + 0.104, 0],
    0.089,
    0.083,
    28,
  );
  b.rod(
    "cluster",
    [steer.forkX - 0.065, steer.steerTop + 0.101, 0],
    [steer.forkX - 0.065, steer.steerTop + 0.108, 0],
    0.074,
    0.073,
    28,
  );
  handlebar(b, steer, { rise: 0.211, spread: 0.75 });
  for (const [dy, dz, tailLength] of [
    [0, 0, 0],
    [0.155, 0.024, -0.09],
  ]) {
    const out = [-1.68 + tailLength, 0.58 + dy, 0.344 + dz];
    const inAt = [-0.57, 0.452 + dy, 0.344 + dz];
    b.tube(
      "black",
      [[0.1, 0.48, 0.05], [-0.22, 0.412 + dy / 2, 0.26], inAt],
      0.05,
      20,
    );
    b.rod("muffler", inAt, out, 0.075, 0.086, 24);
    const end = [out[0] - 0.026, out[1], out[2]];
    b.rod("dark", out, end, 0.085, 0.08, 22);
    b.rod("black", end, [end[0] - 0.002, end[1], end[2]], 0.043, 0.042, 22);
  }
  b.box("tail-light", [-1.942, 1.123, 0], [0.06, 0.045, 0.185], -0.18);
  b.box("black", [-2.025, 0.982, 0], [0.038, 0.174, 0.21], -0.41);
}

export function buildQJMotorBody(b, p, wheels, steer) {
  prepare(b, p);
  const bodies = {
    cov: covBody,
    srv: srvBody,
    atr: buildATR,
    "srk-naked": buildSRK,
    "srk-rr": buildSRK,
    srt: buildSRT,
  };
  bodies[p.kind](b, p, wheels, steer);
  for (const part of b.parts) {
    const stock = p.parts[part.id];
    if (stock !== undefined) part.material.color.setHex(stock);
    if (part.id === "seat") {
      part.material.roughness = 0.81;
      part.material.metalness = 0.018;
    }
  }
}
