import { componentTools } from "./mechanical-tags.js";
import * as THREE from "./vendor/three.module.js";
import { studioBuilder } from "./r6-studio-model.js";
import { rallyTools, makeKoveWheel, tau } from "./kove-450-rally-geometry.js";

// KOVE 800X Pro E5+, charcoal/gold edition. Coordinates come from the PRO
// factory turntable and Colombian specification, not the EX / Rally model.
// Profile 01, reduced to 720 px: axles (185,334) and (536,330).
const scale = 1.52 / 351;
const station = ([x, y, z]) =>
  new THREE.Vector3(
    (x - 360.5) * scale,
    0.3336 + (334 - y) * scale - (x - 185) * 0.00000918,
    z * scale,
  );
const twinShroud = [
  [395, 182],
  [408, 177],
  [432, 179],
  [448, 185],
  [468, 188],
  [469, 194],
  [457, 205],
  [449, 222],
  [440, 243],
  [428, 250],
  [420, 252],
  [413, 248],
  [405, 240],
  [403, 219],
  [398, 209],
];
const tankSide = [
  [312, 241],
  [323, 220],
  [336, 198],
  [346, 181],
  [363, 169],
  [376, 164],
  [389, 162],
  [403, 169],
  [408, 180],
  [401, 192],
  [400, 208],
  [393, 217],
  [381, 217],
  [371, 212],
  [352, 219],
  [329, 239],
  [320, 247],
];
const shroudZ = (x, y) =>
  35.9 + 6.2 * Math.exp(-((x - 430) ** 2) / 800) - 0.072 * (y - 200);
const tankZ = (x, y) =>
  23 +
  11.8 * Math.sin(Math.max(0, Math.min(1, (x - 307) / 102)) * 1.62) +
  4.5 * Math.cos(((y - 200) / 55) * Math.PI * 0.48);
