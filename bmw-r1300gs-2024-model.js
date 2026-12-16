import { studioBuilder } from "./r6-studio-model.js";
import { makeR6Wheel } from "./r6-studio-wheels.js";
import { studioProfile, studioSideLettering } from "./studio-profile-tools.js";
import { tau } from "./kove-450-rally-geometry.js";

// Light White US press bike, images P90521460–P90521463 in the BMW newsroom.
const elevation = {
  rear: [98, 265],
  front: [444, 265],
  ground: 339,
  wheelbase: 1.51892,
};
const white = 0xe4e8e8,
  sides = [-1, 1];
const boxerSource = {
  label: "BMW Motorrad · Bóxer y refrigeración aire/líquido",
  url: "https://www.press.bmwgroup.com/global/article/attachment/T0437059EN/607566#page=10",
};
const radiatorParts =
  "https://www.bobsmotorcycles.com/microfiche/parts/r-1300-gs-0m210m23-usa/17/17_2160/";
const shell = [
  [223, 144],
  [246, 123],
  [269, 108],
  [300, 99],
  [331, 101],
  [353, 105],
  [382, 106],
  [413, 111],
  [442, 126],
  [475, 156],
  [443, 148],
  [414, 139],
  [394, 142],
  [365, 158],
  [341, 175],
  [315, 169],
  [288, 164],
  [252, 159],
  [225, 158],
];
const whiteDepth = (x, y) =>
  36 +
  23 * Math.exp(-((x - 340) ** 2 + (y - 128) ** 2) / 10400) -
  0.23 * Math.max(0, y - 133);
const rib = (x, y) =>
  35 + 10 * Math.exp(-((x - 296) ** 2 + (y - 190) ** 2) / 12000);

