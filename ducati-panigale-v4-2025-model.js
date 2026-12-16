import { componentTools } from "./mechanical-tags.js";
import { studioBuilder } from "./r6-studio-model.js";
import { makeR6Wheel } from "./r6-studio-wheels.js";
import { tau } from "./kove-450-rally-geometry.js";
import { studioProfile, studioSideLettering } from "./studio-profile-tools.js";

// MY25 Ducati Red. Shared body silhouette is taken from the Ducati Media
// House profile and checked against the photographed V4 S at Vallelunga.
const elevation = {
  rear: [103, 235],
  front: [398, 242],
  ground: 300,
  wheelbase: 1.485,
};
const red = 0xd5241f,
  sides = [-1, 1];
const tank = [
  [206, 136, 156, 26],
  [221, 119, 151, 43],
  [243, 108, 152, 53],
  [267, 106, 145, 56],
  [284, 109, 139, 49],
  [311, 120, 133, 42],
  [325, 127, 132, 22],
];
const tail = [
  [97, 96, 102, 12],
  [122, 97, 111, 26],
  [144, 102, 126, 36],
  [163, 124, 143, 37],
  [187, 142, 159, 39],
  [218, 150, 174, 43],
  [244, 151, 168, 43],
];
const fairing = [
  [211, 152],
  [234, 148],
  [260, 151],
  [280, 149],
  [301, 140],
  [328, 132],
  [349, 132],
  [373, 133],
  [393, 139],
  [417, 155],
  [408, 168],
  [390, 177],
  [374, 183],
  [354, 191],
  [340, 219],
  [328, 259],
  [328, 274],
  [304, 274],
  [285, 263],
  [267, 238],
  [253, 207],
  [255, 186],
  [237, 174],
  [222, 165],
];
const panelWidth = (x, y) =>
  46 +
  20 * Math.exp(-((x - 333) ** 2 + (y - 165) ** 2) / 4200) -
  Math.max(0, y - 202) * 0.22;
const nearWheel = (front) => (front ? elevation.front : elevation.rear);

function declare(b, s) {
  for (const [id, label, color] of [
    ["tank", "Depósito", red],
    ["left-panel", "Carenado izquierdo", red],
    ["right-panel", "Carenado derecho", red],
    ["nose", "Frontal y alas", red],
    ["tail", "Colín", red],
    ["fender", "Guardabarros delantero", 0x292b31],
    ["belly", "Quilla", red],
    ["seat", "Asiento", 0x25262a],
    ["front-rim", "Rin delantero", 0x272b2d],
    ["rear-rim", "Rin trasero", 0x272b2d],
    ["muffler", "Protector inferior del escape", 0x7b8082],
  ])
    b.paint(id, label, color, {
      metalness: id.includes("rim") ? 0.57 : 0.22,
      roughness: id === "seat" ? 0.78 : 0.28,
      clearcoat: id === "seat" ? 0 : 0.56,
    });
  for (const [id, c, m, r] of [
    ["black", 0x1d2022, 0.14, 0.58],
    ["frame", 0x292d31, 0.43, 0.47],
    ["matte", 0x343537, 0.13, 0.69],
    ["intake", 0x101315, 0.08, 0.59],
    ["fin", 0x4c5153, 0.51, 0.54],
    ["cast", 0x62615d, 0.63, 0.42],
    ["case", 0x696459, 0.62, 0.45],
    ["case-light", 0xb1a484, 0.67, 0.39],
    ["silver", 0xa1a7a9, 0.76, 0.32],
    ["chrome", 0xc1c5c6, 0.88, 0.22],
    ["tube", 0x81786e, 0.68, 0.42],
    ["fork", s ? 0xc18e44 : 0xabb1b2, 0.75, 0.29],
    ["stem", s ? 0xc6a32f : 0xb3b9bb, 0.75, 0.29],
    ["spring", s ? 0xc3a532 : 0x343535, 0.46, 0.5],
    ["lens", 0x879aa9, 0.53, 0.31],
    ["led", 0xe1e7ea, 0.17, 0.28],
    ["reflector", 0xbb732e, 0.23, 0.39],
    ["tail-led", 0xa32222, 0.31, 0.39],
    ["mirror", 0x8798a0, 0.76, 0.3],
    ["shadow-red", 0x681818, 0.29, 0.39],
  ])
    b.material(id, c, m, r);
  b.material("glass", 0xaac4d6, 0.08, 0.2, {
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
  });
  b.grain(b.mats.seat, 7, 4, 0.00017);
}

