import { componentTools } from "./mechanical-tags.js";
import { studioBuilder } from "./r6-studio-model.js";
import { makeKoveWheel, tau } from "./kove-450-rally-geometry.js";
import { studioProfile, studioSideLettering } from "./studio-profile-tools.js";

// Profiles traced on frame 19 of the Suzuki Global 2026 factory turntables.
// The shared motorcycle platform has distinct suspension lengths, brakes,
// paint, road tires and rim sizes for the supermoto.
const dualSport = {
  rear: [332, 320],
  front: [685, 321],
  ground: 401,
  wheelbase: 1.49,
  r: [0.3246, 0.3467],
  widths: [0.12, 0.08],
  beads: [0.2286, 0.2667],
  brake: 0.135,
  finish: 0xf3dc08,
  flank: 0xe1e2de,
  fork: 0xbd873f,
  wing: [
    [445, 196],
    [486, 186],
    [530, 172],
    [539, 155],
    [560, 158],
    [600, 173],
    [632, 187],
    [619, 199],
    [599, 216],
    [583, 249],
    [564, 260],
    [554, 229],
    [511, 214],
    [473, 213],
  ],
  seat: [
    [263, 155, 167, 17],
    [307, 159, 169, 27],
    [361, 162, 178, 39],
    [412, 169, 192, 36],
    [462, 175, 194, 34],
    [504, 161, 179, 34],
    [536, 142, 161, 31],
    [557, 141, 157, 24],
  ],
  tail: [
    [261, 155, 164, 18],
    [293, 156, 173, 39],
    [333, 161, 179, 38],
    [384, 171, 189, 41],
    [430, 182, 198, 40],
  ],
  cover: [
    [345, 172],
    [396, 177],
    [465, 195],
    [490, 208],
    [469, 232],
    [452, 247],
    [423, 266],
    [408, 249],
    [394, 229],
    [369, 215],
    [356, 193],
  ],
  fender: [
    [611, 175, 188, 30],
    [642, 175, 189, 35],
    [666, 179, 192, 34],
    [695, 187, 198, 28],
    [724, 200, 207, 19],
    [738, 211, 214, 7],
  ],
  shockTop: [470, 192, 0],
  pivot: [440, 282],
  engine: [505, 283],
  head: [598, 124, 42],
  bars: [568, 113, 96],
  mirror: [
    [562, 109, 79],
    [562, 78, 89],
    [572, 58, 103],
  ],
  mask: [
    [2, 116, 615],
    [22, 118, 624],
    [24, 139, 633],
    [20, 163, 642],
    [2, 173, 649],
  ],
  length: 2.27,
  name: "DR-Z4S · Champion Yellow / Special White",
};
const supermoto = {
  rear: [340, 328],
  front: [700, 330],
  ground: 402,
  wheelbase: 1.465,
  r: [0.3139, 0.2999],
  widths: [0.14, 0.12],
  beads: [0.2159, 0.2159],
  brake: 0.155,
  finish: 0x5496bb,
  flank: 0x5496bb,
  fork: 0x35383e,
  wing: [
    [458, 204],
    [497, 192],
    [548, 176],
    [556, 157],
    [577, 165],
    [620, 181],
    [650, 194],
    [633, 207],
    [609, 222],
    [599, 257],
    [583, 269],
    [572, 233],
    [524, 220],
    [481, 222],
  ],
  seat: [
    [269, 160, 171, 18],
    [307, 165, 174, 28],
    [365, 169, 186, 39],
    [410, 177, 196, 38],
    [460, 182, 203, 34],
    [509, 172, 190, 34],
    [551, 148, 170, 32],
    [572, 146, 162, 23],
  ],
  tail: [
    [265, 161, 171, 18],
    [294, 163, 176, 37],
    [341, 168, 187, 41],
    [383, 177, 192, 39],
    [443, 188, 207, 36],
  ],
  cover: [
    [348, 181],
    [396, 186],
    [466, 203],
    [498, 218],
    [474, 240],
    [456, 252],
    [425, 273],
    [414, 257],
    [403, 233],
    [377, 224],
    [358, 201],
  ],
  fender: [
    [634, 180, 195, 30],
    [661, 181, 200, 37],
    [685, 185, 201, 35],
    [715, 192, 205, 29],
    [739, 207, 212, 18],
    [762, 220, 223, 7],
  ],
  shockTop: [476, 199, 0],
  pivot: [445, 291],
  engine: [518, 297],
  head: [616, 131, 43],
  bars: [583, 119, 98],
  mirror: [
    [577, 117, 82],
    [577, 79, 88],
    [588, 59, 106],
  ],
  mask: [
    [2, 118, 630],
    [23, 119, 640],
    [24, 147, 649],
    [21, 176, 660],
    [2, 186, 665],
  ],
  length: 2.195,
  name: "DR-Z4SM · Sky Gray",
};

