import { componentTools } from "./mechanical-tags.js";
// 625X Pro, black factory elevation. All points use the projection and scale
// of the 625 model, including its twin-spar frame, two headers and right can.
const reflect = (p, s) => [p[0], p[1], p[2] * s];
const blend = (a, b, v) => a.map((n, i) => n + (b[i] - n) * v);
const tau = 2 * Math.PI;
export function build625RunningGear(b, drawing, h) {
  let d = componentTools(b, drawing, "frame");
  let stage = "frame";
  const hull = (...args) => b.mechanic(stage, () => h.hull(...args));
  const swingarm = componentTools(b, drawing, "swingarm");
  const { blade } = h;
  // Swingarm pivots at the lower rear engine lug. A separate upper crossmember
  // spans the wheel, with the drive on the left and caliper on the right.
  for (const s of [-1, 1]) {
    const skin = (tag, poly, z, params = {}) =>
      swingarm.skin(tag, poly, s, typeof z === "number" ? () => z : z, {
        n: 4,
        ...params,
      });
    skin(
      "k6Cast",
      [
        [162, 482],
        [207, 466],
        [281, 443],
        [347, 423],
        [393, 420],
        [405, 435],
        [394, 461],
        [333, 470],
        [267, 480],
        [194, 500],
        [161, 504],
      ],
      34,
      { thickness: 12 },
    );
    skin(
      "k6Engine",
      [
        [164, 489],
        [226, 470],
        [301, 450],
        [364, 429],
        [388, 429],
        [384, 444],
        [331, 454],
        [261, 475],
        [169, 499],
      ],
      37,
    );
    d.rod("k6Cast", [339, 427, s * 28], [365, 416, s * 25], 10, 11, 16);
    d.rod("k6Cast", [255, 340, 44 * s], [371, 416, 38 * s], 6.5, 6.8, 14);
    d.rod("k6Cast", [320, 368, 33 * s], [262, 333, 41 * s], 4.8, 3.6, 12);
    d.rod("k6Cast", [380, 419, 35 * s], [488, 319, 45 * s], 8.7, 9.5, 16);
    d.rod("k6Engine", [490, 319, 46 * s], [644, 209, 42 * s], 10, 11, 16);
    d.rod("k6Under", [399, 457, s * 35], [565, 397, s * 35], 6.8, 7, 14);
    d.rod("rallyAxle", [393, 435, 32 * s], [393, 435, 48 * s], 8, 8, 20);
    for (const [x, y] of [
      [393, 435],
      [283, 375],
      [486, 322],
      [555, 349],
    ])
      d.disc("k6Metal", x, y, 54 * s, 3.3, 2.8, 8);
  }
  stage = "engine";
  d = componentTools(b, drawing, stage);
  hull(
    "k6Under",
    [
      [387, 393, 437, 15],
      [408, 370, 459, 38],
      [439, 353, 478, 54],
      [477, 345, 489, 57],
      [524, 336, 483, 48],
      [548, 345, 462, 35],
      [559, 361, 441, 22],
    ],
    0.66,
  );
  hull(
    "k6Engine",
    [
      [414, 444, 467, 23],
      [433, 431, 492, 41],
      [470, 426, 499, 54],
      [514, 428, 494, 49],
      [540, 442, 478, 38],
    ],
    0.6,
  );
  hull(
    "k6Cast",
    [
      [469, 346, 412, 37],
      [484, 327, 409, 48],
      [507, 309, 398, 50],
      [536, 307, 382, 50],
      [549, 320, 365, 45],
    ],
    0.55,
  );
  hull(
    "k6Black",
    [
      [497, 315, 337, 26],
      [512, 296, 330, 51],
      [538, 291, 327, 50],
      [552, 301, 330, 34],
    ],
    0.62,
  );
  for (const s of [-1, 1]) {
    for (const [x, y, r, z] of [
      [461, 423, 45, 55],
      [520, 443, 20, 51],
      [416, 438, 15, 48],
      [440, 464, 18, 49],
    ]) {
      d.disc("k6Under", x, y, s * z, r, 9, 39);
      d.disc("k6Engine", x, y, s * (z + 5), r * 0.94, 5, 39);
      d.disc("k6Cast", x, y, s * (z + 8), r * 0.73, 3, 39);
      for (let i = 0; i < (r > 25 ? 10 : 5); i++) {
        const a = (i * tau) / (r > 25 ? 10 : 5);
        d.disc(
          "rallyMetal",
          x + (r - 3) * Math.cos(a),
          y + (r - 3) * Math.sin(a),
          s * (z + 5.6),
          1.55,
          1.9,
          6,
        );
      }
    }
    d.disc("k6Metal", 461, 423, 65 * s, 19, 2.3, 32);
    d.disc("k6Under", 461, 423, 67 * s, 17.6, 1.9, 32);
    for (let i = 0; i < 5; i++)
      d.rod(
        "k6Cast",
        [505 + i * 2.2, 354 - i * 5, 49 * s],
        [540 + i, 360 - i * 5, 48 * s],
        1.5,
        1.2,
        9,
      );
    d.tube(
      "k6Under",
      [
        [498, 318, 38],
        [503, 304, 49],
        [514, 291, 54],
        [555, 293, 56],
        [564, 318, 51],
        [547, 346, 46],
      ].map((p) => reflect(p, s)),
      3.0,
      18,
    );
    d.tube(
      "k6Pipe",
      [
        [554, 326, 31],
        [557, 344, 35],
        [540, 375, 41],
        [531, 395, 46],
      ].map((p) => reflect(p, s)),
      2.7,
      17,
    );
    d.tube(
      "k6Pipe",
      [
        [549, 337, 23],
        [562, 348, 24],
        [560, 376, 27],
        [554, 418, 31],
        [543, 452, 29],
        [521, 476, 21],
        [478, 488, 17],
      ].map((p) => reflect(p, s)),
      4.7,
      35,
    );
    d.tube(
      "k6Cast",
      [
        [546, 346, 25],
        [552, 351, 25],
        [554, 361, 25],
      ].map((p) => reflect(p, s)),
      5.7,
      12,
    );
  }
  stage = "cooling";
  d = componentTools(b, drawing, stage);
  // Radiator, shroud, hoses and crosshatched core remain visible below the tank.
  hull(
    "k6Under",
    [
      [608, 290, 361, 29],
      [615, 273, 385, 55],
      [624, 269, 383, 60],
      [634, 276, 369, 58],
      [638, 279, 350, 48],
    ],
    0.64,
  );
  d.grid("k6Engine", 8, 15, (u, v) => [
    643 - 14 * v,
    277 + 91 * v,
    (u - 0.5) * 111,
  ]);
  for (let i = 0; i < 19; i++)
    d.rod(
      "k6Cast",
      [643.6 - i * 0.72, 279 + i * 4.7, -54],
      [643.6 - i * 0.72, 279 + i * 4.7, 54],
      0.56,
      0.56,
      6,
    );
  for (const q of [-50, -33, -16, 1, 18, 35, 51])
    d.rod("k6Under", [644, 278, q], [630, 368, q], 0.84, 0.84, 6);
  d.tube(
    "k6Black",
    [
      [617, 365, 46],
      [603, 377, 45],
      [583, 381, 45],
      [576, 368, 46],
      [564, 351, 41],
    ],
    4.2,
    18,
  );
  stage = "front-suspension";
  d = componentTools(b, drawing, stage);
  // Inverted KYB fork, black outer sleeves at the upper bridge, exposed lower sliders.
  const A = [792, 489, 0],
    B = [680, 215, 0];
  for (const s of [-1, 1]) {
    const pos = (f, z) => [
      A[0] + (B[0] - A[0]) * f,
      A[1] + (B[1] - A[1]) * f,
      s * z,
    ];
    d.rod("k6Cast", pos(0, 33), pos(0.18, 33), 9, 9.5, 21);
    d.rod("k6Chrome", pos(0.14, 33), pos(0.56, 33), 6.5, 6.5, 24);
    d.rod("k6Black", pos(0.44, 33), pos(0.99, 33), 9.3, 9.7, 28);
    d.rod("k6Edges", pos(0.44, 33), pos(0.48, 33), 10, 10, 22);
    d.rod("k6Metal", pos(0.95, 33), pos(1.05, 33), 7.5, 8, 20);
    const fenderSide = [
      [738, 353],
      [757, 350],
      [789, 355],
      [814, 356],
      [797, 369],
      [788, 391],
      [780, 417],
      [778, 445],
      [789, 461],
      [773, 463],
      [751, 436],
      [745, 407],
      [735, 383],
      [728, 365],
    ];
    d.skin("fender", fenderSide, s, (x, y) => 31.7 + 0.049 * (y - 354), {
      n: 5,
      thickness: 3,
    });
    d.skin(
      "k6Black",
      [
        [769, 359],
        [804, 355],
        [790, 366],
        [780, 389],
        [776, 417],
        [765, 404],
        [760, 375],
      ],
      s,
      () => 33.7,
      { n: 4, owner: "fender" },
    );
    d.skin(
      "k6Cast",
      [
        [747, 385],
        [750, 378],
        [755, 379],
        [763, 396],
        [761, 401],
        [757, 401],
      ],
      s,
      () => 36.2,
      { n: 3 },
    );
    d.skin(
      "k6Amber",
      [
        [748, 385],
        [751, 380],
        [754, 382],
        [761, 396],
        [760, 399],
        [757, 398],
      ],
      s,
      () => 37.1,
      { n: 3 },
    );
    d.oval("k6Cast", [738, 482, 32 * s], [11, 21, 5], [0, 0, -0.3]);
    d.oval("k6Under", [736, 484, 36 * s], [7.2, 16, 3.6], [0, 0, -0.35]);
    d.tube(
      "k6Black",
      [
        [735, 478, 35],
        [724, 446, 37],
        [707, 404, 40],
        [682, 359, 34],
        [676, 300, 38],
        [667, 251, 35],
        [656, 205, 31],
      ].map((p) => reflect(p, s)),
      1.45,
      35,
    );
    for (const [x, y] of [
      [772, 412],
      [784, 441],
      [790, 489],
      [738, 474],
      [734, 491],
    ])
      d.disc("k6Metal", x, y, 36.5 * s, 2.4, 3, 6);
  }
  d.rod("k6Cast", [679, 219, -37], [679, 219, 37], 7.6, 7.6, 20);
  d.rod("k6Cast", [703, 277, -35], [703, 277, 35], 7.2, 7.2, 20);
  hull(
    "fender",
    [
      [643, 469, 475, 12],
      [649, 431, 463, 23],
      [670, 392, 429, 26],
      [697, 364, 403, 27],
      [720, 345, 385, 28],
      [747, 339, 360, 28],
      [786, 339, 351, 27],
      [817, 342, 352, 22],
      [845, 350, 353, 6],
    ],
    0.65,
  );
  d.rod("k6Cast", [337, 395, 0], [387, 340, 0], 6.5, 9, 20);
  const spring = [];
  for (let i = 0; i <= 110; i++) {
    const t = i / 110,
      a = t * Math.PI * 18;
    spring.push([
      344 + 35 * t + 5 * Math.sin(a),
      389 - 39 * t + 5 * Math.sin(a),
      8 * Math.cos(a),
    ]);
  }
  d.tube("k6Under", spring, 2.3, 100);
  for (const y of [477, 508])
    d.tube(
      "k6Pipe",
      [
        [159, y, -40],
        [225, y - 8, -41],
        [293, y - 21, -41],
        [359, y - 37, -39],
        [401, y - 44, -39],
      ],
      1.9,
      29,
    );
  d.tube(
    "k6Under",
    [
      [163, 473, -40],
      [220, 456, -42],
      [325, 430, -41],
      [368, 417, -38],
    ],
    3.6,
    22,
  );
  for (const s of [-1, 1]) {
    d.skin(
      "k6Pressed",
      [
        [226, 380],
        [235, 380],
        [262, 407],
        [275, 397],
        [297, 369],
        [305, 374],
        [281, 411],
        [265, 429],
        [250, 417],
      ],
      s,
      () => 48,
      { n: 3, thickness: 3 },
    );
    d.skin(
      "k6Pressed",
      [
        [368, 487],
        [376, 474],
        [398, 467],
        [409, 467],
        [440, 497],
        [458, 499],
        [458, 507],
        [437, 508],
        [412, 488],
        [403, 483],
        [391, 489],
      ],
      s,
      () => 52,
      { n: 3, thickness: 3 },
    );
    d.rod("k6Metal", [396, 500, 48 * s], [394, 501, 78 * s], 3.4, 3.3, 11);
    d.rod("rallyRubber", [395, 495, 57 * s], [394, 495, 76 * s], 3.8, 4, 10);
    d.rod("k6Metal", [257, 403, 49 * s], [253, 402, 68 * s], 3.6, 3.3, 10);
  }
  d.tube(
    "k6Pipe",
    [
      [469, 493, 18],
      [423, 513, 31],
      [395, 513, 42],
      [357, 502, 53],
      [302, 477, 61],
      [242, 440, 69],
    ],
    11,
    34,
  );
  b.mechanic("exhaust", () => exhaust(drawing));
}
function exhaust(d) {
  // The long oblique case is a flat-sided stamped can with a true recessed mouth.
  const rings = [
    [148, 400, 71, 19, 23],
    [155, 403, 73, 22, 26],
    [170, 409, 74, 25, 27],
    [199, 430, 74, 25, 28],
    [232, 453, 73, 25, 27],
    [261, 474, 69, 22, 25],
    [280, 488, 67, 17, 19],
    [291, 493, 63, 10, 13],
  ];
  function perimeter(row, a) {
    const [x, y, z, depth, w] = row,
      cs = Math.cos(a),
      sn = Math.sin(a);
    const rr = Math.sign(cs) * Math.abs(cs) ** 0.67 * depth;
    return [
      x - rr * 0.55,
      y + rr * 0.88,
      z + w * Math.sign(sn) * Math.abs(sn) ** 0.65,
    ];
  }
  function shell(k, rows) {
    for (let j = 0; j < rows.length - 1; j++)
      d.grid(
        k,
        2,
        28,
        (u, v) =>
          blend(
            perimeter(rows[j], v * tau),
            perimeter(rows[j + 1], v * tau),
            u,
          ),
        "muffler",
      );
  }
  shell("muffler", rings);
  const rolled = [
    [146, 399, 71, 20, 24.8],
    [150, 401, 73, 22, 26.5],
    [154, 403, 73, 22, 26.2],
  ];
  shell("k6Edges", rolled);
  const lip = [147, 399, 71, 11, 15],
    back = [159, 407, 71, 9, 12];
  d.grid(
    "k6Black",
    2,
    28,
    (u, v) => blend(perimeter(rolled[0], v * tau), perimeter(lip, v * tau), u),
    "muffler",
  );
  d.grid(
    "k6Under",
    2,
    28,
    (u, v) => blend(perimeter(lip, v * tau), perimeter(back, v * tau), u),
    "muffler",
  );
  d.oval(
    "k6Under",
    [160, 408, 71],
    [5.0, 9.0, 12.0],
    [-0.1, 0.2, -0.5],
    "muffler",
  );
  for (const [x, y] of [
    [209, 438],
    [215, 441],
  ]) {
    shell("k6Chrome", [
      [x, y, 74, 26.3, 27.5],
      [x + 2.1, y + 1.4, 74, 26.3, 27.5],
    ]);
  }
  d.skin(
    "k6Black",
    [
      [234, 425],
      [254, 430],
      [277, 444],
      [306, 462],
      [330, 483],
      [355, 500],
      [353, 514],
      [269, 507],
      [258, 499],
      [262, 478],
      [262, 465],
      [236, 448],
    ],
    1,
    (x, y) => 90 - 0.0014 * (x - 258) ** 2,
    { n: 5, thickness: 4, owner: "muffler" },
  );
  d.skin(
    "k6Edges",
    [
      [282, 474],
      [286, 475],
      [280, 489],
      [277, 488],
    ],
    1,
    () => 90.5,
    { n: 2, owner: "muffler" },
  );
  d.skin(
    "k6Edges",
    [
      [293, 480],
      [297, 481],
      [291, 494],
      [288, 493],
    ],
    1,
    () => 88.9,
    { n: 2, owner: "muffler" },
  );
  // Licence-bracket hugger behind the back tire with its two radial struts.
  for (const s of [-1, 1]) {
    d.rod("k6Cast", [161, 496, 46 * s], [55, 442, 39 * s], 4.5, 4.5, 12);
    d.rod("k6Cast", [161, 496, 46 * s], [66, 417, 38 * s], 3.5, 4.2, 12);
  }
  hullHugger(d);
}
function hullHugger(d) {
  const rows = [
    [80, 385, 20],
    [66, 399, 29],
    [54, 421, 33],
    [46, 443, 35],
    [43, 468, 32],
    [44, 482, 28],
  ];
  for (let j = 0; j < rows.length - 1; j++)
    d.grid("k6Black", 7, 5, (u, v) => {
      const [x, y, w] = blend(rows[j], rows[j + 1], v);
      return [x + 10 * (u - 0.5) ** 2, y, (u - 0.5) * 2 * w];
    });
}
