import {
  badge,
  fascia,
  loft,
  prepare,
  shield,
  skin,
} from "./bikes-international-shapes.js";

const models = {
  "kove-350r-2027-co": {
    key: "350r-344-naked",
    primary: 0x979a9d,
    trim: 0xc72535,
    cylinders: 2,
    livery: "plata-colombia",
    parts: { nose: 0x33373b, tail: 0x33363a, muffler: 0x424449 },
  },
  "kove-350rr-2027-co": {
    key: "350rr-344-faired",
    primary: 0xeaeae5,
    trim: 0xd62429,
    cylinders: 2,
    livery: "blanco-rojo-colombia",
    parts: { belly: 0x303237, muffler: 0x879093 },
  },
  "kove-450rr-2027-co": {
    key: "450rr-443-trellis",
    primary: 0xecece7,
    trim: 0xc21425,
    cylinders: 4,
    livery: "blanco-chasis-rojo-colombia",
    parts: { belly: 0xd5d5d0, muffler: 0x898b8b },
  },
};

const sides = [-1, 1];
const flank = (s) => (s > 0 ? "right-panel" : "left-panel");

export function getKoveStreetProfile(m) {
  const entry = models[m.id];
  if (!entry) return null;
  return {
    ...entry,
    rimColor: 0x2e3032,
    forkUpper: "dark",
    intlOwnExhaust: true,
    description: `Reconstrucción exterior de la KOVE ${m.model} ${m.year} de Colombia. Carrocería, frontal y recorrido visible del escape trazados a partir de la serie del fabricante. Distancia entre ejes, ruedas y frenos según ficha.`,
  };
}

function tailAndSeat(b, p) {
  const h = p.seat;
  const naked = p.key.startsWith("350r-"),
    big = p.cylinders === 4;
  loft(
    b,
    "seat",
    [
      [-1.53, h + 0.153, h + (big ? 0.255 : 0.213), 0.092],
      [-1.29, h + 0.084, h + 0.217, 0.173],
      [-0.99, h + 0.029, h + 0.161, 0.198],
      [-0.66, h - 0.122, h, 0.205],
      [-0.37, h - 0.111, h + 0.008, 0.196],
      [-0.12, h - 0.041, h + 0.062, 0.132],
    ],
    0.58,
  );
  loft(
    b,
    "tail",
    [
      [-1.79, h + (big ? 0.285 : 0.209), h + (big ? 0.328 : 0.252), 0.068],
      [-1.56, h + 0.142, h + (big ? 0.271 : 0.22), 0.152],
      [-1.23, h + 0.035, h + 0.156, 0.197],
      [-0.88, h - 0.17, h + 0.041, 0.16],
    ],
    0.48,
  );
  b.box(
    "tail-light",
    [-1.725, h + (big ? 0.269 : 0.196), 0],
    [0.078, 0.038, naked ? 0.238 : 0.217],
    -0.215,
  );
  b.rod("black", [-1.67, h + 0.14, 0], [-1.916, h - 0.036, 0], 0.022);
  b.box("black", [-1.95, h - 0.073, 0], [0.039, 0.179, 0.26], -0.33);
  for (const s of sides)
    b.box(
      "intl-clear",
      [-1.848, h + 0.019, s * 0.168],
      [0.059, 0.022, 0.1],
      -0.23,
    );
}

function tank(b, p) {
  const h = p.seat;
  const big = p.cylinders === 4,
    naked = p.key.startsWith("350r-");
  const w = naked ? 0.31 : big ? 0.326 : 0.304;
  loft(
    b,
    "tank",
    [
      [-0.362, h - 0.113, h + 0.042, 0.101],
      [-0.115, h - 0.129, h + 0.162, 0.183],
      [0.121, h - 0.098, h + (big ? 0.372 : 0.351), w * 0.87],
      [0.354, h - 0.035, h + (big ? 0.402 : 0.379), w],
      [0.597, h + 0.006, h + 0.268, w * 0.87],
      [0.794, h + 0.063, h + 0.147, 0.099],
    ],
    0.6,
  );
  b.rod(
    "black",
    [0.345, h + (big ? 0.377 : 0.358), 0],
    [0.345, h + (big ? 0.419 : 0.397), 0],
    0.063,
    0.063,
    22,
  );
}

