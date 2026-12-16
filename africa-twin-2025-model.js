import { componentTools } from "./mechanical-tags.js";
import * as T from "./vendor/three.module.js";
import { makeKoveWheel, rallyTools, tau } from "./kove-450-rally-geometry.js";
import { studioBuilder } from "./r6-studio-model.js";

// American Honda's 2025 CRF1100L manual Matte Black Metallic right elevation.
const wheelbase = 62 * 0.0254;
const unit = wheelbase / (668 - 225);
const V = ([x, y, z = 0]) =>
  new T.Vector3((x - 446.5) * unit, (562 - y) * unit, z * unit);
const sides = [-1, 1];

function materials(b) {
  for (const [id, label, color, metal, rough, coat] of [
    ["tank", "Depósito", 0x333537, 0.33, 0.44, 0.25],
    ["nose", "Frontal", 0x2a2d30, 0.24, 0.39, 0.28],
    ["left-panel", "Carenado izquierdo", 0x4b4e50, 0.35, 0.37, 0.31],
    ["right-panel", "Carenado derecho", 0x4b4e50, 0.35, 0.37, 0.31],
    ["tail", "Colín", 0x323437, 0.26, 0.4, 0.26],
    ["fender", "Guardabarros delantero", 0x373a3d, 0.29, 0.41, 0.3],
    ["front-rim", "Rin delantero", 0x353639, 0.7, 0.34, 0.19],
    ["rear-rim", "Rin trasero", 0x353639, 0.7, 0.34, 0.19],
    ["seat", "Tapizado del asiento", 0x27292b, 0.02, 0.8, 0],
    ["muffler", "Protector del silenciador", 0xa1a5a7, 0.77, 0.37, 0.11],
  ])
    b.paint(id, label, color, {
      metalness: metal,
      roughness: rough,
      clearcoat: coat,
    });
  for (const [id, color, metal, rough] of [
    ["rallyRubber", 0x202124, 0.01, 0.81],
    ["rallyTread", 0x212225, 0.02, 0.79],
    ["rallyCast", 0x36383a, 0.58, 0.42],
    ["rallyMetal", 0xa1a5a6, 0.74, 0.32],
    ["rallySpoke", 0xa6aaad, 0.8, 0.29],
    ["rallyAxle", 0xaab0b3, 0.79, 0.31],
    ["rallyDisc", 0xb7bcbd, 0.77, 0.33],
    ["rallySprocket", 0x989986, 0.65, 0.41],
    ["jacket", 0x2b2e30, 0.19, 0.61],
    ["inlet", 0x171b1d, 0.22, 0.68],
    ["steel", 0xa3a6a9, 0.79, 0.34],
    ["black", 0x232628, 0.21, 0.57],
    ["fine-metal", 0x7c8183, 0.68, 0.38],
    ["case", 0x7f725c, 0.54, 0.45],
    ["cast", 0x3a3d3c, 0.49, 0.54],
    ["rubber", 0x1e2021, 0.02, 0.76],
    ["header", 0x77746d, 0.74, 0.5],
    ["red-frame", 0x83282a, 0.38, 0.42],
    ["graphic-gray", 0x6d7273, 0.24, 0.43],
    ["graphic-red", 0xb52c32, 0.21, 0.4],
    ["stop", 0xa82628, 0.23, 0.31],
    ["amber", 0xc06c32, 0.17, 0.36],
    ["mirror", 0xaeb8be, 0.86, 0.18],
    ["lens-core", 0x6b777c, 0.65, 0.24],
    ["drl", 0xe4ecea, 0.22, 0.32],
    ["meter", 0x3f4850, 0.2, 0.43],
  ])
    b.material(id, color, metal, rough);
  b.material("glass", 0xa2b6c3, 0.12, 0.17, {
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });
  b.material("lens", 0xa6bbcb, 0.29, 0.17, {
    transparent: true,
    opacity: 0.29,
    depthWrite: false,
  });
  b.grain(b.mats.seat, 8, 5, 0.0002);
}

