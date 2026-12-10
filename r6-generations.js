// Section contours for the road bodywork and the later track trim.
// The drawing uses the same suspension and axle stations as the 2C0 study.
export function r6Edition(year) {
  if (year < 2003)
    return {
      body: "rounded",
      name: "primera generación",
      color: 0xad1821,
      lower: 0x23252d,
      rim: 0x35383c,
      ink: 0xf4eee2,
      conventional: true,
      spokes: 3,
      rotor: 0.1475,
      longCan: true,
      ledTail: year >= 2001,
    };
  if (year < 2006)
    return {
      body: "injection",
      name: "generación de inyección",
      color: year === 2004 ? 0xb31729 : 0x203ea0,
      lower: year === 2004 ? 0x303338 : 0x233f9c,
      rim: 0x30313a,
      ink: 0xd4d5db,
      conventional: year < 2005,
      spokes: 5,
      rotor: year < 2005 ? 0.149 : 0.155,
      longCan: true,
      ledTail: true,
    };
  if (year < 2008)
    return {
      body: "2C0",
      name: "familia 2C0",
      color: 0x1549c6,
      lower: 0x25282b,
      rim: 0x27292c,
      spokes: 5,
      rotor: 0.155,
    };
  if (year < 2017)
    return {
      body: "13S",
      name: "revisión de 2008",
      color: 0x1b3fb4,
      lower: year < 2010 ? 0x202329 : 0xc4c6c9,
      rim: year <= 2010 ? 0x977541 : 0x313237,
      ink: 0xe3e5e7,
      spokes: 5,
      rotor: 0.155,
      ledTail: true,
    };
  const race = year >= 2021;
  return {
    body: "BN6",
    name: race ? "versión RACE de circuito" : "carrocería estrenada en 2017",
    color: race ? 0x20252e : 0x2542a1,
    lower: race ? 0x262c33 : 0x24378a,
    rim: race ? 0x313438 : 0x3249b1,
    ink: race ? 0x858f91 : 0xd6dce3,
    spokes: 5,
    rotor: 0.16,
    ledTail: true,
    race,
  };
}

const tailStations = {
  rounded: [
    [49, 109, 114, 3],
    [66, 100, 129, 23],
    [110, 102, 143, 44],
    [164, 109, 158, 53],
    [211, 124, 178, 56],
    [255, 150, 188, 48],
    [315, 167, 199, 46],
    [383, 174, 207, 39],
    [402, 184, 197, 6],
  ],
  injection: [
    [58, 97, 101, 3],
    [92, 94, 117, 24],
    [150, 104, 137, 37],
    [203, 123, 160, 48],
    [263, 151, 184, 46],
    [331, 171, 198, 42],
    [402, 180, 193, 4],
  ],
  "13S": [
    [68, 81, 86, 2],
    [103, 81, 99, 22],
    [151, 94, 124, 38],
    [217, 118, 154, 45],
    [279, 148, 181, 49],
    [343, 172, 197, 40],
    [400, 180, 196, 5],
  ],
  BN6: [
    [96, 68, 73, 2],
    [116, 68, 86, 16],
    [154, 77, 109, 25],
    [203, 97, 138, 29],
    [243, 122, 160, 35],
    [292, 150, 181, 40],
    [353, 169, 194, 45],
    [407, 176, 195, 5],
  ],
};

