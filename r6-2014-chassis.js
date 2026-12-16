import * as THREE from "./vendor/three.module.js";
import { makeR6Wheel } from "./r6-studio-wheels.js";

// Side elevation of the 2014 Team Yamaha Blue/White street bike, calibrated
// to its 1375 mm wheelbase. Right (exhaust) side is positive Z.
const scale = 1.375 / 509;
const tau = Math.PI * 2;
const pos = ([x, y, z]) =>
  new THREE.Vector3((x - 409.5) * scale, 0.315 + (405 - y) * scale, z * scale);

function tools(b) {
  function rod(key, a, c, r, r2 = r, sides = 20, owner = key) {
    const p = pos(a),
      q = pos(c),
      delta = q.clone().sub(p);
    const m = b.add(
      key,
      new THREE.CylinderGeometry(r2 * scale, r * scale, delta.length(), sides),
      owner,
    );
    m.position.copy(p).lerp(q, 0.5);
    m.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      delta.normalize(),
    );
    return m;
  }
  function tube(key, pts, r, n = 25, owner = key) {
    const curve = new THREE.CatmullRomCurve3(
      pts.map(pos),
      false,
      "centripetal",
    );
    return b.add(
      key,
      new THREE.TubeGeometry(curve, n, r * scale, 8, false),
      owner,
    );
  }
  function disc(key, x, y, z, r, depth, sides = 24, owner = key) {
    return rod(
      key,
      [x, y, z - depth / 2],
      [x, y, z + depth / 2],
      r,
      r,
      sides,
      owner,
    );
  }
  function bolt(x, y, z, r, s = 1) {
    disc("r14DarkMetal", x, y, z, r * 1.18, 1.4, 24);
    disc("r14Silver", x, y, z + 1.2 * s, r, 1.7, 8);
    disc("r14Black", x, y, z + 2.2 * s, r * 0.42, 0.3, 6);
  }
  function plate(key, coords, z, depth, holes = [], bevel = 0.68, owner = key) {
    const outline = (p, target) => {
      p.forEach(([x, y], i) => {
        const v = pos([x, y, 0]);
        if (i) target.lineTo(v.x, v.y);
        else target.moveTo(v.x, v.y);
      });
      target.closePath();
      return target;
    };
    const shape = outline(coords, new THREE.Shape());
    for (const h of holes) shape.holes.push(outline(h, new THREE.Path()));
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: depth * scale,
      bevelEnabled: bevel > 0,
      bevelThickness: bevel * scale,
      bevelSize: bevel * scale,
      bevelSegments: 2,
      steps: 1,
      curveSegments: 5,
    });
    const m = b.add(key, g, owner);
    m.position.z = (z - depth * 0.5) * scale;
    return m;
  }
  function grid(key, nu, nv, fn, owner = key) {
    const positions = [],
      indices = [],
      uv = [];
    for (let i = 0; i <= nu; i++)
      for (let j = 0; j <= nv; j++) {
        const u = i / nu,
          v = j / nv,
          p = pos(fn(u, v));
        positions.push(p.x, p.y, p.z);
        uv.push(u, v);
        if (i < nu && j < nv) {
          const a = i * (nv + 1) + j;
          indices.push(a, a + nv + 1, a + 1, a + 1, a + nv + 1, a + nv + 2);
        }
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    return b.add(key, g, owner);
  }
  function section(stations, t) {
    const n = t * (stations.length - 1),
      i = Math.min(stations.length - 2, Math.floor(n));
    return stations[i].map((v, j) =>
      THREE.MathUtils.lerp(v, stations[i + 1][j], n - i),
    );
  }
  return { rod, tube, disc, bolt, plate, grid, section, mechanic: b.mechanic };
}