function body(b, d) {
  d.loft(
    "tank",
    [
      [368, 335, 365, 49],
      [402, 304, 359, 59],
      [450, 267, 335, 79],
      [485, 251, 326, 86],
      [520, 251, 330, 83],
      [554, 261, 331, 78],
      [587, 271, 317, 64],
    ],
    0.62,
  );
  d.loft(
    "seat",
    [
      [163, 266, 280, 32],
      [204, 275, 300, 51],
      [247, 287, 312, 62],
      [292, 309, 331, 64],
      [317, 323, 346, 66],
      [357, 324, 344, 61],
      [385, 314, 340, 49],
      [412, 298, 323, 25],
    ],
    0.7,
  );
  d.loft(
    "tail",
    [
      [131, 265, 270, 18],
      [167, 272, 285, 35],
      [216, 286, 312, 58],
      [266, 304, 335, 62],
      [305, 327, 357, 57],
      [352, 341, 382, 44],
    ],
    0.56,
  );
  d.loft(
    "fender",
    [
      [569, 412, 425, 26],
      [596, 386, 406, 36],
      [637, 365, 387, 41],
      [670, 360, 374, 43],
      [702, 366, 378, 34],
      [717, 376, 382, 23],
    ],
    0.57,
  );
  const shell = (x, y) =>
    61 +
    28 * Math.exp(-((x - 505) ** 2) / 13900) -
    16 * Math.abs((y - 287) / 118) ** 1.9;
  const outer = [
    [399, 308],
    [433, 282],
    [474, 265],
    [511, 252],
    [555, 253],
    [597, 261],
    [628, 272],
    [646, 286],
    [639, 299],
    [616, 308],
    [578, 320],
    [568, 377],
    [553, 397],
    [537, 390],
    [523, 340],
    [498, 325],
    [465, 338],
    [427, 349],
  ];
  const topGraphic = [
    [455, 277],
    [494, 263],
    [550, 260],
    [594, 268],
    [616, 277],
    [590, 283],
    [571, 278],
    [553, 280],
    [528, 271],
    [505, 276],
    [533, 284],
    [509, 291],
    [478, 283],
  ];
  const redGraphic = [
    [482, 295],
    [517, 290],
    [565, 295],
    [602, 302],
    [584, 307],
    [540, 305],
    [511, 300],
    [482, 302],
  ];
  const mask = (x, y) =>
    38 +
    24 * Math.exp(-((x - 610) ** 2) / 12200) +
    7 * Math.sin(Math.max(0, (y - 220) / 82) * Math.PI);
  for (const s of sides) {
    const owner = s < 0 ? "left-panel" : "right-panel";
    d.skin(owner, outer, s, shell, { thickness: 6.8, n: 7 });
    d.skin("graphic-gray", topGraphic, s, shell, { offset: 0.7, owner, n: 4 });
    d.skin("graphic-red", redGraphic, s, shell, { offset: 0.9, owner, n: 5 });
    d.skin(
      "inlet",
      [
        [521, 341],
        [549, 330],
        [567, 323],
        [561, 357],
        [551, 384],
        [538, 378],
      ],
      s,
      shell,
      { offset: 1.1, n: 5, owner },
    );
    d.skin(
      "jacket",
      [
        [215, 300],
        [252, 306],
        [292, 321],
        [320, 340],
        [382, 350],
        [373, 375],
        [350, 380],
        [319, 363],
        [279, 341],
        [244, 323],
      ],
      s,
      (x, y) => 59 - Math.abs(x - 298) * 0.16,
      { thickness: 5, n: 5, owner: "tail" },
    );
    d.skin(
      "nose",
      [
        [565, 220],
        [581, 208],
        [610, 205],
        [625, 223],
        [640, 252],
        [650, 270],
        [647, 286],
        [627, 305],
        [604, 312],
        [568, 311],
        [554, 287],
      ],
      s,
      mask,
      { thickness: 6.8, n: 6 },
    );
    d.skin(
      "jacket",
      [
        [579, 220],
        [614, 214],
        [631, 241],
        [639, 267],
        [625, 267],
        [606, 247],
        [587, 237],
      ],
      s,
      mask,
      { offset: 0.7, n: 5, owner: "nose" },
    );
    d.skin(
      "graphic-gray",
      [
        [623, 247],
        [632, 259],
        [641, 274],
        [629, 280],
        [618, 271],
        [610, 256],
      ],
      s,
      mask,
      { offset: 1.0, n: 4, owner: "nose" },
    );
    for (const [x, y] of [
      [586, 231],
      [604, 249],
      [625, 289],
    ])
      d.disc("fine-metal", x, y, s * (mask(x, y) + 1.1), 2.2, 1.25, 9);
    const [sx, sy] = [493, 276];
    const z = s * (shell(sx, sy) + 1.6);
    d.disc("red-frame", sx, sy, z, 10.5, 2.3, 28);
    d.disc("graphic-red", sx, sy, z + s, 8.1, 1.7, 28);
    d.tube(
      "steel",
      [
        [sx - 5, sy - 2, z + s * 2],
        [sx + 4, sy - 4, z + s * 2],
        [sx + 5, sy - 1, z + s * 2],
        [sx - 1, sy + 3, z + s * 2],
      ],
      0.84,
      15,
    );
    d.disc("steel", 600, 276, s * (shell(600, 276) + 1), 2.8, 1.7, 10);
  }
  d.rod("black", [494, 255, 0], [492, 250, 0], 15, 13, 30, "tank");
}