export function generationTailAndTank(b, e) {
  const historic = e.body === "rounded";
  const narrow = e.body === "BN6";
  const stations = tailStations[e.body];
  b.loft("tail", stations, historic ? 0.75 : 0.91);
  const seatHeight = historic ? 4 : narrow ? -6 : 0;
  b.loft(
    "seat",
    [
      [224, 137, 143, 3],
      [249, 132, 157, 39],
      [292, 142, 169, 47],
      [340, 153, 178, 48],
      [374, 154, 174, 43],
      [402, 157, 172, 18],
      [408, 161, 168, 2],
    ].map(([x, t, l, w]) => [x, t + seatHeight, l + seatHeight, w]),
    0.65,
  );
  if (!e.race) {
    b.loft(
      "seat",
      stations
        .slice(0, 5)
        .map(([x, t, _, w], i) => [
          x + 10,
          t - 4,
          t + 2 + (i === 0 ? 0 : 7),
          Math.max(1, w * 0.88),
        ]),
      0.69,
    );
    const [x, y] = stations[1];
    b.ball(
      e.ledTail ? "red" : "tailLens",
      [x + 3, y + 15, 0],
      [11, 6, historic ? 31 : 22],
      [0, 0, -0.18],
    );
    if (e.ledTail)
      for (let j = -4; j <= 4; j++)
        b.ball("red", [x - 5, y + 16, j * 4.8], [2.2, 1.8, 1.5]);
  }
  const top = historic ? 103 : narrow ? 91 : 96;
  const tank = b.loft(
    "tank",
    [
      [375, 163, 177, 2],
      [391, 140, 184, 45],
      [435, top + 8, 180, 65],
      [482, top, 168, narrow ? 74 : 80],
      [520, top + 1, 162, 78],
      [557, top + 10, 153, 65],
      [594, 118, 147, 47],
      [617, 133, 146, 8],
      [619, 138, 143, 2],
    ],
    historic ? 0.76 : 0.9,
  );
  for (const s of [-1, 1]) {
    if (!historic) {
      b.grid(
        "knee",
        (u, v) => {
          const t = 0.18 + 0.7 * u;
          const ordinate = 0.255 + 0.21 * v + 0.025 * Math.sin(Math.PI * u);
          const p = tank(t, s > 0 ? ordinate : 1 - ordinate);
          p.z += s * 0.002;
          return p;
        },
        38,
        11,
      );
    }
    if (narrow) {
      const wall = b.panel(
        "tail",
        [
          [
            [103, 77, 13],
            [152, 88, 32],
            [209, 112, 38],
            [253, 140, 41],
          ],
          [
            [104, 82, 18],
            [151, 101, 40],
            [207, 126, 45],
            [255, 148, 44],
          ],
          [
            [112, 87, 14],
            [164, 112, 31],
            [211, 136, 35],
            [259, 151, 39],
          ],
        ],
        s,
      );
      b.overlay("intake", wall, 0.12, 0.84, 0.34, 0.65, s, "tail", 1);
    }
  }
  b.rod("brushed", [509, top + 0.5, 0], [509, top - 2, 0], 14, 14, 40);
  b.rod("blackGloss", [509, top - 2.1, 0], [509, top - 3, 0], 9.3, 9.3, 36);
}

function noseShell(b, e) {
  const early = e.body === "rounded",
    latest = e.body === "BN6";
  const end = early ? 795 : 812;
  const crown = early ? 110 : latest ? 106 : 112;
  const ridge = b.loft(
    "nose",
    [
      [637, 112, 158, 4],
      [670, crown - 11, 183, 48],
      [708, crown + 3, 199, 69],
      [748, crown + 23, 214, 73],
      [end - 24, 158, 218, 60],
      [end - 5, 182, 216, 31],
      [end, 195, 209, 2],
    ],
    early ? 0.6 : 0.82,
  );
  for (const s of [-1, 1]) {
    // Draw the lamp aperture on the rounded nose itself. The UV bounds taper its inner corner.
    const aperture = (u, v, margin = 0) => {
      const across = 0.33 + 0.625 * u;
      const top = latest ? 0.192 + 0.035 * u : 0.167 + 0.025 * u;
      const thickness = latest
        ? 0.03 + 0.025 * Math.sin(Math.PI * u)
        : 0.16 * (0.35 + 0.65 * Math.sin(Math.PI * u));
      const angle = top + (v - 0.5) * thickness * (1 + margin);
      const p = ridge(across, s > 0 ? angle : 1 - angle);
      p.y += 0.003;
      p.z += s * 0.003;
      return p;
    };
    const lensOwner = { owner: "nose", flipU: s < 0 };
    b.grid("intake", (u, v) => aperture(u, v, 0.38), 38, 10, lensOwner);
    if (!e.race) {
      const key = latest ? "positionLight" : "opticsPhoto";
      b.grid(
        key,
        (u, v) => {
          const p = aperture(0.025 + 0.95 * u, 0.05 + 0.9 * v);
          p.z += s * 0.002;
          p.y += 0.001;
          return p;
        },
        36,
        9,
        lensOwner,
      );
      if (latest) {
        b.ball(
          "intake",
          [773, 207, 56 * s],
          [24, 12, 16],
          [0, 0, -0.2],
          "nose",
        );
        b.ball(
          "reflectDark",
          [789, 206, 59 * s],
          [10.3, 8.6, 9.0],
          [0, 0, -0.2],
          "nose",
        );
        b.ball(
          "clearLens",
          [796, 205, 60 * s],
          [6.4, 6.7, 7.6],
          [0, 0, 0],
          "nose",
        );
      }
    }
    // The later ram-air sits between the light strips, stretching towards the screen.
    if (latest || e.body === "injection") {
      b.grid(
        "intake",
        (u, v) => {
          const t = 0.4 + 0.56 * u;
          const w = (latest ? 0.09 : 0.038) * (1 - 0.62 * u) * v;
          const p = ridge(t, s > 0 ? w : 1 - w);
          p.y += 0.0033;
          return p;
        },
        32,
        8,
        { owner: "nose" },
      );
    }
  }
}

