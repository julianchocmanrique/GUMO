import * as THREE from "./vendor/three.module.js";
import { studioBuilder } from "./r6-studio-model.js";
import { rallyTools, makeKoveWheel } from "./kove-450-rally-geometry.js";

// Stations were measured on Suzuki Colombia's right elevation, with the
// factory yellow 2026 turntable as the reference for widths and opposite side.
// Both axles are level with their own tyre radius, at the specified 1,570 mm pitch.
const px = 1.57 / 535;
const P = ([x, y, z = 0]) =>
  new THREE.Vector3(
    (x - 439.5) * px,
    0.3209 + (387 - y) * px + ((x - 172) * (0.3477 - 0.3209 - 10 * px)) / 535,
    z * px,
  );
const sides = [-1, 1];
const TAU = Math.PI * 2;
const blue = 0x233489;
const yellow = 0xffda14;
const source =
  "https://www.globalsuzuki.com/motorcycle/smgs/products/360viewer/2026v-strom800de/";
function surfaces(b, travel) {
  const panels = [
    ["tank", "Depósito", yellow],
    ["nose", "Pico delantero", yellow],
    ["left-panel", "Carenado izquierdo", yellow],
    ["right-panel", "Carenado derecho", yellow],
    ["left-tail", "Colín izquierdo", yellow],
    ["right-tail", "Colín derecho", yellow],
    ["fender", "Guardabarros delantero", 0x202325],
    ["fork-guards", "Protectores de horquilla", yellow],
    ["belly", "Protección del motor", 0x272b2b],
    ["seat", "Asiento", 0x242427],
    ["front-rim", "Rin delantero", 0x273fa4],
    ["rear-rim", "Rin trasero", 0x273fa4],
    ["muffler", "Protector del silenciador", 0x363a3a],
  ];
  if (travel)
    panels.push(
      ["top-case", "Cajuela central", 0x424a49],
      ["left-case", "Cajuela izquierda", 0x424a49],
      ["right-case", "Cajuela derecha", 0x424a49],
    );
  for (const [id, label, color] of panels) {
    const isMetal = id.includes("rim"),
      textured = [
        "seat",
        "belly",
        "muffler",
        "top-case",
        "left-case",
        "right-case",
      ].includes(id);
    b.paint(id, label, color, {
      metalness: isMetal ? 0.55 : textured ? 0.14 : 0.23,
      roughness: isMetal ? 0.31 : textured ? 0.67 : 0.33,
      clearcoat: textured ? 0.04 : 0.39,
    });
  }
  for (const [n, c, m, r] of [
    ["black", 0x181a1c, 0.17, 0.51],
    ["poly", 0x242526, 0.08, 0.68],
    ["rail", 0x24272b, 0.59, 0.34],
    ["frame", 0x1d2022, 0.52, 0.38],
    ["blueGuard", blue, 0.18, 0.34],
    ["engine", 0x333638, 0.56, 0.46],
    ["casting", 0x675e50, 0.56, 0.42],
    ["castBright", 0x84796a, 0.54, 0.39],
    ["header", 0x826d55, 0.69, 0.39],
    ["gold", 0xc8943c, 0.72, 0.27],
    ["blackPrint", 0x101018, 0.04, 0.36],
    ["rallyRubber", 0x1a1a1a, 0.03, 0.79],
    ["rallyTread", 0x20201e, 0.02, 0.78],
    ["rallyDisc", 0x939597, 0.79, 0.36],
    ["rallyMetal", 0xbfc2c1, 0.79, 0.28],
    ["rallyCast", 0x333b39, 0.69, 0.4],
    ["rallyAxle", 0x656765, 0.71, 0.36],
    ["rallySpoke", 0xbabcb9, 0.79, 0.31],
    ["rallySprocket", 0x6d6f69, 0.7, 0.48],
    ["rallyWasher", 0x424548, 0.65, 0.38],
    ["lightTrim", 0x90989c, 0.75, 0.23],
    ["lampGlass", 0xcbd6df, 0.58, 0.15],
    ["lampDark", 0x363e49, 0.61, 0.2],
    ["tailLens", 0x6b1b20, 0.26, 0.25],
    ["amber", 0xb96f28, 0.24, 0.28],
    ["mirror", 0x8a969f, 0.78, 0.23],
    ["rack", 0x2d3032, 0.25, 0.56],
    ["clamp", 0x54565a, 0.55, 0.41],
    ["display", 0x64878f, 0.23, 0.3],
    ["caseTrim", 0x262c2e, 0.27, 0.59],
    ["piping", 0x373739, 0.06, 0.7],
  ])
    b.material(n, c, m, r);
  b.material("glass", 0xb7ccdc, 0.08, 0.17, {
    transparent: true,
    opacity: 0.25,
    depthWrite: false,
  });
  b.material("glassEdge", 0x9daebc, 0.24, 0.33, {
    transparent: true,
    opacity: 0.49,
    depthWrite: false,
  });
}
// Block lettering is geometry on the side plastics, so it survives the
// software renderer, mesh picking and changes to the surrounding paint.
const signArt = {
  S: [
    [
      [0.98, 0],
      [0.96, 0.2],
      [0.32, 0.2],
      [0.29, 0.36],
      [0.83, 0.45],
      [0.97, 0.56],
      [0.87, 0.89],
      [0.72, 1],
      [0, 1],
      [0.04, 0.79],
      [0.66, 0.79],
      [0.69, 0.64],
      [0.16, 0.54],
      [0.04, 0.44],
      [0.12, 0.12],
      [0.26, 0],
    ],
  ],
  U: [
    [
      [0, 0],
      [0.27, 0],
      [0.22, 0.71],
      [0.29, 0.77],
      [0.66, 0.77],
      [0.73, 0.71],
      [0.78, 0],
      [1, 0],
      [0.95, 0.81],
      [0.77, 1],
      [0.18, 1],
      [0.01, 0.82],
    ],
  ],
  Z: [
    [
      [0.09, 0],
      [1, 0],
      [0.98, 0.2],
      [0.34, 0.79],
      [0.9, 0.79],
      [0.88, 1],
      [0, 1],
      [0.02, 0.77],
      [0.65, 0.22],
      [0.07, 0.22],
    ],
  ],
  K: [
    [
      [0.1, 0],
      [0.36, 0],
      [0.32, 0.42],
      [0.73, 0],
      [1, 0],
      [0.54, 0.47],
      [0.94, 1],
      [0.62, 1],
      [0.29, 0.57],
      [0.25, 1],
      [0, 1],
    ],
  ],
  I: [
    [
      [0.19, 0],
      [0.71, 0],
      [0.59, 1],
      [0.07, 1],
    ],
  ],
  V: [
    [
      [0, 0],
      [0.24, 0],
      [0.46, 0.72],
      [0.77, 0],
      [1, 0],
      [0.55, 1],
      [0.31, 1],
    ],
  ],
  "-": [
    [
      [0.14, 0.43],
      [0.9, 0.43],
      [0.88, 0.59],
      [0.12, 0.59],
    ],
  ],
  T: [
    [
      [0.03, 0],
      [1, 0],
      [0.98, 0.2],
      [0.6, 0.2],
      [0.54, 1],
      [0.31, 1],
      [0.37, 0.2],
      [0.01, 0.2],
    ],
  ],
  R: [
    [
      [0.09, 0],
      [0.83, 0],
      [0.99, 0.14],
      [0.95, 0.45],
      [0.78, 0.61],
      [0.97, 1],
      [0.69, 1],
      [0.48, 0.63],
      [0.29, 0.63],
      [0.26, 1],
      [0, 1],
    ],
    [
      [0.32, 0.18],
      [0.29, 0.45],
      [0.67, 0.45],
      [0.73, 0.4],
      [0.76, 0.25],
      [0.7, 0.18],
    ],
  ],
  O: [
    [
      [0.22, 0],
      [0.85, 0],
      [1, 0.18],
      [0.94, 0.82],
      [0.76, 1],
      [0.11, 1],
      [0, 0.82],
      [0.06, 0.18],
    ],
    [
      [0.31, 0.21],
      [0.25, 0.28],
      [0.2, 0.72],
      [0.27, 0.8],
      [0.67, 0.8],
      [0.72, 0.72],
      [0.77, 0.27],
      [0.71, 0.21],
    ],
  ],
  M: [
    [
      [0.05, 0],
      [0.31, 0],
      [0.48, 0.4],
      [0.74, 0],
      [1, 0],
      [0.92, 1],
      [0.68, 1],
      [0.73, 0.35],
      [0.47, 0.72],
      [0.29, 0.38],
      [0.24, 1],
      [0, 1],
    ],
  ],
};
const printWords = {
  suzukiWord: "SUZUKI",
  stromWord: "V-STROM",
  engineWord: "SUZUKI",
  caseWord: "SUZUKI",
};
function words(d, key, side, x, y, w, h, z, tilt, owner) {
  const label = printWords[key],
    advance = w / label.length;
  [...label].forEach((letter, index) => {
    const loops = signArt[letter].map((loop) =>
      loop.map(([a, b]) => {
        const at = index * advance + (a + 0.13 * (1 - b)) * advance * 0.88;
        const xx = x + (side > 0 ? at : w - at);
        return [xx, y + b * h + tilt * (xx - x)];
      }),
    );
    d.skin(key, loops[0], side, z, {
      holes: loops.slice(1),
      offset: 0.75,
      n: 1,
      owner,
    });
  });
}
function interpolate(stations, x) {
  if (x <= stations[0][0]) return stations[0][1];
  for (let i = 1; i < stations.length; i++)
    if (x < stations[i][0]) {
      const [a, v] = stations[i - 1],
        [c, w] = stations[i];
      return v + ((x - a) * (w - v)) / (c - a);
    }
  return stations.at(-1)[1];
}
function crossPanel(d, key, ring, side, depth, owner = key) {
  // Closed angular shell between inner and outer transverse stations.
  d.grid(
    key,
    ring.length,
    1,
    (u, v) => {
      const [x, y, z] = ring[Math.round(u * ring.length) % ring.length];
      return [x, y, side * (z - depth * v)];
    },
    owner,
  );
  const vecs = ring.map(([x, y]) => new THREE.Vector2(x, y));
  const tris = THREE.ShapeUtils.triangulateShape(vecs, []);
  for (const [a, c, e] of tris) {
    const A = ring[a],
      B = ring[c],
      C = ring[e];
    d.grid(
      key,
      1,
      1,
      (u, v) => {
        const weights = [(1 - u) * (1 - v), u, (1 - u) * v];
        return [0, 1, 2].map(
          (i) =>
            (weights[0] * A[i] + weights[1] * B[i] + weights[2] * C[i]) *
            (i === 2 ? side : 1),
        );
      },
      owner,
    );
  }
}
function fillFace(d, key, ring, center, owner = key) {
  for (let j = 0; j < ring.length; j++) {
    const a = ring[j],
      c = ring[(j + 1) % ring.length];
    d.grid(
      key,
      1,
      1,
      (u, v) =>
        center.map((n, i) => n * (1 - v) + (a[i] * (1 - u) + c[i] * u) * v),
      owner,
    );
  }
}
function uprightFace(d, key, cx, cy, w, h, z, slant = 0, owner = key) {
  const corners = [
    [-0.39, -0.5],
    [0.38, -0.5],
    [0.5, -0.3],
    [0.39, 0.34],
    [0.21, 0.5],
    [-0.22, 0.5],
    [-0.41, 0.32],
    [-0.5, -0.31],
  ];
  const r = corners.map(([a, v]) => [
    cx + v * h * slant,
    cy + v * h,
    z + a * w,
  ]);
  fillFace(d, key, r, [cx + 0.5, cy, z], owner);
  return r;
}
function tankAndPanels(b, d) {
  d.loft(
    "black",
    [
      [315, 224, 237, 19],
      [349, 208, 247, 39],
      [386, 167, 254, 58],
      [410, 148, 237, 68],
      [458, 143, 220, 67],
      [502, 156, 226, 58],
      [531, 171, 210, 48],
    ],
    0.65,
  );
  const tankRows = [
    [376, 183, 192, 207, 16, 36, 28],
    [388, 161, 179, 201, 24, 48, 42],
    [405, 140, 161, 187, 36, 61, 51],
    [435, 118, 147, 173, 39, 73, 68],
    [458, 117, 146, 182, 43, 79, 70],
    [485, 120, 143, 191, 38, 78, 62],
    [509, 131, 147, 184, 32, 69, 57],
    [531, 141, 154, 178, 23, 54, 42],
    [550, 150, 158, 174, 15, 34, 24],
  ];
  for (const side of sides) {
    for (let i = 0; i < tankRows.length - 1; i++) {
      const shape = (row) => {
        const [x, hi, crease, lo, zt, zm, zb] = row;
        return [
          [x, hi, 0],
          [x, hi + 0.8, zt * side],
          [x, hi + (crease - hi) * 0.17, (zt * 0.55 + zm * 0.45) * side],
          [x, crease, zm * side],
          [x, lo, zb * side],
          [x, lo, 0],
        ];
      };
      const a = shape(tankRows[i]),
        c = shape(tankRows[i + 1]);
      for (let j = 0; j < 5; j++)
        d.grid("tank", 2, 2, (u, v) =>
          a[j].map(
            (n, k) =>
              (n * (1 - v) + a[j + 1][k] * v) * (1 - u) +
              (c[j][k] * (1 - v) + c[j + 1][k] * v) * u,
          ),
        );
    }
  }
  const shroud = [
    [489, 151],
    [519, 141],
    [553, 135],
    [580, 140],
    [605, 146],
    [636, 154],
    [657, 164],
    [644, 180],
    [628, 194],
    [609, 201],
    [598, 218],
    [577, 250],
    [561, 275],
    [544, 292],
    [518, 301],
    [517, 289],
    [535, 244],
    [546, 216],
    [530, 200],
    [512, 184],
  ];
  const z = (x, y) =>
    interpolate(
      [
        [480, 54],
        [516, 83],
        [546, 94],
        [570, 96],
        [593, 90],
        [608, 75],
        [638, 58],
        [661, 40],
      ],
      x,
    ) -
    Math.max(0, y - 195) * 0.22 -
    Math.max(0, 153 - y) * 0.19;
  for (const s of sides) {
    const id = s > 0 ? "right-panel" : "left-panel";
    d.skin(id, shroud, s, z, { thickness: 6 });
    d.skin(
      "blueGuard",
      [
        [519, 284],
        [554, 270],
        [579, 234],
        [601, 201],
        [607, 200],
        [603, 217],
        [580, 254],
        [557, 290],
        [549, 297],
        [518, 306],
        [511, 304],
      ],
      s,
      z,
      { offset: 1, thickness: 4, owner: id },
    );
    d.skin(
      "blueGuard",
      [
        [552, 218],
        [599, 207],
        [594, 212],
        [551, 223],
      ],
      s,
      z,
      { offset: 0.7, owner: id },
    );
    for (const stripe of [
      [
        [552, 226],
        [587, 215],
        [576, 230],
        [568, 232],
        [551, 258],
        [535, 270],
      ],
      [
        [579, 226],
        [586, 217],
        [589, 216],
        [580, 229],
      ],
      [
        [584, 230],
        [592, 217],
        [594, 216],
        [585, 232],
      ],
    ])
      d.skin("blackPrint", stripe, s, z, { offset: 0.8, owner: id });
    words(d, "suzukiWord", s, 519, 152, 62, 12, z, 0.18, id);
    d.bolt(527, 298, s * (z(527, 298) + 1.4), s, 1.5);
    const pads = [
      [310, 232],
      [352, 213],
      [382, 183],
      [398, 174],
      [434, 165],
      [455, 174],
      [482, 185],
      [504, 191],
      [511, 211],
      [500, 248],
      [472, 229],
      [446, 224],
      [413, 233],
      [393, 246],
      [349, 246],
    ];
    const zp = (x, y) =>
      interpolate(
        [
          [303, 36],
          [351, 47],
          [394, 62],
          [438, 78],
          [472, 73],
          [511, 58],
        ],
        x,
      ) -
      Math.max(0, y - 190) * 0.19;
    d.skin("poly", pads, s, zp, { thickness: 4 });
    for (let i = 0; i < 4; i++)
      d.skin(
        "black",
        [
          [389 + i * 10, 206],
          [397 + i * 10, 200],
          [379 + i * 10, 228],
          [375 + i * 10, 229],
        ],
        s,
        zp,
        { offset: 0.54 },
      );
    const tail = s > 0 ? "right-tail" : "left-tail";
    const tailZ = (x, y) =>
      interpolate(
        [
          [67, 25],
          [137, 48],
          [181, 52],
          [219, 53],
          [267, 42],
          [281, 34],
        ],
        x,
      ) -
      Math.max(0, y - 193) * 0.23;
    d.skin(
      tail,
      [
        [66, 162],
        [98, 160],
        [141, 168],
        [173, 179],
        [191, 194],
        [207, 197],
        [219, 194],
        [231, 199],
        [251, 224],
        [272, 235],
        [257, 245],
        [241, 238],
        [222, 216],
        [204, 205],
        [189, 207],
        [151, 190],
        [104, 176],
        [74, 172],
      ],
      s,
      tailZ,
      { thickness: 5 },
    );
    d.skin(
      "blueGuard",
      [
        [111, 177],
        [143, 183],
        [171, 197],
        [200, 204],
        [180, 206],
        [152, 198],
        [132, 192],
      ],
      s,
      tailZ,
      { offset: 0.6, owner: tail },
    );
    d.skin(
      "black",
      [
        [103, 177],
        [157, 199],
        [184, 206],
        [200, 204],
        [219, 214],
        [244, 244],
        [221, 248],
        [188, 238],
        [161, 218],
        [112, 195],
      ],
      s,
      tailZ,
      { thickness: 4 },
    );
  }
  d.loft(
    "black",
    [
      [64, 167, 174, 24],
      [103, 169, 189, 37],
      [166, 183, 216, 46],
      [221, 206, 247, 42],
      [261, 215, 247, 31],
      [285, 218, 237, 27],
    ],
    0.53,
  );
  d.loft(
    "seat",
    [
      [124, 154, 164, 28],
      [145, 149, 169, 43],
      [176, 152, 182, 52],
      [205, 156, 196, 56],
      [232, 159, 201, 57],
      [250, 171, 208, 53],
      [278, 186, 222, 47],
      [306, 193, 228, 43],
      [330, 193, 229, 39],
      [348, 190, 220, 37],
      [369, 177, 211, 33],
      [392, 158, 191, 25],
      [399, 158, 173, 16],
    ],
    0.58,
  );
  for (const s of sides)
    d.tube(
      "piping",
      [
        [134, 159, 34 * s],
        [183, 167, 51 * s],
        [230, 177, 55 * s],
        [276, 203, 46 * s],
        [309, 214, 41 * s],
        [338, 213, 38 * s],
        [367, 197, 32 * s],
        [393, 169, 22 * s],
      ],
      0.7,
      36,
      "seat",
    );
  d.oval("clamp", [484, 123, 0], [12, 1.5, 11], [0, 0, -0.19]);
  d.oval("black", [484, 121.8, 0], [8, 1.2, 7], [0, 0, -0.19]);
  // The beak flares at its root, then its two yellow wings fold around the dark blue lip.
  const stations = [
    [555, 137, 166, 43],
    [579, 141, 173, 59],
    [610, 149, 180, 70],
    [637, 155, 185, 62],
    [666, 168, 190, 51],
    [695, 178, 195, 43],
    [711, 185, 197, 38],
    [725, 193, 198, 29],
  ];
  const half = (x) =>
      interpolate(
        stations.map((q) => [q[0], q[3]]),
        x,
      ),
    top = (x) =>
      interpolate(
        stations.map((q) => [q[0], q[1]]),
        x,
      ),
    bot = (x) =>
      interpolate(
        stations.map((q) => [q[0], q[2]]),
        x,
      );
  for (const s of sides) {
    for (const [key, from, to] of [
      ["nose", 555, 694],
      ["blueGuard", 694, 725],
    ]) {
      const topSkin = (x, v) => top(x) + (bot(x) - top(x)) * (0.32 + 0.35 * v);
      d.grid(
        key,
        14,
        8,
        (u, v) => {
          const x = from + (to - from) * u;
          return [x, topSkin(x, v), s * half(x) * v];
        },
        "nose",
      );
      d.grid(
        key,
        14,
        2,
        (u, v) => {
          const x = from + (to - from) * u;
          return [x, topSkin(x, 1) * (1 - v) + bot(x) * v, s * half(x)];
        },
        "nose",
      );
    }
    d.grid(
      "blueGuard",
      22,
      5,
      (u, v) => {
        const x = 555 + 170 * u;
        return [x, bot(x) + 1.6 * Math.sin(v * Math.PI), s * v * half(x)];
      },
      "nose",
    );
    const noseZ = (x, y) => Math.max(21, half(x) - 2);
    d.skin(
      "blackPrint",
      [
        [629, 163],
        [668, 173],
        [686, 181],
        [666, 178],
        [637, 169],
      ],
      s,
      noseZ,
      { offset: 0.7, owner: "nose" },
    );
    words(d, "stromWord", s, 634, 164.2, 28, 3, noseZ, 0.29, "nose");
  }
  d.grid(
    "blueGuard",
    1,
    6,
    (u, v) => [725, 193 + 5 * u, (2 * v - 1) * 29],
    "nose",
  );
}
function lightsAndCockpit(d, travel) {
  const profile = [
    [590, 146, 166, 35],
    [604, 109, 166, 39],
    [614, 88, 169, 37],
    [625, 88, 174, 38],
    [635, 104, 178, 34],
    [648, 126, 182, 29],
    [657, 148, 185, 26],
    [667, 174, 187, 25],
  ];
  d.loft("black", profile, 0.58);
  // The low-mounted pencil-like LEDs follow the raked mask instead of
  // floating side by side. Four nested optical surfaces read at close range.
  const faceX = (y) => 630 + (y - 95) * 0.4;
  const surround = [
    [644, 116, 22],
    [635, 99, 18],
    [630, 96, 0],
    [635, 99, -18],
    [644, 116, -22],
    [662, 163, -21],
    [666, 175, -14],
    [667, 178, 0],
    [666, 175, 14],
    [662, 163, 21],
  ];
  fillFace(d, "poly", surround, [650, 138, 0]);
  for (const [y, w, h] of [
    [133, 28, 18],
    [154, 25, 17],
  ]) {
    const x = faceX(y) + 7;
    uprightFace(d, "black", x, y, w + 6, h + 5, 0, 0.39);
    uprightFace(d, "lightTrim", x + 1, y, w, h, 0, 0.39);
    uprightFace(d, "lampDark", x + 2, y, w * 0.8, h * 0.79, 0, 0.39);
    uprightFace(d, "lampGlass", x + 2.6, y + 1.4, w * 0.57, h * 0.33, 0, 0.39);
    for (const side of sides)
      d.oval("lightTrim", [x + 3, y - 1, side * w * 0.24], [0.9, 1.5, 1.7]);
  }
  uprightFace(d, "lampGlass", faceX(114) + 8, 114, 24, 4.2, 0, 0.4);
  const height = travel ? 35 : 0;
  const screenStations = [
    [41 - height, 618 - height * 0.35, 29],
    [45 - height, 622 - height * 0.34, 34],
    [57 - height * 0.7, 628 - height * 0.27, 40],
    [76 - height * 0.45, 637 - height * 0.2, 48],
    [95 - height * 0.14, 645 - height * 0.08, 46],
    [111, 653, 39],
    [118, 655, 30],
  ];
  const width = (y) =>
      interpolate(
        screenStations.map((a) => [a[0], a[2]]),
        y,
      ),
    xx = (y) =>
      interpolate(
        screenStations.map((a) => [a[0], a[1]]),
        y,
      );
  const surface = (u, v) => {
    const y = screenStations[0][0] + (118 - screenStations[0][0]) * u;
    const zz = (2 * v - 1) * width(y);
    return [xx(y) - 6 * (zz / width(y)) ** 2, y, zz];
  };
  d.grid("glass", 18, 14, surface);
  for (const v of [0, 1])
    d.tube(
      "glassEdge",
      screenStations.map(([y]) =>
        surface((y - screenStations[0][0]) / (118 - screenStations[0][0]), v),
      ),
      0.65,
      26,
    );
  d.tube("glassEdge", [surface(0, 0), surface(0, 0.5), surface(0, 1)], 0.7, 12);
  for (const s of sides) {
    d.tube(
      "black",
      [
        [636, 123, 31 * s],
        [623, 95, 28 * s],
        [612, 68, 24 * s],
        [611, 55, 22 * s],
      ],
      2.3,
      21,
    );
    for (const [x, y] of [
      [627, 95],
      [613, 62],
    ])
      d.oval("clamp", [x, y, 23 * s], [2.4, 2.5, 2.5]);
    d.rod("black", [643, 136, 31 * s], [638, 136, 61 * s], 2.4, 2.1);
    d.oval("black", [638, 135, 65 * s], [8.5, 4.4, 8.6]);
    d.oval("lampGlass", [642, 134.5, 65 * s], [5.4, 3, 8.2]);
    d.oval("amber", [645, 134.4, 65 * s], [2.3, 1.45, 4]);
  }
  // TFT faces the rider, with viewing plane tilted up toward the seat.
  for (const [k, x, y, w, h] of [
    ["black", 594, 102, 62, 34],
    ["clamp", 592, 101, 54, 27],
    ["display", 591, 101, 47, 23],
  ]) {
    const ring = [
      [x + 6, y - h / 2, -w / 2],
      [x + 6, y - h / 2, w / 2],
      [x - 6, y + h / 2, w / 2],
      [x - 6, y + h / 2, -w / 2],
    ];
    fillFace(d, k, ring, [x, y, 0]);
  }
  for (const s of sides) {
    d.tube(
      "clamp",
      [
        [566, 128, 0],
        [559, 125, 36 * s],
        [546, 111, 69 * s],
        [526, 98, 98 * s],
        [516, 94, 121 * s],
        [511, 93, 151 * s],
      ],
      3.6,
      27,
    );
    d.rod("black", [521, 93, 111 * s], [509, 91, 153 * s], 5.3, 5.4, 20);
    for (let i = 0; i < 9; i++)
      d.rod(
        "poly",
        [520 - i * 0.95, 92.9 - i * 0.18, (116 + i * 3.5) * s],
        [520 - i * 0.95, 92.9 - i * 0.18, (117 + i * 3.5) * s],
        5.55,
        5.55,
        14,
      );
    d.oval("black", [524, 93, 111 * s], [7.5, 7.7, 8]);
    d.oval("clamp", [524, 91, 109 * s], [5, 4, 4]);
    d.tube(
      "clamp",
      [
        [536, 99, 103 * s],
        [524, 92, 138 * s],
        [503, 89, 154 * s],
      ],
      1.5,
      16,
    );
    // Black multi-faceted knuckle guards broaden in front elevation.
    const shield = [
      [538, 85, 91],
      [533, 72, 113],
      [517, 69, 143],
      [496, 77, 155],
      [487, 89, 166.1226],
      [487, 99, 160],
      [506, 101, 149],
      [528, 104, 113],
      [548, 105, 88],
    ];
    crossPanel(d, "poly", shield, s, 4);
    d.tube(
      "black",
      [
        [539, 99, 81 * s],
        [536, 105, 100 * s],
        [511, 102, 143 * s],
        [490, 99, 160 * s],
      ],
      2.8,
    );
    d.tube(
      "frame",
      [
        [522, 92, 103 * s],
        [517, 73, 105 * s],
        [514, 56, 110 * s],
        [509, 44, 130 * s],
        [506, 37, 142 * s],
      ],
      2.2,
      21,
    );
    const rim = [
      [-1, 38, 127],
      [-4, 30, 127],
      [-6, 16, 137],
      [-8, 5, 151],
      [-6, 2, 159],
      [-3, 3, 162],
      [1, 11, 159],
      [3, 22, 152],
      [2, 31, 141],
      [1, 38, 131],
    ].map(([d, y, z]) => [504 + d, y, z * s]);
    const outer = rim.map(([x, y, z]) => [x + 5, y, z]);
    fillFace(d, "black", outer, [513, 20, 144 * s]);
    fillFace(d, "mirror", rim, [501, 20, 144 * s]);
    d.grid("black", rim.length, 1, (u, v) => {
      const i = Math.round(u * rim.length) % rim.length;
      return rim[i].map((n, k) => n * (1 - v) + outer[i][k] * v);
    });
    d.rod("gold", [568, 132, 40 * s], [572, 145, 40 * s], 7, 7);
    d.rod("black", [566, 125, 40 * s], [568, 131, 40 * s], 7, 8);
  }
}
function cycleParts(b, d) {
  for (const [front, x, y, w, bead] of [
    [true, 0.785, 0.3477, 0.09, 0.2667],
    [false, -0.785, 0.3209, 0.15, 0.2159],
  ]) {
    const wheel = makeKoveWheel(b, front, y, w, bead, true);
    wheel.name = front
      ? "Llanta delantera 90/90-21"
      : "Llanta trasera 150/70R17";
    for (const mesh of wheel.children) {
      if (
        mesh.material === b.mats.rallyDisc ||
        (front &&
          mesh.material === b.mats.rallyCast &&
          mesh.geometry.type === "ExtrudeGeometry")
      ) {
        const scale = front ? 0.155 / 0.16 : 0.13 / 0.12;
        mesh.scale.x *= scale;
        mesh.scale.y *= scale;
      }
    }
    wheel.position.set(x, y, 0);
    b.root.add(wheel);
    if (!front)
      b.mechanic("rear-caliper", () => {
        d.oval("black", [182, 425, 23.5], [9, 7.2, 6], [0, 0, -0.32]);
        d.disc("clamp", 185, 424, 28, 2.6, 2.3, 10);
      });
  }
  for (const s of sides) {
    const z = 38 * s;
    b.mechanic("front-suspension", () => {
      d.rod("gold", [573, 138, z], [648, 294, z], 8.4, 8.7, 27);
      d.rod("clamp", [646, 286, z], [653, 303, z], 9.1, 8.4, 24);
      d.rod("rallyMetal", [652, 300, z], [685, 363, z], 6.3, 6.3);
      d.rod("black", [682, 356, z], [703, 382, z], 8.7, 10);
      d.disc("rallyAxle", 706, 377, 40 * s, 8.4, 7);
      d.rod("frame", [565, 133, 43 * s], [582, 142, 43 * s], 7.5);
      const guard = [
        [649, 261],
        [657, 257],
        [674, 261],
        [683, 273],
        [690, 294],
        [699, 316],
        [714, 342],
        [727, 359],
        [725, 368],
        [715, 375],
        [700, 371],
        [690, 354],
        [677, 328],
        [663, 297],
      ];
      d.skin("fork-guards", guard, s, (x, y) => 41 + (y - 255) * 0.02, {
        thickness: 6,
      });
      d.skin(
        "blackPrint",
        [
          [654, 265],
          [671, 270],
          [679, 286],
          [681, 303],
          [676, 298],
          [663, 278],
        ],
        s,
        () => 41.7,
        { offset: 0.6, owner: "fork-guards" },
      );
      d.skin(
        "blueGuard",
        [
          [651, 263],
          [671, 267],
          [674, 272],
          [653, 269],
        ],
        s,
        () => 42.25,
        { offset: 0.6, owner: "fork-guards" },
      );
      for (const [x, y] of [
        [714, 361],
        [702, 345],
      ])
        d.bolt(x, y, 47 * s, s, 2.4);
    });
    b.mechanic("front-caliper", () => {
      d.oval("black", [661, 365, 25 * s], [10, 15, 6], [0, 0, -0.4]);
      for (const [x, y] of [
        [656, 361],
        [662, 372],
      ])
        d.disc("clamp", x, y, 30 * s, 3.1, 2);
    });
    b.mechanic("front-suspension", () => {
      d.tube(
        "black",
        [
          [665, 362, 32 * s],
          [650, 342, 32 * s],
          [626, 310, 36 * s],
          [610, 263, 32 * s],
          [599, 214, 31 * s],
          [585, 174, 31 * s],
        ],
        1.4,
        42,
      );
      d.rod("black", [628, 295, z], [641, 323, z], 4, 4);
      d.rod("amber", [630, 296, z + s * 4], [640, 318, z + s * 4], 2.5, 2.5);
    });
  }
  // Arch-shaped black centre section, distinct from the two yellow fork skirts.
  d.grid("fender", 42, 14, (u, v) => {
    const angle = 1.13 + 1.85 * u,
      t = 2 * v - 1;
    const rad = 126 + (1 - t * t) * 4;
    return [
      707 + rad * Math.cos(angle),
      377 - rad * Math.sin(angle),
      t * (17.5 + 3 * Math.sin(angle)),
    ];
  });
  // Ends follow the asymmetric OE mudguard: short nose, extended rear flap.
  const trimFender = (k) => {
    const ring = [
      [582, 357, 12],
      [582, 339, 15],
      [591, 316, 17],
      [609, 294, 17],
      [620, 287, 18],
      [609, 320, 17],
      [600, 340, 15],
      [592, 353, 13],
    ];
    for (const s of sides) crossPanel(d, k, ring, s, 2);
  };
  trimFender("fender");
  // Visible steel frame tubes, triangulated subframe, alloy swingarm and shock.
  for (const s of sides) {
    const z = s * 46;
    b.mechanic("frame", () => {
      for (const line of [
        [
          [566, 153, 36 * s],
          [490, 194, 43 * s],
          [431, 222, z],
          [406, 253, z],
          [380, 324, 39 * s],
          [381, 365, 37 * s],
        ],
        [
          [432, 221, z],
          [385, 245, z],
          [352, 292, 49 * s],
          [344, 336, 44 * s],
        ],
        [
          [198, 274, 38 * s],
          [229, 232, 45 * s],
          [279, 224, 45 * s],
          [308, 235, z],
          [352, 291, 49 * s],
        ],
        [
          [182, 277, 35 * s],
          [258, 247, 45 * s],
          [352, 291, 49 * s],
        ],
        [
          [352, 291, 49 * s],
          [307, 277, 47 * s],
          [303, 235, z],
        ],
        [
          [239, 244, 46 * s],
          [274, 313, 43 * s],
          [322, 282, 44 * s],
        ],
      ])
        d.tube("frame", line, 3.15, 22);
    });
    b.mechanic("swingarm", () => {
      d.skin(
        "rail",
        [
          [160, 382],
          [171, 376],
          [193, 370],
          [272, 340],
          [332, 331],
          [354, 340],
          [349, 357],
          [285, 369],
          [209, 388],
          [173, 397],
          [163, 395],
        ],
        s,
        (x, y) => 30 + (x - 160) * 0.07,
        { thickness: 8 },
      );
    });
    b.mechanic("frame", () => {
      d.skin(
        "black",
        [
          [270, 262],
          [306, 252],
          [328, 260],
          [343, 271],
          [346, 281],
          [322, 279],
          [300, 271],
        ],
        s,
        () => 44,
        { thickness: 3 },
      );
    });
    b.mechanic("swingarm", () => {
      d.disc("clamp", 347, 344, 44 * s, 8.2, 6);
      d.bolt(347, 344, 49 * s, s, 4);
    });
    const foot = [
      [333, 321],
      [346, 315],
      [373, 332],
      [395, 360],
      [391, 367],
      [362, 354],
      [342, 344],
    ];
    b.mechanic("footpegs", () => {
      d.skin("rail", foot, s, () => 55, { thickness: 6 });
      d.rod("rallyMetal", [365, 369, 49 * s], [363, 369, 72 * s], 3.3, 3.1);
      d.rod("black", [364, 366, 53 * s], [364, 366, 72 * s], 4.1, 4);
      d.rod("clamp", [258, 318, 43 * s], [251, 319, 63 * s], 3.3);
      d.rod("frame", [257, 263, 46 * s], [252, 318, 46 * s], 2.7);
      d.rod("frame", [252, 318, 46 * s], [287, 276, 45 * s], 2.7);
    });
  }
  b.mechanic("rear-suspension", () => {
    d.rod("rallyMetal", [312, 311, 0], [373, 248, 0], 4);
    d.tube(
      "black",
      Array.from({ length: 101 }, (_, i) => {
        const u = i / 100,
          a = u * 7 * TAU;
        return [
          314 + 56 * u + 5 * Math.sin(a),
          310 - 60 * u + 4.5 * Math.sin(a),
          6 * Math.cos(a),
        ];
      }),
      2.1,
      120,
    );
  });
  b.mechanic("drivetrain", () => {
    d.tube(
      "rallySprocket",
      [
        [165, 350, -30],
        [218, 345, -31],
        [338, 315, -33],
        [358, 316, -33],
        [364, 325, -33],
        [355, 336, -33],
        [210, 413, -31],
        [171, 425, -30],
        [143, 411, -30],
        [133, 389, -30],
        [143, 363, -30],
        [165, 350, -30],
      ],
      2.1,
      95,
    );
  });
  b.mechanic("frame", () => {
    d.tube(
      "frame",
      [
        [332, 364, -44],
        [312, 398, -56],
        [300, 422, -65],
      ],
      2.7,
      14,
    );
    d.oval("black", [298, 423, -66], [6, 2, 5]);
  });
  // This is the 776 parallel twin: two header branches incline forward
  // then run underneath the right cover to meet the rising exhaust.
  b.mechanic("engine", () => {
    d.loft(
      "engine",
      [
        [368, 298, 351, 22],
        [381, 279, 367, 46],
        [405, 265, 379, 46],
        [445, 263, 387, 48],
        [480, 275, 378, 44],
        [501, 294, 363, 35],
        [507, 319, 352, 27],
      ],
      0.46,
    );
  });
  for (const s of sides) {
    b.mechanic("engine-cover", () => {
      d.oval("engine", [434, 331, 43 * s], [46, 55, 4], [0, 0, 0.15]);
      d.skin(
        "casting",
        [
          [399, 299],
          [409, 286],
          [424, 279],
          [447, 282],
          [463, 297],
          [464, 311],
          [477, 330],
          [470, 369],
          [462, 375],
          [448, 369],
          [435, 368],
          [418, 353],
          [403, 345],
          [394, 326],
        ],
        s,
        () => 52,
        { thickness: 5 },
      );
      d.oval("castBright", [432, 318, 53 * s], [30, 30, 6], [0, 0, -0.13]);
      d.oval("casting", [432, 318, 55 * s], [25, 25, 5]);
      d.skin(
        "clamp",
        [
          [413, 310],
          [448, 317],
          [447, 325],
          [413, 318],
        ],
        s,
        () => 60.6,
        { thickness: 1 },
      );
      words(d, "engineWord", s, 418, 311, 27, 6, () => 61, 0.21);
      d.tube(
        "engine",
        [
          [414, 335, 58 * s],
          [426, 343, 58.5 * s],
          [443, 345, 58.5 * s],
          [455, 338, 58 * s],
        ],
        0.9,
        16,
      );
      for (const [x, y] of [
        [410, 292],
        [435, 281],
        [455, 292],
        [469, 322],
        [462, 360],
        [449, 367],
        [410, 345],
        [395, 322],
      ])
        d.bolt(x, y, 54 * s, s, 1.8);
    });
    b.mechanic("cooling", () => {
      d.tube(
        "black",
        [
          [482, 216, 34 * s],
          [499, 231, 33 * s],
          [493, 254, 36 * s],
          [480, 273, 41 * s],
          [479, 301, 42 * s],
        ],
        3.2,
        30,
      );
    });
    b.mechanic("engine-head", () => {
      d.rod("black", [455, 266, 18 * s], [467, 227, 19 * s], 13, 11, 16);
      d.rod("engine", [459, 254, 20 * s], [467, 225, 21 * s], 12.1, 13);
    });
    b.mechanic("exhaust", () => {
      d.tube(
        "header",
        [
          [485, 272, 18 * s],
          [507, 278, 18 * s],
          [523, 291, 16 * s],
          [531, 330, 17 * s],
          [531, 376, 16 * s],
          [516, 390, 15 * s],
          [475, 395, 18 * s],
          [421, 394, 17 * s],
          [378, 390, 17 * s],
        ],
        4.7,
        43,
      );
    });
  }
  const rad = [
    [508, 215, 39],
    [539, 218, 40],
    [538, 282, 40],
    [525, 298, 37],
    [504, 290, 37],
  ];
  b.mechanic("radiator", () => {
    for (const s of sides) crossPanel(d, "black", rad, s, 6);
    const radiator = [
      [543, 216, -43],
      [543, 216, 43],
      [533, 295, 39],
      [533, 295, -39],
    ];
    fillFace(d, "engine", radiator, [539, 255, 0]);
    fillFace(
      d,
      "poly",
      radiator.map(([x, y, z]) => [x - 6, y, z]),
      [533, 255, 0],
    );
    d.rod("clamp", [543, 216, -43], [543, 216, 43], 2.3, 2.3, 11);
    for (let row = 0; row < 18; row++) {
      const y = 220 + row * 4;
      const x = 543 - (y - 216) * 0.127;
      d.rod("black", [x + 0.6, y, -39], [x + 0.6, y, 39], 0.77, 0.77, 6);
    }
    for (let col = -4; col <= 4; col++)
      d.rod(
        "frame",
        [543.6, 219, col * 8.7],
        [534, 292, col * 8.7],
        0.64,
        0.64,
        6,
      );
  });
  d.loft(
    "belly",
    [
      [406, 392, 407, 26],
      [424, 394, 415, 42],
      [457, 398, 414, 53],
      [502, 388, 411, 51],
      [529, 364, 400, 43],
      [550, 347, 375, 36],
      [554, 345, 351, 28],
    ],
    0.62,
  );
  // High right silencer with angled alloy outlet and a separate black heat shield.
  b.mechanic("exhaust", () => {
    d.tube(
      "header",
      [
        [443, 393, 18],
        [396, 396, 19],
        [358, 392, 27],
        [324, 383, 43],
        [274, 365, 54],
        [237, 347, 61],
      ],
      7.5,
      35,
    );
    d.rod("black", [104, 280, 64], [230, 347, 66], 27, 21, 30);
    d.rod("rallyMetal", [99, 278, 64], [106, 282, 64], 24.5, 26.5, 30);
    d.rod("black", [97.6, 277.6, 64], [99.1, 278.4, 64], 15.4, 15.4, 24);
    d.rod("clamp", [98.7, 278, 64], [100.8, 279.1, 64], 18.8, 20.5, 30);
    const sh = [
      [111, 259],
      [124, 260],
      [193, 292],
      [231, 317],
      [244, 339],
      [225, 368],
      [206, 369],
      [147, 335],
      [96, 309],
      [92, 301],
    ];
    d.skin(
      "muffler",
      sh,
      1,
      (x, y) =>
        77 + 5 * Math.max(0, 1 - Math.abs((y - (276 + (x - 108) * 0.52)) / 29)),
      { thickness: 6 },
    );
    d.skin(
      "poly",
      [
        [218, 320],
        [241, 330],
        [260, 351],
        [285, 370],
        [321, 380],
        [343, 381],
        [342, 397],
        [302, 399],
        [257, 388],
        [214, 368],
        [204, 359],
      ],
      1,
      () => 73,
      { thickness: 8 },
    );
  });
  d.oval("black", [175, 289, 0], [66, 13, 27], [0, 0, -0.11]);
}
function exteriorDetails(b, d) {
  // The six pressed planes around the tank produce the pronounced flat
  // shoulder of the DE and the deep black transition cut above each knee.
  for (const s of sides) {
    // The shrouds wrap back toward the radiator. These inner walls are
    // visible broadside to the camera from the head-on and rearward angles.
    const inner = [
      [611, 200, 73, 52],
      [596, 213, 88, 49],
      [581, 242, 84, 47],
      [561, 274, 77, 46],
      [548, 293, 72, 44],
      [518, 303, 61, 43],
    ];
    for (let j = 0; j < inner.length - 1; j++) {
      const [x, y, z, w] = inner[j],
        [x1, y1, z1, w1] = inner[j + 1];
      d.grid(
        "black",
        3,
        4,
        (u, v) => [
          x * (1 - u) + x1 * u - 11 * v,
          y * (1 - u) + y1 * u - 2 * v,
          s * ((z * (1 - u) + z1 * u) * (1 - v) + (w * (1 - u) + w1 * u) * v),
        ],
        s > 0 ? "right-panel" : "left-panel",
      );
    }
    const hood = [
      [620, 142, 36],
      [631, 146, 38],
      [659, 166, 37],
      [674, 181, 31],
      [690, 187, 17],
      [710, 193, 8],
      [721, 196, 0],
    ];
    for (let j = 0; j < hood.length - 1; j++) {
      const a = hood[j],
        b1 = hood[j + 1];
      d.grid(
        "black",
        2,
        5,
        (u, v) => [
          a[0] * (1 - u) + b1[0] * u,
          a[1] * (1 - u) + b1[1] * u + v * 2,
          s * (a[2] * (1 - u) + b1[2] * u) * v,
        ],
        "nose",
      );
    }
    d.skin(
      "poly",
      [
        [491, 194],
        [501, 193],
        [525, 193],
        [544, 212],
        [535, 244],
        [521, 278],
        [519, 296],
        [505, 294],
        [501, 266],
        [493, 233],
      ],
      s,
      (x, y) => Math.max(46, 69 - (y - 194) * 0.17),
      { thickness: 13 },
    );
    d.skin(
      "poly",
      [
        [331, 242],
        [361, 243],
        [394, 231],
        [409, 232],
        [392, 249],
        [379, 269],
        [363, 287],
        [344, 279],
        [324, 256],
      ],
      s,
      (x, y) => 43 + (x - 330) * 0.09,
      { thickness: 14 },
    );
    d.skin(
      "black",
      [
        [377, 286],
        [389, 254],
        [401, 239],
        [419, 230],
        [429, 232],
        [426, 244],
        [411, 257],
        [405, 277],
        [394, 291],
      ],
      s,
      () => 47,
      { thickness: 10 },
    );
    d.skin(
      "engine",
      [
        [396, 280],
        [406, 266],
        [423, 265],
        [433, 258],
        [451, 261],
        [459, 272],
        [471, 282],
        [468, 304],
        [456, 312],
        [410, 306],
      ],
      s,
      () => 46,
      { thickness: 12 },
    );
    // Raised cast ribs and bolt lands are deliberately independent of the
    // abrasion-safe forward plastics. The right-hand cover is bronze grey.
    const coverSeam = [
      [408, 304],
      [417, 291],
      [434, 286],
      [448, 290],
      [460, 303],
      [461, 320],
      [466, 330],
      [465, 345],
      [456, 364],
      [448, 362],
      [442, 353],
      [421, 346],
      [412, 339],
    ];
    d.tube(
      "castBright",
      coverSeam.map(([x, y]) => [x, y, (53.7 + (s > 0 ? 0.5 : 0)) * s]),
      1.1,
      42,
    );
    if (s > 0) {
      d.tube(
        "castBright",
        [
          [415, 328, 60],
          [421, 337, 59],
          [435, 341, 58],
          [444, 336, 59],
          [449, 327, 59],
        ],
        1.05,
        20,
      );
      d.tube(
        "castBright",
        [
          [431, 353, 56],
          [448, 360, 56],
          [458, 345, 56],
          [458, 339, 56],
        ],
        1.15,
        19,
      );
      d.tube(
        "black",
        [
          [392, 296, 49],
          [391, 313, 51],
          [392, 339, 50],
          [401, 355, 49],
          [415, 369, 46],
        ],
        2.25,
        22,
      );
    } else {
      d.oval("engine", [464, 319, -52], [15, 21, 4], [0, 0, 0.2]);
      d.oval("casting", [459, 316, -54], [13, 15, 3]);
      d.bolt(460, 318, -58, -1, 3.3);
    }
    d.skin(
      "engine",
      [
        [416, 349],
        [440, 364],
        [464, 363],
        [486, 347],
        [489, 360],
        [478, 377],
        [470, 391],
        [421, 393],
        [415, 383],
        [407, 381],
      ],
      s,
      () => 44,
      { thickness: 11 },
    );
    for (let i = 0; i < 4; i++) {
      d.rod(
        "engine",
        [423 + i * 5, 381, 45 * s],
        [424 + i * 5, 391, 45 * s],
        1.25,
        1.25,
        7,
      );
      d.tube(
        "clamp",
        [
          [483 + i * 4, 280, 38 * s],
          [489 + i * 3, 285, 39 * s],
          [491 + i * 3, 291, 39 * s],
        ],
        0.8,
        7,
      );
    }
    d.rod("clamp", [468, 224, 23 * s], [477, 218, 22 * s], 6, 7);
    d.rod("black", [475, 216, 22 * s], [486, 218, 22 * s], 5, 4);
    d.tube(
      "black",
      [
        [503, 235, 40 * s],
        [513, 248, 39 * s],
        [509, 268, 39 * s],
        [501, 282, 41 * s],
        [506, 306, 43 * s],
        [506, 337, 42 * s],
        [501, 357, 41 * s],
      ],
      2.55,
      37,
    );
    d.tube(
      "black",
      [
        [463, 229, 34 * s],
        [468, 246, 35 * s],
        [483, 256, 36 * s],
        [485, 271, 38 * s],
      ],
      2.3,
      27,
    );
    d.skin(
      "black",
      [
        [405, 385],
        [420, 382],
        [444, 390],
        [484, 386],
        [512, 378],
        [503, 389],
        [472, 398],
        [434, 400],
        [412, 398],
      ],
      s,
      () => 43,
      { thickness: 6 },
    );
    d.skin(
      "belly",
      [
        [416, 395],
        [428, 391],
        [453, 399],
        [494, 395],
        [522, 380],
        [536, 354],
        [553, 344],
        [549, 364],
        [531, 397],
        [520, 406],
        [481, 411],
        [427, 412],
        [411, 409],
      ],
      s,
      (x, y) => 40 + Math.min(7, (y - 351) * 0.12),
      { thickness: 5 },
    );
    d.skin(
      "poly",
      [
        [504, 395],
        [523, 383],
        [518, 392],
        [502, 400],
      ],
      s,
      () => 47.4,
      { thickness: 1, owner: "belly" },
    );
    d.disc("rallyWasher", 419, 406, 46.6 * s, 2.15, 1.5);
    d.bolt(419, 406, 48 * s, s, 1.1);
    const fender = (u, v) => {
      const a = 1.13 + 1.85 * u,
        t = 2 * v - 1,
        r = 126 + (1 - t * t) * 4;
      return [
        707 + r * Math.cos(a),
        377 - r * Math.sin(a),
        t * (17.5 + 3 * Math.sin(a)),
      ];
    };
    d.grid("fender", 34, 3, (u, v) => {
      const pt = fender(u, s > 0 ? 1 : 0),
        deep = 4.8 + 3.5 * Math.sin(Math.PI * u);
      return [pt[0] - u * v * 1.6, pt[1] + v * deep, pt[2] - 0.7 * s * v];
    });
    // Curled leading face of the fork protection, visible head-on.
    const g = [
      [258, 658, 12],
      [266, 668, 13],
      [280, 674, 13],
      [297, 682, 12],
      [315, 690, 10],
      [336, 703, 12],
      [351, 714, 12],
      [365, 720, 11],
      [374, 714, 6],
    ];
    d.grid("fork-guards", 23, 9, (u, v) => {
      const y = 258 + 116 * u,
        x = interpolate(
          g.map((a) => [a[0], a[1]]),
          y,
        ),
        w = interpolate(
          g.map((a) => [a[0], a[2]]),
          y,
        );
      return [x - 5 * (2 * v - 1) ** 2, y, s * (37 + (2 * v - 1) * w)];
    });
    for (const [x, y] of [
      [712, 348],
      [721, 364],
    ])
      d.oval("clamp", [x + 0.8, y, s * 39], [1.4, 2.6, 2.6]);
  }
  // Shallow face rolled into each anodised rim, visible from both sides.
  for (const [front, x, y, bead, lip] of [
    [true, 0.785, 0.3477, 0.2667, 0.023],
    [false, -0.785, 0.3209, 0.2159, 0.039],
  ]) {
    const id = front ? "front-rim" : "rear-rim";
    for (const side of sides) {
      const g = new THREE.LatheGeometry(
        [
          [bead - 0.022, lip - 0.0028],
          [bead - 0.017, lip + 0.0004],
          [bead - 0.006, lip + 0.0015],
          [bead + 0.0007, lip + 0.0003],
        ].map(([r, z]) => new THREE.Vector2(r, side * z)),
        96,
      );
      g.rotateX(Math.PI / 2);
      const m = b.add(id, g);
      m.position.set(x, y, 0);
    }
  }
  // Index the visible panels of the upswept stock silencer and continue
  // their creases around its end cap on the exhaust side.
  const aroundTube = (t, a, rx, rz) => {
    const x = 104 + 126 * t,
      y = 280 + 67 * t;
    const sy = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.68;
    return [
      x + 0.47 * rx * sy,
      y - 0.88 * rx * sy,
      64 + 2 * t + rz * Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.65,
    ];
  };
  d.grid("muffler", 10, 12, (u, v) =>
    aroundTube(u, v * TAU, 26.5 - u * 3, 17.5 - u * 2),
  );
  for (const t of [0, 0.039])
    d.grid("rallyMetal", 1, 12, (u, v) =>
      aroundTube(t + u * 0.025, v * TAU, 27.4, 18.6),
    );
  d.skin(
    "rail",
    [
      [320, 384],
      [336, 379],
      [348, 380],
      [353, 389],
      [344, 397],
      [318, 397],
    ],
    1,
    () => 75,
    { thickness: 5 },
  );
  d.bolt(328, 388, 77, 1, 2.3);
}
// Castings, airbox and inner mudguard complete the dark silhouette between
// frame tubes. They are built behind the removable shrouds, not printed on them.
function internalVolumes(b, d) {
  b.mechanic("intake", () => {
    d.loft(
      "poly",
      [
        [350, 232, 245, 25],
        [381, 222, 253, 32],
        [403, 214, 251, 40],
        [428, 211, 259, 45],
        [451, 215, 265, 40],
        [477, 220, 247, 33],
      ],
      0.47,
    );
  });
  b.mechanic("engine", () => {
    d.loft(
      "engine",
      [
        [449, 281, 352, 32],
        [470, 277, 364, 38],
        [488, 285, 377, 39],
        [502, 298, 376, 32],
        [514, 319, 363, 27],
        [510, 344, 362, 20],
      ],
      0.56,
    );
  });
  b.mechanic("rear-fender", () => {
    d.loft(
      "black",
      [
        [174, 284, 291, 23],
        [194, 273, 285, 32],
        [219, 276, 292, 31],
        [242, 282, 301, 27],
        [267, 301, 320, 26],
        [286, 318, 335, 18],
      ],
      0.67,
    );
  });
  for (const s of sides) {
    b.mechanic("frame", () => {
      d.skin(
        "frame",
        [
          [349, 295],
          [361, 279],
          [379, 253],
          [392, 248],
          [391, 263],
          [381, 282],
          [373, 311],
          [365, 335],
          [350, 343],
          [342, 334],
        ],
        s,
        () => 43,
        { thickness: 11 },
      );
      d.skin(
        "rail",
        [
          [271, 313],
          [311, 302],
          [342, 296],
          [346, 302],
          [326, 313],
          [282, 328],
          [258, 330],
        ],
        s,
        () => 34,
        { thickness: 6 },
      );
      d.skin(
        "black",
        [
          [313, 323],
          [329, 320],
          [337, 323],
          [355, 342],
          [363, 353],
          [357, 361],
          [342, 351],
          [325, 344],
        ],
        s,
        () => 43,
        { thickness: 6 },
      );
      d.skin(
        "frame",
        [
          [346, 349],
          [356, 346],
          [373, 351],
          [398, 368],
          [410, 382],
          [399, 385],
          [379, 379],
          [357, 372],
          [346, 367],
        ],
        s,
        () => 40,
        { thickness: 9 },
      );
    });
    b.mechanic("cooling", () => {
      d.tube(
        "black",
        [
          [522, 298, 30 * s],
          [523, 314, 30 * s],
          [522, 335, 35 * s],
          [519, 360, 35 * s],
          [511, 378, 32 * s],
          [493, 388, 33 * s],
        ],
        2.8,
        25,
      );
    });
    b.mechanic("engine", () => {
      d.oval("engine", [507, 336, 31 * s], [7, 22, 4], [0, 0, -0.06]);
    });
    for (const [x, y] of [
      [509, 316],
      [510, 329],
      [505, 355],
      [492, 377],
      [368, 324],
      [348, 337],
      [357, 357],
    ])
      d.bolt(x, y, 43 * s, s, 1.65);
    d.skin(
      "poly",
      [
        [259, 262],
        [274, 259],
        [290, 263],
        [309, 274],
        [316, 284],
        [308, 295],
        [283, 312],
        [272, 310],
        [289, 289],
        [298, 278],
        [270, 273],
      ],
      s,
      () => 31,
      { thickness: 5 },
    );
    d.rod("clamp", [261, 275, 47 * s], [280, 311, 43 * s], 2.9, 3.2);
    d.tube(
      "black",
      [
        [540, 74, 95 * s],
        [548, 80, 89 * s],
        [555, 95, 76 * s],
        [557, 102, 64 * s],
        [569, 106, 51 * s],
        [582, 114, 40 * s],
        [593, 132, 36 * s],
      ],
      2.1,
      27,
    );
    d.tube(
      "black",
      [
        [530, 88, 98 * s],
        [547, 101, 75 * s],
        [555, 108, 67 * s],
        [570, 118, 39 * s],
        [583, 131, 35 * s],
        [584, 151, 41 * s],
      ],
      2.4,
      24,
    );
  }
}
function rackAndTail(d) {
  const rackProfile = [
    [55, 145],
    [68, 145],
    [119, 149],
    [142, 145],
    [153, 148],
    [164, 153],
    [152, 158],
    [130, 155],
    [105, 160],
    [65, 153],
  ];
  for (const s of sides) {
    d.skin("rack", rackProfile, s, () => 41, { thickness: 9 });
    d.tube(
      "rack",
      [
        [59, 147, 39 * s],
        [81, 150, 44 * s],
        [119, 154, 51 * s],
        [145, 149, 54 * s],
        [178, 163, 59 * s],
        [200, 178, 53 * s],
      ],
      2.8,
      22,
    );
    const flare = [
      [70, 172],
      [94, 177],
      [108, 185],
      [102, 199],
      [79, 204],
      [69, 199],
      [65, 181],
    ];
    d.skin("black", flare, s, () => 24, { thickness: 8 });
  }
  for (const x of [65, 74, 90, 111])
    d.rod(
      "rack",
      [x, 148 + (x - 62) * 0.1, -41],
      [x, 148 + (x - 62) * 0.1, 41],
      2.4,
      2.4,
      9,
    );
  const light = [
    [66, 170, -27],
    [66, 170, 27],
    [71, 183, 22],
    [75, 190, 11],
    [75, 190, -11],
    [71, 183, -22],
  ];
  fillFace(d, "lampGlass", light, [69, 177, 0]);
  for (let i = -3; i <= 3; i++)
    d.oval("tailLens", [68.2, 176, i * 6], [1.3, 1.5, 1.5]);
  d.loft(
    "poly",
    [
      [29, 255, 275, 9],
      [44, 231, 250, 13],
      [52, 212, 232, 20],
      [76, 193, 213, 23],
      [95, 184, 205, 19],
    ],
    0.57,
  );
  for (const s of sides) {
    d.rod("black", [74, 204, 17 * s], [70, 206, 37 * s], 2.1);
    d.oval("black", [68, 206, 40 * s], [6.7, 3.5, 8.5]);
    d.oval("lampGlass", [65, 206, 40 * s], [4.9, 2.6, 7]);
  }
  const plate = [
    [44, 241, -23],
    [44, 241, 23],
    [27, 278, 23],
    [27, 278, -23],
  ];
  fillFace(d, "clamp", plate, [35.5, 259.5, 0]);
  d.rod("tailLens", [49, 227, -13], [49, 227, 13], 2.2);
}
function travelEquipment(b, d) {
  function sideCase(s) {
    const name = s > 0 ? "right-case" : "left-case";
    const side = [
      [68, 129],
      [77, 119],
      [90, 117],
      [228, 138],
      [245, 146],
      [252, 155],
      [232, 260],
      [226, 270],
      [215, 274],
      [71, 250],
      [61, 241],
    ];
    const skinZ = (x, y) => 131 - 2 * Math.max(0, (y - 230) / 35);
    // Outboard bead plus inboard wall close the two asymmetric mounts.
    d.skin(name, side, s, skinZ, { thickness: 57, n: 2 });
    d.skin(name, side, s, () => 74, { n: 1 });
    const lid = [
      [68, 132],
      [74, 120],
      [87, 117],
      [231, 137],
      [251, 147],
      [252, 155],
      [244, 166],
      [69, 139],
    ];
    d.skin("caseTrim", lid, s, () => 132, { thickness: 59, owner: name });
    for (const patch of [
      [
        [71, 122],
        [87, 119],
        [94, 125],
        [91, 139],
        [69, 136],
      ],
      [
        [231, 141],
        [246, 145],
        [250, 152],
        [247, 161],
        [229, 159],
      ],
      [
        [62, 231],
        [72, 224],
        [86, 237],
        [93, 250],
        [86, 254],
        [69, 250],
        [61, 243],
      ],
      [
        [216, 248],
        [233, 244],
        [232, 259],
        [225, 270],
        [215, 274],
        [207, 268],
      ],
    ])
      d.skin("caseTrim", patch, s, () => 133, { thickness: 8, owner: name });
    for (const [x, y] of [
      [78, 133],
      [88, 242],
      [224, 258],
      [239, 153],
      [104, 143],
      [201, 158],
    ])
      d.bolt(x, y, 134 * s, s, 1.6);
    for (const [x, y, dy] of [
      [69, 137, 8],
      [247, 156, 8],
      [64, 228, 12],
      [230, 251, 12],
    ]) {
      const ring = [
        [x, y],
        [x + 4, y - 3],
        [x + 6, y + dy],
        [x + 2, y + dy + 2],
        [x - 2, y + dy],
      ];
      d.skin("caseTrim", ring, s, () => 132, { thickness: 58, owner: name });
    }
    d.rod("clamp", [76, 151, 87 * s], [74, 165, 87 * s], 2.3, 2.1);
    for (const x of [99, 211])
      d.tube(
        "caseTrim",
        [
          [x - 5, 126 + (x - 99) * 0.14, 124 * s],
          [x - 4, 122 + (x - 99) * 0.14, 118 * s],
          [x + 12, 125 + (x - 99) * 0.14, 118 * s],
          [x + 13, 129 + (x - 99) * 0.14, 124 * s],
        ],
        1.4,
        12,
      );
    words(d, "caseWord", s, 125, 174, 50, 7, () => 131.1, 0.15, name);
    d.tube(
      "rail",
      [
        [214, 247, 65 * s],
        [168, 249, 68 * s],
        [90, 235, 68 * s],
        [86, 180, 68 * s],
        [121, 166, 67 * s],
        [203, 181, 67 * s],
        [220, 204, 66 * s],
        [214, 247, 65 * s],
      ],
      2.6,
      30,
    );
  }
  for (const s of sides)
    b.mechanic(s > 0 ? "case-right" : "case-left", () => sideCase(s));
  b.mechanic("top-case", () => {
    const outline = [
      [28, 54],
      [32, 44],
      [43, 39],
      [129, 47],
      [148, 51],
      [156, 62],
      [150, 130],
      [141, 142],
      [125, 145],
      [29, 137],
      [19, 127],
    ];
    for (const s of sides) {
      d.skin("top-case", outline, s, () => 66, { thickness: 66, n: 2 });
      d.skin(
        "caseTrim",
        [
          [27, 59],
          [30, 46],
          [43, 39],
          [132, 47],
          [151, 52],
          [157, 63],
          [153, 70],
          [133, 62],
          [46, 54],
          [33, 62],
        ],
        s,
        () => 67,
        { thickness: 66, owner: "top-case" },
      );
      for (const patch of [
        [
          [29, 55],
          [33, 44],
          [46, 40],
          [51, 44],
          [48, 54],
          [38, 62],
        ],
        [
          [137, 49],
          [150, 52],
          [156, 59],
          [153, 72],
          [140, 66],
        ],
        [
          [20, 121],
          [27, 116],
          [40, 129],
          [42, 138],
          [30, 139],
          [19, 132],
        ],
        [
          [141, 126],
          [153, 122],
          [149, 136],
          [141, 143],
          [129, 144],
        ],
      ])
        d.skin("caseTrim", patch, s, () => 68, {
          thickness: 5,
          owner: "top-case",
        });
      for (const [x, y] of [
        [30, 50],
        [151, 62],
        [22, 124],
        [147, 129],
      ])
        d.skin(
          "caseTrim",
          [
            [x, y],
            [x + 3, y - 2],
            [x + 4, y + 6],
            [x + 1, y + 7],
          ],
          s,
          () => 67,
          { thickness: 67, owner: "top-case" },
        );
      d.rod("clamp", [27, 65, 27 * s], [26, 75, 27 * s], 1.9, 1.8);
      d.bolt(42, 56, 70 * s, s, 1.5);
      d.bolt(142, 62, 70 * s, s, 1.5);
      d.rod("rail", [73, 147, 36 * s], [78, 131, 35 * s], 2.8);
      // The accessory heating switch and wire are fitted to the left grip only.
      if (s < 0) {
        d.oval("black", [523, 88, -121], [3.6, 2.3, 4.4]);
        d.tube(
          "black",
          [
            [523, 91, -119],
            [535, 99, -112],
            [547, 112, -76],
          ],
          0.85,
          12,
        );
      }
    }
  });
}
export function buildVStrom800DEModel(m = {}) {
  const travel = String(m.id || "").includes("travel"),
    b = studioBuilder(),
    d = rallyTools(b, P, px);
  surfaces(b, travel);
  b.material("suzukiWord", 0x141418, 0.12, 0.43);
  b.material("stromWord", 0xe6e3d2, 0.15, 0.4);
  b.material("engineWord", 0xc5c4bf, 0.38, 0.42);
  if (travel) b.material("caseWord", 0x373d3b, 0.19, 0.49);
  cycleParts(b, d);
  tankAndPanels(b, d);
  exteriorDetails(b, d);
  internalVolumes(b, d);
  lightsAndCockpit(d, travel);
  rackAndTail(d);
  if (travel) travelEquipment(b, d);
  // The seat height is measured at the dished centreline. Its outer
  // bolsters stay at the height seen in the side photograph.
  for (const mesh of b.root.children) {
    if (mesh.material !== b.mats.seat) continue;
    const p = mesh.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const rx = (p.getX(i) - P([310, 193, 0]).x) / 0.154,
        rz = p.getZ(i) / 0.108;
      p.setY(i, p.getY(i) - 0.034 * Math.exp(-rx * rx - rz * rz));
    }
    mesh.geometry.computeVertexNormals();
  }
  b.root.name =
    "Suzuki V-STROM 800DE" + (travel ? " Travel" : "") + " 2026 · Colombia";
  b.root.userData.referenceURL = source;
  b.finish();
  return {
    root: b.root,
    parts: b.parts,
    dispose: b.dispose,
    mechanicalSources: {
      engine: {
        label: "Suzuki Colombia · Motor 776 cm³ y refrigeración",
        url: travel
          ? "https://www.suzuki.com.co/motocicletas/v-strom/v-strom-800-de-travel"
          : "https://www.suzuki.com.co/motocicletas/aventura/v-strom-800-de",
      },
      radiator: { label: "Suzuki Global · Vistas de fábrica", url: source },
    },
    description:
      "Reconstrucción exterior de la V-STROM 800DE " +
      (travel ? "Travel " : "") +
      "2026 de Suzuki Colombia, calibrada con la batalla de 1.570 mm y vistas de fábrica. " +
      (travel
        ? "Incluye tres cajuelas, sus soportes, cúpula alta y mando de los puños calefactables. "
        : "") +
      "Las medidas internas y la tornillería son aproximadas.",
  };
}