function palette(b) {
  // Distinct finishes make the titanium end can, cast-black frame, gold fork
  // outers and polished inner sliders readable from both sides.
  for (const [id, color, metal, roughness] of [
    ["r14Frame", 0x36393b, 0.51, 0.39],
    ["r14Spar", 0x3e4244, 0.55, 0.42],
    ["r14Black", 0x171a1c, 0.16, 0.52],
    ["r14DarkMetal", 0x292c2d, 0.62, 0.37],
    ["r14Cast", 0x505254, 0.67, 0.48],
    ["r14Alloy", 0x92999b, 0.75, 0.36],
    ["r14Silver", 0xbcc1c2, 0.83, 0.27],
    ["r14Chrome", 0xc3c8cd, 0.92, 0.16],
    ["r14Fork", 0xc29448, 0.7, 0.29],
    ["r14Copper", 0x88735c, 0.73, 0.4],
    ["r14Case", 0x414247, 0.55, 0.47],
    ["r14Rubber", 0x191b1c, 0.02, 0.77],
    ["r14Chain", 0x77766d, 0.67, 0.45],
    ["r14Amber", 0xd77e1e, 0.12, 0.28],
    ["r14Spring", 0xc9a832, 0.35, 0.36],
    ["r14TankWhite", 0xdacfb3, 0.08, 0.55],
  ])
    b.material(id, color, metal, roughness);
}

function wheels(b) {
  for (const [front, x, y, width] of [
    [true, 0.6875, 0.3, 0.12],
    [false, -0.6875, 0.315, 0.18],
  ]) {
    const wheel = makeR6Wheel({
      front,
      radius: y,
      width,
      spokes: 5,
      frontRotor: 0.155,
      paint: b.mats[front ? "front-rim" : "rear-rim"],
    });
    wheel.userData.mechanicalId = front ? "front-wheel" : "rear-wheel";
    wheel.position.set(x, y, 0);
    for (const sign of [-1, 1]) {
      const trim = new THREE.Mesh(
        new THREE.TorusGeometry(0.216, 0.00065, 6, 112),
        b.mats.r14Silver,
      );
      trim.position.z = sign * (width * (front ? 0.385 : 0.39) + 0.001);
      trim.name = "Filete mecanizado de la llanta";
      wheel.add(trim);
    }
    b.root.add(wheel);
  }
}

function frontEnd(d) {
  for (const s of [-1, 1]) {
    const along = (t, z = 0) => [664 - 92 * t, 410 - 226 * t, (37 + z) * s];
    // 24 degree steering axis with a short axle offset in the cast foot.
    d.rod("r14DarkMetal", along(0), along(0.164), 9.5, 8.5);
    d.rod("r14Black", along(0.145), along(0.202), 8.4, 8.3);
    d.rod("r14Chrome", along(0.188), along(0.333), 6.8, 7.25, 32);
    d.rod("r14Black", along(0.328), along(0.353), 9, 9, 28);
    d.rod("r14Fork", along(0.35), along(0.91), 8.8, 10, 36);
    d.rod("r14Fork", along(0.91), along(1), 10, 9, 32);
    d.rod("r14DarkMetal", along(0.91), along(0.943), 10.2, 10.2, 26);
    d.rod("r14Silver", along(0.996), along(1.007), 7.9, 7.8);
    d.rod("r14Fork", along(1.005), along(1.024), 5.2, 5.0, 6);
    d.disc("r14DarkMetal", 664, 410, 37 * s, 10.1, 9, 32);
    d.disc("r14Black", 664, 410, 42 * s, 6.4, 2, 24);
    d.disc("r14Silver", 664, 410, 43 * s, 4.6, 1.6, 12);
    d.disc("r14DarkMetal", 664, 410, 44 * s, 3.1, 1.7, 12);
    d.plate(
      "r14DarkMetal",
      [
        [659, 382],
        [657, 397],
        [644, 410],
        [628, 417],
        [616, 413],
        [618, 406],
        [633, 401],
        [638, 382],
      ],
      35 * s,
      5,
    );
    d.tube(
      "r14Rubber",
      [
        [610, 390, 42 * s],
        [610, 373, 38 * s],
        [614, 348, 33 * s],
        [606, 311, 27 * s],
        [591, 268, 30 * s],
        [578, 216, 28 * s],
        [566, 195, 22 * s],
      ],
      1.6,
      33,
    );
    // Amber fork-leg reflector on the US street specification.
    d.plate(
      "r14Black",
      [
        [606, 354],
        [614, 351],
        [627, 378],
        [619, 381],
      ],
      41.8 * s,
      2,
    );
    d.plate(
      "r14Amber",
      [
        [608, 355],
        [613, 353],
        [624, 376],
        [619, 378],
      ],
      43.6 * s,
      0.9,
      [],
      0.25,
    );
  }
  for (const [x, y] of [
    [595, 240],
    [575, 191],
  ]) {
    d.rod("r14DarkMetal", [x, y, -39], [x, y, 39], 7.0, 7.0, 18);
    d.rod(
      "r14DarkMetal",
      [x - 8, y + 1, -35],
      [x - 8, y + 1, 35],
      4.8,
      4.8,
      16,
    );
  }
  d.mechanic("fender", () => {
    // Front mudguard crown tapers forwards, with separate fork-following cheeks.
    // Stations are [longitudinal position, crown height, half width, edge drop].
    const crown = [
      [588, 347, 8, 2],
      [594, 331, 16, 7],
      [604, 311, 22, 8],
      [622, 299, 24, 8],
      [645, 292, 24.6, 9],
      [667, 289, 24.4, 8],
      [685, 290, 23, 7],
      [705, 295, 18, 4],
      [717, 300, 7, 1],
    ];
    d.grid("fender", 48, 26, (u, v) => {
      const [x, y, w, drop] = d.section(crown, u);
      const side = v * 2 - 1;
      return [x, y + side * side * drop, w * side];
    });
    for (const s of [-1, 1]) {
      const rows = [
        [610, 316, 329, 19, 24],
        [624, 304, 324, 22, 26],
        [637, 300, 334, 23, 30],
        [647, 297, 350, 23, 34],
        [657, 297, 363, 23, 35.2],
        [663, 311, 366, 24, 36],
        [669, 333, 364, 27, 36],
        [675, 346, 358, 31, 35.4],
        [678, 351, 353, 33, 34],
      ];
      d.grid("fender", 48, 12, (u, v) => {
        const [x, hi, lo, z1, z2] = d.section(rows, u);
        return [
          x + (1 - v) * 1.2,
          hi + (lo - hi) * v,
          (z1 + (z2 - z1) * Math.sin((v * Math.PI) / 2)) * s,
        ];
      });
      d.tube(
        "r14Black",
        [
          [600, 330, 21 * s],
          [594, 342, 20 * s],
          [591, 351, 16 * s],
        ],
        1.4,
        10,
      );
      d.bolt(662, 358, 35.5 * s, 2.6, s);
    }
  });
}