function materials(b, e) {
  for (const [id, label, color] of [
    ["tank", "Depósito", 0x282b2d],
    ["left-panel", "Radiador · pasta izquierda", e.finish],
    ["right-panel", "Radiador · pasta derecha", e.finish],
    ["rear-left", "Cubierta trasera izquierda", e.flank],
    ["rear-right", "Cubierta trasera derecha", e.flank],
    ["nose", "Máscara del faro", e === dualSport ? 0xe2e3df : e.finish],
    ["fender", "Guardabarros delantero", e.finish],
    ["tail", "Guardabarros trasero", e.finish],
    ["front-rim", "Rin delantero", 0x24272b],
    ["rear-rim", "Rin trasero", 0x24272b],
    ["seat", "Tapizado del asiento", 0x242629],
    ["muffler", "Protector del escape", 0xa7a9a7],
  ])
    b.paint(id, label, color, {
      metalness: id.includes("rim") || id === "muffler" ? 0.57 : 0.11,
      roughness: id === "seat" ? 0.84 : 0.31,
      clearcoat: id === "seat" ? 0 : 0.36,
    });
  for (const [id, color, metal, rough] of [
    ["black", 0x1b1e20, 0.13, 0.56],
    ["grain", 0x2d3034, 0.18, 0.65],
    ["frame", 0x2a2d30, 0.4, 0.49],
    ["swing", 0x93999d, 0.69, 0.37],
    ["rallyRubber", 0x292a2b, 0.01, 0.84],
    ["rallyTread", 0x262829, 0.02, 0.78],
    ["rallyCast", 0x33373a, 0.55, 0.46],
    ["rallyMetal", 0x9ba1a4, 0.7, 0.37],
    ["rallyAxle", 0x868f96, 0.7, 0.39],
    ["rallySpoke", 0xa3a9aa, 0.74, 0.37],
    ["rallyDisc", 0xa4a8a9, 0.7, 0.42],
    ["rallyChain", 0x676c6e, 0.63, 0.46],
    ["rallySprocket", 0x787c80, 0.62, 0.42],
    ["case", 0x686c6c, 0.64, 0.39],
    ["silver", 0x949695, 0.7, 0.37],
    ["header", 0x937351, 0.73, 0.36],
    ["fork", e.fork, 0.69, 0.31],
    ["chrome", 0xc0c9cf, 0.86, 0.23],
    ["spring", 0xb2b5b4, 0.45, 0.44],
    ["red", 0xa31f22, 0.2, 0.39],
    ["amber", 0xc36d19, 0.23, 0.34],
    ["lamp", 0xbfd7df, 0.62, 0.24],
    ["mirror", 0x8d9aa2, 0.8, 0.3],
    ["ink", 0x202329, 0.08, 0.58],
    ["mark", 0x3e6590, 0.14, 0.43],
  ])
    b.material(id, color, metal, rough);
  b.grain(b.mats.seat, 7, 4, 0.00016);
}