export function generationFace(b, e, screenAndMirrors) {
  noseShell(b, e);
  screenAndMirrors(b, e);
}

export function generationFairings(b, e) {
  const early = e.body === "rounded",
    latest = e.body === "BN6";
  const front = early ? 766 : latest ? 793 : 782;
  b.loft(
    "innerCowl",
    [
      [312, 432, 436, 3],
      [363, 401, 451, 30],
      [440, 390, 453, 55],
      [560, 321, 447, 60],
      [605, 296, 433, 42],
      [640, 292, 401, 14],
      [644, 331, 380, 3],
    ],
    0.65,
  );
  for (const s of [-1, 1]) {
    const body = s > 0 ? "right-panel" : "left-panel";
    const broad = b.panel(
      body,
      [
        [
          [332, early ? 248 : 281, 43],
          [413, 237, 53],
          [511, 200, 68],
          [603, 177, 79],
          [690, 165, 81],
          [front, 182, 65],
        ],
        [
          [351, 286, 51],
          [422, 258, 67],
          [523, 218, 81],
          [604, 199, 88],
          [705, 190, 89],
          [front + 6, 201, 63],
        ],
        [
          [369, 311, 48],
          [439, 289, 68],
          [528, 248, 81],
          [611, 230, 88],
          [697, 216, 85],
          [front + 7, 217, 54],
        ],
        [
          [387, 332, 48],
          [450, 307, 66],
          [539, 266, 79],
          [610, 248, 81],
          [686, 225, 78],
          [front + 2, 226, 45],
        ],
      ],
      s,
      46,
      16,
    );
    const lower = b.panel(
      "belly",
      [
        [
          [293, 428, 23],
          [371, 387, 61],
          [432, 368, 68],
          [515, 338, 75],
          [586, 292, 77],
          [636, 271, 65],
        ],
        [
          [300, 440, 30],
          [377, 422, 64],
          [453, 413, 73],
          [514, 401, 76],
          [574, 366, 72],
          [640, 290, 65],
        ],
        [
          [316, 449, 16],
          [398, 450, 57],
          [468, 449, 63],
          [530, 445, 60],
          [590, 432, 53],
          [634, 354, 38],
        ],
      ],
      s,
      42,
      13,
    );
    const flank = b.panel(
      body,
      [
        [
          [354, early ? 288 : 379, 38],
          [429, 296, 66],
          [510, 245, 78],
          [591, 218, 85],
          [673, 210, 82],
          [737, 207, 72],
        ],
        [
          [363, 368, 50],
          [449, 319, 74],
          [536, 271, 84],
          [601, 240, 85],
          [669, 230, 78],
          [724, 223, 64],
        ],
        [
          [375, 394, 45],
          [464, 345, 68],
          [541, 307, 77],
          [605, 271, 76],
          [658, 246, 70],
          [709, 231, 57],
        ],
        [
          [392, 405, 42],
          [480, 368, 64],
          [554, 332, 69],
          [604, 304, 69],
          [640, 271, 63],
          [695, 236, 53],
        ],
      ],
      s,
      40,
      14,
    );
    const serviceSlot = early || e.body === "injection";
    if (serviceSlot) {
      for (let slot = 0; slot < (early ? 3 : 2); slot++) {
        const fraction = 0.28 + slot * 0.14;
        b.grid(
          "intake",
          (u, v) => {
            const x = fraction + u * 0.12 + v * 0.022;
            const p = flank(x, 0.32 + 0.18 * v);
            p.z += s * 0.0023;
            return p;
          },
          14,
          5,
          { owner: body },
        );
      }
    } else {
      b.panel(
        "intake",
        [
          [
            [415, 305, 63],
            [492, 269, 79],
            [559, 247, 82],
            [615, 238, 85],
          ],
          [
            [435, 316, 69],
            [498, 282, 81],
            [561, 256, 84],
            [612, 242, 83],
          ],
        ],
        s,
        32,
        5,
      );
    }
    // The graphics follow the curvature of the painted skin and remain when it is repainted.
    b.grid(
      "editionStripe",
      (u, v) => {
        const start = early ? 0.17 : 0.33;
        const p = broad(
          start + u * (early ? 0.75 : 0.61),
          0.31 + v * (early ? 0.43 : 0.17) + 0.1 * Math.sin(Math.PI * u),
        );
        p.z += s * 0.0023;
        return p;
      },
      38,
      5,
      { owner: body },
    );
    if (!latest)
      b.grid(
        "silverInk",
        (u, v) => {
          const p = flank(0.29 + 0.45 * u, 0.69 + 0.055 * v - 0.3 * u);
          p.z += s * 0.002;
          return p;
        },
        26,
        4,
        { owner: body },
      );
    b.overlay("r6Ink", broad, 0.55, 0.75, 0.5, 0.81, s, body, 0.95);
    b.overlay("yamahaInk", lower, 0.22, 0.56, 0.62, 0.85, s, "belly", 1.05);
    for (const [u, v] of [
      [0.2, 0.23],
      [0.89, 0.34],
      [0.37, 0.87],
    ]) {
      const p = flank(u, v);
      p.z += s * 0.0025;
      const screw = b.ball("brushed", [460, 515, 0], [1.8, 1.8, 1.2]);
      screw.position.copy(p);
    }
    if (!latest) {
      b.rod("black", [662, 239, s * 70], [670, 239, s * 89], 3.7, 3.2, 12);
      b.ball("amber", [674, 238, s * 91], [9.8, 5.6, 5.9], [0, 0, -0.08]);
    }
  }
}

