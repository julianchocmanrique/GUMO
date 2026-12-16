import * as THREE from "./vendor/three.module.js";

// Shape stations use the same 1,380 mm drawing scale as the running gear.
// Front and three-quarter references show the black vertical intake below the
// central position light and a faceted reflector inside each swept aperture.
const unit = 1.38 / 590;
const point = (x, y, z) =>
  new THREE.Vector3((x - 460) * unit, (515 - y) * unit, z * unit);
const upper = [
  [720, 130, 80],
  [738, 136, 76],
  [758, 145, 64],
  [780, 160, 46],
  [795, 178, 28],
  [805, 197, 16],
];
const lower = [
  [720, 133, 81],
  [733, 157, 87],
  [751, 180, 85],
  [772, 190, 68],
  [792, 197, 44],
  [804, 200, 17],
];

function outline(points, side) {
  return new THREE.CatmullRomCurve3(
    points.map(([x, y, z]) => point(x, y, side * z)),
    false,
    "centripetal",
  );
}

function reflector(b, side) {
  const top = outline(upper, side);
  const bottom = outline(lower, side);
  const shell = (u, v, offset = 0) => {
    const p = top.getPoint(u).lerp(bottom.getPoint(u), v);
    const sweep = Math.sin(Math.PI * v) * Math.sin(Math.PI * u);
    const fill = 2.1 * sweep + offset;
    p.z += side * unit * fill;
    p.x += unit * 0.58 * fill;
    return p;
  };
  b.grid("black", shell, 36, 14);
  const housing = (u, v, depth) => {
    const p = shell(u, v);
    const taper = Math.sin(Math.PI * u);
    p.x -= unit * (3 + 15 * taper) * depth;
    p.z -= side * unit * (2 + 7 * taper) * depth;
    return p;
  };
  b.grid("innerCowl", (u, v) => housing(u, 0, v), 24, 5);
  b.grid("innerCowl", (u, v) => housing(u, 1, v), 24, 5);
  b.grid("black", (u, v) => housing(u, v, 1), 24, 9);
  const connector = housing(0.43, 0.55, 1);
  b.box(
    "black",
    [connector.x / unit + 457, 515 - connector.y / unit, connector.z / unit],
    [8.5, 6.4, 7.8],
    -0.18,
  );
  // Three reflector facets occupy separate radial bowls to avoid the baked
  // specular pattern and UV stretches of the old photographic projection.
  for (const [from, to, material] of [
    [0.074, 0.287, "r06ReflectorOuter"],
    [0.29, 0.544, "r06Reflector"],
    [0.547, 0.775, "r06Reflector"],
    [0.778, 0.945, "r06ReflectorOuter"],
  ]) {
    b.grid(
      material,
      (u, v) => {
        const inner = 0.095 + 0.06 * (1 - Math.sin(Math.PI * u));
        const bowl = Math.sin(Math.PI * u) * Math.sin(Math.PI * v);
        return shell(
          THREE.MathUtils.lerp(from, to, u),
          inner + v * (1 - 2 * inner),
          0.85 - 0.33 * bowl,
        );
      },
      12,
      9,
    );
  }
  for (const [u, radius] of [
    [0.43, 3.6],
    [0.66, 3.25],
  ]) {
    const p = shell(u, 0.53, 1.02);
    const x = p.x / unit + 460;
    const y = 515 - p.y / unit;
    const z = p.z / unit;
    b.ball(
      "blackGloss",
      [x, y, z],
      [radius + 1.0, radius + 0.7, 1.9],
      [0, side * 0.36, -0.33],
    );
    b.ball(
      "projector",
      [x + 0.32, y - 0.15, z + side * 1.28],
      [radius - 0.7, radius - 0.65, 1.84],
      [0, side * 0.36, -0.33],
    );
  }
  // Narrow collimating ridges follow the molded curve and catch the studio
  // even when the wire-free compatible renderer simplifies the lens.
  for (const [center, span] of [
    [0.323, 0.18],
    [0.578, 0.14],
  ]) {
    for (let rib = 0; rib < 5; rib++) {
      const from = center + (rib * span) / 5;
      b.grid(
        "r06ReflectorOuter",
        (u, v) => {
          const start = from + 0.011 * (2 * v - 1) ** 2;
          return shell(start + 0.0034 * u, 0.17 + 0.63 * v, 0.98);
        },
        2,
        9,
      );
    }
  }
  b.grid(
    "clearLens",
    (u, v) =>
      shell(u, v, 1.25 + 1.8 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v)),
    36,
    14,
  );
}