function frame(d) {
  // The two cast spars taper at the headstock and broaden over the engine
  // before turning down to the swingarm pivot. No exposed tubular trellis.
  const beam = [
    [545, 195],
    [526, 199],
    [493, 218],
    [445, 239],
    [395, 263],
    [368, 274],
    [350, 285],
    [343, 303],
    [340, 334],
    [342, 366],
    [348, 391],
    [356, 401],
    [364, 392],
    [365, 375],
    [374, 350],
    [374, 328],
    [380, 311],
    [393, 300],
    [407, 296],
    [420, 279],
    [455, 262],
    [502, 235],
    [531, 219],
    [545, 214],
  ];
  const line = [
    [531, 201],
    [507, 214],
    [477, 229],
    [445, 244],
    [404, 264],
    [385, 275],
    [373, 286],
    [369, 291],
  ];
  for (const s of [-1, 1]) {
    d.plate("r14Frame", beam, 45 * s, 11, [], 1.6);
    d.tube(
      "r14Spar",
      line.map(([x, y]) => [x, y, 50 * s]),
      1.25,
      44,
    );
    d.plate(
      "r14DarkMetal",
      [
        [522, 206],
        [536, 196],
        [548, 193],
        [551, 198],
        [536, 218],
        [519, 227],
      ],
      50 * s,
      2.3,
    );
    d.plate(
      "r14Silver",
      [
        [518, 214],
        [532, 207],
        [537, 208],
        [535, 213],
        [520, 222],
      ],
      52 * s,
      1,
      [],
      0.35,
    );
    d.bolt(534, 210, 53.0 * s, 2.25, s);
    d.disc("r14Black", 357, 360, 50 * s, 8.2, 3);
    d.disc("r14Silver", 357, 360, 52 * s, 6.4, 1.5, 32);
    d.disc("r14DarkMetal", 357, 360, 53 * s, 4.6, 2, 8);
    d.disc("r14Black", 369, 303, 50.7 * s, 4.8, 2);
    d.bolt(376, 272, 52 * s, 2.55, s);
    // Dark cast underseat frame tapers to the tail and leaves the shock clear.
    d.plate(
      "r14DarkMetal",
      [
        [196, 197],
        [242, 210],
        [305, 227],
        [360, 238],
        [386, 236],
        [413, 234],
        [399, 250],
        [373, 268],
        [345, 287],
        [329, 290],
        [290, 280],
        [247, 264],
        [212, 245],
        [197, 232],
      ],
      35 * s,
      8,
      [],
      0.9,
    );
    d.tube(
      "r14Black",
      [
        [344, 291, 33 * s],
        [325, 279, 34 * s],
        [296, 271, 33 * s],
        [248, 255, 28 * s],
      ],
      2.4,
      22,
    );
  }
  d.plate(
    "r14Frame",
    [
      [523, 209],
      [541, 195],
      [565, 179],
      [573, 183],
      [584, 209],
      [558, 226],
      [532, 229],
    ],
    0,
    60,
    [],
    1.7,
  );
  d.rod("r14DarkMetal", [574, 189, 0], [589, 232, 0], 13, 11);
  d.rod("r14DarkMetal", [541, 213, 0], [551, 187, 0], 13, 10);
  d.rod("r14DarkMetal", [357, 360, -44], [357, 360, 44], 7, 7);
}