function mechanics(b, drawing) {
  let d = drawing;
  for (const front of [true, false]) {
    const radius = front ? 0.3477 : 0.3336,
      width = front ? 0.09 : 0.15;
    const wheel = makeKoveWheel(
      b,
      front,
      radius,
      width,
      ((front ? 21 : 18) * 0.0254) / 2,
      true,
      { frontDisc: 0.155, rearDisc: 0.128 },
    );
    wheel.position.set((front ? 1 : -1) * wheelbase * 0.5, radius, 0);
    b.root.add(wheel);
  }
  const frame = componentTools(b, drawing, "frame");
  const covers = componentTools(b, drawing, "engine-cover");
  const swing = componentTools(b, drawing, "swingarm");
  const front = componentTools(b, drawing, "front-suspension");
  const exhaust = componentTools(b, drawing, "exhaust");
  const footpegs = componentTools(b, drawing, "footpegs");
  d = componentTools(b, drawing, "engine");
  d.loft(
    "cast",
    [
      [367, 409, 466, 38],
      [389, 388, 485, 62],
      [426, 377, 485, 69],
      [476, 374, 488, 64],
      [507, 386, 463, 58],
      [529, 397, 444, 38],
    ],
    0.58,
  );
  const head = componentTools(b, drawing, "engine-head");
  head.loft(
    "cast",
    [
      [416, 373, 433, 57],
      [446, 338, 419, 69],
      [476, 334, 406, 70],
      [506, 349, 411, 61],
      [536, 368, 396, 43],
    ],
    0.51,
  );
  for (const s of sides) {
    covers.oval("case", [451, 437, s * 66], [43, 31, 12], [0, 0, 0.15]);
    covers.oval("case", [430, 422, s * 71], [29, 24, 12], [0, 0, 0.14]);
    covers.oval("fine-metal", [487, 436, s * 60], [22, 19, 8], [0, 0, -0.2]);
    for (let i = 0; i < 8; i++) {
      const x = 461 + i * 5;
      d.rod(
        "fine-metal",
        [x, 382 - i * 0.5, s * 61],
        [x + 2, 402 - i * 0.4, s * 66],
        1.8,
        2.1,
        8,
      );
    }
    d.tube(
      "black",
      [
        [484, 417, s * 62],
        [499, 398, s * 65],
        [517, 385, s * 58],
        [535, 381, s * 54],
      ],
      4.9,
      18,
    );
    for (let i = 0; i < 9; i++) {
      const a = (i * tau) / 9;
      covers.disc(
        "steel",
        431 + Math.cos(a) * 25,
        425 + Math.sin(a) * 22,
        s * 78,
        2.6,
        3,
        9,
      );
    }
    frame.tube(
      "rallyCast",
      [
        [558, 297, s * 30],
        [531, 349, s * 47],
        [511, 400, s * 68],
        [478, 456, s * 67],
        [398, 468, s * 59],
        [373, 404, s * 57],
      ],
      10.8,
      27,
    );
    frame.tube(
      "red-frame",
      [
        [290, 342, s * 55],
        [327, 368, s * 63],
        [374, 420, s * 59],
      ],
      8.6,
      20,
    );
    frame.rod("red-frame", [323, 366, s * 59], [387, 375, s * 70], 7.2);
    swing.rod("cast", [225, 470, s * 77], [378, 417, s * 64], 18, 25, 8);
    footpegs.rod("fine-metal", [373, 426, s * 65], [370, 442, s * 107], 4.6, 4.4, 10);
    footpegs.rod("black", [371, 442, s * 87], [370, 443, s * 111], 6.4, 6.3, 12);
    exhaust.tube(
      "header",
      [
        [505, 382, s * 45],
        [535, 394, s * 48],
        [548, 426, s * 50],
        [526, 448, s * 42],
        [503, 462, s * 39],
        [421, 479, s * 31],
        [354, 473, s * 31],
        [323, 434, s * 54],
        [291, 404, s * 70],
      ],
      7.2,
      30,
    );
    const f = (t, z = 0) => [
      668 + (562 - 668) * t,
      466 + (251 - 466) * t,
      s * (49 + z),
    ];
    front.rod("fine-metal", f(0.03), f(0.5), 8.1, 8.0, 20);
    front.rod("black", f(0.43), f(1.09), 12.3, 10.4, 24);
    front.rod("cast", f(0.01), f(0.31), 10.4, 10.2, 18);
    front.oval("amber", f(0.24, 14), [9, 5.4, 2.3], [0, 0, -0.24]);
    front.tube("rubber", [f(0.14, 10), f(0.52, 15), f(0.81, 18), f(1, 7)], 1.5, 21);
    const radiator = componentTools(b, drawing, s > 0 ? "right-radiator" : "left-radiator");
    radiator.tube(
      "black",
      [
        [553, 333, s * 51],
        [543, 348, s * 61],
        [516, 364, s * 64],
        [496, 357, s * 63],
      ],
      4.2,
      17,
    );
  }
  d = componentTools(b, drawing, "belly");
  d.loft(
    "steel",
    [
      [319, 467, 482, 40],
      [357, 478, 495, 58],
      [419, 478, 507, 74],
      [484, 470, 493, 71],
      [520, 451, 474, 65],
      [552, 442, 467, 40],
    ],
    0.53,
  );
  for (const s of sides)
    d.skin(
      "steel",
      [
        [431, 479],
        [501, 458],
        [524, 445],
        [547, 446],
        [548, 464],
        [509, 487],
        [459, 504],
        [425, 503],
      ],
      s,
      (x, y) => 60 + 9 * Math.sin(((y - 438) / 71) * Math.PI),
      { thickness: 4.5, n: 5 },
    );
  d = componentTools(b, drawing, "exhaust");
  d.rod("jacket", [314, 422, 76], [228, 369, 91], 25, 26, 21);
  d.rod("muffler", [309, 414, 89], [230, 366, 105], 22.6, 26.2, 6);
  d.rod("fine-metal", [291, 436, 86], [220, 380, 99], 10, 10.5, 12);
  d.rod("jacket", [229, 369, 94], [208, 356, 94], 30, 22, 20);
  d.rod("inlet", [211, 358, 92], [207, 355, 92], 10.5, 10.2, 18);
  d = componentTools(b, drawing, "rear-suspension");
  d.rod("fine-metal", [370, 398, 0], [383, 346, 0], 9, 8, 18);
  for (let i = 0; i < 9; i++)
    d.disc("steel", 370 + i * 1.44, 395 - i * 5.14, 0, 11, 2.1, 18);
  d = componentTools(b, drawing, "drivetrain");
  for (const k of [-1, 1])
    d.rod(
      "header",
      [225, 470 + k * 29, -84],
      [398, 412 + k * 12, -74],
      2.9,
      2.9,
      10,
    );
  front.rod("black", [562, 249, -49], [562, 249, 49], 10, 10, 19);
}

