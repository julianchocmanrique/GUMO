import { componentTools } from "./mechanical-tags.js";
import * as T from "./vendor/three.module.js";

const tau = Math.PI * 2,
  sides = [-1, 1];
const circle = (count, r, angle = 0) =>
  Array.from({ length: count }, (_, i) => {
    const a = angle + (i * tau) / count;
    return [r * Math.cos(a), r * Math.sin(a)];
  });
function drillProfile(outline, holes, depth) {
  const trace = (shape, points) => {
    points.forEach(([x, y], i) =>
      i ? shape.lineTo(x, y) : shape.moveTo(x, y),
    );
    shape.closePath();
    return shape;
  };
  const shape = trace(new T.Shape(), outline);
  for (const p of holes) shape.holes.push(trace(new T.Path(), p));
  const geo = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  geo.translate(0, 0, -depth / 2);
  return geo;
}
const ring = (b, k, center, rows, owner = k) => {
  const geo = new T.LatheGeometry(
    rows.map(([r, z]) => new T.Vector2(r, z)),
    96,
  );
  geo.rotateX(Math.PI / 2);
  const m = b.add(k, geo, owner);
  m.position.copy(center);
  return m;
};
function braking(b, center, front, z, side) {
  const ro = front ? 0.15 : 0.11,
    wall = front ? 0.037 : 0.028;
  const radius = (a, w) =>
    ro - w * (0.5 + 0.5 * Math.cos((front ? 12 : 9) * a)) ** 2;
  const outer = Array.from({ length: 180 }, (_, i) => {
    const a = (i * tau) / 180,
      r = radius(a, front ? 0.0064 : 0.0044);
    return [r * Math.cos(a), r * Math.sin(a)];
  });
  const holes = [circle(80, ro - wall)];
  for (let i = 0; i < (front ? 36 : 24); i++)
    for (const row of front ? [0, 1, 2] : [0, 1]) {
      const a = ((i + row * 0.38) * tau) / (front ? 36 : 24);
      const r = ro - (0.0103 + row * 0.0084);
      holes.push(
        circle(7, 0.00335).map(([x, y]) => [
          x + r * Math.cos(a),
          y + r * Math.sin(a),
        ]),
      );
    }
  const place = (k, g, dz = 0) => {
    const m = b.add(k, g);
    m.position.copy(center);
    m.position.z = z + dz;
    return m;
  };
  place("nxRotorSteel", drillProfile(outer, holes, 0.0038));
  const carrierR = ro - wall + 0.005;
  const carrierHoles = [circle(32, 0.032)];
  for (let n = 0; n < (front ? 6 : 5); n++) {
    const a = (n * tau) / (front ? 6 : 5);
    carrierHoles.push(
      [
        [0.053, -0.15],
        [carrierR - 0.019, -0.29],
        [carrierR - 0.009, -0.19],
        [carrierR - 0.012, 0.21],
        [0.053, 0.17],
      ].map(([r, u]) => [r * Math.cos(a + u), r * Math.sin(a + u)]),
    );
  }
  place(
    front ? "nxGraphite" : "nxSilver",
    drillProfile(circle(80, carrierR), carrierHoles, 0.0045),
  );
  for (let i = 0; i < (front ? 12 : 6); i++) {
    const a = (i * tau) / (front ? 12 : 6);
    const g = new T.CylinderGeometry(0.0046, 0.0046, 0.002, 10);
    g.rotateX(Math.PI / 2);
    const m = place("nxBolt", g, side * 0.0027);
    m.position.x += carrierR * Math.cos(a);
    m.position.y += carrierR * Math.sin(a);
  }
  if (front) {
    const flangeHoles = [circle(64, 0.082)];
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) * tau) / 8;
      flangeHoles.push(
        [
          [0.088, -0.18],
          [0.101, -0.21],
          [0.106, -0.16],
          [0.106, 0.17],
          [0.102, 0.21],
          [0.088, 0.17],
        ].map(([r, t]) => [r * Math.cos(a + t), r * Math.sin(a + t)]),
      );
    }
    place(
      "nxRotorSteel",
      drillProfile(circle(80, 0.112), flangeHoles, 0.0022),
      side * 0.003,
    );
    for (let i = 0; i < 6; i++) {
      const a = ((i + 0.16) * tau) / 6,
        r = 0.076;
      const washer = place(
        "nxRotorSteel",
        drillProfile(circle(14, 0.0082), [circle(12, 0.0033)], 0.002),
        side * 0.004,
      );
      washer.position.x += r * Math.cos(a);
      washer.position.y += r * Math.sin(a);
    }
  }
  if ((front && side === 1) || !front) {
    const pattern = [circle(32, 0.029)];
    for (let i = 0; i < 36; i++) {
      const a = (i * tau) / 36;
      pattern.push(
        [
          [-0.0035, -0.0013],
          [0.0035, -0.0013],
          [0.0035, 0.0013],
          [-0.0035, 0.0013],
        ].map(([x, y]) => [
          (0.045 + x) * Math.cos(a) - y * Math.sin(a),
          (0.045 + x) * Math.sin(a) + y * Math.cos(a),
        ]),
      );
    }
    place(
      "nxRotorSteel",
      drillProfile(circle(80, 0.052), pattern, 0.0014),
      side * 0.004,
    );
  }
}
function tyres(b, k, front) {
  const m = b.material(k, 0x28282a, 0.035, 0.72);
  if (typeof document === "undefined") return;
  const c = document.createElement("canvas");
  c.width = 1536;
  c.height = 320;
  const g = c.getContext("2d");
  if (!g) return;
  const gradient = g.createLinearGradient(0, 0, 0, 320);
  [
    [0, "#525255"],
    [0.16, "#555558"],
    [0.36, "#666668"],
    [0.51, "#777777"],
    [0.66, "#6a6a6c"],
    [0.82, "#4c4c4f"],
    [1, "#515153"],
  ].forEach(([i, col]) => gradient.addColorStop(i, col));
  g.fillStyle = gradient;
  g.fillRect(0, 0, c.width, c.height);
  g.lineCap = "round";
  for (let i = -1; i < 28; i++)
    for (const s of sides) {
      const x = 57 * i + (s < 0 ? 24 : 0);
      g.beginPath();
      g.moveTo(x, 160 + s * (i % 3 ? 10 : 23));
      g.bezierCurveTo(
        x + 3,
        160 + s * 29,
        x + 23,
        160 + s * 43,
        x + 29,
        160 + s * 73,
      );
      g.strokeStyle = "#7a7a7c";
      g.lineWidth = 4;
      g.stroke();
      g.strokeStyle = "#3a3b3d";
      g.lineWidth = 2.5;
      g.stroke();
    }
  for (const s of sides) {
    g.fillStyle = "#5a5a5c";
    g.fillRect(0, 160 + s * 100, 1536, 1.5);
    g.save();
    g.translate(400, 160 + s * 120);
    if (s < 0) g.rotate(Math.PI);
    g.font = "bold 11px Arial";
    g.fillStyle = "#424245";
    g.fillText(front ? "120/70 ZR17 M/C" : "160/60 ZR17 M/C", 0, 0);
    g.restore();
  }
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = T.RepeatWrapping;
  tex.anisotropy = 4;
  m.color.setHex(0x858585);
  m.map = m.bumpMap = tex;
  m.bumpScale = 0.0003;
}
function rolling(b, d, point, unit, front, radius) {
  const [x, y] = front ? [777, 439] : [244, 434],
    center = point([x, y, 0]),
    width = front ? 0.12 : 0.16,
    lip = front ? 0.045 : 0.063,
    bead = 0.2159;
  const key = front ? "front-rim" : "rear-rim",
    tire = front ? "n650FrontTyre" : "n650RearTyre";
  tyres(b, tire, front);
  const half = [
    [bead, lip * 0.96],
    [bead + 0.004, lip],
    [bead + 0.02, width * 0.48],
    [bead + 0.034, width * 0.5],
    [bead + 0.045, width * 0.49],
    [radius - 0.024, width * 0.43],
    [radius - 0.013, width * 0.33],
    [radius - 0.0055, width * 0.23],
    [radius - 0.0014, width * 0.11],
    [radius, 0],
  ];
  b.mechanic(front ? "front-tire" : "rear-tire", () =>
    ring(b, tire, center, [
      ...half,
      ...half
        .slice(0, -1)
        .reverse()
        .map(([r, z]) => [r, -z]),
      [bead, lip * 0.96],
    ]),
  );
  ring(b, key, center, [
    [bead + 0.001, -lip],
    [bead - 0.002, -lip],
    [bead - 0.012, -lip + 0.003],
    [bead - 0.017, -lip + 0.01],
    [bead - 0.02, 0],
    [bead - 0.017, lip - 0.01],
    [bead - 0.012, lip - 0.003],
    [bead - 0.002, lip],
    [bead + 0.001, lip],
    [bead + 0.001, -lip],
  ]);
  for (const s of sides)
    ring(
      b,
      "nxOrange",
      center,
      [
        [bead - 0.008, s * (lip - 0.0007)],
        [bead - 0.006, s * lip],
      ],
      key,
    );
  // The 650 has narrow five-arm cast wheels. A pentagonal lateral section
  // gives the front spokes a ridge and the rear spokes a wider root.
  for (let i = 0; i < 5; i++) {
    const a = (i * tau) / 5 + (front ? 0.48 : 0.63);
    const outline = [
      [0.026, -0.016],
      [0.064, -0.011],
      [0.143, -0.006],
      [0.198, -0.009],
      [0.207, -0.013],
      [0.207, 0.004],
      [0.186, 0.005],
      [0.13, 0.005],
      [0.059, 0.012],
      [0.027, 0.018],
    ];
    const poly = outline.map(([r, w]) => [
      Math.cos(a) * r - Math.sin(a) * w,
      Math.sin(a) * r + Math.cos(a) * w,
    ]);
    const geo = drillProfile(poly, [], front ? 0.019 : 0.026);
    const m = b.add(key, geo);
    m.position.copy(center);
  }
  d.disc(key, x, y, 0, front ? 14 : 17, (front ? 0.1 : 0.151) / unit, 36);
  for (const side of sides) {
    d.disc(
      "nxGraphite",
      x,
      y,
      side * (front ? 18 : 28),
      front ? 14.5 : 14.8,
      6,
      28,
    );
  }
  d.disc(
    "nxBolt",
    x,
    y,
    0,
    front ? 6.3 : 6,
    (front ? 0.185 : 0.215) / unit,
    16,
  );
  if (front) {
    for (const s of sides)
      b.mechanic(s < 0 ? "front-disc-left" : "front-disc-right", () =>
        braking(b, center, true, s * 0.064, s),
      );
  } else {
    b.mechanic("rear-disc", () => braking(b, center, false, 0.083, 1));
    const holes = [circle(30, 0.029)],
      outer = [];
    for (let i = 0; i < 42; i++)
      for (const [fraction, r] of [
        [0, 0.108],
        [0.22, 0.112],
        [0.62, 0.112],
        [0.79, 0.108],
      ]) {
        const a = ((i + fraction) * tau) / 42;
        outer.push([Math.cos(a) * r, Math.sin(a) * r]);
      }
    for (let i = 0; i < 7; i++) {
      const a = (i * tau) / 7;
      holes.push(
        [
          [0.051, -0.19],
          [0.081, -0.28],
          [0.093, -0.16],
          [0.093, 0.15],
          [0.08, 0.26],
          [0.05, 0.15],
        ].map(([r, t]) => [r * Math.cos(a + t), r * Math.sin(a + t)]),
      );
    }
    const m = b.mechanic("drivetrain", () =>
      b.add("nxBolt", drillProfile(outer, holes, 0.005)),
    );
    m.position.copy(center);
    m.position.z = -0.092;
  }
}
function frontEnd(b, d) {
  // Conventional 41 mm fork: chrome tubes above the long graphite sliders.
  for (const s of sides) {
    const z = 37 * s;
    d.rod("nxChrome", [673, 193, z], [736, 347, z], 7.75, 7.75, 25);
    d.rod("nxBlack", [727, 324, z], [732, 340, z], 9.7, 10.5, 24);
    d.rod("nxGraphite", [731, 335, z], [776, 445, z], 10.3, 10.0, 27);
    d.rod("nxBlack", [772, 427, z], [779, 447, z], 11, 8.5, 22);
    d.disc("nxBlack", 777, 439, 41 * s, 7.3, 7, 28);
    d.disc("nxBolt", 777, 439, 45 * s, 4, 2, 8);
    d.rod("nxGraphite", [669, 190, 37 * s], [673, 200, 37 * s], 9, 9, 20);
    d.rod("nxGraphite", [695, 252, 38 * s], [700, 266, 38 * s], 9, 9, 20);
    d.tube(
      "nxTread",
      [
        [726, 426, 29 * s],
        [725, 401, 34 * s],
        [720, 379, 37 * s],
        [712, 348, 36 * s],
        [712, 323, 35 * s],
        [714, 311, 32 * s],
        [699, 281, 32 * s],
        [682, 244, 35 * s],
      ],
      1.6,
      38,
    );
    d.tube(
      "nxBlack",
      [
        [721, 417, 29 * s],
        [716, 399, 35 * s],
        [712, 378, 35 * s],
        [707, 352, 34 * s],
        [700, 332, 31 * s],
        [687, 309, 28 * s],
      ],
      1,
      26,
    );
    const caliper = componentTools(
      b,
      d,
      s < 0 ? "front-caliper-left" : "front-caliper-right",
    );
    caliper.oval("nxCase", [730, 413, 32 * s], [11, 18, 6], [0, 0, -0.36]);
    caliper.oval("nxGraphite", [724, 420, 34 * s], [11, 11, 4], [0, 0, -0.5]);
    for (const [xx, yy] of [
      [724, 424],
      [733, 405],
    ])
      caliper.disc("nxCase", xx, yy, 35 * s, 4.8, 3);
    for (const [xx, yy] of [
      [719, 415],
      [733, 396],
      [742, 418],
    ])
      caliper.disc("nxBolt", xx, yy, 36 * s, 1.65, 2, 8);
  }
  const arc = (u, v) => {
    const a = 1.1 + 1.79 * u,
      t = 2 * v - 1,
      r = 119.5 + 4.1 * (1 - t * t);
    return [
      777 + r * Math.cos(a),
      439 - r * Math.sin(a),
      t * (19 + 4.4 * Math.sin(a)),
    ];
  };
  d.grid("fender", 36, 14, arc);
  for (const s of sides) {
    const edge = [
      [665, 405],
      [673, 381],
      [689, 355],
      [705, 341],
      [726, 330],
      [743, 324],
      [754, 320],
      [776, 317],
      [803, 319],
      [829, 328],
      [810, 331],
      [792, 331],
      [775, 340],
      [774, 353],
      [781, 382],
      [780, 391],
      [773, 394],
      [766, 391],
      [751, 357],
      [735, 345],
      [720, 342],
      [698, 358],
      [684, 383],
      [676, 403],
      [663, 409],
    ];
    const hole = [
      [752, 331],
      [760, 328],
      [773, 330],
      [779, 333],
      [769, 339],
      [759, 339],
    ];
    const z = (x, y) =>
      24 + 4.1 * Math.cos((x - 763) / 63) - Math.max(0, y - 360) * 0.055;
    d.skin("fender", edge, s, z, { holes: [hole], thickness: 2.2, n: 4 });
    d.skin("nxDark", hole, s, (x, y) => z(x, y) - 4, { owner: "fender" });
    for (const [x, y] of [
      [776, 386],
      [738, 346],
    ])
      d.disc("nxBolt", x, y, s * (z(x, y) + 0.7), 1.8, 1.6, 8);
  }
}
function drivetrain(b, drawing) {
  let d = componentTools(b, drawing, "swingarm");
  // Asymmetric cast box section: the right arm rises over the exhaust,
  // and the left longitudinal face clears the chain and rear sprocket.
  for (const s of sides) {
    const arm =
      s > 0
        ? [
            [236, 430],
            [250, 421],
            [282, 397],
            [312, 377],
            [331, 370],
            [386, 371],
            [423, 376],
            [449, 390],
            [447, 410],
            [421, 415],
            [389, 408],
            [338, 402],
            [319, 406],
            [274, 433],
            [250, 447],
            [237, 445],
          ]
        : [
            [233, 426],
            [252, 417],
            [303, 404],
            [354, 393],
            [395, 381],
            [431, 380],
            [452, 390],
            [451, 409],
            [434, 416],
            [389, 421],
            [345, 425],
            [294, 434],
            [246, 446],
            [235, 444],
          ];
    const z = (x, y) => 34 + 0.024 * (x - 240);
    d.skin("nxCase", arm, s, z, { thickness: 12, n: 4 });
    const inset =
      s > 0
        ? [
            [263, 423],
            [292, 400],
            [317, 383],
            [335, 377],
            [384, 378],
            [402, 383],
            [362, 383],
            [335, 385],
            [320, 389],
            [282, 418],
            [262, 432],
          ]
        : [
            [264, 424],
            [302, 411],
            [360, 397],
            [400, 390],
            [415, 392],
            [383, 399],
            [308, 417],
            [268, 429],
          ];
    d.skin("nxGraphite", inset, s, z, { offset: 0.6 });
    d.disc("nxCase", 244, 434, s * 36, 7.7, 5, 20);
    d.disc("nxBolt", 244, 434, s * 39, 4.8, 2, 8);
    const plate = [
      [419, 383],
      [423, 356],
      [446, 337],
      [468, 326],
      [478, 326],
      [469, 346],
      [463, 377],
      [470, 395],
      [458, 408],
      [444, 411],
      [432, 403],
    ];
    d.skin("nxGraphite", plate, s, (x, y) => 51 - 0.05 * (x - 446), {
      holes: [
        [
          [434, 375],
          [437, 356],
          [454, 345],
          [445, 368],
        ],
      ],
      thickness: 6,
    });
    d.disc("nxBlack", 454, 397, 55 * s, 7, 4);
    d.disc("nxBolt", 454, 397, 57 * s, 4, 1.8, 8);
    d.skin(
      "nxCase",
      [
        [430, 407],
        [445, 407],
        [468, 421],
        [478, 443],
        [468, 448],
        [445, 436],
      ],
      s,
      () => 52,
      { thickness: 5 },
    );
    const rearset = [
      [374, 374],
      [379, 369],
      [404, 370],
      [422, 373],
      [417, 379],
      [414, 387],
      [423, 403],
      [421, 411],
      [407, 412],
      [392, 409],
      [384, 397],
    ];
    d.skin("nxSilver", rearset, s, () => 59, {
      holes: [
        [
          [391, 382],
          [407, 387],
          [403, 392],
          [397, 389],
        ],
      ],
      thickness: 2,
      n: 3,
    });
    d.rod("nxBolt", [411, 429, 49 * s], [411, 431, 74 * s], 3.2, 2.9, 16);
    d.rod("nxRubber", [410, 427, 53 * s], [410, 429, 72 * s], 3.7, 3.7, 15);
    for (let i = 0; i < 6; i++)
      d.rod(
        "nxGraphite",
        [410, 427 + i * 0.32, (53 + i * 3) * s],
        [410, 427 + i * 0.32, (54 + i * 3) * s],
        3.9,
        3.9,
        9,
      );
    for (const [x, y] of [
      [383, 374],
      [413, 407],
      [470, 432],
    ])
      d.disc("nxBolt", x, y, 60 * s, 1.8, 2, 7);
    d.tube(
      "nxBlack",
      [
        [344, 298, 42 * s],
        [344, 324, 45 * s],
        [318, 358, 49 * s],
        [313, 367, 49 * s],
      ],
      5,
      16,
    );
    d.tube(
      "nxCase",
      [
        [368, 318, 43 * s],
        [345, 337, 46 * s],
        [318, 362, 49 * s],
      ],
      4.1,
      15,
    );
    d.disc("nxBolt", 344, 300, 46 * s, 3.2, 3, 8);
    d.disc("nxBolt", 366, 319, 47 * s, 3.5, 3, 8);
    d.rod("nxSilver", [315, 367, 48 * s], [299, 337, 67 * s], 3.5, 3, 17);
    for (let i = 0; i < 5; i++)
      d.rod(
        "nxBolt",
        [311 - i * 2.7, 360 - i * 5, sideZ(s, i)],
        [310 - i * 2.7, 357 - i * 5, sideZ(s, i) + 1.8 * s],
        3.4,
        3.4,
        10,
      );
  }
  function sideZ(s, i) {
    return (52 + i * 3) * s;
  }
  d.loft(
    "nxBlack",
    [
      [295, 318, 322, 13],
      [310, 325, 338, 21],
      [335, 344, 359, 23],
      [347, 355, 368, 21],
    ],
    0.7,
  );
  d.skin(
    "nxBlack",
    [
      [219, 378],
      [250, 374],
      [297, 372],
      [328, 370],
      [347, 367],
      [397, 367],
      [404, 374],
      [351, 378],
      [321, 384],
      [294, 384],
      [259, 382],
      [220, 383],
    ],
    -1,
    () => 36,
    { thickness: 3 },
  );
  d = componentTools(b, drawing, "drivetrain");
  // Sealed chain follows both common tangents, with individual exposed rivets.
  const rear = [244, 434],
    r = 42.35;
  const upper = [
      [242, 392, -35],
      [312, 384, -35],
      [443, 373, -35],
    ],
    lower = [
      [244, 476, -35],
      [338, 447, -35],
      [444, 405, -35],
    ];
  for (const run of [upper, lower]) {
    d.tube("nxGrey", run, 2.1, 17);
    const start = run[0],
      end = run.at(-1);
    for (let i = 0; i < 35; i++) {
      const u = i / 34;
      d.disc(
        "nxBolt",
        start[0] * (1 - u) + end[0] * u,
        start[1] * (1 - u) + end[1] * u,
        -36.8,
        1.0,
        1,
        7,
      );
    }
  }
  const arc = Array.from({ length: 27 }, (_, i) => {
    const a = Math.PI / 2 + (i * Math.PI) / 26;
    return [rear[0] + r * Math.cos(a), rear[1] + r * Math.sin(a), -35];
  });
  d.tube("nxGrey", arc, 2.1, 32);
  d.rod("nxChrome", [358, 363, -8], [418, 339, 0], 4.0, 4.6);
  d.tube(
    "nxBlack",
    Array.from({ length: 71 }, (_, i) => {
      let t = i / 70,
        a = 6.5 * t * tau;
      return [
        359 + t * 58 + 2.4 * Math.sin(a),
        362 - t * 22 + 5.6 * Math.sin(a),
        -8 + t * 8 + 5.9 * Math.cos(a),
      ];
    }),
    1.6,
    88,
  );
  d.rod("nxBlack", [449, 408, -47], [417, 463, -66], 3, 3.1);
  d.oval("nxBlack", [416, 464, -66], [6, 2.5, 4]);
}
function engineAndExhaust(b, drawing) {
  let d = componentTools(b, drawing, "engine");
  const frame = componentTools(b, drawing, "frame");
  const head = componentTools(b, drawing, "engine-head");
  const exhaust = componentTools(b, drawing, "exhaust");
  d.loft(
    "nxCase",
    [
      [437, 355, 397, 25],
      [456, 337, 415, 40],
      [481, 326, 434, 47],
      [509, 326, 447, 50],
      [538, 334, 445, 45],
      [561, 354, 428, 34],
      [584, 364, 408, 28],
      [591, 376, 395, 16],
    ],
    0.57,
  );
  frame.loft(
    "nxDark",
    [
      [361, 300, 312, 29],
      [382, 298, 340, 40],
      [423, 295, 354, 43],
      [447, 301, 340, 46],
      [485, 303, 330, 43],
      [527, 308, 333, 29],
    ],
    0.52,
  );
  for (const s of sides) {
    const under = [
      [371, 311],
      [388, 306],
      [422, 306],
      [453, 313],
      [480, 326],
      [475, 336],
      [449, 343],
      [429, 365],
      [404, 367],
      [392, 350],
    ];
    frame.skin("nxBlack", under, s, () => 44, { thickness: 9 });
    frame.skin(
      "nxGraphite",
      [
        [375, 313],
        [393, 312],
        [430, 317],
        [465, 327],
        [447, 343],
        [429, 365],
        [408, 367],
        [390, 346],
      ],
      s,
      () => 46,
      { thickness: 4 },
    );
    frame.skin(
      "nxCase",
      [
        [391, 319],
        [407, 316],
        [429, 320],
        [452, 328],
        [428, 352],
        [410, 357],
        [399, 350],
      ],
      s,
      () => 46.5,
      { thickness: 1 },
    );
    d.tube(
      "nxBlack",
      [
        [473, 334, 37 * s],
        [482, 320, 39 * s],
        [494, 308, 41 * s],
        [501, 292, 40 * s],
        [533, 275, 35 * s],
      ],
      3.25,
      24,
    );
    d.rod("nxCase", [510, 343, 18 * s], [534, 306, 18 * s], 14, 14, 20);
    head.rod("nxCase", [531, 307, 18 * s], [538, 298, 18 * s], 15, 15);
    for (let i = 0; i < 4; i++)
      head.rod(
        "nxCover",
        [521 + i * 2.2, 329 - i * 4.1, 19 * s],
        [523 + i * 2.2, 325 - i * 4.1, 19 * s],
        14.4,
        14.1,
        16,
      );
    exhaust.rod(
      "nxBronze",
      [558, 327, 17 * s],
      [566, 334, 17 * s],
      6.1,
      6.2,
      18,
    );
    exhaust.tube(
      "nxBronze",
      [
        [559, 327, 17 * s],
        [580, 335, 17 * s],
        [592, 357, 18 * s],
        [601, 397, 18 * s],
        [600, 436, 17 * s],
        [586, 458, 15 * s],
        [561, 474, 11 * s],
        [530, 478, 10 * s],
      ],
      5.35,
      45,
    );
    d.tube(
      "nxTread",
      [
        [509, 314, 34 * s],
        [517, 323, 41 * s],
        [537, 325, 42 * s],
        [557, 340, 45 * s],
        [563, 363, 43 * s],
      ],
      2.0,
      23,
    );
    d.tube(
      "nxBlack",
      [
        [475, 341, 41 * s],
        [471, 365, 43 * s],
        [469, 396, 48 * s],
        [479, 421, 47 * s],
        [502, 436, 43 * s],
      ],
      2.0,
      29,
    );
  }
  d = componentTools(b, drawing, "engine-cover");
  // Right clutch cover, with the fan ribs cast into its face; the
  // smaller left alternator and polygonal sprocket cover differ visibly.
  d.skin(
    "nxCase",
    [
      [483, 345],
      [502, 336],
      [519, 338],
      [531, 345],
      [545, 360],
      [552, 386],
      [561, 395],
      [566, 411],
      [563, 430],
      [550, 439],
      [532, 438],
      [518, 444],
      [498, 439],
      [481, 427],
      [469, 411],
      [464, 393],
      [469, 367],
    ],
    1,
    () => 49,
    { thickness: 8 },
  );
  d.oval("nxCover", [508, 383, 51], [38, 39, 7], [0, 0, -0.04]);
  d.oval("nxCase", [508, 383, 55], [34.5, 35, 5], [0, 0, -0.04]);
  for (let i = 0; i < 9; i++) {
    const a = (i * tau) / 9 + 0.13;
    const local = (r, angle) => [
      508 + r * Math.cos(angle),
      383 + r * Math.sin(angle),
    ];
    const contour = [
      local(11, a + 0.25),
      local(28.4, a - 0.04),
      local(32.7, a + 0.01),
      local(31, a + 0.11),
      local(12, a + 0.27),
    ];
    const coverZ = (x, y) =>
      55 +
      5 *
        Math.sqrt(
          Math.max(0, 1 - ((x - 508) / 34.5) ** 2 - ((y - 383) / 35) ** 2),
        );
    d.skin("nxCastRib", contour, 1, coverZ, {
      offset: 0.8,
      thickness: 0.8,
      n: 3,
    });
  }
  d.disc("nxCover", 550, 416, 51, 12.7, 6, 28);
  d.disc("nxCase", 550, 416, 54, 10.1, 1.6, 28);
  d.disc("nxBolt", 507, 435, 52, 5.5, 3, 20);
  d.disc("nxBronze", 507, 435, 54, 3.6, 1.4, 20);
  for (const [x, y] of [
    [482, 350],
    [501, 340],
    [520, 341],
    [538, 352],
    [550, 375],
    [552, 392],
    [564, 408],
    [560, 430],
    [540, 437],
    [519, 440],
    [489, 432],
    [474, 414],
    [468, 389],
    [472, 365],
  ])
    d.disc("nxBolt", x, y, 52, 2.0, 2.3, 7);
  d.skin(
    "nxCase",
    [
      [478, 344],
      [502, 337],
      [527, 341],
      [536, 352],
      [537, 372],
      [525, 391],
      [501, 394],
      [490, 408],
      [465, 407],
      [450, 398],
      [447, 382],
      [461, 361],
    ],
    -1,
    () => 50,
    { thickness: 9 },
  );
  d.skin(
    "nxCover",
    [
      [478, 354],
      [499, 344],
      [521, 348],
      [534, 361],
      [529, 380],
      [507, 386],
      [495, 398],
      [471, 397],
      [460, 385],
      [461, 369],
    ],
    -1,
    () => 53,
    { thickness: 4 },
  );
  d.skin(
    "nxCase",
    [
      [476, 362],
      [501, 354],
      [519, 358],
      [527, 365],
      [522, 374],
      [502, 377],
      [491, 387],
      [469, 386],
    ],
    -1,
    () => 54.5,
    { thickness: 2 },
  );
  d.oval("nxCase", [454, 415, -51], [28, 28, 6]);
  d.oval("nxCover", [454, 415, -55], [23, 23, 4]);
  for (const [x, y] of [
    [439, 393],
    [429, 410],
    [434, 430],
    [453, 440],
    [473, 431],
    [477, 409],
    [487, 397],
    [522, 385],
    [535, 359],
    [501, 342],
    [479, 349],
  ])
    d.disc("nxBolt", x, y, -55, 1.95, 2, 7);
  d = componentTools(b, drawing, "radiator");
  // The dark radiator and the return of the belly join the nose to the
  // crankcase; the rider should see the cooling stack through the open vent.
  d.loft(
    "nxDark",
    [
      [476, 414, 432, 31],
      [493, 421, 449, 39],
      [527, 424, 459, 43],
      [565, 410, 461, 45],
      [599, 396, 470, 34],
      [627, 388, 463, 24],
    ],
    0.59,
  );
  d.loft(
    "nxBlack",
    [
      [541, 311, 338, 30],
      [563, 297, 368, 39],
      [585, 281, 385, 47],
      [615, 276, 384, 49],
      [637, 280, 367, 44],
      [649, 287, 346, 32],
    ],
    0.53,
  );
  for (const side of sides) {
    const bed = [
      [445, 412],
      [459, 408],
      [474, 419],
      [497, 437],
      [531, 432],
      [560, 410],
      [582, 378],
      [606, 373],
      [619, 383],
      [636, 417],
      [650, 475],
      [643, 482],
      [588, 470],
      [536, 460],
      [488, 451],
      [457, 437],
    ];
    d.skin("nxDark", bed, side, (x, y) => 36 + (x - 450) * 0.045, {
      thickness: 8,
    });
    const vent = [
      [552, 341],
      [586, 324],
      [629, 291],
      [650, 281],
      [678, 323],
      [648, 362],
      [619, 380],
      [583, 375],
      [551, 353],
    ];
    d.skin("nxBlack", vent, side, (x, y) => 43 - 0.035 * (y - 320), {
      thickness: 7,
    });
    d.tube(
      "nxGraphite",
      [
        [469, 430, 45 * side],
        [482, 439, 44 * side],
        [516, 447, 46 * side],
        [547, 442, 48 * side],
        [566, 434, 48 * side],
      ],
      1.8,
      17,
    );
    d.tube(
      "nxTread",
      [
        [554, 337, 44 * side],
        [567, 349, 46 * side],
        [578, 363, 47 * side],
        [595, 370, 49 * side],
        [608, 372, 49 * side],
      ],
      2.8,
      24,
    );
    for (const [x, y] of [
      [471, 429],
      [499, 443],
      [515, 446],
      [563, 431],
      [601, 371],
    ])
      d.disc("nxBolt", x, y, 49 * side, 1.7, 1.6, 8);
  }
  const coolingFace = (u, v) => [
    654 - 26 * v - 8 * u * u,
    291 + 76 * v,
    44 * u,
  ];
  for (let fin = 0; fin < 31; fin++) {
    const v = fin / 30;
    d.tube(
      "nxGraphite",
      [-1, -0.66, -0.33, 0, 0.33, 0.66, 1].map((u) => coolingFace(u, v)),
      0.68,
      14,
    );
  }
  d = exhaust;
  // Broad low 2-into-1 chamber tapering forward, rear-facing mouth on
  // the right, two stainless seams and the separate stamped heat shield.
  const stations = [
    [351, 437, 43, 13, 12],
    [355, 439, 43, 17, 15],
    [369, 444, 44, 20, 18],
    [393, 451, 43, 20, 21],
    [425, 460, 42, 21, 22],
    [462, 473, 33, 16, 25],
    [487, 479, 21, 14, 31],
    [528, 482, 11, 13, 36],
    [559, 482, 0, 12, 34],
    [581, 476, 0, 12, 25],
    [601, 469, -1, 9, 17],
  ];
  const half = (u, stations, axis) => {
    const p = u * (stations.length - 1),
      i = Math.min(stations.length - 2, Math.floor(p)),
      t = p - i;
    return stations[i][axis] + t * (stations[i + 1][axis] - stations[i][axis]);
  };
  const skin = (u, a) => {
    const x = half(u, stations, 0),
      y = half(u, stations, 1),
      z = half(u, stations, 2),
      hy = half(u, stations, 3),
      hz = half(u, stations, 4);
    const c = Math.cos(a),
      s = Math.sin(a);
    return [
      x + 0.13 * hy * c,
      y + hy * Math.sign(c) * Math.abs(c) ** 0.72,
      z + hz * Math.sign(s) * Math.abs(s) ** 0.74,
    ];
  };
  d.grid("nxSilver", 36, 32, (u, v) => skin(u * 0.71, v * tau));
  d.grid("nxBronze", 18, 32, (u, v) => skin(0.71 + u * 0.29, v * tau));
  for (const [u, key] of [
    [0.014, "nxSilver"],
    [0.4, "nxGrey"],
    [0.59, "nxBolt"],
    [0.81, "nxGrey"],
  ])
    d.grid(key, 2, 28, (t, v) => {
      const a = tau * v,
        p = skin(u + t * 0.012, a);
      return [p[0], p[1] + 0.65 * Math.cos(a), p[2] + 0.65 * Math.sin(a)];
    });
  d.grid(
    "nxSilver",
    24,
    3,
    (u, v) => {
      const p = skin(0, tau * u);
      return [
        p[0] - 0.6,
        437 + (p[1] - 437) * (0.62 + 0.38 * v),
        43 + (p[2] - 43) * (0.62 + 0.38 * v),
      ];
    },
    "muffler",
  );
  d.grid("nxDark", 24, 3, (u, v) => {
    const p = skin(0, tau * u);
    return [
      351 + 0.8 * (1 - v),
      437 + (p[1] - 437) * 0.65 * v,
      43 + (p[2] - 43) * 0.65 * v,
    ];
  });
  const shield = [
    [353, 423],
    [363, 422],
    [389, 427],
    [404, 434],
    [421, 443],
    [442, 450],
    [463, 455],
    [470, 465],
    [466, 486],
    [457, 490],
    [442, 486],
    [412, 480],
    [382, 472],
    [372, 465],
    [366, 454],
    [357, 449],
  ];
  const sz = (x, y) =>
    63.5 +
    0.035 * (x - 353) +
    5 * Math.max(0, 1 - Math.abs(y - (442 + 0.29 * (x - 365))) / 24);
  d.skin("muffler", shield, 1, sz, { thickness: 3, n: 4 });
  d.skin(
    "muffler",
    [
      [467, 458],
      [480, 462],
      [512, 466],
      [531, 474],
      [529, 493],
      [479, 490],
      [463, 488],
    ],
    1,
    (x, y) => 66 - 0.19 * (x - 467),
    { thickness: 3 },
  );
  d.skin(
    "nxGraphite",
    [
      [390, 427],
      [404, 431],
      [433, 447],
      [444, 449],
      [440, 452],
      [426, 448],
      [408, 439],
    ],
    1,
    sz,
    { offset: 0.7, owner: "muffler" },
  );
  d.skin(
    "nxGrey",
    [
      [456, 486],
      [462, 460],
      [466, 456],
      [468, 457],
      [462, 487],
    ],
    1,
    sz,
    { offset: 0.8, owner: "muffler" },
  );
  for (const [x, y] of [
    [384, 465],
    [387, 429],
    [525, 478],
  ])
    d.disc("nxBolt", x, y, x > 500 ? 37 : sz(x, y) + 1, 1.8, 1.4, 8);
}
export function addNinja650Chassis(b, d, point, unit, frontRadius, rearRadius) {
  b.material("nxRotorSteel", 0xc1c7c9, 0.52, 0.38);
  b.material("nxCastRib", 0x4a4d51, 0.32, 0.49);
  b.mechanic("front-wheel", () =>
    rolling(b, d, point, unit, true, frontRadius),
  );
  b.mechanic("rear-wheel", () => rolling(b, d, point, unit, false, rearRadius));
  b.mechanic("front-suspension", () => frontEnd(b, d));
  drivetrain(b, d);
  engineAndExhaust(b, d);
}