const sideName = (s) => (s > 0 ? "right-panel" : "left-panel");
function paint(b) {
  for (const [id, label, col, metal, rough] of [
    ["tank", "Depósito", 0x4a4c4e, 0.4, 0.4],
    ["left-panel", "Carenado izquierdo", 0x4c4d4e, 0.44, 0.39],
    ["right-panel", "Carenado derecho", 0x4c4d4e, 0.44, 0.39],
    ["nose", "Máscara de faros", 0x414345, 0.38, 0.39],
    ["tail", "Colín", 0x373a3c, 0.28, 0.44],
    ["fender", "Guardabarros delantero", 0x585959, 0.41, 0.43],
    ["belly", "Protector de cárter", 0xb3b7b4, 0.77, 0.36],
    ["seat", "Asiento del piloto", 0x252729, 0.015, 0.83],
    ["pillion", "Asiento del pasajero", 0x282a2d, 0.015, 0.79],
    ["front-rim", "Rin delantero", 0xb28432, 0.7, 0.33],
    ["rear-rim", "Rin trasero", 0xb28432, 0.7, 0.33],
    ["muffler", "Silenciador", 0xafa99e, 0.79, 0.37],
    ["handguards", "Paramanos", 0x282b2c, 0.05, 0.58],
    ["crash-bars", "Defensas laterales", 0xb3b8b9, 0.75, 0.31],
    ["fork-guards", "Protectores de horquilla", 0x626363, 0.4, 0.41],
  ])
    b.paint(id, label, col, {
      metalness: metal,
      roughness: rough,
      clearcoat: id === "seat" || id === "pillion" ? 0 : 0.23,
    });
  b.grain(b.mats.seat, 5, 4, 0.00024);
  b.grain(b.mats.pillion, 4, 4, 0.00022);
  for (const [id, col, met, rough] of [
    ["rallyRubber", 0x24272a, 0.02, 0.79],
    ["rallyTread", 0x292b2c, 0.03, 0.79],
    ["rallySpoke", 0xb2b5b5, 0.78, 0.34],
    ["rallyAxle", 0x8d9394, 0.74, 0.34],
    ["rallyDisc", 0xa5a8aa, 0.83, 0.36],
    ["rallyCast", 0x414649, 0.63, 0.44],
    ["rallyMetal", 0xacb1b2, 0.75, 0.37],
    ["rallySprocket", 0x999992, 0.72, 0.39],
    ["rallyWasher", 0x3f4243, 0.45, 0.49],
    ["xBlack", 0x1d2022, 0.19, 0.54],
    ["xSkin", 0x303437, 0.17, 0.55],
    ["xFrame", 0x343739, 0.62, 0.41],
    ["xCase", 0x626565, 0.65, 0.42],
    ["xHead", 0x8d8d86, 0.64, 0.43],
    ["xStainless", 0xc1c2bd, 0.82, 0.3],
    ["xBronze", 0x92816b, 0.78, 0.38],
    ["xGold", 0xc5a655, 0.62, 0.33],
    ["xGlass", 0x9eb0b7, 0.65, 0.2],
    ["xDiode", 0xcbd3d0, 0.5, 0.2],
    ["xAmber", 0xc47d34, 0.28, 0.39],
    ["xTail", 0x8b2930, 0.26, 0.28],
    ["xLCD", 0x566875, 0.22, 0.25],
    ["xRim", 0xb5bfc2, 0.3, 0.36],
  ])
    b.material(id, col, met, rough);
  b.material("xScreen", 0x8094a4, 0.06, 0.18, {
    transparent: true,
    opacity: 0.33,
    depthWrite: false,
  });
}
function letters(b, s) {
  const cv = document.createElement("canvas");
  cv.width = 1024;
  cv.height = 682;
  const ctx = cv.getContext("2d");
  ctx.scale(cv.width / 720, cv.height / 480);
  ctx.fillStyle = "#d8b65e";
  const poly = (pts) => {
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fill();
  };
  poly([
    [351, 195],
    [377, 183],
    [394, 177],
    [384, 184],
  ]);
  poly([
    [404, 199],
    [429, 201],
    [448, 205],
    [439, 205],
  ]);
  ctx.save();
  ctx.translate(s > 0 ? 373 : 446, s > 0 ? 195 : 198);
  ctx.scale(s > 0 ? 1 : -1, 1);
  ctx.transform(1, 0.02, -0.3, 1, 0, 0);
  ctx.font = "italic 900 13px Arial, sans-serif";
  ctx.scale(70 / ctx.measureText("800X").width, 1);
  ctx.fillText("800X", 0, 0);
  ctx.restore();
  const texture = new THREE.CanvasTexture(cv);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const id = s > 0 ? "xScriptR" : "xScriptL";
  b.material(id, 0xffffff, 0.18, 0.4, {
    map: texture,
    transparent: true,
    alphaTest: 0.3,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  return id;
}
function body(b, d) {
  d.loft("tank", [
    [309, 238, 241, 8],
    [321, 219, 241, 16],
    [337, 193, 232, 21],
    [351, 178, 218, 26],
    [372, 163, 213, 31],
    [387, 159, 213, 34],
    [402, 160, 211, 33],
    [417, 169, 202, 32],
    [430, 177, 193, 25],
    [438, 179, 185, 12],
  ]);
  d.loft("xBlack", [
    [188, 194, 206, 15],
    [236, 204, 228, 20],
    [282, 216, 245, 21],
    [316, 209, 247, 23],
    [340, 192, 226, 22],
    [365, 187, 212, 24],
  ]);
  d.loft("pillion", [
    [176, 192, 198, 13],
    [189, 190, 204, 18],
    [205, 192, 209, 22],
    [221, 195, 212, 23],
    [240, 202, 217, 24],
    [251, 207, 220, 22],
    [254, 212, 219, 15],
  ]);
  d.loft("seat", [
    [225, 198, 211, 16],
    [242, 202, 215, 23],
    [265, 209, 223, 24],
    [287, 212, 232, 23],
    [306, 212, 236, 23],
    [319, 208, 238, 21],
    [331, 201, 228, 19],
    [340, 197, 210, 15],
  ]);
  d.loft("tail", [
    [148, 194, 197, 9],
    [163, 192, 203, 15],
    [185, 197, 212, 22],
    [211, 205, 223, 22],
    [245, 217, 240, 19],
    [271, 225, 249, 16],
    [292, 236, 248, 10],
  ]);
  d.disc("xStainless", 395, 162, 0, 4.1, 3);
  d.rod("xBlack", [396, 161, 0], [397, 159, 0], 4.6, 4.3);
  for (const s of [-1, 1]) {
    const id = sideName(s),
      ink = letters(b, s);
    d.skin("tank", tankSide, s, tankZ, { thickness: 3, n: 6 });
    d.skin(ink, tankSide, s, tankZ, { offset: 0.27, owner: "tank", n: 6 });
    d.skin(id, twinShroud, s, shroudZ, { thickness: 4, n: 6 });
    d.skin(ink, twinShroud, s, shroudZ, { offset: 0.28, owner: id, n: 6 });
    const trim = (x, y) => shroudZ(x, y) - 2;
    d.skin(
      "xStainless",
      [
        [446, 215],
        [455, 207],
        [461, 204],
        [456, 218],
        [445, 249],
        [432, 276],
        [422, 280],
        [415, 276],
        [424, 250],
        [434, 237],
      ],
      s,
      trim,
      { thickness: 4.5 },
    );
    d.skin(
      "xBlack",
      [
        [434, 237],
        [438, 220],
        [452, 211],
        [443, 229],
      ],
      s,
      shroudZ,
      { offset: 0.25 },
    );
    d.skin(
      "xBlack",
      [
        [346, 207],
        [366, 208],
        [373, 212],
        [371, 219],
        [352, 229],
        [338, 245],
        [327, 250],
        [314, 244],
        [321, 238],
      ],
      s,
      (x, y) => 23 + (x - 315) * 0.08,
      { thickness: 2.1 },
    );
    const vent = [
      [368, 219],
      [380, 215],
      [399, 217],
      [402, 226],
      [405, 247],
      [395, 249],
      [390, 238],
      [378, 229],
      [369, 226],
    ];
    d.skin("xSkin", vent, s, () => 30.5, { thickness: 4 });
    for (let i = 0; i < 4; i++)
      d.tube(
        "xBlack",
        [
          [382 + i, 219 + i * 4.2, 31.1 * s],
          [397 + i * 0.6, 222 + i * 4.2, 31.1 * s],
        ],
        0.85,
        8,
      );
    d.skin(
      "xSkin",
      [
        [254, 232],
        [271, 229],
        [300, 239],
        [319, 244],
        [323, 250],
        [316, 271],
        [309, 277],
        [287, 262],
        [269, 248],
      ],
      s,
      () => 22.5,
      { thickness: 2.7 },
    );
    d.skin(
      "tail",
      [
        [154, 195],
        [177, 196],
        [205, 204],
        [220, 212],
        [227, 218],
        [218, 217],
        [192, 210],
        [165, 203],
      ],
      s,
      () => 17.5,
      { thickness: 2.1 },
    );
    d.skin(
      "xGold",
      [
        [163, 195],
        [186, 199],
        [211, 208],
        [215, 211],
        [190, 205],
        [167, 201],
      ],
      s,
      () => 17.9,
      { owner: "tail" },
    );
    d.tube(
      "xStainless",
      [
        [145, 185, 14 * s],
        [167, 185, 18 * s],
        [192, 189, 25 * s],
        [216, 197, 29 * s],
        [223, 204, 27 * s],
      ],
      2.1,
      24,
    );
    d.tube(
      "xStainless",
      [
        [130, 186, 14 * s],
        [144, 185, 15 * s],
        [154, 187, 20 * s],
        [171, 190, 20 * s],
      ],
      1.55,
    );
    d.bolt(221, 205, 27 * s, s, 1.5);
    // Hand-bent crash bars protect the radiator sides and the exposed tank face.
    d.tube(
      "crash-bars",
      [
        [399, 258, 31 * s],
        [413, 251, 40 * s],
        [433, 239, 47 * s],
        [442, 217, 49 * s],
        [450, 197, 50 * s],
        [448, 191, 50 * s],
        [439, 189, 49 * s],
        [427, 186, 40 * s],
      ],
      2.2,
      44,
    );
    d.rod("xBlack", [427, 186, 36 * s], [427, 186, 43 * s], 3.4, 3.6);
    d.bolt(427, 186, 45 * s, s, 1.7);
    d.bolt(377, 213, 31 * s, s, 1.4);
  }
}

function front(d) {
  // A shallow faceted cowl frames the paired projectors. Slotted side blades
  // overlap the optical housing and overhang the radiator.
  d.loft(
    "xFrame",
    [
      [432, 174, 185, 15],
      [453, 163, 183, 19],
      [474, 149, 183, 23],
      [491, 154, 183, 28],
      [504, 161, 180, 31],
      [508, 167, 176, 28],
    ],
    0.52,
  );
  d.loft(
    "xBlack",
    [
      [462, 181, 190, 18],
      [486, 177, 191, 23],
      [502, 173, 185, 26],
      [510, 170, 180, 20],
      [512, 173, 176, 12],
    ],
    0.56,
  );
  for (const s of [-1, 1]) {
    const cowl = [
      [430, 173],
      [444, 165],
      [464, 157],
      [479, 146],
      [487, 147],
      [500, 155],
      [508, 163],
      [507, 169],
      [501, 171],
      [499, 179],
      [485, 185],
      [465, 192],
      [451, 190],
      [433, 184],
      [449, 177],
    ];
    const cut = [
      [460, 168],
      [471, 161],
      [485, 157],
      [489, 159],
      [481, 166],
      [475, 169],
      [460, 172],
    ];
    const cz = (x, y) =>
      26 + 7 * Math.exp(-((x - 475) ** 2) / 860) + 0.04 * (y - 165);
    d.skin("nose", cowl, s, cz, { holes: [cut], thickness: 4.2, n: 5 });
    d.skin("xBlack", cut, s, (x, y) => cz(x, y) - 2.7, { n: 3 });
    const vent = [
      [461, 161],
      [481, 151],
      [493, 154],
      [496, 161],
      [483, 161],
      [478, 170],
      [470, 173],
      [455, 174],
    ];
    d.skin("xSkin", vent, s, (x, y) => 28 + (x - 455) * 0.21, {
      thickness: 1.5,
    });
    d.skin(
      "xBlack",
      [
        [468, 163],
        [482, 157],
        [484, 158],
        [479, 166],
        [469, 171],
      ],
      s,
      (x, y) => 28.5 + (x - 455) * 0.21,
      { offset: 0.3 },
    );
    const rim = [
        [5, 167],
        [10, 163],
        [22, 158],
        [35, 158],
        [37, 161],
        [35, 169],
        [24, 174],
        [9, 175],
        [5, 173],
      ],
      cx = 22,
      cy = 166;
    for (const [k, size, raise] of [
      ["xBlack", 1, 0],
      ["rallyCast", 0.77, 0.7],
      ["xBlack", 0.63, 1.0],
    ]) {
      d.grid(k, rim.length, 2, (u, v) => {
        const n = Math.min(rim.length - 1, Math.floor(u * rim.length)),
          q = u * rim.length - n;
        const [z0, y0] = rim[n],
          [z1, y1] = rim[(n + 1) % rim.length];
        const z = cx + (z0 + (z1 - z0) * q - cx) * size * v,
          y = cy + (y0 + (y1 - y0) * q - cy) * size * v;
        return [511.4 - 0.1 * z - 0.12 * (y - 166) + raise, y, z * s];
      });
    }
    d.oval("xGlass", [510.7, 165, 26 * s], [2.1, 3.1, 4.4], [0, 0.1 * s, 0]);
    d.oval("xDiode", [512.0, 164.8, 26 * s], [0.9, 1.7, 2.45], [0, 0.1 * s, 0]);
    d.rod("xBlack", [469, 176, 25 * s], [469, 176, 47 * s], 1.6, 1.2);
    d.oval("xGlass", [469, 176, 52 * s], [3.6, 1.5, 4.4]);
  }
  d.grid("xRim", 4, 3, (u, v) => [513.1, 169 + v * 1.7, (u - 0.5) * 11.5]);
  d.loft("xBlack", [
    [448, 155, 169, 9],
    [454, 139, 166, 15],
    [464, 114, 153, 15],
    [475, 109, 151, 17],
    [486, 148, 159, 21],
  ]);
  const screen = (u, v) => {
    const n = (v - 0.5) * 2,
      w = 19 + u * 16;
    return [
      476 + u * 32 - 5.6 * n * n,
      89 + u * 75 + 6.9 * Math.abs(n) ** 3 * (1 - u),
      n * w,
    ];
  };
  d.grid("xScreen", 24, 22, screen);
  for (const v of [0, 1])
    d.tube(
      "xRim",
      Array.from({ length: 12 }, (_, i) => screen(i / 11, v)),
      0.38,
      20,
    );
  d.tube(
    "xRim",
    Array.from({ length: 11 }, (_, i) => screen(0, i / 10)),
    0.45,
  );
  for (const s of [-1, 1]) {
    d.rod("xFrame", [454, 157, 12 * s], [475, 130, 18 * s], 2.2, 2.1);
    d.bolt(489, 151, 28 * s, s, 1.35);
  }
  const display = (k, x, w, h) =>
    d.grid(k, 4, 4, (u, v) => [
      x + (v - 0.5) * 10,
      128 + (v - 0.5) * h,
      (u - 0.5) * w,
    ]);
  display("xBlack", 460.1, 34, 25);
  display("xLCD", 459.2, 30, 21);
  display("xGlass", 458.8, 18, 0.65);
  for (const s of [-1, 1]) {
    d.tube(
      "xStainless",
      [
        [430, 153, 0],
        [430, 146, 24 * s],
        [419, 146, 39 * s],
        [411, 140, 60 * s],
        [408, 137, 83 * s],
      ],
      2.1,
    );
    d.rod("xBlack", [407, 137, 72 * s], [407, 137, 95 * s], 3.0, 3.0, 20);
    d.tube(
      "rallyMetal",
      [
        [416, 137, 56 * s],
        [408, 135, 65 * s],
        [399, 135, 85 * s],
      ],
      0.95,
    );
    d.loft("xBlack", [
      [401, 134, 137, 2],
      [407, 133, 139, 4],
    ]);
    d.grid("handguards", 16, 11, (u, v) => [
      406 + 5 * Math.sin(Math.PI * u) - v * 2,
      146 - 9 * u - 7 * v + 2 * Math.sin(Math.PI * u),
      (55 + 47 * u) * s,
    ]);
    d.tube(
      "xBlack",
      [
        [411, 136, 59 * s],
        [416, 124, 63 * s],
        [416, 112, 71 * s],
        [406, 102, 78 * s],
      ],
      1.07,
    );
    d.oval("xBlack", [407, 100, 83 * s], [4.9, 12, 10.5], [0, -0.27 * s, -0.5]);
    d.oval(
      "xGlass",
      [404.8, 100, 83 * s],
      [2.4, 10.3, 8.8],
      [0, -0.25 * s, -0.5],
    );
  }
  d.rod("xGold", [425, 134, 58], [425, 126, 58], 2.8, 3.0);
  d.rod("xBlack", [425, 125, 58], [425, 122, 58], 3.5, 3.5);
  d.tube(
    "xBlack",
    [
      [409, 136, 79],
      [427, 141, 41],
      [450, 150, 20],
      [464, 173, 28],
    ],
    1.15,
  );
  for (const s of [-1, 1]) {
    const A = (t, z = 0) => [536 - 96 * t, 330 - 177 * t, (23 + z) * s];
    d.rod("rallyCast", A(0), A(0.14), 5.65, 5.7, 20);
    d.rod("xStainless", A(0.13), A(0.4), 4.95, 5.25, 28);
    d.rod("xBlack", A(0.385), A(0.428), 7, 7);
    d.rod("xFrame", A(0.418), A(0.997), 7.1, 8.1, 28);
    for (const t of [0.44, 0.73, 0.942])
      d.rod("rallyCast", A(t), A(t + 0.015), 7.5, 8.2);
    d.rod("rallyAxle", A(0.984), A(1.014), 6.3, 6.1, 20);
    d.disc("rallyCast", 536, 330, 25 * s, 6.1, 5, 22);
    d.bolt(536, 330, 28 * s, s, 2.5);
    d.oval("rallyCast", [508, 329, 18 * s], [4.3, 7.6, 3.1], [0, 0, -0.15]);
    d.rod("xFrame", [535, 331, 19 * s], [510, 336, 20 * s], 2.35, 2.0);
    d.tube(
      "xBlack",
      [
        [507, 328, 20 * s],
        [509, 311, 23 * s],
        [504, 291, 23 * s],
        [498, 262, 20 * s],
        [484, 229, 18 * s],
        [458, 180, 20 * s],
      ],
      1,
      29,
    );
    const guard = [
        [492, 261],
        [498, 255],
        [505, 256],
        [513, 269],
        [522, 291],
        [532, 306],
        [530, 312],
        [523, 314],
        [516, 310],
        [510, 295],
        [502, 282],
      ],
      w = (x, y) => 25.5 + 0.042 * (y - 280);
    d.skin("fork-guards", guard, s, w, { thickness: 2.6 });
    d.skin(
      "xAmber",
      [
        [499, 271],
        [501, 269],
        [508, 281],
        [506, 283],
      ],
      s,
      w,
      { offset: 0.25 },
    );
    d.bolt(525, 307, 27 * s, s, 1.4);
  }
  d.rod("xFrame", [454, 177, -24], [454, 177, 24], 5.1, 5.1);
  d.rod("xFrame", [442, 156, -24], [442, 156, 24], 4.4, 4.4);
  const f = [
    [479, 279, 7],
    [485, 262, 13],
    [501, 249, 17],
    [520, 244, 19],
    [540, 243, 18],
    [550, 244, 13],
    [560, 247, 4],
  ];
  const curve = new THREE.CatmullRomCurve3(
    f.map(([x, y, w]) => new THREE.Vector3(x, y, w)),
    false,
    "centripetal",
  );
  d.grid("fender", 35, 22, (u, v) => {
    const p = curve.getPoint(u),
      t = 2 * v - 1;
    return [p.x, p.y + (3.6 + 2 * Math.sin(Math.PI * u)) * t * t, p.z * t];
  });
}

function powertrain(b, drawing) {
  let d = componentTools(b, drawing, "engine");
  d.loft(
    "xBlack",
    [
      [311, 255, 289, 10],
      [325, 242, 289, 21],
      [338, 229, 287, 22],
      [356, 218, 269, 21],
      [374, 220, 258, 17],
      [389, 231, 254, 16],
    ],
    0.68,
  );
  const frame = componentTools(b, drawing, "frame");
  const swingarm = componentTools(b, drawing, "swingarm");
  const block = [
    [311, 308, 317, 11],
    [324, 283, 326, 24],
    [346, 270, 328, 33],
    [369, 272, 330, 33],
    [389, 278, 324, 28],
    [401, 291, 317, 22],
    [404, 300, 310, 14],
  ];
  d.loft("xCase", block, 0.52);
  d.loft(
    "xHead",
    [
      [348, 277, 289, 23],
      [356, 254, 280, 31],
      [370, 239, 274, 33],
      [383, 237, 274, 35],
      [395, 242, 276, 33],
      [405, 250, 269, 27],
      [407, 258, 266, 22],
    ],
    0.52,
  );
  d.loft(
    "rallyCast",
    [
      [351, 263, 270, 27],
      [365, 240, 252, 34],
      [379, 232, 244, 35],
      [396, 238, 247, 35],
      [404, 248, 257, 24],
    ],
    0.6,
  );
  for (const s of [-1, 1]) {
    // Machined cover perimeters, cast ribs and the rear gearbox keep the
    // broad twin-cylinder engine legible from either side at close range.
    d = componentTools(b, drawing, "engine");
    const outer = [
      [316, 302],
      [321, 293],
      [332, 284],
      [338, 277],
      [350, 273],
      [363, 272],
      [374, 279],
      [384, 282],
      [395, 279],
      [401, 281],
      [406, 290],
      [407, 301],
      [401, 311],
      [392, 316],
      [384, 325],
      [369, 329],
      [346, 329],
      [331, 324],
      [322, 321],
    ];
    const cover = (x, y) => 29.5 + 4 * Math.exp(-((x - 349) ** 2) / 700);
    d.skin("rallyCast", outer, s, cover, { thickness: 7, n: 5 });
    d.skin(
      "xCase",
      [
        [321, 302],
        [330, 294],
        [344, 290],
        [360, 296],
        [366, 303],
        [379, 310],
        [390, 312],
        [389, 320],
        [378, 324],
        [359, 325],
        [338, 321],
        [323, 316],
      ],
      s,
      (x, y) => cover(x, y) + 0.7,
      { thickness: 1, n: 4 },
    );
    const cylinder = [
      [344, 278],
      [346, 266],
      [351, 264],
      [351, 258],
      [360, 252],
      [359, 248],
      [366, 246],
      [369, 241],
      [376, 242],
      [381, 239],
      [391, 242],
      [395, 249],
      [393, 257],
      [402, 260],
      [403, 269],
      [396, 276],
      [385, 282],
      [370, 282],
      [355, 279],
    ];
    d.skin("xHead", cylinder, s, () => 34.2, { thickness: 4.6, n: 4 });
    for (let j = 0; j < 4; j++)
      d.tube(
        "xCase",
        [
          [351 + j * 9, 269, 35 * s],
          [359 + j * 9, 262, 35 * s],
          [361 + j * 9, 254, 35 * s],
        ],
        0.78,
        12,
      );
    for (const [x, y] of [
      [356, 261],
      [365, 249],
      [387, 245],
      [397, 261],
      [392, 273],
    ])
      d.bolt(x, y, 35.5 * s, s, 1.4);
    d.tube(
      "xBlack",
      [
        [329, 287, 29 * s],
        [333, 275, 31 * s],
        [340, 268, 31 * s],
        [347, 266, 30 * s],
      ],
      1.55,
      12,
    );
    d.skin(
      "xBlack",
      [
        [291, 240],
        [309, 241],
        [325, 238],
        [344, 225],
        [366, 216],
        [359, 228],
        [341, 246],
        [330, 258],
        [321, 271],
        [313, 274],
        [292, 258],
      ],
      s,
      () => 19,
      { thickness: 4, n: 3 },
    );
    const center = s > 0 ? [351, 297] : [353, 296];
    d.disc("xBlack", center[0], center[1], 31 * s, 16.6, 6, 38);
    d.disc("rallyCast", center[0], center[1], 34 * s, 14.8, 4, 36);
    d.disc("xCase", center[0], center[1], 36.4 * s, 11.4, 1.8, 32);
    d.disc("rallyCast", 393, 301, 30 * s, 8.9, 6.3, 30);
    d.disc("xCase", 393, 301, 33 * s, 6.6, 1.4, 24);
    for (const [x, y] of [
      [337, 283],
      [350, 279],
      [363, 284],
      [369, 296],
      [361, 312],
      [346, 315],
      [335, 307],
      [374, 318],
      [384, 323],
      [398, 312],
      [395, 292],
    ])
      d.bolt(x, y, 35 * s, s, 1.18);
    for (const [x, y] of [
      [364, 250],
      [379, 240],
      [395, 247],
    ])
      d.bolt(x, y, 35 * s, s, 1.9);
    for (let i = 0; i < 4; i++)
      d.tube(
        "xCase",
        [
          [360 + 6 * i, 249, 31 * s],
          [363 + 6 * i, 258, 33 * s],
          [362 + 6 * i, 271, 33 * s],
        ],
        1.0,
        12,
      );
    frame.tube(
      "xFrame",
      [
        [452, 173, 18 * s],
        [428, 182, 27 * s],
        [399, 203, 28 * s],
        [366, 224, 31 * s],
        [344, 252, 28 * s],
        [323, 287, 24 * s],
        [325, 310, 22 * s],
      ],
      3.7,
      43,
    );
    frame.tube(
      "xFrame",
      [
        [323, 287, 24 * s],
        [305, 280, 24 * s],
        [278, 261, 22 * s],
        [247, 236, 21 * s],
        [211, 212, 18 * s],
      ],
      2.9,
      33,
    );
    frame.tube(
      "xFrame",
      [
        [327, 273, 23 * s],
        [320, 267, 25 * s],
        [288, 248, 23 * s],
        [258, 239, 21 * s],
      ],
      2.2,
      24,
    );
    d.disc("xBlack", 327, 297, 28 * s, 6.9, 3.6, 22);
    d.bolt(327, 297, 31 * s, s, 3.1);
    d = swingarm;
    // The black rectangular, cast-sided swingarm is asymmetric at the brake.
    const arm = [
      [182, 328],
      [207, 322],
      [264, 302],
      [298, 294],
      [314, 292],
      [323, 296],
      [323, 307],
      [308, 315],
      [258, 325],
      [213, 337],
      [183, 343],
      [178, 341],
    ];
    const w = (x, y) => 22 + 3 * Math.sin(((x - 180) / 143) * Math.PI);
    d.skin("xFrame", arm, s, w, { thickness: 6.1, n: 4 });
    d.skin(
      "xSkin",
      [
        [181, 331],
        [243, 315],
        [298, 300],
        [318, 299],
        [313, 304],
        [254, 322],
        [184, 338],
      ],
      s,
      w,
      { offset: 0.1 },
    );
    d.disc("rallyAxle", 185, 334, 25 * s, 5.1, 3.5, 12);
    d.disc("xBlack", 185, 334, 27 * s, 2.5, 1.3, 8);
    d.tube(
      "xStainless",
      [
        [258, 250, 23 * s],
        [250, 272, 31 * s],
        [258, 288, 33 * s],
        [277, 260, 27 * s],
      ],
      2.1,
      18,
    );
    d.rod("xBlack", [258, 287, 30 * s], [261, 287, 39 * s], 2.85, 2.6);
    const peg = [
      [309, 312],
      [315, 307],
      [324, 308],
      [327, 314],
      [323, 319],
      [314, 321],
      [306, 320],
    ];
    d.skin("rallyCast", peg, s, () => 32, { thickness: 3 });
    d.rod("xStainless", [314, 324, 30 * s], [311, 324, 43 * s], 2.0, 2.0);
    for (let k = 0; k < 5; k++)
      d.rod(
        "xBlack",
        [312, 323.8, (33 + k * 2) * s],
        [311.9, 323.8, (34 + k * 2) * s],
        2.15,
        2.15,
        9,
      );
    d.tube(
      "xBlack",
      [
        [395, 263, 30 * s],
        [404, 268, 33 * s],
        [413, 265, 32 * s],
        [424, 249, 29 * s],
      ],
      2.65,
      19,
    );
  }
  d = componentTools(b, drawing, "cooling");
  // Thick rectangular finned radiator is seen straight through from the front.
  const face = (u, v, dx = 0) => [
    452 - 9 * v + dx,
    193 + 69 * v,
    (2 * u - 1) * 29,
  ];
  d.grid("xBlack", 8, 10, (u, v) => face(u, v));
  d.grid("xBlack", 8, 10, (u, v) => face(u, v, -4));
  for (let i = 0; i <= 24; i++)
    d.rod(
      "rallyCast",
      face(0, i / 24, 0.4),
      face(1, i / 24, 0.4),
      0.48,
      0.48,
      8,
    );
  for (const e of [0, 1]) d.rod("xBlack", face(e, 0), face(e, 1), 1.9, 1.9, 12);
  d = componentTools(b, drawing, "exhaust");
  for (const z of [-13, 13]) {
    d.tube(
      "xBronze",
      [
        [398, 253, z],
        [409, 259, z],
        [416, 276, z],
        [415, 296, z],
        [410, 312, z],
        [402, 327, z],
        [389, 333, z],
        [351, 335, z],
        [316, 335, z * 0.8],
      ],
      3.1,
      34,
    );
    d.rod("xCase", [398, 254, z], [404, 257, z], 4.6, 4.3, 18);
  }
  d.loft(
    "belly",
    [
      [302, 335, 338, 16],
      [325, 333, 344, 29],
      [357, 333, 347, 34],
      [384, 330, 346, 34],
      [400, 324, 341, 30],
      [407, 314, 332, 20],
      [410, 312, 321, 10],
    ],
    0.58,
  );
  for (const s of [-1, 1]) {
    const skid = [
      [311, 336],
      [342, 339],
      [382, 335],
      [404, 327],
      [399, 340],
      [391, 344],
      [359, 348],
      [327, 345],
      [311, 342],
    ];
    const slots = [
      [
        [338, 341],
        [348, 341.5],
        [346, 344],
        [336, 343],
      ],
      [
        [355, 341],
        [365, 340],
        [362, 343],
        [353, 344],
      ],
      [
        [374, 338],
        [385, 336],
        [382, 340],
        [372, 341],
      ],
    ];
    d.skin("belly", skid, s, () => 34.3, { holes: slots, thickness: 1.3 });
    for (const slot of slots) d.skin("xBlack", slot, s, () => 34.1, { n: 2 });
    d.bolt(397, 336, 35 * s, s, 1.65);
  }
  d = componentTools(b, drawing, "rear-suspension");
  const shock = [];
  for (let i = 0; i <= 80; i++) {
    const t = i / 80,
      a = t * tau * 7;
    shock.push([
      283 + 36 * t + 4.1 * Math.cos(a),
      292 - 44 * t + 3 * Math.cos(a),
      4.6 * Math.sin(a),
    ]);
  }
  d.rod("xStainless", [280, 296, 0], [322, 246, 0], 3.1, 3.0);
  d.tube("xBlack", shock, 1.4, 90);
  d = componentTools(b, drawing, "drivetrain");
  // Lower chain run and its rollers remain exposed on the left.
  const loop = [];
  for (let i = 0; i <= 22; i++) {
    const a = -Math.PI / 2 - (i * Math.PI) / 22;
    loop.push([185 + 26 * Math.cos(a), 334 + 26 * Math.sin(a), -19]);
  }
  for (let i = 0; i <= 14; i++) {
    const a = Math.PI / 2 - (i * Math.PI) / 14;
    loop.push([329 + 8.5 * Math.cos(a), 307 + 8.5 * Math.sin(a), -19]);
  }
  loop.push(loop[0]);
  for (let i = 1; i < loop.length; i++)
    d.rod("rallyCast", loop[i - 1], loop[i], 1.05, 1.05, 8);
  for (const sg of [-1, 1])
    for (let i = 0; i < 29; i++) {
      const t = i / 28;
      d.disc(
        "rallyMetal",
        185 + 144 * t,
        334 - 27 * t + sg * (26 - 17.5 * t),
        -19.9,
        1.0,
        0.65,
        8,
      );
    }
  d.tube(
    "xBlack",
    [
      [172, 302, -21],
      [194, 299, -21],
      [262, 291, -22],
      [286, 283, -20],
    ],
    2,
    22,
  );
  d.tube(
    "xFrame",
    [
      [317, 320, -32],
      [303, 336, -33],
      [257, 347, -34],
      [246, 347, -37],
    ],
    1.8,
    20,
  );
  d = componentTools(b, drawing, "exhaust");
  // The angular silencer has a dark cap over a recessed rear-facing bore.
  d.tube(
    "xBronze",
    [
      [329, 333, 8],
      [308, 334, 16],
      [276, 328, 24],
      [253, 319, 30],
      [229, 307, 35],
    ],
    4.3,
    27,
  );
  d.tube(
    "xStainless",
    [
      [300, 333, 21],
      [290, 331, 23],
      [271, 327, 26],
    ],
    5.8,
    18,
  );
  const cross = [
    [0, 1],
    [0.87, 0.86],
    [1, 0.3],
    [0.92, -0.69],
    [0.47, -1],
    [-0.57, -0.89],
    [-1, -0.38],
    [-0.87, 0.62],
  ];
  const R = [
    [250, 312, 31, 6.5],
    [237, 307, 34, 9.7],
    [222, 298, 37, 12.1],
    [169, 264, 41, 14.0],
    [153, 256, 41, 13.6],
    [146, 253, 41, 11.8],
  ];
  function ringAt(u, v, shr = 1, back = 0) {
    const n = Math.min(R.length - 2, Math.floor(u * (R.length - 1))),
      f = u * (R.length - 1) - n;
    const [x, y, z, r] = R[n].map((a, i) => a + (R[n + 1][i] - a) * f);
    const j = Math.min(cross.length - 1, Math.floor(v * cross.length)),
      q = v * cross.length - j;
    const a = cross[j],
      c = cross[(j + 1) % cross.length];
    const ry = (a[0] + (c[0] - a[0]) * q) * r * shr,
      rz = (a[1] + (c[1] - a[1]) * q) * r * shr;
    return [x - 0.54 * ry + back, y + 0.84 * ry + back * 0.64, z + rz * 0.83];
  }
  d.grid("muffler", 30, 32, ringAt);
  d.grid(
    "xStainless",
    4,
    32,
    (u, v) => ringAt(1, v, 1 - 0.52 * u, 0.55 * u),
    "muffler",
  );
  d.grid("xBlack", 4, 32, (u, v) => ringAt(1, v, 0.48 * (1 - u), u * 4));
  d.grid(
    "xFrame",
    13,
    32,
    (u, v) => ringAt(0.04 + 0.3 * u, v, 1.025),
    "muffler",
  );
  d.rod("xStainless", [229, 298, 34], [240, 277, 27], 2.1, 2.2);
  d.bolt(226, 297, 45, 1, 1.6);
  d = frame;
  // Tubular luggage platform, separate rear fender, tail lamp and indicators.
  for (const s of [-1, 1]) {
    d.rod("xStainless", [126, 186, 15 * s], [152, 186, 18 * s], 1.6, 1.6);
    d.rod("xFrame", [157, 197, 10 * s], [154, 192, 15 * s], 2.2);
    d.tube(
      "xBlack",
      [
        [161, 202, 9 * s],
        [151, 211, 11 * s],
        [128, 220, 9 * s],
        [112, 229, 8 * s],
      ],
      2.1,
    );
    d.rod("xBlack", [118, 221, 9 * s], [111, 221, 24 * s], 1.1, 1.1);
    d.oval("xGlass", [109, 221, 26 * s], [3.7, 1.65, 3.2]);
  }
  d.rod("xStainless", [128, 186, -15], [128, 186, 15], 1.45);
  d.rod("xStainless", [149, 186, -16], [149, 186, 16], 1.4);
  d.loft("xTail", [
    [150, 196, 200, 9],
    [157, 195, 202, 14],
    [167, 197, 202, 11],
  ]);
  d.skin(
    "xBlack",
    [
      [153, 210],
      [143, 216],
      [121, 227],
      [115, 240],
      [106, 252],
      [99, 258],
      [105, 239],
      [115, 221],
      [140, 211],
    ],
    1,
    () => 6,
    { thickness: 12 },
  );
  d.grid("xBlack", 3, 3, (u, v) => [
    112 - 8 * v,
    231 + 20 * v,
    (2 * u - 1) * 14,
  ]);
}
export function buildKove800XModel() {
  const b = studioBuilder();
  paint(b);
  const d = rallyTools(b, station, scale);
  for (const [front, x, y, w, r] of [
    [true, 0.76, 0.3477, 0.09, 0.2667],
    [false, -0.76, 0.3336, 0.15, 0.2286],
  ]) {
    const wheel = makeKoveWheel(b, front, y, w, r, true);
    wheel.position.set(x, y, 0);
    b.root.add(wheel);
  }
  powertrain(b, d);
  body(b, d);
  front(d);
  b.finish();
  b.root.name = "KOVE 800X Pro · Colombia 2027";
  return {
    root: b.root,
    parts: b.parts,
    dispose: b.dispose,
    description:
      "Reconstrucción exterior de la 800X Pro en gris con rines dorados. La geometría sigue seis vistas de fábrica de la Pro E5+ y la batalla colombiana de 1.520 mm. El fabricante no fecha las fotografías de la galería.",
  };
}
