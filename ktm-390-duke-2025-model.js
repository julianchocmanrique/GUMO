import { componentTools } from "./mechanical-tags.js";
import { studioBuilder } from "./r6-studio-model.js";
import { makeR6Wheel } from "./r6-studio-wheels.js";
import { tau } from "./kove-450-rally-geometry.js";
import { studioProfile, studioSideLettering } from "./studio-profile-tools.js";

// KTM Australia MY25 Electronic Orange. Profile coordinates from orange-90-right
// and checked against opposing profile, front and rear promotional studio views.
const dimensions = {
  rear: [171, 446],
  front: [710, 452],
  ground: 559,
  wheelbase: 1.357,
};
const orange = 0xf5510d,
  sides = [-1, 1];
const tank = [
  [357, 242, 260, 37],
  [397, 225, 287, 67],
  [417, 192, 296, 107],
  [462, 176, 305, 128],
  [503, 164, 305, 114],
  [542, 182, 286, 98],
  [574, 218, 272, 69],
  [601, 235, 262, 19],
];
const tail = [
  [107, 191, 197, 19],
  [144, 203, 225, 42],
  [190, 211, 251, 60],
  [227, 218, 279, 71],
  [266, 235, 291, 73],
  [315, 247, 289, 72],
  [352, 263, 297, 55],
  [405, 285, 304, 48],
];
const wing = [
  [400, 221],
  [429, 210],
  [471, 213],
  [523, 207],
  [566, 223],
  [607, 246],
  [646, 269],
  [670, 295],
  [692, 339],
  [651, 329],
  [611, 313],
  [573, 295],
  [536, 300],
  [495, 311],
  [460, 312],
  [432, 284],
  [420, 260],
];
const wingWidth = (x, y) =>
  93 +
  25 * Math.exp(-((x - 518) ** 2 + (y - 239) ** 2) / 13900) -
  0.17 * Math.max(0, y - 246);
const coverWidth = (x, y) =>
  70 + 19 * Math.exp(-((x - 316) ** 2 + (y - 278) ** 2) / 15400);

function declare(b) {
  for (const [id, label, color] of [
    ["tank", "Depósito", orange],
    ["left-panel", "Pasta del depósito izquierda", orange],
    ["right-panel", "Pasta del depósito derecha", orange],
    ["nose", "Máscara del faro", 0x272a2f],
    ["tail", "Colín", 0x2c2f34],
    ["fender", "Guardabarros delantero", 0x33363a],
    ["seat", "Tapizado del asiento", 0x252629],
    ["belly", "Protector del colector", 0x303338],
    ["front-rim", "Rin delantero", 0xff510b],
    ["rear-rim", "Rin trasero", 0xff510b],
    ["frame", "Chasis tubular", orange],
    ["muffler", "Salida del escape", 0x2d3033],
  ])
    b.paint(id, label, color, {
      metalness: id.includes("rim") || id === "frame" ? 0.49 : 0.11,
      roughness: id === "seat" ? 0.77 : 0.32,
      clearcoat: id === "seat" ? 0 : 0.44,
    });
  for (const [id, color, metal, rough] of [
    ["black", 0x1c1f22, 0.17, 0.62],
    ["rubber", 0x25272a, 0.03, 0.84],
    ["dark", 0x303236, 0.24, 0.53],
    ["cast", 0x383b3f, 0.54, 0.47],
    ["alloy", 0x979d9f, 0.72, 0.4],
    ["steel", 0xafb7bb, 0.75, 0.33],
    ["tube", 0xa39a89, 0.77, 0.38],
    ["chrome", 0xc0c8cd, 0.85, 0.19],
    ["black-fork", 0x25282c, 0.55, 0.37],
    ["guard", 0x3a3e42, 0.14, 0.57],
    ["mirror", 0x8e9da5, 0.82, 0.28],
    ["milled", 0x565c5f, 0.59, 0.46],
    ["damper", 0xe4e6e5, 0.27, 0.49],
    ["red", 0x9f1922, 0.2, 0.34],
    ["amber", 0xc8721c, 0.14, 0.39],
    ["lens", 0xbbc9d3, 0.54, 0.28],
    ["led", 0xe5eff0, 0.17, 0.32],
    ["decal", 0x5c241e, 0.16, 0.55],
    ["ink-dark", 0x372723, 0.08, 0.63],
    ["orange-line", orange, 0.15, 0.49],
    ["dash", 0x232a31, 0.18, 0.35],
  ])
    b.material(id, color, metal, rough);
  b.grain(b.mats.seat, 7, 4, 0.00016);
}