function runningGear(b, drawing, s) {
  let d = drawing;
  const frame = componentTools(b, drawing, "frame");
  const headers = componentTools(b, drawing, "exhaust");
  const suspension = componentTools(b, drawing, "front-suspension");
  for (const front of [false, true]) {
    const width = front ? 0.12 : 0.2,
      radius = 0.2159 + width * (front ? 0.7 : 0.6);
    const id = front ? "front-rim" : "rear-rim";
    const wheel = makeR6Wheel({
      front,
      radius,
      width,
      spokes: 5,
      spokeWidth: s ? 0.85 : 1,
      spokeLayout: s ? "tangential" : "split",
      paint: b.mats[id],
      frontRotor: 0.165,
      rearRotor: 0.1225,
    });
    wheel.position.copy(d.point(nearWheel(front)));
    wheel.position.y = radius;
    wheel.name = s
      ? "Rin forjado de cinco radios tangenciales"
      : "Rin fundido de cinco radios en Y";
    b.root.add(wheel);
  }
  d = componentTools(b, drawing, "engine");
  d.loft(
    "cast",
    [
      [203, 211, 242, 24],
      [224, 198, 255, 37],
      [249, 195, 255, 45],
      [281, 202, 254, 42],
      [308, 215, 251, 30],
    ],
    0.59,
  );
  d.loft(
    "case",
    [
      [234, 172, 221, 32],
      [246, 164, 227, 42],
      [261, 171, 222, 46],
      [282, 185, 217, 38],
      [301, 190, 209, 26],
    ],
    0.53,
  );
  for (const side of sides) {
    d.oval("case", [255, 220, side * 45], [18, 18, 8], [0, 0, 0.12]);
    d.oval("case-light", [254, 220, side * 51], [14, 15, 7], [0, 0, 0.12]);
    d.oval("case", [264, 225, side * 50], [12, 11, 3], [0, 0, 0.12]);
    for (let j = 0; j < 7; j++) {
      const a = (j * tau) / 7;
      d.disc(
        "silver",
        255 + 16 * Math.cos(a),
        220 + 16 * Math.sin(a),
        side * 53,
        1.3,
        1.4,
        10,
      );
    }
    componentTools(b, drawing, "swingarm").skin(
      "frame",
      [
        [90, 231],
        [117, 215],
        [150, 190],
        [181, 185],
        [204, 193],
        [216, 206],
        [198, 220],
        [164, 232],
        [113, 247],
        [90, 246],
      ],
      side,
      (x) => 38 + (207 - x) * 0.12,
      {
        holes: [
          [
            [117, 231],
            [148, 210],
            [178, 201],
            [191, 206],
            [182, 214],
            [148, 226],
          ],
        ],
        thickness: 7,
        n: 6,
      },
    );
    d.disc("silver", 103, 237, side * 55, 6.2, 5, 21);
    d.skin(
      "silver",
      [
        [181, 210],
        [203, 203],
        [222, 208],
        [214, 221],
        [201, 229],
        [185, 225],
      ],
      side,
      () => 47,
      { thickness: 4.5, n: 5 },
    );
    d.rod("silver", [204, 215, side * 47], [207, 224, side * 68], 2.7, 2.5, 14);
    frame.skin(
      "frame",
      [
        [196, 163],
        [220, 149],
        [280, 144],
        [318, 132],
        [349, 142],
        [321, 164],
        [285, 180],
        [255, 184],
        [231, 199],
        [217, 198],
      ],
      side,
      (x) => 32 + (x - 190) * 0.097,
      { thickness: 7, n: 6 },
    );
    d.tube(
      "black",
      [
        [229, 199, side * 38],
        [245, 201, side * 46],
        [271, 203, side * 50],
        [280, 215, side * 48],
      ],
      2.5,
      19,
    );
  }
  const damper = componentTools(b, drawing, "rear-suspension");
  damper.rod("chrome", [203, 164, 0], [173, 217, 0], 3.3, 3.6, 18);
  damper.tube(
    "spring",
    Array.from({ length: 81 }, (_, i) => {
      const t = i / 80,
        a = t * tau * 10;
      return [
        201 - 28 * t + 6.4 * Math.cos(a),
        167 + 47 * t,
        6.4 * Math.sin(a),
      ];
    }),
    1.45,
    87,
  );
  for (const side of sides) {
    headers.tube(
      "tube",
      [
        [310, 199, side * 26],
        [304, 227, side * 34],
        [277, 246, side * 42],
        [244, 254, side * 45],
        [216, 256, side * 48],
      ],
      3.9,
      25,
    );
    d.skin(
      "muffler",
      [
        [168, 252],
        [193, 240],
        [221, 240],
        [252, 250],
        [276, 274],
        [202, 275],
        [182, 267],
      ],
      side,
      (x) => 45 + 6 * Math.sin(((x - 168) * Math.PI) / 110),
      { thickness: 6, n: 5 },
    );
    headers.rod("black", [175, 256, side * 43], [205, 257, side * 47], 6.9, 6.1, 17);
    const fork = (t) => [
      398 + (343 - 398) * t,
      243 + (128 - 243) * t,
      side * 30,
    ];
    suspension.rod("cast", fork(0.01), fork(0.2), 7.4, 6.9, 18);
    suspension.rod("stem", fork(0.13), fork(0.73), 5.5, 5.6, 21);
    suspension.rod("fork", fork(0.66), fork(1.17), 7.2, 6.8, 23);
    suspension.oval("reflector", [385, 216, side * 38], [3, 6.8, 1.6], [0, 0, 0.22]);
  }
}

