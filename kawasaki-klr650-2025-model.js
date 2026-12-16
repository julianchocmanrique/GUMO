import { componentTools } from "./mechanical-tags.js";
import { studioBuilder } from "./r6-studio-model.js";
import { makeKoveWheel, tau } from "./kove-450-rally-geometry.js";
import { studioProfile, studioSideLettering } from "./studio-profile-tools.js";

// Factory right/left profiles, Kawasaki Motors Canada, in Metallic Matte Old
// School Green. Covered version is the standard model with the tall screen.
const elevation = {
  rear: [208, 395],
  front: [649, 389],
  ground: 485,
  wheelbase: 1.53924,
};
const green = 0x29443b,
  sides = [-1, 1];
const fairing = [
  [368, 251],
  [402, 225],
  [425, 185],
  [447, 171],
  [483, 169],
  [505, 186],
  [534, 157],
  [564, 125],
  [586, 138],
  [603, 170],
  [620, 182],
  [613, 208],
  [597, 229],
  [576, 241],
  [553, 253],
  [529, 282],
  [508, 317],
  [479, 326],
  [461, 302],
  [447, 276],
  [398, 270],
];
const width = (x, y) =>
  60 +
  22 * Math.exp(-((x - 499) ** 2 + (y - 218) ** 2) / 17600) -
  Math.max(0, y - 250) * 0.27;
const rearWidth = (x, y) =>
  51 + 20 * Math.exp(-((x - 300) ** 2 + (y - 275) ** 2) / 7900);

function materials(b) {
  for (const [id, label, color] of [
    ["tank", "Depósito", green],
    ["left-panel", "Pasta izquierda", green],
    ["right-panel", "Pasta derecha", green],
    ["nose", "Máscara de la óptica", green],
    ["fender", "Guardabarros delantero", green],
    ["tail", "Cubre subchasis y colín", 0x303336],
    ["seat", "Asiento", 0x26292b],
    ["front-rim", "Rin delantero", 0x282c30],
    ["rear-rim", "Rin trasero", 0x282c30],
    ["belly", "Protección inferior", 0x292e32],
    ["muffler", "Protector del silenciador", 0x363b3d],
  ])
    b.paint(id, label, color, {
      metalness: id.includes("rim") ? 0.47 : 0.16,
      roughness: id === "seat" ? 0.86 : 0.45,
      clearcoat: id === "seat" ? 0 : 0.18,
    });
  for (const [id, c, m, r] of [
    ["black", 0x1e2225, 0.1, 0.62],
    ["case", 0x414548, 0.56, 0.49],
    ["cover", 0x36393a, 0.46, 0.45],
    ["frame", 0x2a2e31, 0.46, 0.48],
    ["rubber", 0x25282a, 0.04, 0.82],
    ["rallyRubber", 0x292a2b, 0.01, 0.86],
    ["rallyTread", 0x252829, 0.01, 0.8],
    ["rallyCast", 0x3b4146, 0.54, 0.44],
    ["rallyMetal", 0x959b9e, 0.72, 0.33],
    ["rallyAxle", 0x7a8388, 0.72, 0.34],
    ["rallySpoke", 0xa5aaad, 0.69, 0.38],
    ["rallyDisc", 0xa2a9aa, 0.7, 0.39],
    ["rallySprocket", 0x6e7477, 0.6, 0.45],
    ["alloy", 0x9b9f9e, 0.65, 0.42],
    ["rust", 0x877460, 0.69, 0.42],
    ["silver", 0xb2bbbf, 0.8, 0.28],
    ["spring", 0x9f9e9a, 0.47, 0.45],
    ["lens", 0xb2c9d6, 0.59, 0.24],
    ["led", 0xdeeaf0, 0.2, 0.26],
    ["mirror", 0x8798a0, 0.78, 0.29],
    ["red", 0xab2528, 0.13, 0.41],
    ["amber", 0xc96926, 0.17, 0.33],
  ])
    b.material(id, c, m, r);
  b.material("screen", 0xc3dce6, 0.08, 0.18, {
    transparent: true,
    opacity: 0.33,
    depthWrite: false,
  });
  b.grain(b.mats.seat, 7, 4, 0.00017);
}