function nakedBody(b, p, steer) {
  const h = p.seat;
  for (const s of sides) {
    const rows = [
      [
        [-0.06, h - 0.043, 0.216],
        [0.255, h + 0.194, 0.316],
        [0.59, h + 0.191, 0.321],
        [0.782, h + 0.082, 0.24],
      ],
      [
        [-0.042, h - 0.114, 0.23],
        [0.253, h + 0.025, 0.352],
        [0.611, h + 0.033, 0.374],
        [0.768, h - 0.003, 0.283],
      ],
      [
        [0.045, h - 0.235, 0.199],
        [0.308, h - 0.352, 0.247],
        [0.562, h - 0.397, 0.303],
        [0.758, h - 0.091, 0.289],
      ],
    ];
    skin(b, flank(s), rows, s);
    skin(
      b,
      "intl-accent",
      [
        [
          [0.419, h - 0.044, 0.362],
          [0.551, h - 0.04, 0.375],
          [0.702, h + 0.027, 0.339],
        ],
        [
          [0.51, h - 0.107, 0.363],
          [0.566, h - 0.093, 0.378],
          [0.702, h + 0.018, 0.341],
        ],
      ],
      s,
      { depth: 0, steps: 14 },
    );
    b.panel(
      "intl-inlet",
      s,
      [
        [0.282, h - 0.097],
        [0.495, h - 0.079],
        [0.545, h - 0.231],
        [0.583, h - 0.344],
        [0.421, h - 0.246],
      ],
      0.319,
      { bevel: 0.007, thickness: 0.014 },
    );
    b.rod(
      "dark",
      [-0.731, h - 0.095, s * 0.19],
      [-0.381, 0.786, s * 0.242],
      0.032,
    );
  }
  const x = steer.forkX + 0.194;
  fascia(b, {
    x,
    y: h - 0.015,
    w: 0.208,
    h: 0.446,
    rake: 0.51,
    wrap: 0.085,
    outline: [
      [0, 0],
      [0.69, 0.153],
      [0.94, 0.67],
      [0.53, 1],
      [-0.53, 1],
      [-0.94, 0.67],
      [-0.69, 0.153],
    ],
    eyes: [
      [0.115, 0.237],
      [0.523, 0.289],
      [0.678, 0.698],
      [0.467, 0.842],
      [0.13, 0.702],
    ],
    projectors: 2,
    drl: [
      [0.469, 0.752],
      [0.59, 0.63],
      [0.537, 0.451],
      [0.372, 0.33],
    ],
  });
  loft(
    b,
    "dark",
    [
      [-0.352, 0.393, 0.522, 0.148],
      [0.12, 0.34, 0.495, 0.24],
      [0.525, 0.492, 0.616, 0.195],
    ],
    0.51,
  );
}