function engineHeads(b, d) {
  b.mechanic("engine-head", () => {
    const banks = [
      [[250, 207], [233, 186], [219, 166], [213, 152]],
      [[266, 208], [284, 195], [310, 188], [322, 176]],
    ];
    for (const [base, middle, head, cover] of banks) {
      const at = (station, z = 0) => [...station, z];
      d.rod("cast", at(base), at(middle), 14, 16, 21);
      for (const z of [-16, 16]) {
        d.rod("case", at(middle, z), at(head, z), 14.5, 13.8, 24);
        d.rod("case-light", at(head, z), at(cover, z), 11.8, 10.2, 24);
        d.rod("black", at(cover, z), [cover[0] + 4, cover[1] - 3, z], 10.3, 9.2, 21);
      }
      d.rod("case", [cover[0], cover[1], -26], [cover[0], cover[1], 26], 5.2, 5.4, 20);
      for (const z of [-26, -8, 8, 26])
        d.rod("silver", [cover[0], cover[1] - 5, z], [cover[0], cover[1] - 6.2, z], 1.5, 1.4, 9);
    }
  });
}

function heatExchangers(b, d) {
  for (const [id, x, y, w, h] of [["radiator", 336, 151, 41, 53], ["oil-cooler", 327, 204, 31, 25]]) {
    b.mechanic(id, () => {
      const p = (u, v, dx = 0) => [x - v * 16 - 9 * (2 * u - 1) ** 2 + dx, y + h * v, w * (2 * u - 1)];
      d.grid("black", 14, 12, (u, v) => p(u, v));
      d.grid("frame", 14, 12, (u, v) => p(u, v, -4));
      for (let i = 1; i < 19; i++)
        d.rod("silver", p(.04, i / 19, .65), p(.96, i / 19, .65), .32, .32, 7);
      for (const u of [0, 1]) d.rod("case", p(u, 0), p(u, 1), 2.3, 2.2, 13);
      for (const v of [0, 1]) d.rod("frame", p(0, v), p(1, v), 2.1, 2.1, 13);
    });
  }
}