function plastics(b, d) {
  d.loft("tank", tank, 0.58);
  d.loft("tail", tail, 0.54);
  d.loft(
    "seat",
    [
      [252, 226, 242, 53],
      [281, 229, 249, 65],
      [321, 239, 257, 70],
      [363, 239, 266, 63],
      [406, 230, 276, 51],
      [424, 235, 281, 36],
    ],
    0.43,
  );
  d.loft(
    "seat",
    [
      [119, 177, 195, 20],
      [152, 179, 204, 48],
      [201, 184, 210, 68],
      [238, 190, 216, 65],
      [259, 206, 225, 44],
      [272, 219, 229, 24],
    ],
    0.43,
  );
  d.loft(
    "fender",
    [
      [644, 345, 352, 37],
      [668, 329, 343, 42],
      [708, 326, 342, 46],
      [738, 328, 343, 41],
      [767, 335, 347, 22],
    ],
    0.48,
  );
  const cover = [
    [174, 208],
    [235, 221],
    [257, 249],
    [300, 264],
    [348, 270],
    [399, 288],
    [424, 308],
    [402, 313],
    [346, 321],
    [293, 303],
    [254, 277],
    [217, 244],
  ];
  for (const s of sides) {
    const owner = s === 1 ? "right-panel" : "left-panel";
    d.skin("tail", cover, s, coverWidth, { thickness: 7, n: 6 });
    d.skin(
      "orange-line",
      [
        [242, 227],
        [262, 236],
        [297, 247],
        [338, 259],
        [365, 267],
        [383, 269],
        [385, 275],
        [363, 275],
        [319, 263],
        [280, 253],
        [254, 245],
      ],
      s,
      coverWidth,
      { offset: 0.8, n: 5, owner: "tail" },
    );
    d.skin(owner, wing, s, wingWidth, {
      thickness: 8,
      n: 8,
      holes: [
        [
          [557, 285],
          [567, 291],
          [582, 313],
          [574, 313],
          [564, 298],
        ],
      ],
    });
    d.skin(
      "black",
      [
        [556, 285],
        [568, 291],
        [583, 314],
        [574, 312],
        [564, 297],
      ],
      s,
      wingWidth,
      { offset: -5, thickness: 3, n: 4, owner },
    );
    d.skin(
      "decal",
      [
        [482, 226],
        [522, 219],
        [552, 222],
        [598, 246],
        [568, 245],
        [545, 243],
        [524, 236],
      ],
      s,
      wingWidth,
      { offset: 0.8, n: 4, owner },
    );
    studioSideLettering(b, d, {
      id: "duke",
      text: "DUKE",
      side: s,
      owner,
      x: 617,
      y: 268,
      width: 90,
      height: 23,
      slant: 41,
      shell: wingWidth,
      color: "#452219",
      lift: 1.2,
    });
    studioSideLettering(b, d, {
      id: "duke390",
      text: "390",
      side: s,
      owner,
      x: 649,
      y: 300,
      width: 38,
      height: 13,
      slant: 16,
      shell: wingWidth,
      color: "#422b22",
      lift: 1.2,
    });
    d.skin(
      "black",
      [
        [538, 301],
        [568, 305],
        [602, 322],
        [638, 328],
        [613, 356],
        [573, 361],
        [548, 349],
      ],
      s,
      (x) => 69 + 0.1 * (x - 520),
      { thickness: 7, n: 6 },
    );
    d.skin(
      "belly",
      [
        [254, 453],
        [288, 435],
        [343, 438],
        [400, 451],
        [437, 467],
        [422, 488],
        [323, 495],
        [280, 481],
      ],
      s,
      (x) => 49 + 10 * Math.sin(((x - 250) * Math.PI) / 185),
      { thickness: 10, n: 6 },
    );
    d.oval("muffler", [284, 466, s * 56], [29, 8, 2.4], [0, 0, -0.08]);
    d.oval("black", [284, 466, s * 58], [15, 4.1, 1.4], [0, 0, -0.08]);
    d.oval("red", [119, 198, s * 21], [9, 3, 19], [0, 0, 0.3]);
    d.oval("lamp", [71, 247, s * 45], [6, 3.2, 10]);
    d.rod("black", [68, 245, s * 18], [71, 247, s * 41], 2.6);
  }
  const u = [
    [166, 218, 0],
    [134, 227, 0],
    [110, 237, 0],
    [87, 240, 0],
    [60, 250, 0],
    [40, 306, 0],
  ];
  d.tube("black", u, 4.4, 24);
  d.loft(
    "black",
    [
      [37, 303, 313, 20],
      [49, 276, 297, 29],
      [65, 251, 268, 33],
      [88, 243, 250, 28],
    ],
    0.42,
  );
  d.oval("red", [51, 275, 0], [2.8, 8, 21], [0, 0, -0.4]);
  d.loft(
    "dark",
    [
      [467, 170, 179, 22],
      [487, 165, 185, 38],
      [525, 176, 205, 42],
      [551, 193, 223, 32],
    ],
    0.42,
  );
  d.rod("alloy", [498, 169, -4], [498, 166, -4], 15.2, 15, 28, "tank");
}