function body(b, d) {
  d.loft(
    "tank",
    [
      [341, 226, 247, 42],
      [383, 218, 264, 60],
      [425, 188, 276, 80],
      [451, 172, 278, 88],
      [483, 168, 278, 86],
      [510, 188, 274, 72],
      [543, 196, 248, 35],
      [559, 197, 224, 25],
    ],
    0.58,
  );
  d.loft(
    "seat",
    [
      [210, 200, 212, 37],
      [254, 203, 222, 57],
      [292, 214, 245, 61],
      [325, 222, 254, 59],
      [353, 221, 259, 53],
      [379, 210, 250, 47],
      [409, 195, 238, 37],
    ],
    0.47,
  );
  d.loft(
    "tail",
    [
      [112, 201, 218, 27],
      [155, 203, 227, 50],
      [194, 210, 239, 52],
      [224, 218, 249, 54],
      [267, 235, 269, 58],
      [303, 246, 267, 55],
    ],
    0.5,
  );
  d.loft(
    "fender",
    [
      [585, 228, 241, 30],
      [616, 225, 240, 35],
      [643, 225, 243, 34],
      [674, 226, 249, 26],
      [706, 244, 258, 17],
      [721, 266, 269, 6],
    ],
    0.52,
  );
  d.loft(
    "belly",
    [
      [361, 389, 408, 31],
      [400, 382, 420, 58],
      [461, 367, 416, 70],
      [491, 350, 407, 58],
      [513, 346, 373, 38],
    ],
    0.49,
  );
  for (const s of sides) {
    const key = s > 0 ? "right-panel" : "left-panel";
    d.skin(key, fairing, s, width, {
      n: 8,
      thickness: 9,
      holes: [
        [
          [501, 267],
          [516, 267],
          [524, 282],
          [510, 306],
          [500, 300],
        ],
      ],
    });
    d.skin(
      "frame",
      [
        [415, 235],
        [459, 224],
        [499, 207],
        [551, 203],
        [562, 215],
        [522, 237],
        [472, 251],
        [440, 263],
      ],
      s,
      width,
      { offset: 0.7, thickness: 2, n: 6, owner: key },
    );
    d.skin(
      "black",
      [
        [461, 264],
        [496, 263],
        [513, 281],
        [521, 311],
        [505, 352],
        [484, 369],
        [464, 340],
      ],
      s,
      (x, y) => 32 + 15 * Math.exp(-((x - 491) ** 2 + (y - 301) ** 2) / 3400),
      { thickness: 9, n: 6 },
    );
    d.skin(
      "black",
      [
        [501, 265],
        [519, 265],
        [520, 285],
        [508, 305],
        [501, 296],
      ],
      s,
      width,
      { offset: -6, thickness: 5, n: 4, owner: key },
    );
    d.skin(
      "tail",
      [
        [220, 230],
        [271, 243],
        [330, 249],
        [379, 258],
        [373, 288],
        [349, 321],
        [326, 309],
        [301, 279],
        [246, 271],
      ],
      s,
      rearWidth,
      { thickness: 9, n: 7 },
    );
    d.skin(
      "black",
      [
        [256, 260],
        [334, 269],
        [375, 269],
        [357, 288],
        [335, 299],
        [311, 279],
      ],
      s,
      rearWidth,
      { offset: 1.5, n: 4, owner: "tail" },
    );
    studioSideLettering(b, d, {
      id: "klr",
      text: "KLR",
      side: s,
      owner: key,
      x: 565,
      y: 222,
      width: 57,
      height: 24,
      slant: 9,
      shell: width,
      color: "#dfe1dc",
      lift: 1.2,
    });
    studioSideLettering(b, d, {
      id: "klr650",
      text: "650",
      side: s,
      owner: key,
      x: 564,
      y: 246,
      width: 40,
      height: 15,
      slant: 5,
      shell: width,
      color: "#bf5d36",
      lift: 1.5,
    });
    studioSideLettering(b, d, {
      id: "kawa-seat",
      text: "Kawasaki",
      side: s,
      owner: "tail",
      x: 250,
      y: 218,
      width: 61,
      height: 11,
      slant: 11,
      shell: (x) => 51 + (x - 218) * 0.17,
      color: "#e8e9e6",
      lift: 1.6,
    });
    for (const [x, y] of [
      [472, 239],
      [504, 254],
      [553, 252],
      [492, 295],
    ])
      d.disc("rallyAxle", x, y, s * (width(x, y) + 0.7), 1.9, 1.6, 10);
    d.tube(
      "frame",
      [
        [117, 198, s * 34],
        [150, 198, s * 48],
        [188, 199, s * 55],
        [224, 205, s * 54],
        [253, 213, s * 43],
      ],
      3.7,
      24,
    );
    d.rod("silver", [117, 196, s * 31], [211, 199, s * 47], 3.6, 3.1, 13);
    d.oval("red", [135, 223, s * 23], [8, 4, 19], [0, 0, 0.2]);
    d.rod("black", [136, 232, s * 22], [138, 232, s * 54], 3.1, 3.0, 12);
    d.oval("lens", [138, 232, s * 57], [7, 4, 11]);
    d.skin(
      "belly",
      [
        [368, 386],
        [407, 381],
        [447, 378],
        [493, 351],
        [493, 377],
        [462, 406],
        [422, 414],
        [384, 412],
      ],
      s,
      () => 61,
      { thickness: 7, n: 5 },
    );
  }
  for (const x of [126, 154, 181, 208])
    d.rod("case", [x, 198, 48], [x, 198, -48], 3, 3, 15);
  d.loft(
    "black",
    [
      [91, 312, 320, 22],
      [104, 274, 312, 38],
      [114, 246, 279, 38],
      [135, 232, 248, 39],
      [164, 225, 239, 27],
    ],
    0.53,
  );
  d.oval("red", [99, 287, 0], [3.8, 6, 22], [0, 0, 0.15]);
}