function rearEnd(d) {
  // Cast/box-section banana swingarm. The rear caliper lives on the right.
  const arm = [
    [150, 396],
    [164, 387],
    [181, 374],
    [211, 348],
    [239, 326],
    [263, 312],
    [278, 311],
    [312, 326],
    [339, 344],
    [350, 353],
    [348, 368],
    [326, 376],
    [285, 380],
    [232, 386],
    [192, 404],
    [158, 416],
    [145, 414],
    [142, 408],
  ];
  const opening = [
    [205, 373],
    [230, 354],
    [255, 336],
    [270, 330],
    [294, 334],
    [315, 344],
    [322, 350],
    [313, 355],
    [271, 355],
    [233, 369],
    [209, 378],
  ];
  const left = [
    [149, 397],
    [175, 385],
    [210, 353],
    [238, 331],
    [263, 313],
    [274, 311],
    [302, 318],
    [331, 337],
    [346, 349],
    [350, 359],
    [344, 370],
    [302, 375],
    [249, 385],
    [187, 409],
    [159, 416],
    [145, 413],
    [142, 407],
  ];
  for (const s of [-1, 1]) {
    d.plate("r14Frame", s === 1 ? arm : left, 43 * s, 8.7, [opening], 1.45);
    d.tube(
      "r14Spar",
      [
        [169, 391, 47 * s],
        [210, 356, 47 * s],
        [245, 330, 47 * s],
        [271, 318, 47 * s],
        [299, 325, 47 * s],
        [323, 340, 47 * s],
      ],
      1,
      38,
    );
    d.plate(
      "r14Alloy",
      [
        [146, 400],
        [157, 396],
        [176, 393],
        [174, 405],
        [157, 412],
        [144, 413],
        [141, 408],
      ],
      48 * s,
      2.7,
      [],
      0.6,
    );
    d.disc("r14Silver", 155, 405, 50 * s, 6.4, 2.5, 12);
    d.disc("r14DarkMetal", 155, 405, 52 * s, 4.2, 1, 8);
    // Rearset casting and its ribbed heel plate.
    const bracket = [
      [336, 350],
      [340, 347],
      [340, 359],
      [325, 366],
      [306, 376],
      [294, 380],
      [286, 376],
      [288, 368],
      [302, 365],
      [316, 354],
    ];
    d.plate(
      "r14Alloy",
      bracket,
      55 * s,
      3.1,
      [
        [
          [306, 369],
          [318, 361],
          [329, 356],
          [325, 361],
          [312, 369],
        ],
      ],
      0.65,
    );
    d.plate(
      "r14DarkMetal",
      [
        [275, 327],
        [281, 320],
        [292, 324],
        [315, 335],
        [316, 340],
        [295, 359],
        [291, 359],
        [278, 341],
      ],
      51 * s,
      3.3,
      [],
      1,
    );
    for (let j = 0; j < 4; j++)
      d.tube(
        "r14Black",
        [
          [283 + j * 4, 328 + j * 1.6, 53 * s],
          [282 + j * 4, 335 + j * 2, 53 * s],
        ],
        1.05,
        8,
      );
    d.bolt(338, 350, 58 * s, 2.4, s);
    d.bolt(300, 371, 58 * s, 2.5, s);
    // Rider's pegs taper outward; the deep grooves catch the light.
    d.rod("r14Alloy", [291, 372, 54 * s], [289, 371, 78 * s], 3.9, 3.0);
    for (let n = 0; n < 6; n++)
      d.rod(
        "r14Silver",
        [290, 372, (58 + n * 3) * s],
        [290, 372, (59 + n * 3) * s],
        3.8 - n * 0.08,
        3.8 - n * 0.08,
        12,
      );
    const hanger = [
      [211, 228],
      [216, 227],
      [202, 274],
      [229, 235],
      [238, 236],
      [208, 276],
      [200, 285],
      [193, 286],
      [194, 280],
    ];
    d.plate(
      "r14DarkMetal",
      hanger,
      36 * s,
      4.3,
      [
        [
          [205, 266],
          [215, 239],
          [222, 238],
        ],
      ],
      0.7,
    );
    d.rod("r14Alloy", [192, 282, 35 * s], [181, 265, 53 * s], 2.8, 2.6);
    d.bolt(199, 280, 39 * s, 2.2, s);
  }
  d.mechanic("rear-fender", () => {
    // Hugger bridges the rear wheel and flows into the chain cover on the left.
    const hug = [
      [181, 285, 10, 2],
      [198, 287, 25, 4],
      [223, 291, 34, 9],
      [243, 296, 35, 11],
      [261, 306, 34, 13],
      [278, 317, 31, 16],
      [295, 333, 27, 16],
      [300, 339, 23, 12],
    ];
    d.grid("r14Black", 36, 18, (u, v) => {
      const [x, y, z, h] = d.section(hug, u),
        t = v * 2 - 1;
      return [x, y + h * t * t, z * t];
    });
  });
  d.mechanic("drivetrain", () => {
    d.plate(
      "r14Black",
      [
        [132, 346],
        [148, 343],
        [217, 337],
        [271, 326],
        [304, 326],
        [319, 336],
        [303, 341],
        [243, 341],
        [178, 352],
        [135, 353],
      ],
      -39,
      4.2,
    );
    d.rod("r14DarkMetal", [287, 320, -32], [139, 348, -40], 2, 1.6);
    // The left chain rides around a 212 mm rear sprocket on the stock wheel.
    const rear = [155, 405],
      rf = 39.2,
      front = [389, 368],
      ff = 13.5,
      z = -38.3;
    const pts = [];
    for (let i = 0; i <= 30; i++) {
      const a = ((-90 - (i * 180) / 30) * Math.PI) / 180;
      pts.push([rear[0] + Math.cos(a) * rf, rear[1] + Math.sin(a) * rf, z]);
    }
    for (let i = 0; i <= 18; i++) {
      const a = ((90 - (i * 180) / 18) * Math.PI) / 180;
      pts.push([front[0] + Math.cos(a) * ff, front[1] + Math.sin(a) * ff, z]);
    }
    pts.push(pts[0]);
    // Dense roller pins along two nearly straight runs: longitudinal travel is visible in profile.
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i],
        c = pts[i + 1],
        dist = Math.hypot(c[0] - a[0], c[1] - a[1]);
      d.rod("r14Chain", a, c, 1.55, 1.55, 8);
      const count = Math.max(1, Math.round(dist / 5.6));
      for (let j = 0; j < count; j++) {
        const t = j / count,
          x = a[0] + (c[0] - a[0]) * t,
          y = a[1] + (c[1] - a[1]) * t;
        d.disc("r14DarkMetal", x, y, z, 2.0, 3.7, 8);
        d.disc("r14Chain", x, y, z - 2, 1.0, 0.7, 8);
      }
    }
  });
  d.mechanic("rear-suspension", () => {
    // Yellow spring and separate reservoir are visible from the drive side.
    const top = [328, 282, 0],
      bottom = [362, 365, 0];
    d.rod("r14DarkMetal", top, bottom, 7, 7);
    const coil = [];
    for (let i = 0; i <= 124; i++) {
      const t = i / 124,
        a = t * tau * 8.2;
      coil.push([
        335 + 24 * t + 9 * Math.cos(a),
        297 + 56 * t - 3.8 * Math.cos(a),
        9 * Math.sin(a),
      ]);
    }
    d.tube("r14Spring", coil, 2.3, 152);
    d.rod("r14Alloy", [326, 287, -13], [318, 300, -22], 6.7, 6.7, 24);
    d.disc("r14Silver", 320, 299, -22, 5.6, 5);
    d.rod("r14DarkMetal", [348, 367, -11], [363, 376, -11], 3, 3);
  });
  d.mechanic("controls", () => {
    d.rod("r14DarkMetal", [289, 376, 56], [323, 363, 48], 1.8, 1.8);
    d.plate(
      "r14Alloy",
      [
        [286, 371],
        [293, 370],
        [309, 378],
        [333, 383],
        [337, 386],
        [334, 389],
        [307, 385],
        [289, 380],
      ],
      57,
      2,
    );
    d.rod("r14Alloy", [336, 387, 54], [336, 387, 66], 1.8, 2.3);
    d.rod("r14Alloy", [291, 373, -56], [332, 390, -58], 2.4, 2.4);
    d.rod("r14Rubber", [332, 390, -57], [332, 390, -67], 2.9, 2.9);
    // Rear brake reservoir mounted above the right rearset.
    d.rod("r14Black", [325, 299, 35], [324, 314, 36], 4, 3.5);
    d.rod("r14TankWhite", [324, 295, 36], [324, 305, 36], 5.2, 5.1, 24);
    d.rod("r14Black", [324, 292, 36], [324, 295, 36], 5.9, 5.9, 24);
    d.tube(
      "r14Rubber",
      [
        [324, 305, 36],
        [326, 315, 39],
        [322, 328, 43],
        [314, 340, 49],
      ],
      1.45,
      20,
    );
  });
}