function liquidCooling(b, drawing) {
  for (const side of [-1, 1]) {
    const d = componentTools(b, drawing, side > 0 ? "right-radiator" : "left-radiator");
    const core = (u, v, dx = 0) => [560 - 14 * u - 26 * v + dx, 270 + v * 95, side * (27 + u * 39)];
    d.grid("black", 14, 18, (u, v) => core(u, v));
    d.grid("cast", 10, 17, (u, v) => core(u, v, -7));
    for (let i = 1; i < 25; i++)
      d.rod("fine-metal", core(0.05, i / 25, 1.1), core(0.95, i / 25, 1.1), 0.57, 0.57, 7);
    for (const u of [0, 1]) d.rod("cast", core(u, 0), core(u, 1), 4.3, 4.3, 12);
    for (const v of [0, 1]) d.rod("black", core(0, v), core(1, v), 3.8, 3.4, 12);
    d.tube("rubber", [core(0.3, 1, -2), [511, 367, side * 38], [496, 361, side * 39], [486, 357, side * 47]], 3.3, 19);
    d.rod("cast", [537, 318, side * 43], [528, 318, side * 43], 18, 17.5, 27);
    if (side > 0) d.rod("fine-metal", [552, 274, 55], [552, 268, 55], 5.4, 6.9, 16);
  }
  for (const side of sides) {
    const d = componentTools(b, drawing, "front-caliper");
    d.oval("cast", [625, 421, side * 54], [10.1, 18, 6.9], [0, 0, -0.36]);
    for (const [x, y] of [[626, 413], [620, 428]]) {
      d.disc("fine-metal", x, y, side * 60, 4.25, 2.3, 16);
      d.disc("cast", x, y, side * 61, 2.8, 1.25, 10);
    }
  }
}

