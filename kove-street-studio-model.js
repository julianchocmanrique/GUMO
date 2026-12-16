import { buildReferenceStudio, flank, side } from "./qjmotor-studio-chassis.js";
import {
  controls,
  exhaust,
  fairing,
  fender,
  headlight,
  plate,
  ribbons,
  screen,
  textDecal,
} from "./qjmotor-studio-panels.js";

// Dedicated profiles of the three Colombian street references. KOVE's eight
// rotating photographs distinguish the 350 beam frame from the 450 trellis.
const editions = {
  "kove-350r-2027-co": {
    type: "naked",
    wheelbase: 1370,
    base: 0xb4b7b7,
    graphic: 0xc82d32,
    ink: 0x34363a,
    cyl: 2,
    discs: [320, 220],
    fork: [381, 140],
    upperFork: "black",
    pivot: [238, 263],
    subframe: [160, 159],
    shock: [219, 207],
    engine: [284, 267],
    engineSize: 1.03,
    rimStripe: true,
    splitSpokes: true,
    belly: true,
    caseColour: 0x4c4c4e,
    colours: {
      nose: 0x55595c,
      tail: 0x36383a,
      muffler: 0x4d4e50,
      belly: 0x919495,
    },
  },
  "kove-350rr-2027-co": {
    type: "rr350",
    wheelbase: 1370,
    base: 0xe8e8e4,
    graphic: 0xca242b,
    ink: 0x303238,
    cyl: 2,
    dual: true,
    discs: [320, 220],
    fork: [380, 145],
    upperFork: "black",
    pivot: [239, 264],
    subframe: [155, 157],
    shock: [220, 205],
    engine: [285, 265],
    engineSize: 1.03,
    rimStripe: true,
    splitSpokes: true,
    belly: true,
    caseColour: 0x4c4c4e,
    colours: { muffler: 0x999c9f, belly: 0x414245 },
  },
  "kove-450rr-2027-co": {
    type: "rr450",
    wheelbase: 1385,
    base: 0xe8e7e3,
    graphic: 0xb62931,
    ink: 0x34363a,
    cyl: 4,
    dual: true,
    discs: [300, 220],
    fork: [384, 145],
    upperFork: "black",
    pivot: [248, 262],
    subframe: [154, 162],
    shock: [220, 207],
    engine: [296, 269],
    engineSize: 1.12,
    spokes: 5,
    belly: true,
    caseColour: 0x8f836d,
    colours: { muffler: 0xb9baba, belly: 0xe0dfda },
  },
};