function materials(b) {
  for (const [id, label, c] of [
    ["tank", "Depósito", white],
    ["left-panel", "Carenado izquierdo", white],
    ["right-panel", "Carenado derecho", white],
    ["nose", "Pico y máscara", white],
    ["tail", "Colín", 0x272c30],
    ["seat", "Asientos", 0x30373a],
    ["fender", "Guardabarros delantero", 0x2a2e30],
    ["front-rim", "Rin delantero", 0x2d3032],
    ["rear-rim", "Rin trasero", 0x2d3032],
    ["belly", "Protector inferior", 0x92999a],
    ["muffler", "Protector del silenciador", 0xa8adae],
  ])
    b.paint(id, label, c, {
      metalness: id.includes("rim") || id === "muffler" ? 0.57 : 0.16,
      roughness: id === "seat" ? 0.82 : 0.33,
      clearcoat: id === "seat" ? 0 : 0.45,
    });
  for (const [id, c, m, r] of [
    ["black", 0x1c2225, 0.11, 0.67],
    ["frame", 0x2f3336, 0.47, 0.48],
    ["cast", 0x575d61, 0.63, 0.46],
    ["grey", 0x374147, 0.28, 0.56],
    ["silver", 0xa2a7a8, 0.73, 0.35],
    ["steel", 0x777d82, 0.69, 0.39],
    ["chrome", 0xc1c5c7, 0.78, 0.26],
    ["poly", 0x242b2e, 0.13, 0.6],
    ["rubber", 0x26282a, 0.02, 0.8],
    ["spring", 0x282b2e, 0.46, 0.49],
    ["pipe", 0x948a7c, 0.75, 0.39],
    ["emblem", 0x24639a, 0.25, 0.38],
    ["optic", 0xc6dbe4, 0.56, 0.27],
    ["led", 0xeff7f8, 0.21, 0.26],
    ["red", 0xa5272b, 0.14, 0.42],
    ["amber", 0xc77b27, 0.18, 0.38],
    ["mirror", 0x98a7ac, 0.76, 0.3],
  ])
    b.material(id, c, m, r);
  b.material("screen", 0xb8d2df, 0.08, 0.2, {
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });
  b.grain(b.mats.seat, 7, 4, 0.00017);
}
function body(b, d) {
  d.loft(
    "tank",
    [
      [221, 143, 172, 24],
      [246, 130, 184, 43],
      [281, 108, 187, 57],
      [317, 97, 181, 62],
      [345, 98, 173, 60],
      [369, 105, 160, 52],
      [400, 113, 143, 26],
    ],
    0.54,
  );
  d.loft(
    "seat",
    [
      [150, 122, 133, 24],
      [186, 132, 146, 42],
      [213, 137, 152, 44],
      [241, 138, 155, 39],
      [262, 136, 145, 22],
    ],
    0.43,
  );
  d.loft(
    "seat",
    [
      [58, 118, 128, 12],
      [87, 122, 136, 32],
      [127, 129, 147, 41],
      [153, 130, 149, 37],
    ],
    0.44,
  );
  d.loft(
    "tail",
    [
      [56, 119, 131, 15],
      [94, 131, 153, 31],
      [137, 141, 167, 48],
      [169, 151, 185, 43],
      [212, 157, 189, 39],
    ],
    0.49,
  );
  d.loft(
    "fender",
    [
      [383, 211, 222, 21],
      [408, 190, 207, 31],
      [443, 181, 198, 34],
      [472, 187, 201, 28],
      [486, 197, 203, 14],
    ],
    0.5,
  );
  d.loft(
    "belly",
    [
      [189, 275, 288, 23],
      [227, 282, 296, 41],
      [270, 280, 298, 52],
      [317, 277, 292, 53],
      [344, 253, 278, 34],
    ],
    0.52,
  );
  for (const s of sides) {
    const id = s > 0 ? "right-panel" : "left-panel";
    d.skin(id, shell, s, whiteDepth, { thickness: 6, n: 9 });
    b.mechanic(id, () => {
      d.skin(
        "grey",
        [
          [157, 155],
          [222, 160],
          [255, 149],
          [293, 147],
          [332, 143],
          [364, 139],
          [374, 159],
          [344, 177],
          [324, 185],
          [297, 197],
          [265, 198],
          [231, 190],
          [204, 190],
        ],
        s,
        rib,
        { thickness: 11, n: 8 },
      );
    });
    b.mechanic("frame", () => {
      d.skin(
        "silver",
        [
          [91, 144],
          [124, 147],
          [160, 160],
          [194, 167],
          [215, 184],
          [224, 200],
          [206, 200],
          [185, 191],
          [151, 175],
          [115, 154],
        ],
        s,
        (x) => 33 + (x - 95) * 0.09,
        { thickness: 7, n: 6 },
      );
    });
    b.mechanic(id, () => {
      d.skin(
        "silver",
        [
          [339, 164],
          [364, 153],
          [383, 154],
          [382, 172],
          [372, 193],
          [354, 198],
          [347, 180],
        ],
        s,
        (x, y) => 53 + (x - 336) * 0.041 - (y - 164) * 0.25,
        { thickness: 4.5, n: 6 },
      );
      d.skin(
        "poly",
        [
          [340, 168],
          [354, 171],
          [362, 186],
          [365, 205],
          [353, 223],
          [342, 213],
          [334, 190],
        ],
        s,
        () => 42,
        { thickness: 7, n: 6 },
      );
    });
    studioSideLettering(b, d, {
      id: "gs-fairing",
      side: s,
      owner: id,
      text: "GS",
      x: 325,
      y: 123,
      width: 47,
      height: 14,
      slant: 12,
      shell: whiteDepth,
      color: "#2c6193",
      lift: 1.1,
    });
    b.mechanic(id, () => {
      d.disc("black", 352, 112, s * (whiteDepth(352, 112) + 1), 5.2, 1.1, 25);
      d.disc("emblem", 352, 112, s * (whiteDepth(352, 112) + 2), 3.9, 1.2, 20);
      d.rod(
        "silver",
        [349, 111, s * (whiteDepth(352, 112) + 2.5)],
        [354.5, 113, s * (whiteDepth(352, 112) + 2.5)],
        0.72,
        0.72,
        8,
      );
    });
    d.tube(
      "black",
      [
        [65, 122, s * 22],
        [95, 127, s * 37],
        [127, 131, s * 41],
      ],
      3.2,
      19,
    );
    d.rod("poly", [50, 151, s * 11], [32, 151, s * 38], 2.2, 2.1, 11);
    d.oval("red", [32, 151, s * 41], [5, 3, 6.4]);
  }
  d.loft(
    "black",
    [
      [16, 182, 190, 10],
      [27, 161, 175, 22],
      [42, 147, 157, 23],
      [79, 147, 153, 19],
    ],
    0.44,
  );
}
function running(b, d) {
  for (const front of [false, true]) {
    const w = front ? 0.12 : 0.17,
      bead = front ? 0.2413 : 0.2159,
      r = bead + w * (front ? 0.7 : 0.6),
      id = front ? "front-rim" : "rear-rim";
    const wheel = makeR6Wheel({
      front,
      radius: r,
      width: w,
      bead,
      paint: b.mats[id],
      spokes: 5,
      spokeLayout: "split",
      frontRotor: 0.155,
      rearRotor: 0.1425,
      finalDrive: "shaft",
    });
    wheel.position.copy(d.point(front ? elevation.front : elevation.rear));
    wheel.position.y = r;
    wheel.name = front
      ? "Rin fundido de 19 pulgadas"
      : "Rin fundido de 17 pulgadas";
    wheel.userData.mechanicalId = front ? "front-wheel" : "rear-wheel";
    b.root.add(wheel);
  }
  b.mechanic("engine", () => {
    d.loft(
      "cast",
      [
        [203, 238, 273, 26],
        [228, 208, 278, 38],
        [267, 201, 282, 45],
        [294, 205, 281, 45],
        [330, 215, 275, 38],
        [348, 233, 262, 26],
      ],
      0.59,
    );
    d.loft(
      "case",
      [
        [215, 197, 231, 24],
        [251, 179, 231, 38],
        [286, 178, 222, 42],
        [315, 189, 213, 36],
      ],
      0.58,
    );
  });
}
function runningDetails(b, d) {
  for (const s of sides) {
    // Offset cylinder banks, each with a finned casting and protruding head.
    const cx = 308 + (s > 0 ? 2 : -9),
      cy = 236;
    b.mechanic("engine-head", () => {
      d.rod("cast", [cx, cy, s * 35], [cx, cy, s * 81], 24, 25, 30);
      for (let i = 0; i < 5; i++)
        d.disc("steel", cx, cy, s * (44 + i * 5), 24.5 - i * 0.43, 1.25, 24);
      d.rod(
        "cast",
        [cx + (s > 0 ? 16 : -16), cy - 6, s * 37],
        [cx + (s > 0 ? 16 : -16), cy - 6, s * 74],
        7.5,
        8.5,
        18,
      );
      b.mechanic("engine-cover", () => {
        d.skin(
          "silver",
          [
            [cx - 29, cy - 10],
            [cx - 16, cy - 26],
            [cx + 13, cy - 22],
            [cx + 27, cy - 5],
            [cx + 26, cy + 14],
            [cx + 8, cy + 22],
            [cx - 17, cy + 17],
          ],
          s,
          (x, y) =>
            87 + 6 * Math.cos((x - cx) * 0.032) * Math.cos((y - cy) * 0.04),
          { thickness: 6, n: 7 },
        );
        d.skin(
          "black",
          [
            [cx - 21, cy - 4],
            [cx + 0, cy - 5],
            [cx + 8, cy - 11],
            [cx + 17, cy - 13],
            [cx + 23, cy - 4],
            [cx + 20, cy + 9],
            [cx - 10, cy + 10],
            [cx - 18, cy + 5],
          ],
          s,
          () => 94,
          { thickness: 2.2, n: 4 },
        );
        d.tube(
          "grey",
          [
            [cx - 16, cy + 4, s * 95],
            [cx + 3, cy + 3, s * 96],
            [cx + 16, cy + 5, s * 94.5],
          ],
          0.9,
          15,
        );
        for (const [x, y] of [
          [cx - 17, cy - 11],
          [cx + 15, cy - 14],
          [cx + 20, cy + 7],
          [cx - 13, cy + 11],
        ])
          d.disc("steel", x, y, s * 92, 2.1, 1.8, 11);
      });
    });
    b.mechanic("exhaust", () => {
      d.tube(
        "pipe",
        [
          [cx + 18, cy + 15, s * 70],
          [cx + 22, cy + 29, s * 66],
          [cx + 19, cy + 47, s * 52],
          [cx - 7, cy + 50, s * 35],
          [cx - 42, cy + 47, s * 27],
          [219, 286, s * 22],
        ],
        4.4,
        29,
      );
    });
    b.mechanic("frame", () => {
      d.skin(
        "frame",
        [
          [201, 191],
          [232, 174],
          [278, 174],
          [318, 170],
          [334, 187],
          [308, 207],
          [279, 215],
          [260, 244],
          [235, 249],
          [215, 229],
        ],
        s,
        (x) => 38 + (x - 201) * 0.12,
        { thickness: 8, n: 7 },
      );
    });
    b.mechanic("footpegs", () => {
      d.rod("silver", [210, 234, s * 41], [221, 254, s * 59], 4, 3.8, 16);
      d.rod("black", [220, 254, s * 53], [218, 254, s * 75], 3.4, 3.4, 14);
    });
    const fork = (t) => [444 - 78 * t, 265 - 154 * t, s * 33];
    b.mechanic("front-suspension", () => {
      d.rod("case", fork(0.01), fork(0.4), 7.2, 7.4, 21);
      d.rod("chrome", fork(0.36), fork(0.82), 4.4, 4.5, 23);
      d.rod("frame", fork(0.78), fork(1.03), 6.2, 5.8, 20);
      d.oval(
        "amber",
        fork(0.18).map((v, i) => (i === 2 ? v + s * 9 : v)),
        [3.3, 7.3, 2],
        [0, 0, 0.29],
      );
      // Telelever A-arm ties the central pivot to the fork bridge, with its spring inboard.
      d.tube(
        "cast",
        [
          [302, 197, s * 25],
          [334, 199, s * 34],
          [364, 190, s * 46],
          [390, 178, s * 31],
        ],
        5.5,
        23,
      );
    });
  }
  b.mechanic("front-suspension", () => {
    d.rod("steel", [389, 178, -32], [389, 178, 32], 6, 6.1, 18);
    d.rod("steel", [367, 145, 0], [353, 195, 0], 4.3, 4.3, 19);
    d.tube(
      "spring",
      Array.from({ length: 73 }, (_, i) => {
        const t = i / 72,
          a = t * 8 * tau;
        return [
          367 - 14 * t + 6.8 * Math.cos(a),
          147 + 48 * t,
          6.8 * Math.sin(a),
        ];
      }),
      1.45,
      78,
    );
  });
  // Single-sided Paralever to the left; the opposite wheel face is unobstructed.
  b.mechanic("swingarm", () => {
    d.skin(
      "frame",
      [
        [90, 256],
        [108, 243],
        [144, 238],
        [176, 222],
        [210, 213],
        [231, 222],
        [224, 240],
        [196, 253],
        [159, 269],
        [123, 281],
        [95, 279],
      ],
      -1,
      (x) => 35 + (15 * (224 - x)) / 134,
      { thickness: 14, n: 8 },
    );
  });
  b.mechanic("drivetrain", () => {
    d.disc("cast", 99, 264, -52, 17.6, 11, 31);
    d.disc("steel", 99, 264, -58, 8.4, 7, 19);
    d.tube(
      "case",
      [
        [105, 276, -51],
        [141, 265, -53],
        [182, 251, -41],
        [217, 240, -26],
      ],
      3.8,
      17,
    );
  });
  b.mechanic("rear-suspension", () => {
    d.rod("steel", [172, 207, 0], [173, 244, 0], 5.1, 5.1, 16);
  });
  b.mechanic("exhaust", () => {
    d.rod("cast", [96, 229, 43], [195, 267, 43], 12.3, 12.2, 22);
    d.skin(
      "muffler",
      [
        [79, 225],
        [88, 215],
        [117, 220],
        [150, 229],
        [193, 248],
        [199, 262],
        [181, 272],
        [144, 263],
        [109, 250],
        [86, 240],
      ],
      1,
      (x) => 51 + 7 * Math.sin(((x - 79) * Math.PI) / 120),
      { thickness: 8, n: 6 },
    );
    d.rod("black", [81, 227, 43], [92, 231, 43], 9.8, 10.7, 20);
    d.tube(
      "pipe",
      [
        [219, 286, 22],
        [222, 280, 37],
        [207, 275, 43],
        [194, 266, 43],
      ],
      5.6,
      19,
    );
  });
}