function cheek(b, side) {
  const roof = [
    [660, 120, 35],
    [682, 117, 56],
    [711, 118, 56],
    [746, 131, 39],
    [776, 146, 22],
    [795, 170, 10],
  ];
  const brow = [
    [706, 124, 68],
    [732, 129, 68],
    [754, 137, 55],
    [772, 148, 36],
    [795, 174, 19],
    [806, 191, 9],
  ];
  b.panel("nose", [roof, brow, upper], side, 35, 9);
  b.panel(
    "nose",
    [
      lower,
      [
        [717, 138, 82],
        [730, 164, 90],
        [748, 185, 89],
        [769, 195, 73],
        [791, 203, 50],
        [805, 204, 18],
      ],
      [
        [703, 159, 77],
        [719, 177, 88],
        [743, 188, 91],
        [765, 201, 77],
        [791, 208, 52],
        [807, 209, 12],
      ],
    ],
    side,
    38,
    8,
  );
  // The outer return narrows toward the rear and gives the opened cowling a
  // visible attachment edge. The painted lip is only a few millimetres deep.
  b.panel(
    "nose",
    [
      [
        [662, 120, 34],
        [688, 123, 65],
        [706, 124, 68],
        [720, 130, 80],
      ],
      [
        [667, 143, 46],
        [686, 149, 62],
        [704, 145, 74],
        [720, 133, 81],
      ],
      [
        [678, 157, 67],
        [691, 165, 75],
        [703, 159, 77],
        [717, 138, 82],
      ],
    ],
    side,
    25,
    10,
  );
  b.panel(
    "innerCowl",
    [
      [
        [703, 159, 77],
        [719, 177, 88],
        [743, 188, 91],
        [765, 201, 77],
        [791, 208, 52],
        [807, 209, 12],
      ],
      [
        [697, 163, 72],
        [716, 180, 83],
        [740, 192, 84],
        [761, 204, 72],
        [789, 212, 46],
        [805, 212, 11],
      ],
      [
        [701, 171, 69],
        [718, 185, 76],
        [741, 197, 77],
        [762, 208, 66],
        [788, 214, 40],
        [801, 210, 9],
      ],
    ],
    side,
    34,
    7,
  );
}

function inlet(b) {
  const mouth = [
    [773, 162, 0],
    [779, 167, 11],
    [787, 178, 13],
    [796, 196, 10],
    [801, 205, 0],
    [796, 196, -10],
    [787, 178, -13],
    [779, 167, -11],
  ];
  const rim = new THREE.CatmullRomCurve3(
    mouth.map((v) => point(...v)),
    true,
    "centripetal",
  );
  b.grid(
    "nose",
    (u, v) => {
      const p = rim.getPoint(u);
      const sign = p.z >= 0 ? 1 : -1;
      p.z += unit * 2.8 * v * (p.z / unit / 13 + sign * 0.03);
      p.y += unit * 2.2 * v * ((p.y / unit - 332) / 24);
      p.x -= unit * 0.9 * v;
      return p;
    },
    38,
    5,
    { owner: "nose" },
  );
  b.grid(
    "intake",
    (u, v) => {
      const p = rim.getPoint(u);
      p.x -= unit * 8.5 * v;
      p.z *= 1 - 0.18 * v;
      return p;
    },
    38,
    8,
    { owner: "nose" },
  );
  b.grid(
    "black",
    (u, v) => {
      const p = rim.getPoint(u);
      p.x -= unit * (8.3 + 2.5 * v);
      p.z *= 0.82 * (1 - v);
      p.y = THREE.MathUtils.lerp(p.y, (515 - 182) * unit, v);
      return p;
    },
    38,
    7,
    { owner: "nose" },
  );
  for (const [x, y, width] of [
    [775, 175, 8],
    [780, 184, 10],
    [785, 193, 8],
  ]) {
    b.rod("innerCowl", [x, y, -width], [x, y, width], 0.65, 0.65, 8);
  }
  b.ball("blackGloss", [766, 149, 0], [5.5, 6.4, 8.3], [0, 0, 0.25], "nose");
  b.ball("clearLens", [770, 148, 0], [3.2, 4.5, 6.0], [0, 0, 0.25], "nose");
  b.ball("reflector", [770.4, 148.4, 0], [1.5, 3.2, 4.4], [0, 0, 0.25], "nose");
}

export function buildR62006Front(b) {
  b.material("r06Reflector", 0x858e98, 0.82, 0.23);
  b.material("r06ReflectorOuter", 0x69727c, 0.76, 0.28);
  b.mechanic("nose", () => {
    for (const side of [-1, 1]) {
      cheek(b, side);
      b.mechanic("headlights", () => reflector(b, side));
      b.panel(
        "nose",
        [
          [
            [670, 118, 0],
            [697, 124, 0],
            [727, 136, 0],
            [755, 147, 0],
            [773, 162, 0],
          ],
          [
            [669, 117, 16],
            [694, 119, 20],
            [722, 132, 24],
            [748, 143, 19],
            [779, 167, 11],
          ],
          [
            [660, 120, 35],
            [684, 120, 42],
            [718, 125, 42],
            [752, 142, 33],
            [791, 174, 20],
          ],
        ],
        side,
        34,
        10,
      );
      b.panel(
        "nose",
        [
          [
            [779, 167, 11],
            [787, 178, 13],
            [796, 196, 10],
            [801, 205, 0],
          ],
          [
            [783, 167, 17],
            [792, 180, 20],
            [804, 197, 17],
            [807, 209, 12],
          ],
        ],
        side,
        24,
        6,
      );
      b.panel(
        "blackGloss",
        [
          [
            [670, 117, 0],
            [692, 121, 0],
            [718, 131, 0],
            [745, 141, 0],
            [756, 145, 0],
          ],
          [
            [670, 117, 15],
            [693, 119, 19],
            [718, 127, 15],
            [743, 140, 10],
            [756, 145, 3],
          ],
          [
            [670, 118, 21],
            [693, 122, 22],
            [718, 129, 18],
            [741, 141, 12],
            [756, 146, 3],
          ],
        ],
        side,
        25,
        7,
      );
      b.panel(
        "innerCowl",
        [
          [
            [805, 210, 12],
            [789, 212, 47],
            [760, 205, 72],
            [726, 180, 81],
          ],
          [
            [804, 216, 0],
            [788, 216, 36],
            [757, 214, 61],
            [727, 192, 69],
          ],
          [
            [801, 211, 0],
            [784, 210, 33],
            [751, 210, 57],
            [724, 196, 61],
          ],
        ],
        side,
        25,
        7,
      );
    }
    inlet(b);
  });
}