function bodywork(b, d, e) {
  const shell = (x, y) =>
    33 +
    12 * Math.exp(-((x - 564) ** 2 + (y - 200) ** 2) / 6400) -
    Math.max(0, y - 214) * 0.07;
  const rearShell = (x, y) =>
    34 + 11 * Math.exp(-((x - 404) ** 2 + (y - 213) ** 2) / 4400);
  const shift = e.engine[0] - dualSport.engine[0],
    down = e.engine[1] - dualSport.engine[1];
  d.loft(
    "tank",
    [
      [442, 182, 197, 24],
      [482, 170, 203, 35],
      [518, 153, 212, 42],
      [546, 143, 212, 45],
      [570, 160, 217, 33],
      [587, 176, 207, 23],
    ].map(([x, y, l, w]) => [x + shift, y + down * 0.3, l + down * 0.4, w]),
    0.69,
  );
  d.loft("seat", e.seat, 0.49);
  d.loft("tail", e.tail, 0.51);
  d.loft("fender", e.fender, 0.53);
  for (const side of [-1, 1]) {
    const face = side === 1 ? "right-panel" : "left-panel";
    const rearId = side === 1 ? "rear-right" : "rear-left";
    d.skin(face, e.wing, side, shell, { thickness: 5.5, n: 6 });
    d.skin(rearId, e.cover, side, rearShell, { thickness: 4.7, n: 6 });
    const sx = shift,
      sy = down * 0.55;
    const decal = (pts) => pts.map(([x, y]) => [x + sx, y + sy]);
    d.skin(
      "ink",
      decal([
        [543, 164],
        [565, 165],
        [608, 182],
        [621, 189],
        [590, 185],
        [568, 180],
      ]),
      side,
      shell,
      { offset: 0.52, owner: face },
    );
    d.skin(
      "mark",
      decal([
        [554, 170],
        [599, 181],
        [608, 186],
        [584, 183],
      ]),
      side,
      shell,
      { offset: 0.93, owner: face },
    );
    studioSideLettering(b, d, {
      id: "drz-logo",
      text: "4S" + (e === supermoto ? "M" : ""),
      side,
      owner: face,
      x: 598 + sx,
      y: 192 + sy,
      width: e === supermoto ? 40 : 34,
      height: 10,
      shell,
      color: "#161c23",
      slant: 3,
    });
    d.rod(
      "black",
      [555 + sx, 208 + sy, side * (shell(555 + sx, 208 + sy) - 1)],
      [555 + sx, 208 + sy, side * (shell(555 + sx, 208 + sy) + 2)],
      2.6,
      1.8,
      12,
      face,
    );
    d.skin(
      "black",
      decal([
        [422, 208],
        [454, 206],
        [470, 209],
        [458, 231],
        [443, 249],
        [430, 244],
      ]),
      side,
      rearShell,
      { offset: 0.9, owner: rearId },
    );
    d.oval(
      "red",
      [e.tail[0][0] + 3, e.tail[0][1] + 9, side * 13],
      [4.5, 3.1, 13],
      [0, 0, -0.19],
    );
  }
  const back = e.tail[0][0];
  d.loft(
    "black",
    [
      [back - 34, 215, 241, 22],
      [back - 24, 187, 215, 29],
      [back - 15, 178, 194, 46],
      [back + 12, 170, 184, 30],
    ],
    0.43,
  );
  d.oval("red", [back - 25, 211, 0], [3.8, 11, 15], [0, 0, 0.4]);
  for (const s of [-1, 1]) {
    d.rod("black", [back - 10, 180, s * 29], [back - 2, 181, s * 44], 2.9);
    d.oval("lamp", [back - 2, 180, s * 46], [5, 3, 8]);
  }
}

