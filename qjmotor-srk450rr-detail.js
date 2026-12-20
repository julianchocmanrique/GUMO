import { flank, side } from "./qjmotor-studio-chassis.js";
import { controls, ribbons, screen } from "./qjmotor-studio-panels.js";

function materialSet(b) {
  b.material("rr-duct", 0x111519, 0.21, 0.54);
  b.material("rr-optic", 0x43515b, 0.53, 0.19);
  b.material("rr-lens", 0xb1c3ce, 0.14, 0.14, {
    transparent: true,
    opacity: 0.19,
    depthWrite: false,
  });
  b.material("rr-light-guide", 0xdfe9ed, 0.25, 0.25, {
    emissive: 0xbac9d3,
    emissiveIntensity: 0.32,
  });
  b.material("rr-stop", 0x9e1220, 0.4, 0.23, {
    emissive: 0xa91624,
    emissiveIntensity: 0.3,
  });
  b.material("rr-stop-guide", 0xe3313e, 0.28, 0.23, {
    emissive: 0xbd1f2c,
    emissiveIntensity: 0.56,
  });
}

const brow = [
  [472, 184, 7],
  [465, 173, 20],
  [445, 160, 35],
  [426, 154, 47],
  [413, 157, 53],
];
const sill = [
  [475, 195, 8],
  [463, 195, 25],
  [445, 190, 40],
  [427, 181, 50],
  [415, 166, 56],
];

export function buildSrk450Front({ b, d }) {
  materialSet(b);
  for (const s of [-1, 1]) {
    ribbons(
      d,
      "nose",
      [
        [
          [475, 188, 0],
          [463, 163, 6],
          [444, 142, 13],
          [426, 123, 20],
          [406, 119, 26],
        ],
        brow,
        [
          [470, 185, 10],
          [462, 170, 24],
          [445, 155, 37],
          [424, 148, 48],
          [409, 149, 51],
        ],
      ],
      s,
    );
    ribbons(
      d,
      "nose",
      [
        [
          [407, 118, 24],
          [407, 127, 34],
          [409, 143, 43],
          [410, 151, 47],
          [413, 157, 53],
        ],
        [
          [388, 127, 26],
          [392, 139, 33],
          [397, 147, 40],
          [401, 154, 46],
          [407, 160, 51],
        ],
        [
          [367, 145, 28],
          [380, 147, 36],
          [393, 152, 42],
          [402, 159, 44],
          [413, 165, 49],
        ],
      ],
      s,
    );
    // The winglet is tied to the corresponding painted panel.
    const owner = flank(s);
    ribbons(
      d,
      "rr-duct",
      [
        [
          [394, 194, 39],
          [410, 187, 43],
          [435, 185, 38],
          [454, 190, 25],
        ],
        [
          [399, 202, 48],
          [421, 195, 52],
          [443, 191, 44],
          [455, 191, 25],
        ],
        [
          [402, 205, 50],
          [423, 199, 53],
          [445, 195, 44],
          [455, 193, 24],
        ],
      ],
      s,
      owner,
    );
    ribbons(
      d,
      "plastic",
      [
        [
          [404, 210, 39],
          [418, 203, 43],
          [433, 196, 40],
          [444, 193, 33],
        ],
        [
          [410, 212, 46],
          [423, 205, 47],
          [435, 201, 43],
          [445, 195, 35],
        ],
      ],
      s,
      owner,
      16,
    );
    b.mechanic("headlights", () => {
      ribbons(d, "rr-duct", [brow, sill], s);
      const inner = (a, i) => a.map(([x, y, z]) => [x - 4, y + i, z - 2]);
      ribbons(d, "rr-duct", [brow, inner(brow, 2), inner(sill, -2), sill], s);
      const recess = [
        [469, 190, 13],
        [461, 186, 24],
        [447, 177, 36],
        [432, 168, 47],
        [420, 164, 51],
      ];
      ribbons(
        d,
        "rr-optic",
        [recess, recess.map(([x, y, z]) => [x + 1.2, y + 4.3, z - 0.9])],
        s,
      );
      const guide = [
        [474, 194, 7],
        [463, 195, 25],
        [445, 190, 41],
        [428, 183, 51],
        [418, 173, 56],
        [415, 161, 57],
        [413, 152, 55],
      ];
      ribbons(
        d,
        "rr-light-guide",
        [
          guide,
          guide.map(([x, y, z], i) => [
            x + 0.9,
            y + (i < 3 ? 2 : 1),
            z + (i < 3 ? 0.7 : 2.1),
          ]),
        ],
        s,
        "rr-light-guide",
        29,
      );
      const lens = (rows) => rows.map(([x, y, z]) => [x + 0.35, y, z + 0.35]);
      ribbons(
        d,
        "rr-lens",
        [
          lens(brow),
          lens(sill).map(([x, y, z]) => [x - 1.4, y - 2.3, z - 0.5]),
        ],
        s,
        "rr-lens",
        20,
      );
    });
    ribbons(
      d,
      "nose",
      [
        sill,
        [
          [473, 200, 0],
          [460, 201, 19],
          [443, 196, 33],
          [424, 186, 45],
          [409, 169, 54],
        ],
      ],
      s,
    );
  }
  b.mechanic("windscreen", () =>
    screen(
      d,
      [
        [451, 157, 21],
        [439, 137, 29],
        [421, 112, 28],
        [405, 88, 24],
        [393, 76, 18],
      ],
      "screen",
    ),
  );

  controls(
    { ...d, halfWidth: d.halfWidth * 0.81 },
    {
      base: [391, 149],
      ends: [-15, -8, 59],
      mirrors: false,
    },
  );
  b.mechanic("controls", () => {
    for (const s of [-1, 1]) {
      const path = [
        [424, 142, 37],
        [419, 129, 46],
        [409, 111, 60],
        [402, 105, 69],
      ];
      d.tube(
        "black",
        path.map((p) => side(p, s)),
        1.9,
        18,
      );
      d.oval(
        "plastic",
        [400, 102, 76 * s],
        [4.8, 6.8, 12.9],
        [s * 0.4, 0.18, 0.22],
      );
      d.oval(
        "mirror",
        [396.6, 101.5, 75.8 * s],
        [1.7, 5.1, 10.9],
        [s * 0.39, 0.18, 0.21],
      );
    }
  });
}