function mechanics(b, drawing) {
  let d = drawing;
  for (const f of [false, true]) {
    const rad = f ? 0.3477 : 0.3199;
    const w = makeKoveWheel(
      b,
      f,
      rad,
      f ? 0.09 : 0.13,
      f ? 0.2667 : 0.2159,
      false,
      { frontDisc: 0.15, rearDisc: 0.12 },
    );
    w.position.copy(d.point(f ? elevation.front : elevation.rear));
    w.position.y = rad;
    w.name = f ? "Rueda de radios 21 pulgadas" : "Rueda de radios 17 pulgadas";
    b.root.add(w);
  }
  d = componentTools(b, drawing, "engine");
  d.loft(
    "case",
    [
      [350, 368, 395, 32],
      [375, 340, 406, 50],
      [410, 329, 414, 61],
      [444, 338, 410, 55],
      [476, 343, 399, 51],
      [495, 350, 374, 33],
    ],
    0.52,
  );
  const head = componentTools(b, drawing, "engine-head");
  head.loft(
    "cover",
    [
      [392, 314, 357, 31],
      [408, 296, 357, 51],
      [441, 286, 350, 54],
      [464, 298, 347, 45],
      [484, 320, 344, 25],
    ],
    0.53,
  );
  head.loft(
    "case",
    [
      [385, 329, 340, 28],
      [398, 314, 335, 37],
      [448, 315, 334, 51],
      [467, 322, 338, 37],
    ],
    0.48,
  );
  const cover = componentTools(b, drawing, "engine-cover");
  const frame = componentTools(b, drawing, "frame");
  const swing = componentTools(b, drawing, "swingarm");
  const footpegs = componentTools(b, drawing, "footpegs");
  for (const s of sides) {
    cover.oval("cover", [409, 371, s * 57], [29, 29, 8], [0, 0, -0.11]);
    cover.oval("case", [410, 369, s * 62], [23, 22, 7], [0, 0, -0.11]);
    cover.oval("cover", [450, 379, s * 53], [15, 18, 8], [0, 0, 0.12]);
    for (let i = 0; i < 7; i++) {
      const a = (i * tau) / 7;
      cover.disc(
        "rallyMetal",
        410 + 28 * Math.cos(a),
        372 + 27 * Math.sin(a),
        s * 62,
        2.2,
        2,
        11,
      );
    }
    frame.tube(
      "frame",
      [
        [357, 357, s * 34],
        [371, 393, s * 33],
        [415, 417, s * 37],
        [464, 409, s * 40],
        [494, 373, s * 40],
        [498, 323, s * 36],
        [493, 275, s * 37],
        [514, 221, s * 38],
        [538, 187, s * 34],
      ],
      6.4,
      38,
    );
    frame.tube(
      "frame",
      [
        [182, 228, s * 42],
        [254, 259, s * 46],
        [307, 316, s * 45],
        [351, 356, s * 47],
      ],
      5.1,
      28,
    );
    frame.rod("frame", [351, 356, s * 45], [415, 244, s * 51], 5.7, 5.7, 16);
    swing.skin(
      "rallyCast",
      [
        [195, 388],
        [211, 374],
        [250, 366],
        [314, 344],
        [351, 344],
        [365, 359],
        [345, 376],
        [306, 378],
        [228, 400],
        [199, 406],
      ],
      s,
      (x) => 54 + (356 - x) * 0.12,
      { thickness: 10, n: 6 },
    );
    swing.disc("rallyAxle", 208, 395, s * 75, 7.1, 5, 19);
    swing.disc("rallyAxle", 342, 355, s * 64, 8.6, 5, 18);
    footpegs.rod("alloy", [352, 368, s * 46], [343, 381, s * 68], 4, 3.8, 12);
    footpegs.rod("black", [342, 381, s * 62], [342, 381, s * 90], 4.1, 3.9, 13);
    d.tube(
      "rubber",
      [
        [395, 310, s * 18],
        [416, 315, s * 48],
        [451, 314, s * 62],
        [471, 332, s * 53],
      ],
      2.7,
      21,
    );
  }
  d = componentTools(b, drawing, "rear-suspension");
  d.rod("silver", [335, 267, 0], [321, 351, 0], 4.7, 4, 20);
  d.tube(
    "spring",
    Array.from({ length: 79 }, (_, i) => {
      const t = i / 78,
        a = t * 7 * tau;
      return [
        335 - 14 * t + 8.4 * Math.cos(a),
        271 + 73 * t,
        8.4 * Math.sin(a),
      ];
    }),
    1.8,
    89,
  );
  d = componentTools(b, drawing, "exhaust");
  d.tube(
    "rust",
    [
      [466, 302, 24],
      [492, 302, 27],
      [510, 332, 35],
      [497, 362, 48],
      [497, 318, 55],
      [451, 300, 61],
      [398, 293, 58],
      [344, 289, 49],
      [305, 281, 51],
    ],
    4.5,
    31,
  );
  d.rod("case", [166, 264, 51], [312, 292, 51], 11.3, 13, 20);
  d.skin(
    "muffler",
    [
      [163, 253],
      [170, 244],
      [237, 251],
      [294, 273],
      [318, 283],
      [312, 301],
      [284, 301],
      [247, 285],
      [178, 280],
    ],
    1,
    (x) => 51 + 11 * Math.sin(((x - 163) / 155) * Math.PI),
    { thickness: 8, n: 6 },
  );
  d.rod("black", [160, 264, 51], [170, 264, 50], 11, 10.7, 17);
  d.rod("rust", [157, 264, 51], [160, 264, 51], 5.1, 5, 20);
  for (const [x, y] of [
    [211, 257],
    [280, 281],
    [307, 288],
  ])
    d.disc("alloy", x, y, 65, 2.3, 1.6, 10);
  d = componentTools(b, drawing, "front-suspension");
  for (const s of [-1, 1]) {
    const fork = (t) => [649 + (560 - 649) * t, 389 + (149 - 389) * t, s * 47];
    d.rod("frame", fork(0.012), fork(0.42), 9.3, 9.2, 21);
    d.rod("silver", fork(0.3), fork(0.99), 6.1, 6.1, 24);
    d.rod("rubber", fork(0.38), fork(0.71), 8.8, 8.6, 21);
    for (let i = 0; i < 11; i++)
      d.rod(
        "rubber",
        fork(0.4 + i * 0.026),
        fork(0.41 + i * 0.026),
        11,
        10.4,
        14,
      );
    const [x, y, z] = fork(0.25);
    d.oval("amber", [x - 4, y, z + s * 9], [4.6, 14, 2], [0, 0, 0.3]);
  }
  d = componentTools(b, drawing, "front-caliper");
  d.oval("frame", [612, 361, -48], [9.4, 14.7, 6.8], [0, 0, -0.32]);
  for (const [x, y] of [[612, 354], [607, 368]]) {
    d.disc("case", x, y, -54, 4.4, 2.1, 20);
    d.disc("alloy", x, y, -55, 2.2, 1.4, 8);
  }
}