function fairedBody(b, p) {
  const h = p.seat,
    big = p.cylinders === 4;
  for (const s of sides) {
    const shoulder = big
      ? [
          [
            [-0.074, h - 0.096, 0.205],
            [0.349, h + 0.149, 0.33],
            [0.814, h + 0.217, 0.36],
            [1.371, h + 0.188, 0.2],
          ],
          [
            [-0.101, h - 0.165, 0.25],
            [0.459, h - 0.014, 0.354],
            [0.937, h + 0.099, 0.38],
            [1.339, h + 0.084, 0.237],
          ],
          [
            [0.187, h - 0.274, 0.303],
            [0.581, h - 0.16, 0.381],
            [0.959, h - 0.078, 0.381],
            [1.282, h - 0.015, 0.248],
          ],
        ]
      : [
          [
            [-0.236, h - 0.121, 0.19],
            [0.359, h + 0.147, 0.321],
            [0.837, h + 0.161, 0.337],
            [1.414, h + 0.159, 0.219],
          ],
          [
            [-0.215, h - 0.193, 0.24],
            [0.479, h + 0.033, 0.353],
            [0.989, h + 0.045, 0.356],
            [1.385, h + 0.083, 0.235],
          ],
          [
            [-0.17, h - 0.229, 0.253],
            [0.545, h - 0.061, 0.37],
            [1.009, h - 0.038, 0.365],
            [1.317, h - 0.035, 0.251],
          ],
        ];
    skin(b, flank(s), shoulder, s);
    const frontCut = big ? 0.823 : 0.902;
    const lowerEdge = big ? h - 1.02 : h - 0.915;
    skin(
      b,
      flank(s),
      [
        [
          [-0.31, h - 0.324, 0.296],
          [0.068, h - 0.335, 0.33],
          [0.548, h - 0.223, 0.369],
          [1.2, h - 0.101, 0.244],
        ],
        [
          [-0.338, h - 0.398, 0.3],
          [0.019, h - 0.565, 0.356],
          [0.501, h - 0.506, 0.362],
          [frontCut, h - 0.267, 0.28],
        ],
        [
          [-0.281, h - 0.492, 0.249],
          [0.095, lowerEdge, 0.314],
          [0.426, lowerEdge + 0.034, 0.321],
          [0.617, h - 0.607, 0.251],
        ],
      ],
      s,
    );
    if (big) {
      b.tube(
        "intl-accent",
        [
          [-0.33, 0.77, s * 0.239],
          [-0.198, 1.065, s * 0.286],
          [-0.117, 1.257, s * 0.277],
          [0.323, 1.488, s * 0.292],
        ],
        0.028,
      );
      b.rod(
        "intl-accent",
        [-0.117, 1.257, s * 0.277],
        [0.203, 1.306, s * 0.256],
        0.023,
      );
      b.cyl("intl-carbon", -0.079, h - 0.589, s * 0.353, 0.103, 0.008, 26);
      b.cyl("intl-satin", -0.079, h - 0.589, s * 0.358, 0.072, 0.006, 21);
    } else {
      skin(
        b,
        "intl-accent",
        [
          [
            [-0.18, h - 0.13, 0.219],
            [0.215, h + 0.063, 0.337],
            [0.674, h + 0.132, 0.362],
            [0.99, h + 0.094, 0.328],
          ],
          [
            [-0.165, h - 0.209, 0.265],
            [0.214, h - 0.096, 0.37],
            [0.625, h - 0.019, 0.379],
            [0.99, h + 0.081, 0.328],
          ],
        ],
        s,
        { depth: 0, steps: 18 },
      );
    }
    b.panel(
      "belly",
      s,
      [
        [-0.619, 0.521],
        [-0.419, 0.431],
        [0.402, 0.423],
        [0.656, 0.638],
        [0.526, 0.721],
        [-0.254, 0.625],
      ],
      0.293,
      { thickness: 0.04, bevel: 0.02 },
    );
    if (big)
      badge(b, "belly", "KOVE", [0.02, 0.529, 0.344], [0.47, 0.116], s, {
        angle: 0.115,
        color: "#34373d",
      });
  }
  const x = big ? 1.369 : 1.434;
  fascia(b, {
    x,
    y: h + 0.071,
    w: big ? 0.297 : 0.31,
    h: big ? 0.365 : 0.382,
    rake: big ? 0.62 : 0.75,
    wrap: 0.166,
    outline: [
      [0, 0],
      [0.719, 0.118],
      [1, 0.628],
      [0.533, 1],
      [-0.533, 1],
      [-1, 0.628],
      [-0.719, 0.118],
    ],
    eyes: big
      ? [
          [0.24, 0.253],
          [0.73, 0.349],
          [0.877, 0.637],
          [0.6, 0.608],
          [0.275, 0.44],
        ]
      : [
          [0.115, 0.314],
          [0.62, 0.381],
          [0.91, 0.681],
          [0.64, 0.645],
          [0.15, 0.507],
        ],
    drl: [
      [0.29, 0.483],
      [0.536, 0.584],
      [0.673, 0.635],
      [0.782, 0.618],
    ],
  });
  shield(
    b,
    x - 0.226,
    h + 0.358,
    big ? 0.262 : 0.296,
    0.224,
    big ? 0.22 : 0.254,
    { top: 0.76 },
  );
}

function exhaust(b, p) {
  const big = p.cylinders === 4,
    naked = p.key.startsWith("350r-");
  const z = 0.356;
  const inlet = big ? [-0.293, 0.46, 0.257] : [-0.711, 0.56, 0.27];
  const out = big ? [-0.89, 0.645, z] : [-1.429, naked ? 0.926 : 0.976, z];
  b.tube(
    "headers",
    [[0.107, 0.467, 0.007], [-0.273, 0.414, 0.207], inlet],
    0.048,
    17,
  );
  b.rod("black", inlet, out, 0.086, 0.108, 14);
  b.rod(
    "muffler",
    [inlet[0] - 0.06, inlet[1] + 0.033, inlet[2] + 0.053],
    [out[0] + 0.032, out[1], z + 0.048],
    0.068,
    0.087,
    13,
  );
  b.rod("dark", out, [out[0] - 0.05, out[1] + 0.018, z], 0.109, 0.087, 18);
  b.rod(
    "black",
    [out[0] - 0.025, out[1] + 0.01, z],
    [out[0] - 0.054, out[1] + 0.019, z],
    0.048,
    0.052,
    18,
  );
}

export function buildKoveStreetBody(b, p, { ft, rt }, steer) {
  prepare(b, p);
  tailAndSeat(b, p);
  tank(b, p);
  if (p.key.startsWith("350r-")) nakedBody(b, p, steer);
  else fairedBody(b, p);
  exhaust(b, p);
  if (p.cylinders === 2) {
    for (const [x, wheel] of [
      [p.frontX, ft],
      [p.rearX, rt],
    ])
      for (const s of sides)
        b.torus(
          "intl-accent",
          x,
          wheel.r,
          s * wheel.w * 0.448,
          wheel.rim - 0.016,
          0.006,
        );
  }
  for (const part of b.parts) {
    const stock = p.parts[part.id];
    if (stock !== undefined) part.material.color.setHex(stock);
  }
}