export function buildSrk450Stop({ b, d }) {
  b.mechanic("tail", () => {
    for (const s of [-1, 1]) {
      const outer = [
        [68, 135, 9],
        [68, 139, 16],
        [68, 146, 22],
        [73, 153, 21],
        [80, 158, 17],
      ];
      const inner = [
        [65, 141, 8],
        [65, 144, 12],
        [65, 148, 16],
        [69, 153, 16],
        [77, 157, 13],
      ];
      ribbons(
        d,
        "rr-duct",
        [
          outer.map(([x, y, z]) => [x + 2.8, y - 2, z + 1.5]),
          inner.map(([x, y, z]) => [x + 3.5, y + 1.5, z - 1.4]),
        ],
        s,
      );
      ribbons(d, "rr-stop", [outer, inner], s, "rr-stop", 26);
      ribbons(
        d,
        "rr-stop-guide",
        [
          outer.map(([x, y, z]) => [x - 0.5, y + 1, z - 0.7]),
          inner.map(([x, y, z]) => [x - 0.5, y - 1, z + 0.7]),
        ],
        s,
        "rr-stop-guide",
        26,
      );
    }
    d.grid("rr-stop", 5, 13, (u, v) => [
      64 + v * 4,
      130 + v * 29,
      (u - 0.5) * 4.1,
    ]);
    d.grid("rr-stop-guide", 5, 13, (u, v) => [
      63.62 + v * 4,
      131 + v * 27,
      (u - 0.5) * 2.65,
    ]);
  });
}