function bodywork(b, d, s) {
  d.loft("tank", tank, 0.54);
  d.loft("tail", tail, 0.49);
  d.loft(
    "seat",
    [
      [151, 124, 134, 24],
      [173, 133, 147, 38],
      [195, 134, 151, 41],
      [220, 133, 151, 42],
      [236, 141, 152, 34],
    ],
    0.45,
  );
  d.loft(
    "fender",
    [
      [368, 194, 202, 18],
      [387, 181, 191, 31],
      [408, 179, 188, 32],
      [429, 185, 192, 22],
      [445, 194, 197, 10],
    ],
    0.52,
  );
  d.loft(
    "belly",
    [
      [232, 251, 261, 29],
      [255, 249, 273, 40],
      [279, 251, 275, 46],
      [311, 247, 276, 49],
      [328, 252, 273, 29],
    ],
    0.48,
  );
  for (const side of sides) {
    const owner = side === 1 ? "right-panel" : "left-panel";
    const opening = [
      [272, 176],
      [286, 160],
      [312, 156],
      [329, 155],
      [315, 168],
      [300, 173],
      [282, 184],
    ];
    const slot = [
      [303, 216],
      [309, 213],
      [308, 237],
      [305, 259],
      [300, 251],
    ];
    d.skin(owner, fairing, side, panelWidth, {
      holes: [opening, slot],
      thickness: 6.5,
      n: 8,
    });
    d.skin("intake", opening, side, panelWidth, {
      offset: -5,
      thickness: 3,
      n: 4,
      owner,
    });
    d.skin("intake", slot, side, panelWidth, {
      offset: -4,
      thickness: 3,
      n: 4,
      owner,
    });
    d.skin(
      "shadow-red",
      [
        [276, 189],
        [291, 175],
        [325, 162],
        [344, 150],
        [356, 151],
        [345, 159],
        [315, 176],
        [290, 188],
      ],
      side,
      panelWidth,
      { offset: 0.7, n: 6, owner },
    );
    studioSideLettering(b, d, {
      id: "ducati",
      text: "DUCATI",
      side,
      owner,
      x: 329,
      y: 179,
      width: 55,
      height: 13,
      slant: -22,
      shell: panelWidth,
      color: "#241f20",
      lift: 1.2,
    });
    studioSideLettering(b, d, {
      id: "panigale",
      text: s ? "V4 S" : "V4",
      side,
      owner: "belly",
      x: 274,
      y: 263,
      width: 27,
      height: 8,
      shell: () => 48,
      color: "#27282a",
      lift: 0.8,
    });
    d.skin(
      "frame",
      [
        [121, 99],
        [145, 108],
        [170, 133],
        [189, 144],
        [173, 146],
        [150, 133],
        [134, 118],
      ],
      side,
      (x) => 29 + (x - 121) * 0.17,
      { thickness: 3, n: 5, owner: "tail" },
    );
    d.oval("tail-led", [116, 103, side * 17], [10, 2.3, 13], [0, 0, 0.24]);
    d.rod("black", [116, 118, side * 12], [89, 122, side * 16], 2.9);
    d.oval("lens", [88, 123, side * 24], [4.7, 2.3, 6.8]);
  }
  d.tube(
    "black",
    [
      [133, 112, 0],
      [104, 119, 0],
      [82, 123, 0],
      [60, 155, 0],
    ],
    3.2,
    23,
  );
  d.loft(
    "black",
    [
      [53, 162, 166, 11],
      [64, 144, 155, 19],
      [82, 125, 132, 24],
      [96, 119, 126, 22],
    ],
    0.41,
  );
}