function runningGear(b, drawing, e) {
  let d = drawing;
  const [rx, ry] = e.rear,
    [fx, fy] = e.front,
    [px, py] = e.pivot,
    [x, y] = e.engine;
  for (const front of [false, true]) {
    const i = Number(front),
      radius = e.r[i];
    const wheel = makeKoveWheel(
      b,
      front,
      radius,
      e.widths[i],
      e.beads[i],
      false,
      {
        frontDisc: e.brake,
        rearDisc: 0.12,
        streetTread: e === supermoto,
      },
    );
    wheel.position.copy(d.point(front ? e.front : e.rear));
    wheel.position.y = radius;
    wheel.name = front
      ? e === supermoto
        ? "Rueda de radios 17 pulgadas"
        : "Rueda de radios 21 pulgadas"
      : e === supermoto
        ? "Rueda de radios 17 pulgadas"
        : "Rueda de radios 18 pulgadas";
    b.root.add(wheel);
  }
  d = componentTools(b, drawing, "engine");
  d.loft(
    "case",
    [
      [x - 44, y - 4, y + 39, 23],
      [x - 30, y - 24, y + 41, 39],
      [x + 8, y - 23, y + 39, 44],
      [x + 44, y - 19, y + 29, 36],
      [x + 58, y - 12, y + 16, 20],
    ],
    0.58,
  );
  d.loft(
    "rallyCast",
    [
      [x - 23, y - 36, y + 12, 26],
      [x - 15, y - 65, y + 14, 31],
      [x + 19, y - 69, y + 14, 34],
      [x + 40, y - 57, y + 1, 30],
      [x + 49, y - 33, y - 9, 26],
    ],
    0.52,
  );
  d = componentTools(b, drawing, "engine-head");
  d.loft(
    "silver",
    [
      [x - 27, y - 54, y - 42, 22],
      [x - 14, y - 65, y - 52, 26],
      [x + 28, y - 65, y - 48, 31],
      [x + 39, y - 54, y - 38, 24],
    ],
    0.52,
  );
  d = componentTools(b, drawing, "engine-cover");
  d.oval("case", [x + 4, y + 14, 41], [25, 25, 8], [0, 0, 0.1]);
  d.oval("silver", [x + 6, y + 14, 47], [19, 19, 5], [0, 0, 0.13]);
  d.oval("case", [x - 5, y + 8, -41], [23, 23, 8]);
  const swingarm = componentTools(b, drawing, "swingarm");
  const frame = componentTools(b, drawing, "frame");
  for (const s of [-1, 1]) {
    swingarm.skin(
      "swing",
      [
        [rx - 10, ry - 6],
        [rx + 13, ry - 15],
        [px - 16, py - 12],
        [px + 8, py - 8],
        [px + 10, py + 9],
        [px - 7, py + 16],
        [rx + 15, ry + 13],
        [rx - 10, ry + 12],
      ],
      s,
      (u) => 34 + (px - u) * 0.19,
      { thickness: 8, n: 5 },
    );
    d.disc("rallyAxle", rx, ry, s * 56, 5, 4, 12);
    d.disc("rallyAxle", px, py, s * 51, 6.2, 5, 12);
    frame.tube(
      "frame",
      [
        [px - 10, py + 15, s * 29],
        [px - 4, y + 41, s * 29],
        [x + 37, y + 40, s * 29],
        [x + 63, y + 24, s * 27],
        [x + 62, y - 49, s * 26],
        [e.head[0] - 11, e.head[1] + 32, s * 23],
      ],
      5.6,
      32,
    );
    frame.tube(
      "frame",
      [
        [rx + 20, ry - 136, s * 25],
        [px - 8, py - 75, s * 29],
        [px, py, s * 32],
      ],
      4.8,
      22,
    );
    d.skin(
      "frame",
      [
        [px - 9, py - 66],
        [px + 15, py - 69],
        [px + 14, py - 31],
        [px + 8, py + 12],
        [px - 12, py + 19],
        [px - 17, py - 13],
      ],
      s,
      () => 35,
      { thickness: 9, n: 4 },
    );
    d.rod(
      "silver",
      [px - 5, py + 15, s * 32],
      [px - 12, py + 24, s * 54],
      3.1,
      3.1,
      12,
    );
    d.rod(
      "case",
      [px - 12, py + 24, s * 46],
      [px - 14, py + 24, s * 75],
      4,
      3.6,
      12,
    );
    for (let i = 0; i < 7; i++) {
      const a = (i * tau) / 7;
      d.disc(
        "rallyAxle",
        x + (s === 1 ? 6 : -5) + 23 * Math.cos(a),
        y + (s === 1 ? 14 : 8) + 23 * Math.sin(a),
        s * 46,
        1.7,
        2,
        8,
      );
    }
    d.tube(
      "black",
      [
        [x + 23, y - 62, s * 18],
        [x + 37, y - 55, s * 35],
        [x + 41, y - 34, s * 40],
        [x + 29, y - 18, s * 42],
      ],
      2.7,
      17,
    );
  }
  d = componentTools(b, drawing, "rear-suspension");
  const shockFoot = [px - 12, py + 6, 0],
    top = e.shockTop;
  d.rod("silver", top, shockFoot, 4.9, 3.8, 19);
  d.tube(
    "spring",
    Array.from({ length: 83 }, (_, i) => {
      const u = i / 82,
        a = u * 12 * tau;
      return [
        top[0] + (shockFoot[0] - top[0]) * u + 7.2 * Math.cos(a),
        top[1] + (shockFoot[1] - top[1]) * u,
        7.2 * Math.sin(a),
      ];
    }),
    1.5,
    84,
  );
  d = componentTools(b, drawing, "exhaust");
  const [tx, ty] = e.tail[0];
  d.tube(
    "header",
    [
      [x + 46, y - 36, 14],
      [x + 61, y - 27, 18],
      [x + 70, y - 8, 22],
      [x + 72, y + 21, 21],
      [x + 63, y + 28, 21],
      [x + 59, y - 2, 41],
      [x + 41, y - 19, 48],
    ],
    4.2,
    24,
  );
  d.tube(
    "black",
    [
      [x + 41, y - 19, 48],
      [x + 1, y - 25, 49],
      [px + 3, py - 33, 42],
      [px - 21, py - 49, 42],
      [tx + 123, ty + 63, 51],
    ],
    4.2,
    26,
  );
  d.skin(
    "silver",
    [
      [x - 23, y - 27],
      [x + 9, y - 31],
      [x + 36, y - 29],
      [x + 51, y - 20],
      [x + 40, y - 15],
      [x + 7, y - 21],
      [x - 23, y - 19],
    ],
    1,
    () => 51,
    { thickness: 3, n: 5 },
  );
  d.disc("rallyAxle", x + 16, y - 23, 53, 2.6, 1.7, 10);
  d.disc("rallyAxle", x + 39, y - 21, 53, 2.4, 1.7, 10);
  d = componentTools(b, drawing, "drivetrain");
  for (const branch of [-1, 1]) {
    const start = [rx - 5, ry + branch * 25, -55];
    const end = [px + 6, py + 9 + branch * 10, -52];
    d.tube(
      "rallyChain",
      [start, [(rx + px) / 2, (ry + py) / 2 + branch * 16, -54], end],
      1.5,
      17,
    );
    for (let i = 0; i <= 26; i++) {
      const u = i / 26;
      const [a, b, z] = start.map((p, k) => p + (end[k] - p) * u);
      d.disc("rallyChain", a, b, z, 1.55, 4.1, 7);
    }
  }
  d = componentTools(b, drawing, "exhaust");
  d.skin(
    "muffler",
    [
      [tx + 7, ty + 30],
      [tx + 27, ty + 26],
      [tx + 74, ty + 40],
      [tx + 124, ty + 57],
      [tx + 112, ty + 76],
      [tx + 64, ty + 68],
      [tx + 16, ty + 54],
    ],
    1,
    (u) => 49 + 8 * Math.sin(((u - tx) / 125) * Math.PI),
    { thickness: 8.2, n: 6 },
  );
  d.rod("case", [tx + 13, ty + 45, 49], [tx + 126, ty + 63, 52], 10, 10.7, 15);
  d.rod("black", [tx + 8, ty + 45, 49], [tx + 15, ty + 46, 49], 10.5, 10.2, 18);
  d.rod("header", [tx + 6, ty + 45, 49], [tx + 8, ty + 45, 49], 4.4, 4.4, 18);
  d = componentTools(b, drawing, "front-suspension");
  const [hx, hy, w] = e.head;
  for (const s of [-1, 1]) {
    const fork = (u, extra = 0) => [
      fx + (hx - fx) * u,
      fy + (hy - fy) * u,
      s * (w + extra),
    ];
    d.rod("chrome", fork(0.03), fork(0.61), 6, 6, 20);
    d.rod("fork", fork(0.4), fork(1.02), 9.3, 8.9, 24);
    d.rod("frame", fork(0.01), fork(0.18), 8, 8.5, 18);
    d.skin(
      "black",
      [
        [fx - 17, fy - 12],
        [fx - 27, fy - 66],
        [fx - 20, fy - 86],
        [fx - 9, fy - 80],
        [fx + 2, fy - 20],
        [fx + 1, fy - 11],
      ],
      s,
      () => w + 7,
      { thickness: 4, n: 4 },
    );
    d.oval("amber", fork(0.19, 10), [4.3, 11, 1.6], [0, 0, 0.37]);
  }
  const link = fy - (e.ground - e.r[1] / d.scale);
  d.rod("rallyCast", [fx, fy - link, 40], [fx, fy - link, -40], 7.9, 7.9, 18);
}