function upper(ctx, big, naked) {
  const { d } = ctx;
  // The rider and pillion pads are independently shaped on the white Koves.
  const lift = big ? 7 : 0;
  d.loft(
    "seat",
    [
      [132, 147 + lift, 151 + lift, 5],
      [149, 151 + lift, 164 + lift, 16],
      [174, 158 + lift, 174 + lift, 23],
      [196, 164 + lift, 181 + lift, 25],
      [221, 167 + lift, 183 + lift, 25],
      [242, 160 + lift, 178 + lift, 20],
      [253, 153 + lift, 165 + lift, 10],
    ],
    0.58,
  );
  d.loft(
    "seat",
    [
      [98, 134 + lift, 137 + lift, 3],
      [113, 132 + lift, 140 + lift, 15],
      [135, 134 + lift, 145 + lift, 22],
      [153, 138 + lift, 153 + lift, 21],
      [162, 147 + lift, 157 + lift, 9],
    ],
    0.56,
  );
  d.loft(
    "tail",
    [
      [86, 133 + lift, 136 + lift, 4],
      [104, 138 + lift, 148 + lift, 15],
      [129, 144 + lift, 161 + lift, 23],
      [150, 150 + lift, 173 + lift, 26],
      [169, 160 + lift, 183 + lift, 24],
      [200, 176 + lift, 196 + lift, 23],
      [229, 172 + lift, 191 + lift, 20],
    ],
    0.62,
  );
  d.loft(
    "red",
    [
      [91, 136 + lift, 139 + lift, 4],
      [106, 139 + lift, 147 + lift, 14],
      [121, 147 + lift, 152 + lift, 18],
    ],
    0.57,
  );
  for (const s of [-1, 1]) {
    const paint = naked ? "plastic" : "tail";
    d.skin(
      paint,
      [
        [93, 141 + lift],
        [119, 142 + lift],
        [147, 147 + lift],
        [158, 154 + lift],
        [148, 156 + lift],
        [124, 151 + lift],
        [103, 146 + lift],
      ],
      s,
      (x) => 10 + (x - 92) * 0.24,
      { n: 4, owner: "tail", thickness: 1.4 },
    );
    d.tube(
      "iron",
      [
        [154, 216, 26],
        [177, 205, 28],
        [199, 201, 26],
        [209, 209, 23],
      ].map((p) => side(p, s)),
      2.3,
      16,
    );
    d.skin(
      "steel",
      [
        [184, 252],
        [198, 247],
        [216, 251],
        [227, 257],
        [223, 263],
        [215, 261],
        [200, 257],
        [192, 264],
        [185, 265],
      ],
      s,
      () => 29,
      { n: 3, thickness: 2 },
    );
  }
  const high = big ? 9 : 0;
  d.loft(
    "tank",
    [
      [229, 172 + high, 183 + high, 12],
      [242, 155 + high, 183 + high, 26],
      [259, 137 + high, 176 + high, 36],
      [277, 126 + high, 170 + high, 39],
      [297, 126 + high, 165 + high, 39],
      [319, 131 + high, 161 + high, 37],
      [340, 140 + high, 166 + high, 28],
      [352, 146 + high, 161 + high, 11],
    ],
    0.62,
  );
  d.rod("iron", [285, 126 + high, 0], [285, 125 + high, 0], 5.4, 5.4, 24);
  d.loft(
    "black",
    [
      [165, 177, 186, 10],
      [198, 180, 204, 23],
      [235, 172, 207, 24],
      [270, 161, 208, 30],
      [316, 153, 211, 31],
      [348, 151, 199, 24],
      [374, 151, 174, 13],
    ],
    0.6,
  );
  for (const s of [-1, 1]) {
    ribbons(
      d,
      "tank",
      [
        [
          [236, 170 + high, 20],
          [251, 150 + high, 33],
          [274, 132 + high, 38],
          [298, 131 + high, 39],
          [326, 139 + high, 34],
        ],
        [
          [238, 175 + high, 27],
          [253, 160 + high, 37],
          [275, 147 + high, 41],
          [302, 145 + high, 42],
          [327, 145 + high, 34],
        ],
        [
          [244, 179 + high, 28],
          [263, 177 + high, 33],
          [285, 169 + high, 37],
          [307, 155 + high, 39],
          [327, 148 + high, 33],
        ],
      ],
      s,
    );
    textDecal(
      ctx,
      "KOVE",
      "ko-tank",
      [299, 141 + high, 41.9],
      22,
      4.8,
      s,
      "tank",
      -0.1,
    );
  }
  plate(d, [
    [55, 174 + lift, 178 + lift, 6],
    [67, 171 + lift, 176 + lift, 10],
    [95, 164 + lift, 170 + lift, 10],
    [131, 154 + lift, 165 + lift, 12],
  ]);
}
function radiator(d, x, y, w, hh) {
  return d.mechanic("cooling", () => radiatorSurfaces(d, x, y, w, hh));
}