function cockpit(b, d) {
  function face(u, v, lift = 0) {
    const outer = Math.abs(u);
    return [
      648 - 23 * outer ** 1.4 + 18 * (v - 0.5) + lift,
      230 + 70 * v + 12 * outer ** 1.5,
      u * (64 - 10 * v),
    ];
  }
  d.grid("nose", 30, 20, (u, v) => face(2 * u - 1, v), "nose");
  for (const s of sides) {
    const ca = (u, v) => face(s * u, v, 1.7);
    d.grid(
      "lens-core",
      16,
      8,
      (u, v) =>
        ca(
          0.108 + 0.731 * u,
          0.354 + 0.181 * Math.sin(u * Math.PI) + v * 0.267,
        ),
      "nose",
    );
    d.grid(
      "lens",
      16,
      11,
      (u, v) =>
        face(
          s * (0.072 + 0.797 * u),
          0.31 + 0.12 * Math.sin(u * Math.PI) + v * 0.34,
          2.5,
        ),
      "nose",
    );
    d.tube(
      "drl",
      [
        [0.14, 0.5],
        [0.28, 0.554],
        [0.46, 0.53],
        [0.62, 0.43],
        [0.82, 0.35],
      ].map(([u, v]) => face(u * s, v, 3.5)),
      1.3,
      20,
      "nose",
    );
    d.tube(
      "fine-metal",
      [
        [571, 232, s * 40],
        [588, 210, s * 50],
        [602, 184, s * 45],
      ],
      3,
      14,
    );
    d.tube(
      "black",
      [
        [552, 214, 0],
        [538, 220, s * 48],
        [514, 230, s * 85],
        [506, 230, s * 121],
      ],
      4.2,
      19,
    );
    d.rod("rubber", [508, 231, s * 106], [506, 231, s * 135], 6.8, 6.5, 16);
    d.tube(
      "jacket",
      [
        [510, 244, s * 92],
        [522, 242, s * 119],
        [524, 233, s * 136],
        [498, 222, s * 136],
        [478, 229, s * 121],
        [479, 237, s * 98],
      ],
      6.3,
      23,
    );
    d.tube(
      "black",
      [
        [516, 227, s * 108],
        [516, 198, s * 114],
        [510, 171, s * 114],
      ],
      2.8,
      16,
    );
    d.oval(
      "black",
      [508, 168, s * 117],
      [6.4, 12.5, 16.8],
      [0, s * 0.42, -0.26],
    );
    d.oval(
      "mirror",
      [503, 168, s * 117],
      [2.5, 10.6, 13.5],
      [0, s * 0.42, -0.26],
    );
    d.rod("black", [612, 295, s * 46], [627, 293, s * 87], 3, 3, 16);
    d.oval("lens", [631, 292, s * 88], [9, 3.3, 13], [0, 0, -0.1]);
  }
  d.grid("glass", 25, 15, (u, v) => {
    const s = 2 * u - 1,
      k = Math.abs(s);
    return [
      628 - 48 * v - 15 * k * k,
      237 - 89 * v + 6 * k * k * v,
      s * (62 - 17 * v),
    ];
  });
  for (const s of sides) {
    d.tube(
      "rack",
      [
        [596, 231, s * 40],
        [600, 213, s * 42],
        [592, 187, s * 40],
        [585, 171, s * 36],
      ],
      2.6,
      19,
    );
    d.disc("steel", 599, 213, s * 42, 3.5, 1.4, 10);
  }
  d.loft(
    "jacket",
    [
      [554, 203, 223, 25],
      [574, 198, 219, 33],
      [595, 202, 219, 31],
    ],
    0.51,
  );
  d.grid("meter", 9, 6, (u, v) => [
    556 + 21 * v,
    202 - 4 * v,
    (2 * u - 1) * 26,
  ]);
  const bar = [
    [133, 266, 33],
    [156, 271, 46],
    [207, 283, 53],
    [261, 296, 52],
  ];
  for (const s of sides)
    d.tube(
      "rack",
      bar.map(([x, y, z]) => [x, y, s * z]),
      5,
      21,
    );
  for (const [x, y, z] of bar.slice(0, 3))
    d.rod("black", [x, y, -z], [x, y, z], 4, 4, 13);
  d.oval("stop", [161, 288, 0], [8, 9, 29], [0, 0, -0.27]);
  d.tube(
    "black",
    [
      [180, 303, 0],
      [153, 331, 0],
      [132, 369, 0],
      [118, 390, 0],
    ],
    9.8,
    20,
  );
  for (const s of sides) d.oval("amber", [155, 323, 45 * s], [8, 6, 9]);
}

export function buildAfricaTwin2025Model() {
  const b = studioBuilder();
  const d = rallyTools(b, V, unit);
  materials(b);
  b.material("rack", 0x272a2c, 0.31, 0.52);
  body(b, d);
  mechanics(b, d);
  liquidCooling(b, d);
  cockpit(b, d);
  b.finish();
  b.root.name = "Honda Africa Twin CRF1100L 2025 · Matte Black Metallic";
  return {
    root: b.root,
    parts: b.parts,
    dispose: b.dispose,
    studioLighting: "neutral",
    description:
      "Honda Africa Twin CRF1100L 2025, manual en Matte Black Metallic. Reconstrucción basada en la vista lateral, tres cuartos y el puesto de conducción de American Honda. Ejes a 1.574,8 mm, ruedas de radios 21/18, doble disco delantero de 310 mm y cúpula alta de la estándar.",
  };
}