function radiator(b, d) {
  b.mechanic("radiator", () => {
    const core = (u, v, offset = 0) => [535 - v * 31 - u * 13 + offset, 235 + v * 92, -51 + u * 73];
    d.grid("black", 13, 18, (u, v) => core(u, v));
    d.grid("frame", 13, 18, (u, v) => core(u, v, -7));
    for (let i = 1; i < 25; i++)
      d.rod("rallyMetal", core(0.08, i / 25, 1), core(0.92, i / 25, 1), 0.51, 0.51, 7);
    for (const u of [0, 1]) d.rod("case", core(u, 0), core(u, 1), 4.6, 4.3, 16);
    for (const v of [0, 1]) d.rod("frame", core(0, v), core(1, v), 3.9, 3.9, 13);
    d.rod("black", [514, 282, -15], [503, 282, -15], 19, 19, 29);
    d.tube("black", [core(0.21, 1), [474, 348, -31], [451, 341, -26], [437, 325, -29]], 4.3, 21);
  });
}

function cockpit(b, d) {
  const shape = (u, v, offset = 0) => {
    const rows = [
      [29, 109, 554],
      [54, 123, 571],
      [69, 145, 588],
      [75, 177, 610],
      [61, 199, 623],
      [42, 225, 608],
    ];
    const at = v * (rows.length - 1);
    const row = Math.min(rows.length - 2, Math.floor(at)),
      f = at - row;
    const [w, y, x] = rows[row].map((a, i) => a + (rows[row + 1][i] - a) * f);
    return [x + (1 - u * u) * 10 + offset, y + (u * u - 1) * 5, w * u];
  };
  d.grid("nose", 29, 33, (u, v) => shape(2 * u - 1, v));
  d.grid("black", 24, 27, (u, v) => shape(2 * u - 1, v, -17));
  for (const s of sides) d.grid("nose", 4, 24, (u, v) => shape(s, v, -u * 17));
  d.grid(
    "lens",
    20,
    12,
    (u, v) =>
      shape(
        (2 * u - 1) * (0.83 - v * 0.16),
        0.56 + 0.19 * v + 0.025 * Math.abs(2 * u - 1),
        1.7 + 1.1 * Math.sin(v * Math.PI),
      ),
    "nose",
  );
  for (const s of sides) {
    d.grid(
      "led",
      8,
      7,
      (u, v) => shape(s * (0.11 + u * 0.57), 0.6 + 0.05 * v - u * 0.01, 2.9),
      "nose",
    );
    d.tube(
      "black",
      [
        [546, 146, 0],
        [522, 146, s * 62],
        [498, 140, s * 114],
        [480, 145, s * 124],
      ],
      4.1,
      24,
    );
    d.rod("rubber", [491, 144, s * 106], [475, 143, s * 130], 6.2, 5.4, 18);
    d.tube(
      "frame",
      [
        [487, 145, s * 106],
        [481, 116, s * 112],
        [487, 91, s * 123],
      ],
      2.1,
      21,
    );
    d.oval("black", [487, 90, s * 124], [5.9, 12, 21], [0, s * 0.46, -0.31]);
    d.oval("mirror", [483, 91, s * 125], [2.8, 9.1, 16], [0, s * 0.46, -0.31]);
    d.tube(
      "black",
      [
        [495, 136, s * 124],
        [503, 130, s * 113],
        [513, 129, s * 89],
      ],
      2.75,
      22,
    );
    d.skin(
      "black",
      [
        [474, 132],
        [492, 127],
        [512, 128],
        [523, 141],
        [511, 151],
        [487, 148],
      ],
      s,
      (x) => 128 - (x - 475) * 0.36,
      { thickness: 3, n: 4 },
    );
    d.rod("black", [598, 202, s * 60], [598, 202, s * 84], 2.6);
    d.oval("lens", [599, 202, s * 88], [7.8, 4.2, 9.5]);
  }
  d.grid(
    "screen",
    24,
    22,
    (u, v) => {
      const s = 2 * u - 1,
        w = 36 + v * 21;
      return [552 + v * 59 + (1 - s * s) * 14, 75 + v * 106 + s * s * 8, s * w];
    },
    "nose",
  );
  d.loft(
    "black",
    [
      [515, 138, 162, 24],
      [535, 132, 158, 31],
      [551, 139, 169, 24],
    ],
    0.48,
  );
  d.grid("mirror", 5, 5, (u, v) => [
    522 + v * 22,
    136 + v * 6,
    (2 * u - 1) * 24,
  ]);
}

export function buildKlr6502025Model() {
  const b = studioBuilder(),
    d = studioProfile(b, elevation);
  materials(b);
  body(b, d);
  mechanics(b, d);
  radiator(b, d);
  cockpit(b, d);
  b.finish();
  b.root.name = "Kawasaki KLR650 2025 · Metallic Matte Old School Green";
  return {
    root: b.root,
    parts: b.parts,
    dispose: b.dispose,
    studioLighting: "neutral",
    description:
      "Kawasaki KLR650 2025 estándar en Metallic Matte Old School Green. Depósito, máscara, parabrisas y parrilla contrastados con las fotos del modelo canadiense. Tren de radios 21/17 y ejes a 1.539 mm según la ficha de Estados Unidos. Las formas ocultas se estiman.",
  };
}