function radiatorSurfaces(d, x, y, w, hh) {
  d.grid("silver", 10, 12, (u, v) => [x - v * 12, y + v * hh, (2 * u - 1) * w]);
  for (let j = 0; j < 21; j++) {
    const t = j / 20;
    d.rod(
      "iron",
      [x + 0.35 - t * 12, y + t * hh, -w],
      [x + 0.35 - t * 12, y + t * hh, w],
      0.45,
      0.45,
      8,
    );
  }
  for (const s of [-1, 1])
    d.rod("black", [x, y, w * s], [x - 12, y + hh, w * s], 2.2, 2.2, 12);
}
function naked(ctx) {
  const { d } = ctx;
  upper(ctx, false, true);
  fairing(d, {
    owner: "panels",
    cx: 344,
    cy: 165,
    depth: 35,
    tip: 6,
    outline: [
      [258, 156],
      [270, 137],
      [284, 127],
      [301, 131],
      [320, 141],
      [340, 149],
      [362, 158],
      [378, 169],
      [371, 181],
      [353, 182],
      [345, 189],
      [336, 218],
      [329, 221],
      [322, 199],
      [315, 179],
      [297, 164],
      [278, 157],
    ],
    graphics: [
      [
        "plastic",
        [
          [265, 148],
          [277, 136],
          [290, 136],
          [311, 144],
          [326, 154],
          [316, 166],
          [320, 182],
          [305, 170],
          [286, 160],
          [275, 157],
        ],
      ],
      [
        "graphic",
        [
          [319, 166],
          [332, 160],
          [355, 168],
          [363, 171],
          [352, 170],
          [335, 166],
          [326, 170],
          [332, 193],
          [336, 211],
          [330, 203],
        ],
      ],
      [
        "ink",
        [
          [346, 169],
          [369, 169],
          [378, 174],
          [365, 180],
          [348, 179],
          [340, 184],
          [337, 202],
          [334, 181],
        ],
      ],
    ],
  });
  fairing(d, {
    owner: "panels",
    finish: "plastic",
    cx: 352,
    cy: 210,
    depth: 27,
    tip: 3,
    outline: [
      [348, 178],
      [369, 179],
      [376, 191],
      [363, 224],
      [352, 247],
      [343, 243],
      [343, 220],
    ],
  });
  for (const s of [-1, 1]) {
    d.skin(
      "frame",
      [
        [210, 211],
        [222, 194],
        [248, 181],
        [284, 179],
        [294, 180],
        [281, 190],
        [246, 205],
        [224, 220],
      ],
      s,
      () => 26,
      { n: 4, thickness: 4 },
    );
    d.tube(
      "graphic",
      [
        [175, 178, 23],
        [196, 189, 25],
        [216, 197, 25],
        [234, 199, 25],
      ].map((p) => side(p, s)),
      0.7,
      14,
      "tail",
    );
  }
  headlight(d, {
    x: 413,
    y: 191,
    width: 17,
    height: 49,
    rake: 23,
    form: "naked",
    depth: 10,
  });
  d.loft(
    "nose",
    [
      [380, 148, 159, 10],
      [391, 147, 170, 14],
      [405, 170, 187, 13],
      [414, 182, 190, 6],
    ],
    0.58,
  );
  d.oval("lens", [407, 170, 0], [4.4, 11, 10], [0, 0, 0.36], "nose");
  d.oval("led", [409.5, 168, 0], [2.2, 6.4, 7.8], [0, 0, 0.32], "nose");
  controls(d, {
    base: [371, 141],
    ends: [-17, -27, 64],
    mirrorH: 55,
    mirrorX: -12,
  });
  for (const s of [-1, 1]) {
    d.skin(
      "iron",
      [
        [216, 208],
        [248, 186],
        [282, 175],
        [302, 177],
        [289, 185],
        [261, 195],
        [232, 214],
      ],
      s,
      () => 30,
      { n: 4, thickness: 3 },
    );
    d.tube(
      "frame",
      [
        [222, 251, 29],
        [241, 219, 30],
        [266, 215, 30],
        [293, 194, 30],
        [318, 182, 23],
      ].map((p) => side(p, s)),
      2.8,
      15,
    );
    d.skin(
      "silver",
      [
        [309, 236],
        [317, 228],
        [328, 229],
        [323, 257],
        [314, 260],
      ],
      s,
      () => 32,
      { n: 3, thickness: 2.7 },
    );
  }
  radiator(d, 355, 197, 24, 55);
  fender(
    d,
    "fender",
    [
      [376, 235, 4],
      [393, 222, 12],
      [418, 213, 15],
      [444, 212, 15],
      [470, 215, 12],
      [485, 219, 3],
    ],
    [
      [
        [
          [414, 219],
          [431, 217],
          [433, 232],
          [438, 255],
          [428, 260],
          [417, 240],
        ],
        15,
      ],
    ],
  );
  d.loft(
    "belly",
    [
      [246, 295, 303, 16],
      [273, 298, 316, 26],
      [305, 300, 319, 28],
      [335, 291, 318, 27],
      [352, 279, 317, 18],
    ],
    0.59,
  );
  exhaust(d, {
    from: [197, 291, 24],
    to: [115, 242, 30],
    width: 10.8,
    pipe: [
      [281, 305, 12],
      [246, 312, 22],
      [211, 305, 23],
      [197, 291, 24],
    ],
  });
}
function racing(ctx) {
  const { d, e } = ctx,
    big = e.type === "rr450";
  upper(ctx, big, false);
  if (big)
    for (const s of [-1, 1]) {
      for (const pts of [
        [
          [333, 177, 22],
          [285, 196, 26],
          [256, 211, 25],
          [249, 264, 25],
        ],
        [
          [325, 180, 25],
          [298, 202, 29],
          [266, 205, 27],
          [254, 245, 25],
        ],
        [
          [255, 212, 25],
          [282, 220, 28],
          [300, 201, 28],
        ],
      ])
        d.tube(
          "graphic",
          pts.map((p) => side(p, s)),
          3.2,
          14,
        );
    }
  const colourZ = fairing(
    d,
    big
      ? {
          owner: "panels",
          cx: 354,
          cy: 208,
          depth: 44,
          tip: 8,
          outline: [
            [263, 226],
            [282, 211],
            [311, 196],
            [326, 183],
            [345, 176],
            [390, 177],
            [408, 162],
            [433, 151],
            [442, 161],
            [454, 172],
            [463, 182],
            [454, 195],
            [438, 202],
            [419, 211],
            [398, 229],
            [385, 247],
            [375, 270],
            [370, 292],
            [370, 324],
            [353, 320],
            [342, 304],
            [314, 291],
            [288, 283],
            [268, 281],
          ],
          holes: [
            [
              [278, 238],
              [294, 242],
              [312, 249],
              [323, 259],
              [324, 274],
              [318, 284],
              [300, 286],
              [283, 279],
            ],
          ],
          graphics: [
            [
              "ink",
              [
                [307, 218],
                [332, 207],
                [357, 194],
                [376, 191],
                [357, 207],
                [331, 219],
                [315, 222],
              ],
            ],
            [
              "graphic",
              [
                [294, 230],
                [322, 236],
                [345, 241],
                [348, 246],
                [326, 243],
              ],
            ],
          ],
        }
      : {
          owner: "panels",
          cx: 348,
          cy: 200,
          depth: 43,
          tip: 8,
          outline: [
            [243, 197],
            [253, 181],
            [272, 171],
            [304, 166],
            [331, 164],
            [359, 164],
            [387, 159],
            [403, 148],
            [423, 136],
            [444, 147],
            [458, 162],
            [470, 182],
            [465, 193],
            [444, 200],
            [424, 209],
            [395, 220],
            [379, 236],
            [367, 252],
            [364, 280],
            [365, 300],
            [346, 293],
            [328, 277],
            [310, 249],
            [294, 234],
            [263, 218],
          ],
          graphics: [
            [
              "graphic",
              [
                [245, 196],
                [264, 181],
                [288, 177],
                [306, 167],
                [327, 169],
                [351, 173],
                [394, 182],
                [365, 187],
                [316, 193],
                [281, 201],
                [262, 208],
                [299, 219],
                [328, 230],
                [311, 231],
                [269, 220],
                [248, 208],
              ],
            ],
            [
              "ink",
              [
                [329, 215],
                [353, 205],
                [383, 196],
                [371, 207],
                [344, 221],
              ],
            ],
            [
              "graphic",
              [
                [330, 243],
                [354, 253],
                [361, 262],
                [349, 258],
              ],
            ],
          ],
        },
  );
  for (const s of [-1, 1]) {
    const nose = big
      ? [
          [
            [327, 168, 18],
            [358, 163, 21],
            [386, 164, 18],
            [408, 154, 20],
            [423, 138, 12],
          ],
          [
            [327, 175, 29],
            [357, 174, 37],
            [389, 177, 38],
            [412, 164, 30],
            [433, 151, 16],
          ],
          [
            [329, 183, 34],
            [357, 185, 41],
            [390, 185, 42],
            [417, 174, 34],
            [440, 162, 21],
          ],
        ]
      : [
          [
            [320, 158, 16],
            [345, 157, 20],
            [370, 159, 22],
            [391, 148, 21],
            [418, 123, 10],
          ],
          [
            [320, 165, 30],
            [346, 167, 36],
            [373, 169, 38],
            [400, 158, 32],
            [431, 138, 18],
          ],
          [
            [323, 173, 35],
            [347, 176, 41],
            [374, 178, 42],
            [407, 167, 36],
            [441, 151, 21],
          ],
        ];
    ribbons(d, "nose", nose, s);
    const top = big
      ? [
          [421, 134, 10],
          [430, 143, 15],
          [445, 158, 19],
          [455, 175, 12],
          [461, 184, 0],
        ]
      : [
          [417, 118, 10],
          [427, 129, 16],
          [443, 145, 19],
          [459, 166, 12],
          [469, 184, 0],
        ];
    const mid = top.map(([x, y, z], j) => [
      x - 3,
      y + 3,
      z + (j === 4 ? 7 : 10),
    ]);
    const low = top.map(([x, y, z], j) => [
      x - 9,
      y + 10,
      z + (j === 4 ? 18 : 19),
    ]);
    ribbons(d, "nose", [top, mid, low], s);
    textDecal(
      ctx,
      big ? "450 RR" : "350 RR",
      "ko-rr",
      [315, big ? 233 : 240, colourZ(315, big ? 233 : 240) + 1.1],
      33,
      5.6,
      s,
      flank(s),
      -0.27,
    );
  }
  // Stepped upper ridge and the inset blade under each intake are substantial
  // body shapes. Their returns catch the light viewed from three quarters.
  for (const s of [-1, 1]) {
    if (big) {
      ribbons(
        d,
        flank(s),
        [
          [
            [271, 223, 32],
            [309, 205, 37],
            [342, 185, 40],
            [375, 178, 40],
            [414, 174, 34],
            [446, 182, 25],
          ],
          [
            [270, 229, 33],
            [309, 212, 39],
            [343, 193, 43],
            [379, 187, 45],
            [414, 181, 37],
            [445, 185, 27],
          ],
          [
            [274, 231, 32],
            [311, 217, 38],
            [343, 202, 42],
            [382, 193, 43],
            [417, 185, 34],
            [446, 186, 25],
          ],
        ],
        s,
      );
      ribbons(
        d,
        "plastic",
        [
          [
            [312, 216, 41],
            [333, 208, 44],
            [354, 199, 43],
            [370, 194, 42],
          ],
          [
            [320, 219, 42],
            [337, 214, 45],
            [353, 209, 45],
            [370, 195, 42],
          ],
        ],
        s,
        flank(s),
      );
    } else {
      ribbons(
        d,
        flank(s),
        [
          [
            [259, 197, 39],
            [299, 187, 43],
            [341, 183, 43],
            [385, 182, 41],
            [421, 177, 37],
            [451, 179, 27],
          ],
          [
            [262, 203, 40],
            [300, 195, 44],
            [343, 191, 46],
            [386, 190, 44],
            [421, 183, 38],
            [451, 182, 28],
          ],
          [
            [273, 209, 39],
            [303, 200, 43],
            [344, 196, 44],
            [388, 193, 41],
            [423, 186, 34],
            [451, 182, 27],
          ],
        ],
        s,
      );
      ribbons(
        d,
        "plastic",
        [
          [
            [330, 214, 43],
            [351, 207, 45],
            [374, 200, 45],
            [387, 199, 41],
          ],
          [
            [337, 216, 43],
            [355, 215, 45],
            [374, 207, 44],
            [387, 200, 41],
          ],
        ],
        s,
        flank(s),
      );
    }
    // Visible lip of the side opening and its return to the underside.
    ribbons(
      d,
      flank(s),
      [
        [
          [347, 269, 35],
          [357, 256, 37],
          [372, 235, 40],
          [396, 216, 38],
          [429, 205, 32],
        ],
        [
          [354, 279, 32],
          [365, 256, 36],
          [382, 236, 40],
          [403, 219, 36],
          [434, 205, 27],
        ],
        [
          [360, 288, 26],
          [371, 260, 29],
          [386, 241, 32],
          [405, 221, 29],
          [438, 203, 22],
        ],
      ],
      s,
    );
    const dx = big ? -6 : 0,
      dy = big ? -1 : 0;
    ribbons(
      d,
      "black",
      [
        [
          [469 + dx, 181 + dy, 3],
          [466 + dx, 180 + dy, 13],
          [460 + dx, 176 + dy, 24],
          [449 + dx, 169 + dy, 33],
        ],
        [
          [471 + dx, 187 + dy, 7],
          [469 + dx, 188 + dy, 16],
          [463 + dx, 186 + dy, 27],
          [450 + dx, 171 + dy, 33],
        ],
      ],
      s,
      "nose",
    );
    ribbons(
      d,
      "lens",
      [
        [
          [470 + dx, 184 + dy, 7],
          [468 + dx, 183 + dy, 15],
          [463 + dx, 179 + dy, 25],
          [453 + dx, 173 + dy, 31],
        ],
        [
          [471 + dx, 186 + dy, 8],
          [469 + dx, 186 + dy, 16],
          [464 + dx, 184 + dy, 26],
          [453 + dx, 174 + dy, 31],
        ],
      ],
      s,
      "nose",
    );
    d.tube(
      "steel",
      [
        [471 + dx, 184 + dy, 7],
        [468 + dx, 182 + dy, 16],
        [463 + dx, 179 + dy, 25],
        [453 + dx, 173 + dy, 31],
      ].map((p) => side(p, s)),
      0.43,
      10,
      "nose",
    );
    if (!ctx.b.mats.koDecal)
      ctx.b.decal(
        "koDecal",
        big ? "KOVE" : "350 RR",
        "italic bold 116px Arial",
        "#48494a",
      );
    if (big)
      textDecal(
        ctx,
        "KOVE",
        "koDecal",
        [298, 309, 35.9],
        44,
        9,
        s,
        "belly",
        -0.14,
      );
    else
      textDecal(
        ctx,
        "350 RR",
        "koDecal",
        [327, 240, colourZ(327, 240) + 1.7],
        28,
        6,
        s,
        flank(s),
        -0.25,
      );
  }
  headlight(d, {
    x: big ? 463 : 470,
    y: big ? 191 : 192,
    width: big ? 34 : 31,
    height: big ? 30 : 31,
    rake: big ? 15 : 25,
    form: "sport",
    depth: 13,
  });
  screen(
    d,
    big
      ? [
          [445, 164, 25],
          [436, 142, 28],
          [420, 118, 27],
          [399, 99, 18],
          [391, 95, 13],
        ]
      : [
          [444, 158, 22],
          [432, 137, 28],
          [417, 115, 26],
          [402, 96, 20],
          [396, 90, 12],
        ],
  );
  controls(d, { base: [379, 144], ends: [-8, -12, 51], mirrors: false });
  // Both faired models have cowl-mounted mirrors separate from the clip-ons.
  for (const s of [-1, 1]) {
    d.rod(
      "black",
      [420, 140, 23 * s],
      [429, 122, (d.halfWidth - 17) * s],
      1.4,
      1.4,
      10,
    );
    d.oval(
      "plastic",
      [433, 115, (d.halfWidth - 12) * s],
      [4.7, 10.2, 11.5],
      [0, 0, -0.27],
      "nose",
    );
    d.oval(
      "mirror",
      [430, 114, (d.halfWidth - 11.8) * s],
      [2.3, 8.2, 10.1],
      [0, 0, -0.27],
      "nose",
    );
  }
  d.loft(
    "belly",
    [
      [190, 303, 311, 8],
      [211, 304, 324, 20],
      [251, 302, 324, 26],
      [288, 295, 323, 28],
      [326, 288, 324, 30],
      [big ? 369 : 373, 298, 326, 23],
    ],
    0.54,
  );
  if (big)
    fairing(d, {
      owner: "belly",
      cx: 289,
      cy: 307,
      depth: 32,
      tip: 6,
      outline: [
        [198, 313],
        [228, 302],
        [245, 293],
        [257, 279],
        [262, 252],
        [270, 246],
        [277, 261],
        [279, 279],
        [299, 286],
        [332, 287],
        [364, 301],
        [369, 326],
        [340, 323],
        [306, 325],
        [269, 325],
        [241, 323],
        [216, 320],
      ],
      graphics: [
        [
          "ink",
          [
            [275, 296],
            [288, 297],
            [301, 310],
            [297, 311],
            [281, 305],
          ],
        ],
        [
          "ink",
          [
            [307, 302],
            [322, 306],
            [330, 314],
            [322, 315],
          ],
        ],
        [
          "ink",
          [
            [339, 313],
            [365, 320],
            [365, 322],
            [347, 318],
          ],
        ],
      ],
    });
  radiator(d, 379, 199, 22, 47);
  fender(
    d,
    "fender",
    [
      [380, 235, 3],
      [398, 219, 11],
      [418, 212, 15],
      [443, 212, 15],
      [465, 215, 13],
      [484, 220, 3],
    ],
    [
      [
        [
          [409, 219],
          [425, 217],
          [431, 230],
          [434, 256],
          [426, 257],
          [417, 240],
        ],
        15,
      ],
    ],
  );
  exhaust(
    d,
    big
      ? {
          from: [239, 310, 24],
          to: [187, 294, 30],
          width: 7.5,
          shield: [
            [0.02, 0, 3],
            [0.25, 0, 7],
            [0.78, 0, 7],
            [0.95, 0, 4],
          ],
          pipe: [
            [285, 314, 13],
            [254, 314, 22],
            [239, 310, 24],
          ],
        }
      : {
          from: [186, 291, 22],
          to: [125, 233, 33],
          width: 11,
          shield: [
            [0.01, 0, 3],
            [0.25, 0, 7],
            [0.68, 0, 9],
            [0.94, 0, 4],
          ],
          pipe: [
            [276, 305, 13],
            [235, 314, 22],
            [205, 306, 22],
            [186, 291, 22],
          ],
        },
  );
}

export function createKoveStreetStudioBike(m) {
  const profile = editions[m.id];
  if (!profile) throw new Error("Edición KOVE de calle sin perfil: " + m.id);
  return buildReferenceStudio(
    m,
    {
      ...profile,
      description:
        "Reconstrucción exterior basada en las ocho vistas del fabricante de la KOVE " +
        m.model +
        ". La geometría y los colores reproducen la variante principal de la ficha colombiana.",
    },
    profile.type === "naked" ? naked : racing,
  );
}