export function generationMuffler(b, e) {
  const long = e.longCan;
  const outlet = long ? [129, 267, 84] : [208, 336, 75];
  const inlet = long ? [312, 369, 76] : [319, 381, 66];
  const line = (t) => inlet.map((val, i) => val + t * (outlet[i] - val));
  b.tube(
    "bronze",
    [[383, 402, 51], [355, 404, 58], [327, 390, 70], inlet],
    10,
    22,
  );
  b.rod("black", line(-0.025), line(0.035), long ? 21 : 19, long ? 23 : 22, 40);
  b.rod(
    "muffler",
    line(0.02),
    line(0.96),
    long ? 22.8 : 21,
    long ? 24 : 23,
    48,
  );
  b.rod(
    "brushed",
    line(0.92),
    line(0.979),
    long ? 24.2 : 23.3,
    long ? 24.2 : 23.3,
    40,
  );
  b.rod("muffler", line(0.965), line(1), 23.5, 20, 46);
  b.rod("black", line(0.995), line(1.01), 14, 13.6, 38);
  b.rod("cast", line(0.997), line(1.018), 9, 8.8, 30);
  if (long) {
    b.rod("brushed", line(0.46), line(0.5), 23.8, 24.3, 40);
    b.rod("alu", line(0.48), [287, 270, 56], 2.6, 3.3);
  }
}