function nose(b, d) {
  const shape = (u, v, lift = 0) => {
    const rows = [
      [21, 103, 347],
      [32, 114, 360],
      [44, 130, 386],
      [50, 145, 410],
      [45, 158, 422],
      [38, 171, 410],
      [29, 173, 396],
    ];
    const at = v * (rows.length - 1),
      i = Math.min(rows.length - 2, Math.floor(at)),
      f = at - i;
    const [w, y, x] = rows[i].map((v, j) => v + (rows[i + 1][j] - v) * f);
    return [x + (1 - u * u) * 7 + lift, y + (u * u - 1) * 3, u * w];
  };
  d.grid("nose", 32, 33, (u, v) => shape(2 * u - 1, v));
  d.grid("intake", 24, 25, (u, v) => shape(2 * u - 1, v, -15));
  for (const side of sides) {
    d.grid("nose", 4, 26, (u, v) => shape(side, v, -u * 14));
    d.grid(
      "intake",
      12,
      9,
      (u, v) =>
        shape(
          side * (0.29 + u * 0.62),
          0.58 + 0.095 * v * Math.sin(Math.PI * u) + u * 0.11,
          1.5,
        ),
      "nose",
    );
    d.grid(
      "lens",
      12,
      8,
      (u, v) =>
        shape(
          side * (0.31 + u * 0.57),
          0.587 + 0.06 * v * Math.sin(Math.PI * u) + u * 0.11,
          2.2,
        ),
      "nose",
    );
    d.tube(
      "led",
      [
        [0.32, 0.587],
        [0.5, 0.62],
        [0.72, 0.66],
        [0.89, 0.704],
      ].map(([u, v]) => shape(side * u, v, 2.75)),
      0.68,
      18,
      "nose",
    );
    // Integrated wing under the headlight rather than the exposed pre-MY25 wing.
    d.grid(
      "nose",
      15,
      7,
      (u, v) => [
        408 - 42 * u - 13 * v,
        168 + 11 * u + 4 * v,
        side * (39 + 35 * u - 3 * v),
      ],
      "nose",
    );
    d.grid(
      "shadow-red",
      15,
      7,
      (u, v) => [
        408 - 42 * u - 13 * v,
        170 + 11 * u + 4 * v,
        side * (39 + 35 * u - 3 * v),
      ],
      "nose",
    );
    d.tube(
      "black",
      [
        [351, 113, side * 19],
        [349, 103, side * 41],
        [347, 92, side * 61],
      ],
      2.15,
      20,
    );
    d.oval(
      "black",
      [344, 91, side * 63],
      [6.0, 4.9, 12],
      [0, side * 0.41, -0.38],
    );
    d.oval(
      "mirror",
      [341, 91, side * 63],
      [3.4, 3.6, 10],
      [0, side * 0.41, -0.38],
    );
    d.tube(
      "black",
      [
        [339, 126, 0],
        [329, 131, side * 36],
        [324, 137, side * 60],
      ],
      2.7,
      21,
    );
    d.rod("matte", [325, 137, side * 48], [321, 139, side * 69], 4.6, 4.2, 14);
  }
  d.grid(
    "glass",
    26,
    21,
    (u, v) => {
      const s = 2 * u - 1,
        w = 14 + v * 18;
      return [
        347 + v * 33 - (1 - v) * (1 - s * s) * 17,
        77 + v * 49 + 5 * s * s,
        s * w,
      ];
    },
    "nose",
  );
  d.loft(
    "black",
    [
      [333, 109, 120, 17],
      [344, 107, 121, 21],
      [359, 115, 126, 22],
    ],
    0.49,
  );
  d.grid("mirror", 6, 5, (u, v) => [
    335 + v * 19,
    109 + v * 6,
    (2 * u - 1) * 17,
  ]);
}

export function buildDucatiPanigaleV42025Model(model) {
  const s = model.id === "ducati-panigale-v4-s-2025-europa";
  const b = studioBuilder(),
    d = studioProfile(b, elevation);
  declare(b, s);
  runningGear(b, d, s);
  engineHeads(b, d);
  heatExchangers(b, d);
  bodywork(b, d, s);
  nose(b, d);
  b.finish();
  b.root.name = s
    ? "Ducati Panigale V4 S 2025 · Ducati Red"
    : "Ducati Panigale V4 2025 · Ducati Red";
  return {
    root: b.root,
    parts: b.parts,
    dispose: b.dispose,
    studioLighting: "neutral",
    description: `${b.root.name}. Carrocería MY25, aletas integradas, basculante simétrico y escape bajo. Batalla de 1.485 mm. ${s ? "Horquilla Öhlins y rines forjados de radios tangenciales." : "Horquilla Showa y rines fundidos con radios en Y."} Reconstrucción exterior contrastada con las fotografías de Ducati.`,
  };
}
