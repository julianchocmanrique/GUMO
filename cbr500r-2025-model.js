import * as T from "./vendor/three.module.js";
import { studioBuilder } from "./r6-studio-model.js";
import { rallyTools } from "./kove-450-rally-geometry.js";
import { buildCbrRunningGear } from "./cbr500r-2025-chassis.js";

// US HondaNews "25 Honda CBR500R Grand Prix Red RHP" (928 × 656).
// 55.5 in between axle centres (244,458) and (699,462). The projection
// rectifies the small pitch of the published side elevation. +X front, +Z right.
const scale = (0.0555 * 25.4) / 455,
  frontRadius = 0.2159 + 0.12 * 0.7,
  rearRadius = 0.2159 + 0.16 * 0.6;
const project = ([x, y, z]) =>
  new T.Vector3(
    (x - 471.5) * scale,
    rearRadius +
      (458 - y) * scale +
      (x - 244) * ((frontRadius - rearRadius + 4 * scale) / 455),
    z * scale,
  );
const mix = (a, c, f) => a.map((v, i) => v + (c[i] - v) * f);
const smooth = (rows) => {
  const c = new T.CatmullRomCurve3(
    rows.map((p) => new T.Vector3(...p)),
    false,
    "centripetal",
  );
  return (v) => c.getPoint(v).toArray();
};
const mir = ([x, y, z], s) => [x, y, z * s];
const mats = [
  ["hcUnder", 0x17191d, 0.25, 0.59],
  ["hcBlack", 0x292c31, 0.25, 0.4],
  ["hcEngine", 0x33363b, 0.39, 0.48],
  ["hcDie", 0x474b50, 0.46, 0.41],
  ["hcCarbon", 0x292b30, 0.26, 0.53],
  ["hcSatin", 0xb9bbbb, 0.42, 0.35],
  ["hcMetal", 0xbfc4c5, 0.46, 0.35],
  ["hcBolt", 0x9a9da0, 0.75, 0.32],
  ["hcChrome", 0xcad1d4, 0.87, 0.16],
  ["hcRubber", 0x26282a, 0.02, 0.79],
  ["hcTread", 0x17191c, 0.015, 0.86],
  ["hcNavy", 0x182052, 0.43, 0.25],
  ["hcBlue", 0x324b98, 0.43, 0.24],
  ["hcMidBlue", 0x6489bc, 0.32, 0.28],
  ["hcWhite", 0xe5e4de, 0.26, 0.3],
  ["hcMaroon", 0x751b23, 0.37, 0.25],
  ["hcBright", 0xedf3fa, 0.18, 0.16],
  ["hcLens", 0x48555b, 0.51, 0.18],
  ["hcLensChrome", 0xb5c7cf, 0.82, 0.17],
  ["hcGlass", 0xa7c1c8, 0.13, 0.12],
  ["hcTaillight", 0xa61b22, 0.27, 0.26],
  ["hcAmber", 0xd66c22, 0.28, 0.24],
  ["hcExPipe", 0x8e8074, 0.73, 0.34],
  ["hcHose", 0x202226, 0.02, 0.71],
  ["hcMeter", 0x152830, 0.1, 0.42],
];
function register(b) {
  for (const [id, c, m, r] of mats) b.material(id, c, m, r);
  const red = 0xbb202b;
  for (const [key, label, col] of [
    ["tank", "Depósito", red],
    ["left-panel", "Pasta lateral izquierda", red],
    ["right-panel", "Pasta lateral derecha", red],
    ["nose", "Máscara delantera", red],
    ["tail", "Colín", 0xb8232e],
    ["belly", "Quilla", red],
    ["fender", "Guardabarros delantero", 0xbc202b],
    ["front-rim", "Rin delantero", 0x242529],
    ["rear-rim", "Rin trasero", 0x242529],
    ["seat", "Tapizado de los asientos", 0x25262a],
    ["muffler", "Protector exterior del escape", 0xb5b0a8],
  ]) {
    const opt =
      key === "seat"
        ? { metalness: 0.03, roughness: 0.79, clearcoat: 0 }
        : key === "muffler"
          ? { metalness: 0.68, roughness: 0.36, clearcoat: 0.05 }
          : key.endsWith("rim")
            ? { metalness: 0.54, roughness: 0.4, clearcoat: 0.2 }
            : {
                metalness: 0.29,
                roughness: 0.27,
                clearcoat: 0.68,
                clearcoatRoughness: 0.2,
              };
    const m = b.paint(key, label, col, opt);
    if (key === "seat") b.grain(m, 8, 5, 0.00018);
  }
  b.material("hcScreen", 0xa2b5bd, 0.1, 0.12, {
    transparent: true,
    opacity: 0.27,
    depthWrite: false,
  });
  b.material("hcOpticalCover", 0xb8c9ca, 0.23, 0.1, {
    transparent: true,
    opacity: 0.15,
    depthWrite: false,
  });
  b.mats.hcBright.emissive.setHex(0xb6c1ce);
  b.mats.hcBright.emissiveIntensity = 0.42;
  b.mats.hcTaillight.emissive.setHex(0x75131d);
  b.mats.hcTaillight.emissiveIntensity = 0.26;
}
function sections(d, key, s, rows, owner = key) {
  const curves = rows.map(smooth);
  for (let k = 1; k < curves.length; k++)
    d.grid(
      key,
      32,
      6,
      (u, v) => mir(mix(curves[k - 1](u), curves[k](u), v), s),
      owner,
    );
}
function makeGraphic(b, key, paint, w = 512, h = 192) {
  if (typeof document === "undefined") return false;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) return false;
  paint(ctx, w, h);
  const tx = new T.CanvasTexture(c);
  tx.colorSpace = T.SRGBColorSpace;
  tx.anisotropy = 8;
  b.material(key, 0xffffff, 0.2, 0.35, {
    map: tx,
    transparent: true,
    alphaTest: 0.16,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  return true;
}
function stretchText(c, txt, font, x, y, w, color) {
  c.save();
  c.font = font;
  c.fillStyle = color;
  c.translate(x, y);
  c.scale(w / c.measureText(txt).width, 1);
  c.fillText(txt, 0, 0);
  c.restore();
}
function art(b) {
  makeGraphic(b, "hcHondaLetters", (c, w, h) =>
    stretchText(c, "HONDA", "bold 144px Georgia,serif", 4, 150, 497, "#eae9e5"),
  );
  makeGraphic(b, "hcWing", (c, w, h) => {
    c.fillStyle = "#e9e9e3";
    for (const p of [
      [
        [32, 9],
        [195, 53],
        [401, 44],
        [342, 62],
        [182, 69],
      ],
      [
        [73, 35],
        [184, 76],
        [333, 68],
        [296, 86],
        [177, 89],
      ],
      [
        [104, 63],
        [173, 92],
        [278, 90],
        [245, 104],
        [168, 105],
      ],
      [
        [129, 88],
        [162, 106],
        [230, 108],
        [197, 122],
        [166, 117],
      ],
    ]) {
      c.beginPath();
      p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.closePath();
      c.fill();
    }
    stretchText(
      c,
      "HONDA",
      "bold 49px Georgia,serif",
      105,
      174,
      292,
      "#f2f1ed",
    );
  });
}
const gaussian = (v, w) => Math.exp(-(v * v) / (w * w));
const shoulderZ = (x, y) => {
  const crest =
    10 * gaussian(y - 323 + 0.12 * (x - 620), 13) * gaussian(x - 622, 82);
  const lowerFold =
    9 * gaussian(x - 581, 15) * gaussian(y - 410, 63) -
    6 * gaussian(x - 547, 22) * gaussian(y - 414, 50);
  return (
    61 +
    8 * gaussian(x - 566, 75) -
    0.00039 * (x - 571) ** 2 -
    0.00048 * (y - 314) ** 2 -
    0.078 * Math.max(0, y - 346) +
    crest +
    lowerFold
  );
};
const lowerZ = (x, y) =>
  44 +
  0.065 * (x - 465) -
  0.046 * (y - 480) +
  3.1 * gaussian(y - 477, 7) * gaussian(x - 510, 85);
function projectionDecal(b, d, key, s, rect, width, owner, rotate = 0) {
  if (!b.mats[key]) return;
  const [ax, ay, w, h] = rect;
  d.grid(
    key,
    22,
    9,
    (u, v) => {
      const a = s > 0 ? u : 1 - u,
        x = ax + w * a,
        y = ay + (1 - v) * h + a * rotate;
      return [x, y, s * (width(x, y) + 0.83)];
    },
    owner,
  );
}
function tankAndSeats(b, d) {
  const tankStations = [
    [407, 295, 307, 3],
    [410, 280, 312, 26],
    [423, 270, 312, 43],
    [447, 254, 307, 56],
    [473, 241, 301, 62],
    [492, 236, 297, 62],
    [507, 237, 291, 62],
    [531, 244, 286, 57],
    [550, 251, 281, 45],
    [567, 259, 275, 26],
    [576, 266, 273, 8],
  ];
  const exponent = 0.68;
  d.loft("tank", tankStations, exponent);
  const outline = smooth(tankStations.map(([x, hi, lo]) => [x, hi, lo]));
  const widths = smooth(tankStations.map(([x, hi, lo, w]) => [x, w, 0]));
  const samples = Array.from({ length: 257 }, (_, i) => {
    const [x, hi, lo] = outline(i / 256);
    return [x, hi, lo, widths(i / 256)[1]];
  });
  // Inverse of the same loft cross section the tank uses. Badges and vinyl
  // therefore stay on the tank when its 3D shoulder rolls away from the camera.
  function tankZ(x, y) {
    let a = 0,
      b = samples.length - 1;
    while (b - a > 1) {
      const i = (a + b) >> 1;
      if (samples[i][0] < x) a = i;
      else b = i;
    }
    const lo = samples[a],
      hi = samples[b],
      v = T.MathUtils.clamp((x - lo[0]) / (hi[0] - lo[0]), 0, 1);
    const [, top, bottom, width] = mix(lo, hi, v);
    const ny = T.MathUtils.clamp(
      (top + bottom - 2 * y) / (bottom - top),
      -1,
      1,
    );
    return (
      width *
      Math.pow(Math.max(0, 1 - Math.abs(ny) ** (2 / exponent)), exponent * 0.5)
    );
  }
  d.loft(
    "hcUnder",
    [
      [479, 287, 306, 30],
      [507, 281, 312, 48],
      [528, 274, 307, 53],
      [552, 269, 297, 49],
      [576, 266, 291, 46],
      [596, 263, 287, 37],
      [612, 260, 284, 35],
      [630, 259, 281, 37],
      [646, 263, 281, 31],
      [658, 270, 277, 14],
    ],
    0.55,
  );
  for (const s of [-1, 1]) {
    sections(
      d,
      "nose",
      s,
      [
        [
          [507, 285, 41],
          [528, 281, 53],
          [550, 275, 52],
          [567, 272, 43],
          [588, 274, 40],
          [613, 276, 42],
          [638, 269, 43],
        ],
        [
          [507, 294, 43],
          [528, 293, 57],
          [550, 286, 64],
          [569, 283, 65],
          [590, 281, 62],
          [618, 282, 56],
          [645, 270, 48],
        ],
      ],
      "nose",
    );
  }
  const tankTrim = [
    [410, 286],
    [426, 278],
    [444, 277],
    [469, 280],
    [494, 285],
    [518, 287],
    [530, 283],
    [525, 301],
    [511, 306],
    [482, 300],
    [452, 294],
    [431, 290],
    [412, 293],
  ];
  for (const s of [-1, 1]) {
    d.skin("hcNavy", tankTrim, s, tankZ, { n: 8, offset: 1.1, owner: "tank" });
    d.skin(
      "hcBlue",
      [
        [414, 284],
        [436, 278],
        [461, 279],
        [493, 285],
        [519, 288],
        [526, 285],
        [522, 290],
        [493, 290],
        [454, 282],
        [432, 281],
      ],
      s,
      tankZ,
      { n: 6, offset: 1.55, owner: "tank" },
    );
    d.skin(
      "hcWhite",
      [
        [415, 289],
        [448, 292],
        [490, 300],
        [516, 303],
        [521, 297],
        [519, 304],
        [513, 307],
        [479, 301],
        [448, 295],
      ],
      s,
      tankZ,
      { n: 5, offset: 1.7, owner: "tank" },
    );
    projectionDecal(
      b,
      d,
      "hcWing",
      s,
      [502, 247, 48, 30],
      (x, y) => tankZ(x, y) + 0.5,
      "tank",
      5,
    );
  }
  d.rod("hcBlack", [511, 241, 0], [511, 238, 0], 10.5, 10.8, 30, "tank");
  d.rod("hcMetal", [511, 238, 0], [511.2, 237.4, 0], 9.4, 9.4, 36, "tank");
  d.rod("hcDie", [511.2, 237.4, 0], [511.3, 237.1, 0], 6, 6.2, 26, "tank");
  d.loft(
    "seat",
    [
      [286, 271, 277, 12],
      [294, 274, 291, 34],
      [305, 285, 301, 45],
      [321, 295, 313, 51],
      [344, 298, 327, 51],
      [368, 302, 335, 47],
      [390, 302, 332, 41],
      [406, 298, 328, 34],
      [421, 307, 326, 21],
      [429, 317, 323, 4],
    ],
    0.57,
  );
  d.loft(
    "seat",
    [
      [203, 249, 254, 13],
      [216, 249, 258, 37],
      [240, 252, 265, 51],
      [262, 255, 269, 51],
      [278, 254, 275, 43],
      [292, 252, 275, 31],
      [298, 255, 275, 12],
    ],
    0.54,
  );
  d.loft(
    "hcUnder",
    [
      [173, 249, 254, 7],
      [184, 251, 266, 28],
      [208, 257, 283, 43],
      [239, 265, 298, 45],
      [270, 276, 317, 43],
      [293, 293, 329, 41],
      [329, 319, 350, 40],
      [360, 335, 363, 30],
    ],
    0.6,
    "tail",
  );
  for (const s of [-1, 1]) {
    const width = (x, y) =>
      35 +
      12 * Math.exp(-(((x - 249) / 45) ** 2)) +
      0.045 * (y - 271) -
      0.0021 * Math.max(0, x - 285) ** 2;
    const tail = [
      [185, 254],
      [202, 255],
      [224, 262],
      [247, 266],
      [266, 269],
      [289, 274],
      [302, 290],
      [306, 300],
      [323, 321],
      [341, 336],
      [328, 332],
      [308, 322],
      [283, 313],
      [270, 298],
      [246, 286],
      [219, 276],
      [205, 267],
    ];
    d.skin("tail", tail, s, width, { n: 6, thickness: 3 });
    d.skin(
      "hcNavy",
      [
        [209, 260],
        [238, 265],
        [261, 269],
        [285, 274],
        [295, 286],
        [282, 282],
        [261, 277],
        [231, 269],
      ],
      s,
      width,
      { n: 5, offset: 0.55, owner: "tail" },
    );
    d.skin(
      "hcWhite",
      [
        [207, 258],
        [232, 261],
        [262, 267],
        [285, 272],
        [290, 278],
        [274, 274],
        [253, 270],
      ],
      s,
      width,
      { n: 5, offset: 0.8, owner: "tail" },
    );
  }
  d.loft(
    "hcTaillight",
    [
      [174, 250, 254, 10],
      [178, 252, 258, 21],
      [184, 257, 265, 28],
      [195, 263, 274, 26],
    ],
    0.66,
    "tail",
  );
}
function fairings(b, d) {
  const outer = [
    [483, 346],
    [504, 331],
    [523, 315],
    [527, 303],
    [531, 289],
    [552, 283],
    [575, 280],
    [607, 277],
    [625, 275],
    [643, 266],
    [654, 255],
    [658, 250],
    [664, 260],
    [674, 273],
    [686, 288],
    [700, 304],
    [716, 319],
    [714, 325],
    [699, 332],
    [675, 342],
    [652, 352],
    [631, 367],
    [610, 378],
    [599, 388],
    [596, 411],
    [595, 453],
    [594, 507],
    [576, 508],
    [571, 477],
    [560, 451],
    [548, 434],
    [530, 427],
    [521, 413],
    [528, 396],
    [521, 385],
    [498, 365],
  ];
  const nav = [
    [525, 304],
    [531, 290],
    [545, 288],
    [586, 294],
    [611, 298],
    [627, 307],
    [653, 309],
    [678, 311],
    [704, 318],
    [715, 324],
    [688, 334],
    [667, 343],
    [647, 351],
    [634, 360],
    [622, 364],
    [602, 360],
    [579, 347],
    [560, 328],
    [544, 315],
  ];
  const aperture = [
    [487, 344],
    [511, 330],
    [529, 324],
    [525, 331],
    [510, 340],
    [496, 349],
  ];
  const white = [
    [523, 305],
    [539, 308],
    [551, 317],
    [573, 342],
    [588, 352],
    [622, 362],
    [639, 357],
    [626, 368],
    [615, 372],
    [593, 369],
    [571, 361],
    [554, 342],
    [541, 325],
    [531, 316],
    [517, 309],
  ];
  const lower = [
    [389, 491],
    [410, 483],
    [425, 476],
    [438, 463],
    [466, 452],
    [487, 442],
    [502, 432],
    [522, 422],
    [537, 428],
    [556, 441],
    [574, 470],
    [594, 496],
    [594, 507],
    [579, 511],
    [548, 509],
    [528, 507],
    [508, 507],
    [479, 505],
    [423, 500],
    [390, 498],
  ];
  const slots = [
    [
      [523, 433],
      [533, 437],
      [552, 472],
      [545, 472],
    ],
    [
      [540, 437],
      [550, 442],
      [563, 472],
      [556, 473],
    ],
  ];
  for (const s of [-1, 1]) {
    const id = s > 0 ? "right-panel" : "left-panel";
    const patterns = [];
    const ink = {
      hcNavy: "#1c245a",
      hcWhite: "#eeece6",
      hcBlue: "#3855ab",
      hcMidBlue: "#749bc7",
      hcMaroon: "#81202b",
    };
    const canPaintGraphics = typeof document !== "undefined";
    const skin = (k, p, offset, owner = id, z = shoulderZ, extra = {}) => {
      if (canPaintGraphics && owner === id && z === shoulderZ && ink[k]) {
        patterns.push([ink[k], p]);
        return;
      }
      return d.skin(k, p, s, z, { n: 8, offset, owner, ...extra });
    };
    const chassisZ = (x, y) =>
      43 + 6 * Math.exp(-(((x - 407) / 66) ** 2)) - 0.07 * (y - 320);
    skin(
      "hcBlack",
      [
        [278, 296],
        [306, 300],
        [338, 317],
        [374, 331],
        [397, 326],
        [414, 308],
        [431, 298],
        [480, 304],
        [517, 313],
        [505, 327],
        [469, 350],
        [440, 369],
        [414, 388],
        [385, 387],
        [351, 365],
        [330, 353],
        [306, 336],
      ],
      0,
      "hcBlack",
      chassisZ,
      { thickness: 5 },
    );
    skin(
      "hcCarbon",
      [
        [293, 309],
        [320, 316],
        [353, 330],
        [377, 336],
        [400, 332],
        [407, 339],
        [406, 345],
        [373, 350],
        [387, 365],
        [390, 375],
        [367, 360],
        [326, 339],
      ],
      0.7,
      "hcCarbon",
      chassisZ,
    );
    skin(
      "hcUnder",
      [
        [432, 336],
        [461, 321],
        [491, 314],
        [508, 316],
        [497, 326],
        [475, 338],
        [446, 357],
        [438, 360],
      ],
      1,
      "hcUnder",
      chassisZ,
    );
    const mainPanel = skin(id, outer, 0, id, shoulderZ, {
      thickness: 3.7,
      holes: [aperture],
    });
    skin("hcUnder", aperture, -3, id);
    skin(
      "hcMaroon",
      [
        [483, 348],
        [500, 360],
        [514, 376],
        [529, 392],
        [527, 411],
        [522, 417],
        [519, 409],
        [524, 395],
        [503, 367],
      ],
      0.52,
    );
    skin("hcNavy", nav, 0.49);
    skin("hcWhite", white, 0.68);
    skin(
      "hcWhite",
      [
        [624, 305],
        [638, 302],
        [649, 306],
        [681, 311],
        [698, 315],
        [710, 320],
        [691, 317],
        [667, 313],
        [638, 311],
        [618, 312],
      ],
      0.9,
    );
    skin(
      "hcBlue",
      [
        [565, 323],
        [588, 318],
        [620, 312],
        [644, 312],
        [671, 313],
        [703, 319],
        [713, 323],
        [696, 328],
        [674, 332],
        [653, 342],
        [634, 353],
        [624, 357],
        [604, 349],
        [587, 339],
      ],
      0.76,
    );
    skin(
      "hcMidBlue",
      [
        [585, 324],
        [618, 317],
        [653, 318],
        [678, 322],
        [693, 324],
        [668, 329],
        [653, 334],
        [626, 339],
        [613, 338],
      ],
      0.91,
    );
    skin(
      "hcNavy",
      [
        [552, 315],
        [583, 308],
        [610, 307],
        [627, 308],
        [598, 313],
        [573, 319],
      ],
      0.93,
    );
    skin(
      "hcMaroon",
      [
        [536, 323],
        [555, 319],
        [597, 311],
        [643, 311],
        [618, 314],
        [568, 323],
        [546, 329],
      ],
      1.08,
    );
    // An independent upper blade crosses the inset intake, visible from front three-quarter.
    sections(
      d,
      "hcBlue",
      s,
      [
        [
          [646, 348, shoulderZ(646, 348) + 1],
          [665, 338, shoulderZ(665, 338) + 2],
          [691, 330, shoulderZ(691, 330) + 1],
          [713, 324, shoulderZ(713, 324)],
        ],
        [
          [645, 345, shoulderZ(645, 345) + 11],
          [665, 334, shoulderZ(665, 334) + 10],
          [691, 327, shoulderZ(691, 327) + 6],
          [713, 324.5, shoulderZ(713, 324) + 1],
        ],
      ],
      id,
    );
    if (canPaintGraphics) {
      // A UV decal shares the exact triangles of the painted panel. Different
      // triangulations of this compound shoulder would intersect at grazing angles.
      const key = "hcSideVinyl" + s;
      const ok = makeGraphic(
        b,
        key,
        (ctx) => {
          ctx.scale(3, 3);
          ctx.translate(-465, -270);
          for (const [color, p] of patterns) {
            ctx.fillStyle = color;
            ctx.beginPath();
            p.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
            ctx.closePath();
            ctx.fill();
          }
          ctx.save();
          if (s < 0) {
            ctx.translate(1272, 0);
            ctx.scale(-1, 1);
          }
          ctx.transform(1, 0.044, -0.22, 1, 70, -28);
          stretchText(
            ctx,
            "CBR",
            "italic bold 9px Arial,sans-serif",
            610,
            323.4,
            34,
            "#eef1eb",
          );
          stretchText(
            ctx,
            "500R",
            "italic bold 4.3px Arial,sans-serif",
            637,
            326.2,
            15,
            "#d9e3eb",
          );
          ctx.restore();
        },
        3 * 265,
        3 * 140,
      );
      if (ok) {
        const geometry = mainPanel.geometry.clone(),
          uv = geometry.attributes.uv;
        for (let i = 0; i < uv.count; i++) {
          const x = uv.getX(i) * 720,
            y = (1 - uv.getY(i)) * 480;
          uv.setXY(i, (x - 465) / 265, 1 - (y - 270) / 140);
        }
        b.add(key, geometry, id);
      }
    }
    skin("belly", lower, 0, "belly", lowerZ, { holes: slots, thickness: 3.5 });
    skin(
      "hcUnder",
      [
        [515, 429],
        [540, 430],
        [564, 444],
        [573, 477],
        [544, 480],
      ],
      -5,
      "belly",
      lowerZ,
    );
    sections(
      d,
      "hcUnder",
      s,
      [
        [
          [595, 388, shoulderZ(595, 388) - 1],
          [595, 420, shoulderZ(595, 420) - 1],
          [594, 458, shoulderZ(594, 458) - 1],
          [594, 505, shoulderZ(594, 505) - 1],
        ],
        [
          [591, 390, 32],
          [591, 420, 33],
          [591, 458, 34],
          [592, 505, 29],
        ],
      ],
      id,
    );

    skin(
      "hcMaroon",
      [
        [421, 484],
        [443, 469],
        [455, 464],
        [483, 470],
        [532, 470],
        [563, 475],
        [552, 478],
        [457, 471],
        [442, 476],
        [430, 486],
      ],
      0.45,
      "belly",
      lowerZ,
    );
    projectionDecal(
      b,
      d,
      "hcHondaLetters",
      s,
      [454, 477, 98, 22],
      lowerZ,
      "belly",
      2,
    );
    for (const [x, y, fn] of [
      [523, 415, shoulderZ],
      [580, 423, shoulderZ],
      [484, 467, lowerZ],
      [455, 471, lowerZ],
      [547, 472, lowerZ],
    ]) {
      const at = fn(x, y) * s;
      d.rod("hcBolt", [x, y, at], [x, y, at + s * 0.9], 1.45, 1.3, 12);
      d.rod(
        "hcBlack",
        [x, y, at + s * 0.85],
        [x, y, at + s * 1.15],
        0.52,
        0.5,
        6,
      );
    }
    // Return faces wrap the cooling mouth, from the outer fairing edge to the
    // radiator tunnel; the nose and lower shroud do not end in open side sheets.
    const outside = smooth(
      [
        [714, 325],
        [695, 334],
        [666, 348],
        [640, 361],
        [614, 375],
        [601, 385],
        [596, 407],
        [595, 457],
        [593, 505],
      ].map(([x, y]) => [x, y, shoulderZ(x, y) - 1]),
    );
    const inner = smooth([
      [704, 326, 25],
      [682, 337, 30],
      [653, 350, 35],
      [630, 360, 40],
      [611, 371, 41],
      [601, 380, 41],
      [598, 406, 40],
      [598, 457, 37],
      [594, 504, 30],
    ]);
    d.grid(
      "hcUnder",
      8,
      41,
      (u, v) => mir(mix(inner(v), outside(v), u), s),
      id,
    );
  }
  d.loft(
    "belly",
    [
      [388, 491, 496, 4],
      [403, 491, 498, 22],
      [429, 491, 499, 35],
      [481, 494, 505, 41],
      [529, 496, 509, 45],
      [579, 494, 510, 41],
      [593, 494, 506, 31],
    ],
    0.61,
  );
}
function frontal(b, d) {
  const center = [
    [663, 248, 0],
    [676, 243, 0],
    [697, 259, 0],
    [714, 278, 0],
    [728, 297, 0],
    [735, 309, 0.4],
  ];
  const crease = [
    [648, 221, 27],
    [660, 230, 33],
    [678, 250, 36],
    [696, 268, 37],
    [717, 292, 23],
    [734.5, 309, 2.7],
  ];
  const shoulder = [
    [629, 199, 45],
    [645, 220, 50],
    [655, 243, 54],
    [674, 267, 61],
    [688, 284, 63],
    [711, 299, 34],
    [732, 309.3, 7.4],
  ];
  for (const s of [-1, 1]) {
    sections(d, "nose", s, [center, crease, shoulder], "nose");
    const top = [
      [732.6, 309.4, 6.8],
      [726.1, 305.4, 17],
      [716, 300.7, 33],
      [703, 292.6, 49],
      [688.2, 284.3, 61.7],
    ];
    const base = [
      [733.0, 316.2, 6.7],
      [725, 323.1, 18.8],
      [713, 325, 34],
      [703.6, 311.9, 48],
      [690.5, 292.2, 59.3],
    ];
    const lid = smooth(top),
      bottom = smooth(base);
    const optic = (u, v, depth) => {
      const p = mix(lid(u), bottom(u), v);
      p[0] += depth + 0.55 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v);
      p[2] += depth * 0.39;
      return mir(p, s);
    };
    d.grid("hcBlack", 32, 13, (u, v) => optic(u, v, 0), "nose");
    d.grid(
      "hcLens",
      29,
      11,
      (u, v) => optic(0.043 + u * 0.908, 0.119 + v * 0.75, 0.36),
      "nose",
    );
    // The high bar is inside the lens, with reflector facets and segmented
    // projectors underneath, independent of the painted red eyebrow.
    d.grid(
      "hcLensChrome",
      24,
      4,
      (u, v) => optic(0.054 + 0.913 * u, 0.12 + v * 0.105, 0.52),
      "nose",
    );
    d.grid(
      "hcBright",
      24,
      3,
      (u, v) => optic(0.065 + 0.894 * u, 0.147 + v * 0.037, 0.69),
      "nose",
    );
    for (const [lo, hi] of [
      [0.25, 0.5],
      [0.53, 0.72],
      [0.74, 0.88],
    ]) {
      d.grid(
        "hcBlack",
        6,
        5,
        (u, v) => optic(lo + (hi - lo) * u, 0.35 + 0.4 * v, 0.5),
        "nose",
      );
      d.grid(
        "hcLensChrome",
        9,
        6,
        (u, v) => {
          const f = Math.abs(u - 0.5) * 0.49;
          return optic(
            lo + (hi - lo) * (0.06 + 0.88 * u),
            0.394 + 0.4 * v - f * (1 - v),
            0.64,
          );
        },
        "nose",
      );
      d.grid(
        "hcLens",
        8,
        4,
        (u, v) =>
          optic(lo + (hi - lo) * (0.21 + 0.66 * u), 0.36 + 0.28 * v, 0.83),
        "nose",
      );
    }
    d.grid(
      "hcOpticalCover",
      26,
      10,
      (u, v) => optic(0.028 + u * 0.945, 0.07 + v * 0.85, 1.02),
      "nose",
    );
    const chin = [
      [729, 323, 4],
      [720, 326, 20],
      [709, 327, 33],
      [694, 326, 51],
      [684, 315, 58],
    ];
    const browInner = [
      [726, 326, 1],
      [717, 330, 16],
      [703, 334, 30],
      [685, 341, 43],
      [657, 354, 43],
    ];
    sections(d, "hcUnder", s, [base, chin, browInner], "nose");
    sections(
      d,
      "nose",
      s,
      [
        [
          [657, 244, 54],
          [666, 254, 58],
          [679, 272, 61],
          [688, 283, 62],
        ],
        [
          [650, 259, 54],
          [657, 268, 60],
          [676, 288, 64],
          [689, 293, 60],
        ],
        [
          [630, 279, 49],
          [647, 280, 58],
          [670, 299, 65],
          [705, 319, 54],
        ],
      ],
      "nose",
    );
    // Upper shroud decal follows the same cambered sections as the nose.
    const c0 = smooth(center),
      c1 = smooth(crease);
    const stripe = (u, v, offset) => {
      const t = 0.19 + 0.79 * u,
        k = 0.68 + 0.14 * v - 0.16 * u;
      const p = mix(c0(t), c1(t), k);
      p[1] -= 0.3;
      p[0] += offset;
      return mir(p, s);
    };
    d.grid("hcWhite", 30, 4, (u, v) => stripe(u, v, 0.31), "nose");
    d.grid("hcBlue", 30, 4, (u, v) => stripe(u, 0.54 + 0.72 * v, 0.49), "nose");
    // The screen sits within the triangular red ears. The faintly convex edges
    // and the four mounting fasteners are visible from front and rider views.
    const baseScreen = smooth([
      [664, 246, 0],
      [660, 242, 13],
      [651, 232, 27],
      [634, 210, 41],
      [629, 201, 43],
    ]);
    const topScreen = smooth([
      [642, 188.8, 0],
      [642, 189, 15],
      [642, 190, 28],
      [641, 192, 36],
      [637, 197, 43],
    ]);
    const shield = (u, v) => {
      const p = mix(baseScreen(u), topScreen(u), v);
      p[0] += 3.1 * Math.sin(Math.PI * v);
      return mir(p, s);
    };
    d.grid("hcScreen", 23, 23, shield, "nose");
    d.grid(
      "hcBlack",
      23,
      17,
      (u, v) => {
        const up = 0.64 - 0.26 * u * u;
        const p = shield(0.96 * u, v * up);
        p[0] -= 1.5;
        p[1] += 1.4;
        return p;
      },
      "nose",
    );
    d.tube(
      "hcGlass",
      Array.from({ length: 10 }, (_, i) => shield(i / 9, 1)),
      0.4,
      17,
      "nose",
    );
    d.tube(
      "hcUnder",
      [
        [661, 244, 19],
        [650, 235, 24],
        [641, 219, 31],
      ].map((p) => mir(p, s)),
      1.05,
      13,
      "nose",
    );
    for (const [x, y, z] of [
      [651, 229, 37],
      [638, 213, 40],
    ])
      d.oval("hcBlack", [x, y, s * z], [1.7, 1.05, 1.3], [0, 0, -0.42], "nose");
    // Side-view mirror backs are tall and swept, with a distinct shell and glass.
    d.rod(
      "hcBlack",
      mir([657, 243, 51], s),
      mir([661, 240, 59], s),
      4.2,
      3.7,
      16,
      "nose",
    );
    d.tube(
      "hcBlack",
      [
        [660, 241, 58],
        [667, 237, 77],
        [676, 228, 94],
        [691, 223, 104],
      ].map((p) => mir(p, s)),
      2.15,
      14,
      "nose",
    );
    const outline = [
      [199, 102],
      [197.8, 110],
      [198.2, 118],
      [201, 122],
      [206, 123],
      [214, 122.5],
      [222, 121],
      [226.5, 117],
      [229, 110],
      [227, 105],
      [221, 101],
      [213, 99],
      [206, 99],
    ];
    const position = (y, z) => [
      686.5 - 0.17 * (z - 111) + 0.105 * (y - 213),
      y,
      z,
    ];
    const shell = outline.map(([y, z]) => position(y, z)),
      mid = position(213, 111);
    for (let i = 0; i < shell.length; i++) {
      const a = shell[i],
        b0 = shell[(i + 1) % shell.length];
      const tan = (row) => mix(row, mid, 0.16);
      d.grid(
        "hcBlack",
        3,
        4,
        (u, v) => {
          const p = mix(mix(a, b0, u), mid, 0.94 * v);
          p[0] += 4 * Math.sin(v * Math.PI * 0.5);
          return mir(p, s);
        },
        "nose",
      );
      d.grid(
        "hcBlack",
        3,
        2,
        (u, v) => {
          const p = mix(mix(a, b0, u), mix(tan(a), tan(b0), u), v);
          p[0] -= 1.6 * v;
          return mir(p, s);
        },
        "nose",
      );
      d.grid(
        "hcChrome",
        3,
        3,
        (u, v) => {
          const p = mix(mix(tan(a), tan(b0), u), mid, 0.98 * v);
          p[0] -= 1.7;
          return mir(p, s);
        },
        "nose",
      );
    }
  }
  d.loft(
    "hcBlack",
    [
      [619, 259, 266, 18],
      [635, 241, 272, 36],
      [650, 235, 281, 44],
      [665, 248, 290, 42],
      [675, 261, 284, 18],
    ],
    0.62,
    "nose",
  );
}
function cockpit(b, d) {
  if (typeof document !== "undefined") {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 256;
    const c = canvas.getContext("2d");
    if (c) {
      c.fillStyle = "#10191f";
      c.fillRect(0, 0, 512, 256);
      const label = (txt, x, y, size, col = "#d6dede") => {
        c.fillStyle = col;
        c.font = "bold " + size + "px Arial";
        c.fillText(txt, x, y);
      };
      for (let i = 0; i < 15; i++) {
        const x = 28 + i * 29;
        c.fillStyle = i > 11 ? "#a73839" : "#c1c9d1";
        c.fillRect(x, 49 - i * 0.65, 24, 7);
        if (!(i % 2)) label(i + "", x, 68 - i * 0.65, 10);
      }
      label("N", 34, 158, 55, "#8fce93");
      label("0", 250, 174, 97);
      label("mph", 322, 166, 18);
      label("12:00", 418, 29, 18);
      label("TRIP A", 29, 222, 16);
      label("0.0 mi", 113, 222, 18);
      label("HSTC", 394, 224, 15);
      const tex = new T.CanvasTexture(canvas);
      tex.colorSpace = T.SRGBColorSpace;
      b.mats.hcMeter.map = tex;
      b.mats.hcMeter.color.setHex(0xf4f6f5);
      b.mats.hcMeter.emissiveMap = tex;
      b.mats.hcMeter.emissive.setHex(0xa9b9bf);
      b.mats.hcMeter.emissiveIntensity = 0.2;
    }
  }
  const meter = (u, v, depth = 0) => [
    614 + 25 * v - depth * 0.65,
    259 - 28 * v - depth * 0.76,
    (u - 0.5) * 59,
  ];
  d.grid("hcBlack", 3, 3, (u, v) => meter(u, v, 0));
  d.grid("hcMeter", 3, 3, (u, v) =>
    meter(0.051 + 0.898 * u, 0.085 + 0.83 * v, 0.86),
  );
  for (const s of [-1, 1]) {
    d.rod(
      "hcBlack",
      mir([607, 251, 20], s),
      mir([598, 244, 39], s),
      3.9,
      4.2,
      19,
    );
    d.rod("hcDie", mir([600, 245, 37], s), mir([581, 251, 60], s), 3, 3.4, 15);
    d.rod(
      "hcRubber",
      mir([584, 251, 60], s),
      mir([563, 258, 91], s),
      4.9,
      4.7,
      20,
    );
    for (let i = 0; i < 6; i++)
      d.rod(
        "hcHose",
        mir([583 - i * 3.4, 251 + i * 1.1, 61 + i * 5], s),
        mir([582.1 - i * 3.4, 251.32 + i * 1.1, 62.5 + i * 5], s),
        4.95,
        4.95,
        16,
      );
    d.oval("hcBlack", mir([587, 245, 57], s), [5.1, 6.5, 5.7]);
    d.tube(
      "hcSatin",
      [
        [595, 245, 47],
        [590, 247, 65],
        [578, 254, 84],
        [567, 258, 94],
      ].map((p) => mir(p, s)),
      1.35,
      15,
    );
    d.tube(
      "hcHose",
      [
        [588, 247, 56],
        [597, 248, 32],
        [615, 255, 28],
        [619, 275, 32],
      ].map((p) => mir(p, s)),
      1.1,
      17,
    );
    d.rod(
      "hcDie",
      mir([609, 256, 24], s),
      mir([607, 252, 24], s),
      5.2,
      5.1,
      19,
    );
  }
  d.oval("hcBlack", [605, 233, 57], [9, 4, 6]);
  d.rod("hcDie", [601, 242, 56], [603, 236, 57], 1.5, 1.7);
  d.rod("hcDie", [604, 253, -24], [604, 253, 24], 6.8, 6.8, 16);
  d.rod("hcSatin", [600, 254, 0], [600, 249, 0], 5.2, 5.4, 22);
}
export function buildCbr500R2025Model() {
  const b = studioBuilder();
  register(b);
  art(b);
  const d = rallyTools(b, project, scale);
  buildCbrRunningGear(b, d, project, scale, frontRadius, rearRadius);
  tankAndSeats(b, d);
  fairings(b, d);
  frontal(b, d);
  cockpit(b, d);
  b.finish();
  b.root.name = "Honda CBR500R ABS 2025 · Grand Prix Red (US)";
  const radiator = {
    label: "Honda CBR500RA 3AC · Despiece del radiador",
    url: "https://www.partzilla.com/catalog/honda/motorcycle/2025/cbr500ra-3ac-cbr500ra-abs/radiator",
  };
  return {
    root: b.root,
    parts: b.parts,
    mechanicalSources: {
      cooling: radiator,
      radiator,
      "cooling-fan": radiator,
      "coolant-hoses": radiator,
    },
    dispose: b.dispose,
    description:
      "Honda CBR500R estadounidense 2025 en Grand Prix Red. Carrocería, ópticas, escape y decoración reconstruidos con la fotografía de perfil de American Honda, la batalla de 55,5 pulgadas y perspectivas de la misma generación.",
  };
}