function boxerCooling(b, d) {
  for (const s of sides) {
    b.mechanic(s === 1 ? "right-radiator" : "left-radiator", () => {
      const face = (u, v, offset = 0) => [
        373 - 7 * v - 15 * u + offset,
        158 + v * 48 + 4 * u,
        s * (31 + u * 27 - 3 * v),
      ];
      d.grid("black", 9, 15, (u, v) => face(u, v, -6));
      d.grid("cast", 9, 15, (u, v) => face(u, v));
      for (let i = 1; i < 16; i++) {
        const v = i / 16;
        d.rod(
          "frame",
          face(0.025, v, 0.65),
          face(0.975, v, 0.65),
          0.58,
          0.58,
          7,
        );
      }
      for (const u of [0, 1])
        d.rod("poly", face(u, 0), face(u, 1), 2.8, 3.25, 13);
      d.disc("silver", 354, 165, s * 56, 1.35, 2.25, 9);
    });
    b.mechanic("cooling", () => {
      d.tube(
        "rubber",
        [
          [359, 201, s * 45],
          [348, 210, s * 44],
          [337, 218, s * 56],
          [317, 225, s * 65],
        ],
        2.7,
        25,
      );
    });
  }
}

function cockpit(d) {
  // The recess and LED signature sit under the short centre of the beak.
  const lens = (u, v, lift) => [
    418 + v * 5 + (1 - u * u) * 8 + lift,
    97 + 27 * v + u * u * 4,
    27 * u,
  ];
  d.grid("poly", 25, 23, (u, v) => lens(2 * u - 1, v, -4), "nose");
  d.grid("black", 25, 22, (u, v) => lens(2 * u - 1, v, 0), "nose");
  d.oval("optic", [429, 110, 0], [3.4, 5.8, 6.2], [0, 0, 0.0], "nose");
  for (const s of sides) {
    d.tube(
      "led",
      [
        [0.18, 0.43],
        [0.39, 0.28],
        [0.64, 0.15],
        [0.8, 0.11],
      ].map(([u, v]) => lens(s * u, v, 2.3)),
      1.26,
      15,
      "nose",
    );
    d.tube(
      "led",
      [
        [0.18, 0.55],
        [0.4, 0.68],
        [0.64, 0.83],
        [0.81, 0.9],
      ].map(([u, v]) => lens(s * u, v, 2.4)),
      1.26,
      15,
      "nose",
    );
    d.tube(
      "frame",
      [
        [361, 88, 0],
        [349, 81, s * 52],
        [323, 80, s * 86],
        [312, 81, s * 99],
      ],
      4.3,
      23,
    );
    d.rod("rubber", [325, 81, s * 78], [311, 80, s * 105], 5.3, 5.1, 17);
    d.tube(
      "black",
      [
        [307, 81, s * 109],
        [314, 75, s * 105],
        [337, 71, s * 86],
        [344, 74, s * 61],
      ],
      3.3,
      25,
    );
    d.skin(
      "black",
      [
        [310, 73],
        [333, 68],
        [352, 75],
        [351, 87],
        [334, 94],
        [312, 88],
      ],
      s,
      (x) => 108 - (x - 309) * 0.75,
      { thickness: 3.6, n: 5 },
    );
    d.rod("amber", [316, 78, s * 105], [338, 78, s * 90], 1.6, 1.6, 12);
    d.tube(
      "frame",
      [
        [318, 79, s * 87],
        [319, 56, s * 97],
        [323, 34, s * 106],
      ],
      2.1,
      21,
    );
    d.oval("black", [323, 33, s * 109], [5.8, 8.7, 15.8], [0, s * 0.58, -0.26]);
    d.oval(
      "mirror",
      [320, 34, s * 109],
      [3.2, 7.3, 13.5],
      [0, s * 0.58, -0.26],
    );
  }
  d.grid(
    "screen",
    25,
    25,
    (u, v) => {
      const s = 2 * u - 1,
        w = 31 + 5 * v;
      return [388 + v * 46 + (1 - s * s) * 9, 50 + 60 * v + 6 * s * s, s * w];
    },
    "nose",
  );
  d.loft(
    "poly",
    [
      [355, 74, 97, 23],
      [374, 67, 96, 32],
      [394, 84, 102, 34],
    ],
    0.49,
  );
  d.grid("mirror", 5, 5, (u, v) => [
    365 + v * 14,
    75 + v * 15,
    (2 * u - 1) * 26,
  ]);
  d.loft(
    "nose",
    [
      [400, 116, 128, 38],
      [421, 121, 140, 31],
      [446, 133, 149, 23],
      [468, 151, 156, 8],
    ],
    0.5,
  );
}
export function buildBmwR1300Gs2024Model() {
  const b = studioBuilder(),
    d = studioProfile(b, elevation);
  materials(b);
  b.mats.case = b.mats.cast;
  body(b, d);
  running(b, d);
  runningDetails(b, d);
  boxerCooling(b, d);
  cockpit(d);
  b.finish();
  b.root.name = "BMW R 1300 GS 2024 · Light White";
  return {
    root: b.root,
    parts: b.parts,
    dispose: b.dispose,
    studioLighting: "neutral",
    mechanicalSources: {
      engine: boxerSource,
      cooling: boxerSource,
      "left-radiator": {
        label: "BMW 17111542091 · Figura 17_2160",
        url: radiatorParts,
      },
      "right-radiator": {
        label: "BMW 17111542092 · Figura 17_2160",
        url: radiatorParts,
      },
    },
    description:
      "BMW R 1300 GS 2024 Light White según fotos de BMW Group. Bóxer de cilindros opuestos, brazo Telelever, Paralever izquierdo con cardán, faro X y ruedas fundidas 19/17. Ejes a 59,8 pulgadas. Las cotas internas de las carcasas se estiman.",
  };
}
