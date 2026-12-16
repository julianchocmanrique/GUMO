import { makeR6Wheel } from "./r6-studio-wheels.js";

const tau = Math.PI * 2;
export function addSuzukiRunning(b, d, fromStd, P, r, cfg) {
  const [rx, ry, fx, fy] = r.axles,
    [wb] = r.dims,
    unit = wb / (fx - rx);
  const twin = cfg.file.startsWith("gsx8"),
    busa = cfg.file.startsWith("hayabusa"),
    rr = cfg.file === "1000-r",
    retro = cfg.file === "gsx8-t" || cfg.file === "gsx8-tt";
  const tyreRear = twin ? 0.18 : 0.19,
    rimRear = 0.2159 + tyreRear * (twin || rr ? 0.55 : 0.5);
  for (const front of [false, true]) {
    const key = front ? "front-rim" : "rear-rim",
      radius = front ? 0.2999 : rimRear;
    const wheel = makeR6Wheel({
      front,
      radius,
      width: front ? 0.12 : tyreRear,
      paint: b.mats[key],
      spokes: twin ? 5 : rr ? 6 : 5,
      spokeWidth: twin ? 0.83 : 1.03,
      spokeLayout: twin || busa ? "split" : "tangential",
      frontRotor: twin ? 0.155 : busa ? 0.16 : 0.155,
      rearRotor: twin ? 0.12 : busa ? 0.13 : 0.11,
    });
    wheel.name = front ? "Llanta delantera Suzuki" : "Llanta trasera Suzuki";
    wheel.position.set(((front ? 1 : -1) * wb) / 2, radius, 0);
    b.root.add(wheel);
  }
  const [sx, sy] = r.fork,
    xx = (t) => sx + (fx - sx) * t,
    yy = (t) => sy + (fy - sy) * t;
  const z = 0.093 / unit;
  for (const s of [-1, 1]) {
    const f = (t) => [xx(t), yy(t), s * z];
    b.mechanic("front-suspension", () => {
      d.rod(
        twin && cfg.file !== "gsx8-t" ? "anodized" : "gold",
        f(0),
        f(0.63),
        5.1,
        5.35,
        25,
      );
      d.rod("poly", f(0.6), f(0.65), 5.8, 5.3);
      d.rod("polished", f(0.64), f(0.921), 3.75, 4, 24);
      d.rod("cast", f(0.9), f(1.035), 5.5, 5.8);
      for (const t of [0.1, 0.32])
        d.rod("frame", f(t - 0.027), f(t + 0.035), 6.4, 6.5);
      d.disc("bolt", fx, fy, s * (z + 4.4), 2.2, 1.6, 8);
      d.tube(
        "rubber",
        [
          [sx - 5, sy + 2, s * (z - 3)],
          [xx(0.22) - 8, yy(0.22), s * (z + 3)],
          [xx(0.59) - 7, yy(0.59), s * (z + 2)],
          [fx - 15, fy - 4, s * (z + 2)],
        ],
        0.78,
        25,
      );
      d.skin(
        "cast",
        [
          [fx - 11, fy - 16],
          [fx - 2, fy - 19],
          [fx + 1, fy - 11],
          [fx - 2, fy + 2],
          [fx - 10, fy + 5],
          [fx - 16, fy - 1],
        ],
        s,
        () => z - 3,
        { thickness: 5 },
      );
    });
  }
  // Axle pitch is shared by the 776 twin. The casting, slim underbody collector
  // and silver rear subframe follow the GSX road chassis, independent of its cowls.
  const A = fromStd((R) => R),
    { rod, skin, disc, oval, tube, loft, grid } = A;
  const right = twin
    ? [
        [220, 252],
        [231, 247],
        [248, 245],
        [312, 228],
        [344, 220],
        [353, 224],
        [353, 239],
        [330, 244],
        [263, 258],
        [233, 266],
        [221, 265],
      ]
    : [
        [216, 254],
        [238, 240],
        [275, 217],
        [316, 214],
        [351, 221],
        [352, 240],
        [324, 246],
        [277, 244],
        [236, 266],
        [218, 265],
      ];
  for (const s of [-1, 1]) {
    b.mechanic("swingarm", () => {
      skin("cast", right, s, (x, y) => 30 + (x - 220) * 0.052, {
        thickness: 7,
        n: 5,
      });
      skin(
        "frame",
        [
          [230, 253],
          [254, 246],
          [318, 229],
          [342, 226],
          [341, 231],
          [302, 240],
          [251, 253],
          [231, 257],
        ],
        s,
        () => 35.2,
        { thickness: 1.6 },
      );
      disc("bolt", 228, 257, s * 36, 3.15, 2, 8);
    });
    b.mechanic("frame", () => {
      if (twin) {
        rod("bronze", [277, 161, s * 23], [354, 184, s * 26], 2.9, 3.05);
        rod("bronze", [302, 199, s * 21], [348, 171, s * 28], 2.75, 2.9);
        rod("frame", [257, 155, s * 17], [320, 206, s * 25], 3, 4);
        rod("frame", [348, 176, s * 26], [314, 214, s * 26], 3.45, 3.1);
        skin(
          "frame",
          [
            [337, 218],
            [341, 196],
            [352, 166],
            [368, 161],
            [382, 172],
            [371, 198],
            [356, 218],
            [352, 249],
            [342, 250],
          ],
          s,
          () => 31,
          { thickness: 7 },
        );
      } else {
        skin(
          "cast",
          [
            [288, 167],
            [341, 158],
            [379, 148],
            [445, 130],
            [475, 134],
            [470, 155],
            [423, 169],
            [393, 181],
            [373, 197],
            [353, 220],
            [352, 250],
            [340, 253],
            [329, 238],
            [332, 213],
            [347, 190],
            [342, 181],
            [300, 180],
          ],
          s,
          (x, y) => 32 + (x - 300) * 0.046,
          { n: 5, thickness: 8 },
        );
        rod("aluminium", [248, 152, s * 15], [342, 182, s * 23], 2.7, 3.4);
        rod("frame", [274, 170, s * 17], [331, 202, s * 22], 2.7, 3.4);
      }
    });
    const heel = [
      [304, 218],
      [313, 214],
      [345, 222],
      [356, 235],
      [350, 247],
      [336, 251],
      [320, 240],
    ];
    b.mechanic("footpegs", () => {
      skin("aluminium", heel, s, () => 39, {
        holes: [
          [
            [315, 219],
            [333, 223],
            [322, 231],
          ],
          [
            [329, 237],
            [343, 225],
            [347, 236],
            [342, 242],
          ],
        ],
        thickness: 2.7,
        n: 3,
      });
      rod("aluminium", [328, 244, s * 38], [323, 242, s * 57], 2.75, 2.4);
      for (let k = 0; k < 5; k++)
        disc("tread", 325 - k * 0.24, 243, s * (43 + k * 2.1), 2.4, 0.7, 8);
      tube(
        "aluminium",
        [
          [343, 243, s * 39],
          [342, 249, s * 46],
          [359, 248, s * 46],
          [371, 243, s * 44],
        ],
        1.05,
        16,
      );
      disc("bolt", 347, 234, s * 40, 2.15, 2, 8);
    });
    b.mechanic("frame", () => {
      rod("aluminium", [286, 177, s * 19], [309, 202, s * 31], 1.9, 2.1);
      rod("cast", [286, 177, s * 19], [280, 202, s * 30], 1.5, 1.7);
      rod("rubber", [282, 201, s * 28], [280, 201, s * 42], 2.5, 2.3);
    });
  }
  b.mechanic("drivetrain", () => {
    for (const y of [233, 277])
      tube(
        "chain",
        [
          [228, y, -34],
          [280, y + (y < 250 ? -1 : -7), -33],
          [338, y + (y < 250 ? -7 : -19), -34],
        ],
        1.15,
        23,
      );
    for (let j = 0; j < 27; j++)
      for (const [y, dy] of [
        [233, -7],
        [277, -19],
      ])
        disc("bolt", 229 + j * 4.1, y + (j * dy) / 27, -35, 0.58, 0.6, 7);
    skin(
      "poly",
      [
        [211, 220],
        [229, 212],
        [248, 211],
        [271, 217],
        [307, 217],
        [333, 218],
        [326, 223],
        [266, 225],
        [247, 220],
        [225, 218],
        [209, 225],
      ],
      -1,
      () => 30,
      { thickness: 2 },
    );
  });
  const engineZ = twin ? 30 : 38;
  b.mechanic("engine", () => {
    loft(
      "engine",
      [
        [333, 210, 257, 9],
        [350, 192, 271, 24],
        [374, 174, 280, engineZ],
        [406, 172, 281, engineZ],
        [424, 174, 268, engineZ - 3],
        [439, 172, 248, engineZ - 7],
        [438, 178, 232, 6],
      ],
      0.62,
    );
  });
  for (const s of [-1, 1]) {
    const patch = twin
      ? [
          [350, 214],
          [359, 199],
          [378, 194],
          [400, 202],
          [413, 213],
          [419, 234],
          [425, 250],
          [417, 267],
          [392, 275],
          [368, 269],
          [357, 253],
          [347, 245],
        ]
      : [
          [345, 214],
          [354, 201],
          [370, 195],
          [398, 197],
          [420, 211],
          [432, 232],
          [431, 255],
          [411, 274],
          [382, 282],
          [355, 271],
          [345, 248],
        ];
    b.mechanic("engine-cover", () => {
      skin("engine", patch, s, () => engineZ, { thickness: 4 });
      const east = s > 0,
        ex = east ? 387 : 367,
        ey = east ? 238 : 243,
        sz = (east ? 21 : 16) * (busa ? 1.11 : 1),
        cover = retro ? "mutedCase" : "case";
      oval(cover, [ex, ey, s * (engineZ + 1)], [sz, sz, 5], [0, 0, 0]);
      oval(
        cover,
        [ex, ey, s * (engineZ + 4)],
        [sz * 0.87, sz * 0.86, 3],
        [0, 0, 0],
      );
      for (let i = 0; i < 9; i++) {
        const a = (i * tau) / 9;
        disc(
          "bolt",
          ex + sz * 0.96 * Math.cos(a),
          ey + sz * 0.96 * Math.sin(a),
          s * (engineZ + 2.8),
          1,
          1.0,
          7,
        );
      }
      if (twin && east) {
        for (let i = 0; i < 4; i++)
          rod(
            cover,
            [ex - 11 + i * 4, ey + 5 - i * 0.9, s * (engineZ + 6.3)],
            [ex + 3 + i * 2.7, ey + 9 - i, s * (engineZ + 5.5)],
            0.8,
            0.6,
          );
      }
    });
    b.mechanic("engine-head", () => {
      for (let i = 0; i < 4; i++)
        tube(
          "engine",
          [
            [366, 173 + i * 2.5, s * (engineZ - 5)],
            [389, 168 + i * 2.5, s * (engineZ - 4)],
            [413, 164 + i * 2.4, s * (engineZ - 6)],
          ],
          0.82,
          13,
        );
    });
    b.mechanic("engine-cover", () => {
      for (const [x, y] of [
        [341, 233],
        [354, 211],
        [408, 204],
        [421, 245],
        [402, 272],
        [359, 263],
      ])
        disc("bolt", x, y, s * (engineZ + 1), 0.98, 1.1, 7);
    });
  }
  const cylinders = twin ? 2 : 4;
  b.mechanic("exhaust", () => {
    for (let i = 0; i < cylinders; i++) {
      const z0 = (i - (cylinders - 1) / 2) * (twin ? 14 : 11);
      tube(
        "exhaust",
        [
          [429, 192, z0],
          [441, 198, z0],
          [449, 214, z0],
          [450, 226, z0],
          [444, 252, z0],
          [437, 271, z0],
          [421, 278, z0 * 0.86],
          [393, 281, z0 * 0.75],
          [368, 281, z0 * 0.5],
        ],
        twin ? 3.4 : 2.75,
        42,
      );
    }
    loft(
      "cast",
      [
        [282, 267, 275, 4],
        [304, 262, 285, 19],
        [336, 264, 287, 22],
        [370, 271, 282, 17],
        [393, 273, 281, 5],
      ],
      0.65,
    );
  });
  b.mechanic("cooling", () => {
    const radiatorHalf = twin ? 29 : busa ? 37 : 33;
    const radiatorFace = (u, v) => {
      const side = 2 * u - 1;
      return [
        464 - 19 * v - (twin ? 1.7 : 6) * side * side,
        166 + 47 * v,
        side * radiatorHalf,
      ];
    };
    for (const s of [-1, 1]) {
      skin(
        "radiator",
        [
          [423, 162],
          [465, 166],
          [464, 179],
          [449, 213],
          [433, 215],
          [427, 201],
        ],
        s,
        () => radiatorHalf,
        { thickness: 4 },
      );
      tube(
        "rubber",
        [
          [438, 179, s * (radiatorHalf - 1)],
          [444, 190, s * (radiatorHalf + 3)],
          [439, 203, s * 30],
          [432, 218, s * 31],
        ],
        1.7,
        17,
      );
    }
    grid("radiator", 26, 18, radiatorFace);
    grid("poly", 16, 13, (u, v) => {
      const p = radiatorFace(u, v);
      return [p[0] - 4.2, p[1], p[2]];
    });
    for (let k = 1; k < 19; k++)
      tube(
        "cooler",
        [0.02, 0.25, 0.5, 0.75, 0.98].map((u) => {
          const p = radiatorFace(u, k / 19);
          return [p[0] + 0.65, p[1], p[2]];
        }),
        0.42,
        14,
      );
  });
  b.mechanic("rear-suspension", () => {
    rod("aluminium", [305, 208, -8], [346, 189, -1], 2.9, 2.7);
    tube(
      "spring",
      Array.from({ length: 62 }, (_, i) => {
        const t = i / 61,
          a = t * tau * 7;
        return [
          307 + 35 * t,
          208 - 17 * t + 3.8 * Math.cos(a),
          -7 + 7 * t + 4 * Math.sin(a),
        ];
      }),
      1.0,
      75,
    );
  });
  b.mechanic("frame", () => {
    rod("frame", [340, 244, -30], [319, 289, -52], 1.85, 2.0);
    oval("frame", [318, 289, -52], [4, 1.6, 3]);
  });
}