function engine(d) {
  const caseProfile = [
    [372, 315],
    [387, 304],
    [410, 297],
    [430, 302],
    [438, 312],
    [455, 319],
    [469, 331],
    [474, 350],
    [467, 368],
    [455, 381],
    [445, 391],
    [430, 402],
    [411, 414],
    [390, 419],
    [373, 415],
    [363, 402],
    [360, 383],
    [363, 351],
  ];
  d.plate("r14Case", caseProfile, 0, 76, [], 2.6);
  d.mechanic("engine-head", () => {
    // Forward-inclined inline four with distinct bank, head and valve cover.
    const bank = [
      [394, 307],
      [431, 258],
      [447, 250],
      [478, 264],
      [479, 274],
      [453, 324],
      [429, 343],
    ];
    d.plate("r14Cast", bank, 0, 83, [], 1.8);
    d.plate(
      "r14DarkMetal",
      [
        [424, 269],
        [438, 247],
        [449, 244],
        [484, 257],
        [485, 266],
        [478, 277],
      ],
      0,
      88,
      [],
      2,
    );
    d.plate(
      "r14Cast",
      [
        [431, 265],
        [438, 252],
        [448, 249],
        [480, 260],
        [481, 265],
        [476, 272],
      ],
      0,
      89.8,
      [],
      1,
    );
  });
  for (const s of [-1, 1]) {
    d.mechanic("engine-cover", () => {
      d.disc("r14DarkMetal", 407, 349, 39 * s, 27.7, 7, 48);
      d.disc("r14Case", 407, 349, 44 * s, 24.8, 4, 48);
      d.disc("r14Cast", 407, 348, 46 * s, 20.3, 1.7, 48);
      d.disc("r14DarkMetal", 449, 380, 40 * s, 16.2, 7.5, 40);
      d.disc("r14Case", 449, 380, 45 * s, 13.0, 3.4, 40);
      for (const [x, y] of [
        [386, 330],
        [402, 319],
        [417, 325],
        [430, 340],
        [425, 366],
        [395, 372],
        [383, 357],
        [435, 369],
        [462, 378],
        [449, 393],
        [394, 399],
        [413, 404],
        [370, 383],
      ])
        d.bolt(x, y, 47 * s, 1.9, s);
    });
    d.tube(
      "r14Black",
      [
        [447, 263, 45 * s],
        [457, 268, 46 * s],
        [468, 271, 45 * s],
      ],
      1.3,
      16,
    );
    d.tube(
      "r14DarkMetal",
      [
        [481, 276, 42 * s],
        [506, 285, 38 * s],
        [516, 305, 36 * s],
        [513, 327, 35 * s],
      ],
      3.2,
      20,
    );
  }
  d.plate(
    "r14Black",
    [
      [380, 403],
      [429, 400],
      [451, 402],
      [443, 420],
      [419, 430],
      [390, 429],
      [374, 417],
    ],
    0,
    57,
    [],
    2,
  );
  for (let i = 0; i < 7; i++)
    d.rod(
      "r14Cast",
      [382 + i * 6, 420, -25],
      [382 + i * 6, 420, 25],
      1.5,
      1.5,
      12,
    );
  d.mechanic("radiator", () => {
    // Curved radiator seen between the front mudguard and the cylinder bank.
    d.plate(
      "r14DarkMetal",
      [
        [514, 251],
        [518, 250],
        [538, 311],
        [531, 311],
      ],
      0,
      83,
      [],
      0.6,
    );
    for (const y of [250, 310]) {
      const x = 520 + (y - 252) * 0.3;
      d.rod("r14DarkMetal", [x - 2, y, -43], [x - 2, y, 43], 2.8, 2.8);
    }
    for (const s of [-1, 1]) {
      d.tube(
        "r14Rubber",
        [
          [531, 302, 38 * s],
          [529, 314, 40 * s],
          [515, 324, 36 * s],
          [504, 329, 36 * s],
          [485, 312, 38 * s],
        ],
        3.7,
        24,
      );
      d.rod(
        "r14DarkMetal",
        [522, 258, 41 * s],
        [505, 255, 36 * s],
        3.4,
        2.8,
        16,
      );
    }
    for (let row = 0; row < 18; row++) {
      const y = 252 + row * 3.3,
        x = 520 + (y - 252) * 0.3;
      d.rod("r14Cast", [x, y, -42], [x + 2, y, 0], 0.63, 0.63, 8);
      d.rod("r14Cast", [x + 2, y, 0], [x, y, 42], 0.63, 0.63, 8);
    }
    for (const s of [-1, 1])
      d.rod(
        "r14DarkMetal",
        [520, 251, 43 * s],
        [539, 310, 43 * s],
        2.0,
        2.3,
        16,
      );
  });
  d.mechanic("exhaust", () => {
    for (let i = 0; i < 4; i++) {
      const z = (i - 1.5) * 15;
      d.tube(
        "r14Copper",
        [
          [470, 268, z],
          [493, 279, z * 1.13],
          [512, 305, z * 1.18],
          [518, 333, z * 1.17],
          [512, 365, z * 1.12],
          [495, 399, z],
          [477, 422, z * 0.75],
          [454, 432, z * 0.57],
          [427, 432, z * 0.6],
        ],
        5.5,
        49,
      );
      d.rod("r14DarkMetal", [472, 269, z], [480, 273, z], 7.2, 7.4, 18);
    }
    d.rod("r14Copper", [455, 429, 0], [385, 427, 8], 14, 17, 32);
    d.rod("r14DarkMetal", [404, 427, 6], [356, 425, 20], 18, 15.6, 36);
    d.plate(
      "r14DarkMetal",
      [
        [333, 394],
        [351, 397],
        [376, 408],
        [397, 419],
        [390, 434],
        [351, 440],
        [328, 431],
        [318, 418],
      ],
      25,
      34,
      [],
      2.6,
    );
  });
  d.mechanic("controls", () => {
    // Retracted sidestand and return springs on the chain side.
    d.rod("r14DarkMetal", [343, 396, -47], [244, 423, -49], 3.5, 2.7);
    d.plate(
      "r14Black",
      [
        [240, 421],
        [251, 419],
        [258, 422],
        [250, 425],
        [235, 428],
        [232, 426],
      ],
      -49,
      6,
      [],
      0.7,
    );
    d.tube(
      "r14DarkMetal",
      [
        [274, 415, -49],
        [269, 417, -63],
        [264, 415, -66],
      ],
      1.55,
      11,
    );
    d.rod("r14Alloy", [325, 404, -48], [294, 410, -48], 1.5, 1.5);
  });
}

