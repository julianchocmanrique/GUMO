import * as THREE from "./vendor/three.module.js";

const unit = 1.38 / 590;
const point = (x, y, z) =>
  new THREE.Vector3((x - 460) * unit, (515 - y) * unit, z * unit);

// The external castings follow the 2C0 Yamaha cylinder and crankcase
// drawings. Their dimensions outside the photographed envelope are inferred.
const covers = {
  left: [
    [428, 313],
    [439, 303],
    [465, 304],
    [481, 316],
    [487, 333],
    [482, 354],
    [469, 366],
    [447, 366],
    [430, 356],
    [421, 335],
  ],
  right: [
    [473, 319],
    [488, 311],
    [508, 315],
    [527, 333],
    [537, 356],
    [530, 374],
    [515, 384],
    [493, 384],
    [474, 374],
    [464, 355],
    [464, 334],
  ],
};

function sideCase(b, side, path) {
  const shape = new THREE.Shape(
    path.map(([x, y]) => {
      const p = point(x, y, 0);
      return new THREE.Vector2(p.x, p.y);
    }),
  );
  const body = new THREE.ExtrudeGeometry(shape, {
    depth: unit * 6,
    bevelThickness: unit * 1.7,
    bevelSize: unit * 1.8,
    bevelSegments: 3,
    steps: 1,
  });
  body.translate(0, 0, unit * (side > 0 ? 53 : -59));
  b.add("r06Cover", body);
  for (let h = 0; h < path.length; h += 2) {
    const [x, y] = path[h];
    b.cyl("brushed", x, y, side * 60.5, 2.15, 1.7, 6);
    b.cyl("black", x, y, side * 61.43, 0.69, 0.28, 6);
  }
  if (side > 0) {
    b.cyl("cast", 505, 352, 60.0, 24.0, 3.6, 48);
    b.cyl("r06Cover", 505, 352, 63.4, 20.1, 4.1, 40);
    b.cyl("engine", 505, 352, 65.6, 13.8, 1.1, 40);
    b.rod("black", [517, 326, 59], [520, 321, 59], 5.8, 5.12, 18);
    for (let i = 0; i < 3; i++)
      b.rod(
        "cast",
        [493 + i * 4, 337, 64],
        [518 + i, 337 + i * 3, 64.2],
        0.9,
        0.9,
        7,
      );
  } else {
    b.cyl("cast", 455, 335, -59.6, 22.4, 3.7, 42);
    b.cyl("r06Cover", 455, 335, -62.0, 20.0, 3.4, 43);
    b.cyl("engine", 455, 335, -63.9, 11.9, 1.1, 36);
    b.cyl("brushed", 455, 335, -64.7, 4.8, 1.2, 12);
    b.cyl("black", 455, 335, -65.4, 2.45, 0.7, 6);
  }
}

function solidCasting(b, key, sections, shape) {
  const shell = b.loft(key, sections, shape);
  for (const u of [0, 1]) {
    const [x, top, bottom] = u ? sections.at(-1) : sections[0];
    const center = point(x, (top + bottom) * 0.5, 0);
    const positions = center.toArray();
    const indices = [];
    const segments = 32;
    for (let i = 0; i < segments; i += 1) {
      positions.push(
        ...shell(u, u ? i / segments : 1 - i / segments).toArray(),
      );
      indices.push(0, i + 1, ((i + 1) % segments) + 1);
    }
    const cap = new THREE.BufferGeometry();
    cap.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(positions, 3),
    );
    cap.setIndex(indices);
    cap.computeVertexNormals();
    b.add(key, cap);
  }
}