function cooling(b, d, e) {
  const [x, y] = e.engine;
  for (const side of [-1, 1]) {
    b.mechanic(side === -1 ? "left-radiator" : "right-radiator", () => {
      const core = (u, v, offset = 0) => [x + 60 - v * 15 - u * 5 + offset, y - 100 + v * 78, side * (14 + u * 30)];
      d.grid("frame", 10, 14, (u, v) => core(u, v));
      for (let i = 1; i < 22; i++)
        d.rod("silver", core(0.09, i / 22, 1), core(0.91, i / 22, 1), 0.5, 0.5, 7);
      for (const u of [0, 1]) d.rod("black", core(u, 0), core(u, 1), 2.6, 2.6, 13);
      for (const v of [0, 1]) d.rod("case", core(0, v), core(1, v), 2.5, 2.5, 11);
      d.tube("black", [core(0.18, 1), [x + 44, y - 13, side * 23], [x + 23, y - 37, side * 19]], 2.8, 18);
      if (side === -1)
        d.rod("black", [x + 50, y - 61, -29], [x + 43, y - 61, -29], 14, 15, 23);
    });
  }
}

function cockpit(b, d, e) {
  const [hx, hy, hw] = e.head,
    [bx, by, width] = e.bars;
  d.rod("rallyCast", [hx, hy, -hw], [hx, hy, hw], 6.9, 6.9, 19);
  d.rod("black", [hx + 11, hy + 24, -hw], [hx + 11, hy + 24, hw], 7.3, 7.3, 19);
  const front = (u, v, offset = 0) => {
    const fy = v * (e.mask.length - 1),
      i = Math.min(e.mask.length - 2, Math.floor(fy)),
      f = fy - i;
    const [span, y, x] = e.mask[i].map(
      (p, j) => p + (e.mask[i + 1][j] - p) * f,
    );
    return [
      x + (1 - u * u) * 6 + offset,
      y + (1 - u * u) * -2,
      Math.max(2, span) * u,
    ];
  };
  d.grid("nose", 24, 30, (u, v) => front(2 * u - 1, v));
  d.grid("black", 20, 23, (u, v) => front(2 * u - 1, v, -9));
  const [lx, ly] = front(0, 0.59);
  d.oval("black", [lx, ly, 0], [1.65, 6.8, 9.2], [0, 0, 0.29], "nose");
  d.oval("lamp", [lx + 1.2, ly, 0], [1.1, 5.1, 7.3], [0, 0, 0.28], "nose");
  d.oval("black", [lx + 2, ly, 0], [0.7, 2.9, 4.3], [0, 0, 0.28], "nose");
  for (const s of [-1, 1]) {
    d.grid("nose", 3, 24, (u, v) => front(s, v, -9 * u));
    d.tube(
      "black",
      [
        [hx - 12, hy - 11, 0],
        [bx + 13, by + 5, s * 40],
        [bx + 7, by, s * (width - 25)],
        [bx, by - 4, s * width],
      ],
      3.3,
      23,
    );
    d.rod(
      "grain",
      [bx + 5, by - 2, s * (width - 23)],
      [bx - 2, by - 4, s * (width + 2)],
      5.1,
      4.6,
      17,
    );
    d.rod(
      "silver",
      [bx + 16, by + 5, s * (width - 19)],
      [bx + 10, by + 2, s * (width + 1)],
      1.6,
      1.1,
      13,
    );
    const bar = e.mirror.map(([x, y, z]) => [x, y, z * s]);
    d.tube("black", bar, 1.75, 22);
    const [mx, my, mz] = bar.at(-1);
    d.oval("black", [mx, my, mz], [4.4, 9.4, 15], [0, s * 0.44, -0.2]);
    d.oval("mirror", [mx - 2.8, my, mz], [2.6, 7.5, 12.9], [0, s * 0.44, -0.2]);
    d.tube(
      "rubber",
      [
        [bx, by, s * 76],
        [hx - 11, hy + 12, s * 45],
        [hx + 17, hy + 58, s * 24],
      ],
      1.1,
      18,
    );
    d.rod("black", [hx + 7, hy + 14, s * 17], [hx + 7, hy + 15, s * 41], 2.5);
    d.oval("lamp", [hx + 7, hy + 15, s * 45], [5, 3, 8]);
  }
  d.loft(
    "black",
    [
      [hx - 27, hy - 20, hy - 11, 17],
      [hx - 14, hy - 26, hy - 10, 21],
      [hx - 6, hy - 24, hy - 10, 16],
    ],
    0.47,
  );
}

export function buildSuzukiDrz4Model(model) {
  const e = model.id === "suzuki-dr-z4sm-2026-co" ? supermoto : dualSport;
  const b = studioBuilder();
  const d = studioProfile(b, e);
  materials(b, e);
  b.mats.rubber = b.mats.rallyRubber;
  bodywork(b, d, e);
  runningGear(b, d, e);
  cooling(b, d, e);
  cockpit(b, d, e);
  b.finish();
  b.root.name = e.name;
  return {
    root: b.root,
    parts: b.parts,
    dispose: b.dispose,
    studioLighting: "neutral",
    description: `Suzuki ${e.name} 2026. Geometría de carrocería y chasis contrastada con el giro de Suzuki Global. Distancia entre ejes de ${Math.round(e.wheelbase * 1000)} mm y ruedas ${e === supermoto ? "17/17 de calle con disco delantero de 310 mm" : "21/18 de doble propósito con disco delantero de 270 mm"}. Las profundidades que no se ven en las fotografías se han estimado.`,
  };
}