function exhaust(d, shortCan = false) {
  // Variable-section titanium can. The exit is raked and opens aft on the
  // rider's right; its rolled lip surrounds a recessed, open black bore.
  // Each ring has a different center, two radii and a slash-cut value.
  const rings = [
    [315, 413, 63, 12, 9, 0],
    [302, 412, 68, 15.5, 13.5, 0],
    [290, 408, 69, 17.2, 15.2, 0],
    [275, 403, 70, 17.5, 15.5, 0],
    [209, 380, 75, 17.7, 15.6, 0],
    [174, 367, 78, 17.8, 15.7, 0],
    [163, 363, 79, 17.6, 15.6, -0.4],
    [157, 361.5, 80, 16.4, 14.2, -0.59],
  ];
  // Tangent/normal in the side elevation preserve the elliptical silhouette.
  // The 2010 update added 100 mm of tail-pipe length. The 2008/09 silencer
  // terminates farther forward; its inlet, shield and header mount remain fixed.
  const pipePoint = (x, y) =>
    shortCan ? [315 + (x - 315) * 0.77, 413 + (y - 413) * 0.77] : [x, y];
  const radial = (row, a, s = 1) => {
    const [x, y, z, ry, rz, slash] = row;
    const dr = ry * Math.cos(a) * s,
      dx = slash * dr;
    const [cx, cy] = pipePoint(x, y);
    return [
      cx - 0.338 * dr + dx,
      cy + 0.941 * dr + 0.34 * dx,
      z + rz * Math.sin(a) * s,
    ];
  };
  d.grid("muffler", 48, 56, (u, v) => radial(d.section(rings, u), tau * v));
  const last = rings.at(-1);
  d.grid(
    "r14Silver",
    4,
    64,
    (u, v) => radial(last, tau * v, 1 - 0.45 * u),
    "muffler",
  );
  const exitProfile = [
    [157, 361.5, 80, 9.3, 7.1, -0.59],
    [160, 362.4, 80, 8.7, 6.9, -0.55],
    [168.4, 365.2, 79, 7.6, 6.3, -0.39],
  ];
  d.grid("r14Black", 8, 48, (u, v) =>
    radial(d.section(exitProfile, u), v * tau),
  );
  d.grid("r14Black", 4, 42, (u, v) => radial(exitProfile.at(-1), v * tau, u));
  for (const idx of [5, 6]) {
    const band = rings[idx];
    d.grid(
      "r14Alloy",
      3,
      42,
      (u, v) => {
        const row = [...band];
        row[0] += u * 1.45;
        row[1] += u * 0.5;
        return radial(row, v * tau, 1.009);
      },
      "muffler",
    );
  }
  const capPoints = [
    [289, 391],
    [300, 390],
    [321, 400],
    [339, 405],
    [346, 418],
    [341, 430],
    [324, 436],
    [305, 433],
    [285, 425],
    [277, 422],
  ];
  d.plate("r14DarkMetal", capPoints, 65, 21, [], 2.1);
  d.plate(
    "r14Black",
    [
      [291, 392],
      [304, 395],
      [333, 408],
      [341, 418],
      [337, 427],
      [320, 430],
      [297, 424],
      [283, 421],
    ],
    77,
    2.0,
    [],
    1.1,
  );
  d.bolt(317, 420, 78.6, 2.8);
  d.rod("r14Copper", [336, 423, 47], [304, 412, 60], 10, 12, 28);
  // Short weld seams and factory mount bosses around the inlet shield.
  d.tube(
    "r14Silver",
    [
      [292, 390, 69],
      [288, 393, 72],
      [285, 397, 73],
    ],
    0.9,
    12,
  );
  d.rod("r14Alloy", [279, 387, 63], [283, 374, 55], 2.25, 2.8);
  d.bolt(281, 378, 60, 2.6);
}

export function buildR62014Chassis(b, annual) {
  palette(b);
  const d = tools(b);
  wheels(b);
  b.mechanic("frame", () => frame(d));
  b.mechanic("swingarm", () => rearEnd(d));
  b.mechanic("engine", () => engine(d));
  b.mechanic("front-suspension", () => frontEnd(d));
  b.mechanic("exhaust", () => exhaust(d, annual?.shortCan));
}