export function buildR62006Engine(b) {
  b.material("r06Cover", 0x555044, 0.67, 0.36);
  b.material("r06Gasket", 0x262729, 0.07, 0.74);
  b.mechanic("engine", () => {
    solidCasting(
      b,
      "engine",
      [
        [406, 311, 345, 11],
        [417, 295, 355, 27],
        [433, 285, 365, 45],
        [461, 270, 383, 56],
        [488, 278, 394, 57],
        [517, 287, 389, 53],
        [542, 298, 376, 45],
        [551, 322, 354, 25],
        [553, 337, 343, 6],
      ],
      0.47,
    );
    solidCasting(
      b,
      "cast",
      [
        [443, 369, 380, 13],
        [456, 371, 390, 33],
        [481, 379, 399, 44],
        [514, 375, 393, 40],
        [535, 372, 387, 21],
      ],
      0.56,
    );
    solidCasting(
      b,
      "r06Gasket",
      [
        [432, 343, 346, 36],
        [461, 347, 350, 56],
        [496, 350, 353, 57],
        [534, 345, 349, 49],
        [546, 339, 342, 31],
      ],
      0.48,
    );
    for (const side of [-1, 1]) {
      b.tube(
        "cast",
        [
          [425, 345, side * 41],
          [454, 357, side * 48],
          [481, 362, side * 54],
          [506, 364, side * 53],
          [531, 356, side * 47],
        ],
        1.08,
        28,
      );
      for (const [x, y] of [
        [473, 355],
        [484, 359],
        [495, 361],
      ]) {
        b.tube(
          "cast",
          [
            [x - 3, y - 1, side * 51],
            [x, y + 5, side * 55],
            [x + 2, y + 11, side * 49],
          ],
          0.94,
          10,
        );
      }
      b.panel(
        "cast",
        [
          [
            [416, 307, 27],
            [445, 286, 47],
            [473, 282, 51],
            [507, 285, 51],
          ],
          [
            [418, 312, 29],
            [446, 296, 49],
            [476, 286, 55],
            [508, 292, 54],
          ],
          [
            [427, 317, 39],
            [446, 309, 52],
            [476, 300, 56],
            [505, 302, 55],
          ],
        ],
        side,
        20,
        7,
      );
      for (const [x, y, z] of [
        [429, 303, 45],
        [456, 295, 56],
        [488, 295, 57],
        [534, 313, 51],
        [516, 379, 46],
        [480, 387, 44],
      ])
        b.cyl("brushed", x, y, z * side, 2.2, 1.8, 6);
    }
  });
  b.mechanic("engine-head", () => {
    solidCasting(
      b,
      "cast",
      [
        [458, 249, 266, 36],
        [473, 241, 272, 50],
        [497, 245, 282, 58],
        [519, 249, 292, 57],
        [539, 254, 291, 54],
        [548, 264, 284, 44],
      ],
      0.49,
    );
    solidCasting(
      b,
      "r06Gasket",
      [
        [460, 246, 249, 36],
        [473, 235, 246, 46],
        [495, 238, 248, 55],
        [522, 241, 253, 56],
        [543, 250, 256, 51],
      ],
      0.45,
    );
    solidCasting(
      b,
      "r06Cover",
      [
        [460, 241, 247, 36],
        [471, 227, 242, 45],
        [494, 227, 243, 54],
        [520, 231, 248, 55],
        [540, 240, 253, 51],
        [547, 249, 253, 39],
      ],
      0.49,
    );
    for (const side of [-1, 1]) {
      for (const start of [484, 499, 514, 529]) {
        b.rod(
          "engine",
          [start, 242, side * 52],
          [start + 5.2, 260, side * 54],
          1.8,
          1.36,
          8,
        );
        b.cyl("brushed", start + 5, 261, side * 57, 2.35, 1.8, 6);
      }
    }
    for (let c = 0; c < 4; c++) {
      const z = -42 + c * 28;
      b.rod("cast", [528, 265, z], [543, 264, z], 7.8, 7.2, 20);
      b.rod("brushed", [541, 264, z], [546, 263, z], 7.65, 7.65, 16);
      b.rod("r06Cover", [500, 237, z], [498, 224, z], 5.4, 5.2, 16);
    }
  });
  b.mechanic("engine-cover", () => {
    sideCase(b, -1, covers.left);
    sideCase(b, 1, covers.right);
  });
  b.mechanic("intake", () => {
    for (let c = 0; c < 4; c++) {
      const z = -42 + c * 28;
      b.rod("r06Gasket", [476, 247, z], [468, 230, z], 8.8, 7.7, 24);
      b.rod("cast", [468, 230, z], [458, 216, z], 8.3, 8.35, 24);
      b.rod("brushed", [459, 216, z], [456, 213, z], 8.6, 8.6, 24);
      b.rod("black", [456, 213, z], [454, 211, z], 7.5, 6.7, 24);
    }
    b.rod("alu", [470, 221, -52], [470, 221, 52], 2.5, 2.5, 15);
    b.box("black", [472, 229, 51], [14, 11, 10], 0.4);
  });
}