function mechanics(b, drawing) {
  let d = drawing;
  for (const f of [false, true]) {
    const radius = f ? 0.2929 : 0.3059,
      colorId = f ? "front-rim" : "rear-rim";
    const wheel = makeR6Wheel({
      front: f,
      radius,
      width: f ? 0.11 : 0.15,
      paint: b.mats[colorId],
      spokes: 5,
      spokeWidth: 0.96,
      frontRotor: 0.16,
      rearRotor: 0.12,
      frontRotorSides: [1],
    });
    wheel.position.copy(d.point(f ? dimensions.front : dimensions.rear));
    wheel.position.y = radius;
    wheel.name = f
      ? "Rueda delantera de cinco radios"
      : "Rueda trasera de cinco radios";
    wheel.traverse((item) => {
      if (item.isMesh && item.material === b.mats[colorId])
        item.userData.paintId = colorId;
    });
    b.root.add(wheel);
  }
  d = componentTools(b, drawing, "engine");
  d.loft(
    "cast",
    [
      [387, 417, 460, 44],
      [407, 382, 475, 65],
      [450, 369, 480, 75],
      [491, 375, 471, 69],
      [526, 395, 451, 52],
      [541, 418, 441, 27],
    ],
    0.54,
  );
  d.loft(
    "milled",
    [
      [444, 357, 400, 46],
      [459, 333, 406, 64],
      [490, 302, 396, 62],
      [522, 312, 374, 50],
      [544, 340, 366, 29],
    ],
    0.53,
  );
  d.loft(
    "cast",
    [
      [483, 315, 332, 47],
      [506, 299, 329, 53],
      [530, 305, 338, 40],
      [549, 324, 340, 29],
    ],
    0.49,
  );
  const frame = componentTools(b, drawing, "frame");
  for (const s of sides) {
    d.oval("dark", [454, 431, s * 75], [35, 37, 11], [0, 0, -0.17]);
    d.oval("cast", [458, 431, s * 83], [26, 26, 8], [0, 0, -0.17]);
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8;
      d.disc(
        "alloy",
        455 + 32 * Math.cos(a),
        430 + 33 * Math.sin(a),
        s * 82,
        2.9,
        2.6,
        11,
      );
    }
    const h = (pts) => pts.map(([x, y, z]) => [x, y, z * s]);
    d.tube(
      "frame",
      h([
        [386, 463, 60],
        [393, 385, 64],
        [417, 334, 65],
        [463, 310, 63],
        [523, 296, 53],
        [570, 282, 45],
        [599, 231, 36],
      ]),
      8.2,
      32,
    );
    d.tube(
      "frame",
      h([
        [394, 381, 65],
        [437, 370, 76],
        [493, 352, 70],
        [536, 327, 60],
        [557, 312, 56],
      ]),
      8.0,
      26,
    );
    d.rod("frame", [428, 335, s * 65], [447, 369, s * 73], 4.9, 4.9, 15);
    componentTools(b, drawing, "swingarm").skin(
      "cast",
      [
        [154, 429],
        [187, 415],
        [227, 400],
        [267, 370],
        [304, 365],
        [340, 385],
        [361, 403],
        [339, 428],
        [300, 425],
        [248, 451],
        [177, 460],
      ],
      s,
      (x) => 73 + (340 - x) * 0.15,
      {
        holes: [
          [
            [214, 424],
            [249, 408],
            [288, 389],
            [307, 389],
            [300, 407],
            [263, 424],
            [229, 438],
          ],
        ],
        thickness: 13,
        n: 7,
      },
    );
    d.skin(
      "milled",
      [
        [313, 390],
        [338, 396],
        [366, 421],
        [371, 441],
        [350, 449],
        [333, 429],
      ],
      s,
      () => 83,
      { thickness: 9, n: 4 },
    );
    d.disc("alloy", 171, 445, s * 94, 9, 9, 19);
    d.disc("cast", 305, 379, s * 80, 11, 5, 21);
    d.disc("alloy", 305, 379, s * 84, 5.8, 3, 17);
    d.rod("alloy", [358, 426, s * 84], [352, 434, s * 119], 4.7, 4.5, 14);
    d.tube(
      "black",
      h([
        [501, 348, 46],
        [530, 365, 58],
        [540, 395, 51],
        [527, 421, 59],
      ]),
      3.6,
      18,
    );
  }
  d.tube(
    "tube",
    [
      [526, 350, 29],
      [546, 383, 40],
      [550, 433, 43],
      [532, 456, 53],
      [482, 476, 54],
      [422, 477, 58],
      [386, 473, 49],
      [357, 465, 41],
    ],
    10,
    34,
  );
  d.tube(
    "tube",
    [
      [518, 354, 16],
      [528, 401, 19],
      [523, 449, 33],
      [500, 463, 52],
      [444, 466, 50],
    ],
    4.8,
    23,
  );
  d = componentTools(b, drawing, "exhaust");
  const start = [389, 326, 47],
    stop = [326, 371, 49];
  d.rod("chrome", start, stop, 5.5, 6.2, 18);
  d.tube(
    "damper",
    Array.from({ length: 109 }, (_, i) => {
      const t = i / 108,
        a = t * 17 * tau;
      return [
        389 + (326 - 389) * t + 11 * Math.cos(a) * 0.6,
        326 + (371 - 326) * t + 11 * Math.cos(a) * 0.8,
        47 + (49 - 47) * t + 11 * Math.sin(a),
      ];
    }),
    2.3,
    112,
  );
  d = componentTools(b, drawing, "cooling");
  d.grid("black", 8, 14, (u, v) => [593 - 16 * v, 302 + 53 * v, (2 * u - 1) * 48]);
  for (const s of sides) {
    d.skin(
      "guard",
      [
        [563, 289],
        [591, 296],
        [605, 316],
        [596, 358],
        [573, 362],
        [549, 346],
      ],
      s,
      (x) => 53 + 0.2 * (x - 550),
      { thickness: 5, n: 5 },
    );
    for (let i = 0; i < 17; i++) {
      const y = 314 + i * 2.25;
      d.rod(
        "cast",
        [586 - i * 0.24, y, s * 56],
        [583 - i * 0.33, y, s * 40],
        0.52,
        0.52,
        5,
      );
    }
  }
}

function frontEnd(b, d) {
  const suspension = componentTools(b, d, "front-suspension");
  const [ax, ay] = dimensions.front;
  const fork = (s, t, offset = 0) => [
    ax + (606 - ax) * t,
    ay + (192 - ay) * t,
    s * (57 + offset),
  ];
  for (const s of sides) {
    d.rod("black-fork", fork(s, 0.43), fork(s, 1.04), 11, 10.4, 26);
    suspension.rod("chrome", fork(s, 0.1), fork(s, 0.54), 8.3, 8.4, 25);
    suspension.rod("guard", fork(s, 0.01), fork(s, 0.28), 11.5, 11, 21);
    d.oval("amber", fork(s, 0.14, 13), [9.5, 10.3, 2.5], [0, 0, 0.1]);
    d.tube(
      "rubber",
      [
        fork(s, 0.15, 9),
        fork(s, 0.57, 4),
        fork(s, 0.91, 5),
        [582, 177, s * 30],
      ],
      1.25,
      18,
    );
    d.tube(
      "cast",
      [
        [600, 188, 0],
        [581, 158, s * 49],
        [559, 149, s * 115],
        [559, 148, s * 146],
      ],
      4.5,
      22,
    );
    d.rod("rubber", [564, 149, s * 112], [556, 146, s * 152], 7.1, 6.1, 17);
    d.rod("alloy", [578, 156, s * 117], [569, 149, s * 153], 2.6, 1.8, 13);
    d.tube(
      "dark",
      [
        [562, 145, s * 128],
        [552, 119, s * 135],
        [547, 80, s * 151],
      ],
      2.5,
      22,
    );
    d.oval("black", [547, 79, s * 154], [7, 13, 24], [0, s * 0.62, -0.29]);
    d.oval("mirror", [543, 79, s * 154], [3.8, 10, 20], [0, s * 0.62, -0.29]);
  }
  d.rod("cast", [612, 205, -57], [612, 205, 57], 9, 9, 20);
  d.rod("cast", [597, 183, -57], [597, 183, 57], 8, 8, 20);
  const front = (u, v, lift = 0) => {
    const rows = [
      [27, 189, 608],
      [55, 201, 627],
      [58, 218, 644],
      [51, 239, 658],
      [35, 260, 677],
      [15, 273, 688],
    ];
    const at = v * (rows.length - 1),
      i = Math.min(rows.length - 2, Math.floor(at)),
      f = at - i;
    const [w, y, x] = rows[i].map((a, k) => a + f * (rows[i + 1][k] - a));
    return [x + (1 - u * u) * 10 + lift, y - (1 - u * u) * 2, w * u];
  };
  d.grid("black", 22, 24, (u, v) => front(2 * u - 1, v, -8));
  for (const s of sides) {
    d.grid("nose", 15, 28, (u, v) =>
      front(s * (0.09 + 0.91 * u), v, -2 * (1 - u)),
    );
    d.grid("nose", 4, 25, (u, v) => front(s * 0.09, v, -8 * u));
    d.grid("nose", 4, 26, (u, v) => front(s, v, -21 * u));
    d.tube(
      "led",
      [
        [0.78, 0.22],
        [0.87, 0.39],
        [0.83, 0.62],
        [0.71, 0.79],
        [0.58, 0.89],
      ].map(([u, v]) => front(s * u, v, 3)),
      1.05,
      24,
      "nose",
    );
    d.grid(
      "lens",
      8,
      13,
      (u, v) =>
        front(
          s * (0.11 + u * 0.31),
          0.27 + v * 0.52,
          2 + Math.sin(u * Math.PI) * 2,
        ),
      "nose",
    );
  }
  d.loft(
    "black",
    [
      [560, 140, 157, 28],
      [585, 139, 168, 30],
      [603, 152, 180, 17],
    ],
    0.47,
  );
  d.grid("dash", 4, 5, (u, v) => [565 + v * 24, 142 + v * 5, (2 * u - 1) * 24]);
}

export function buildKtm390Duke2025Model() {
  const b = studioBuilder(),
    d = studioProfile(b, dimensions);
  declare(b);
  b.mats.lamp = b.mats.lens;
  plastics(b, d);
  mechanics(b, d);
  frontEnd(b, d);
  b.finish();
  b.root.name = "KTM 390 Duke 2025 · Electronic Orange";
  return {
    root: b.root,
    parts: b.parts,
    dispose: b.dispose,
    studioLighting: "neutral",
    description:
      "KTM 390 Duke 2025 australiana en Electronic Orange. Carrocería cotejada con seis fotos KTM. Modelado del chasis de tubos naranja, el amortiguador blanco lateral, el faro LED y el escape bajo el motor. Distancia entre ejes de 1.357 mm. La profundidad de las zonas ocultas se estima.",
  };
}
