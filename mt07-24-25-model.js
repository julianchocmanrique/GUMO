import { componentTools } from "./mechanical-tags.js";
import * as T from "./vendor/three.module.js";
import { studioBuilder } from "./r6-studio-model.js";
import { makeR6Wheel } from "./r6-studio-wheels.js";
import { rallyTools, tau } from "./kove-450-rally-geometry.js";

// Right profiles calibrated using the wheel axes in the Yamaha studio frames.
// Both editions use the same known tyre dimensions but have different tank,
// ducts, headlamp, fork and rear trim shapes.
const midnight = {
  wheelbase: 1.4,
  rear: [233, 342],
  front: [665, 345],
  ground: 440,
  paint: 0x55585d,
  rim: 0x35abc0,
  fender: 0x303236,
  head: 0x272b30,
  tank: [
    [371, 180, 224, 38],
    [396, 162, 219, 66],
    [431, 144, 219, 79],
    [478, 133, 226, 88],
    [516, 133, 225, 78],
    [545, 144, 222, 58],
    [567, 167, 207, 28],
  ],
  side: [
    [419, 187],
    [458, 167],
    [505, 161],
    [543, 166],
    [571, 185],
    [590, 222],
    [561, 228],
    [519, 219],
    [484, 223],
    [452, 231],
  ],
  intake: [
    [514, 191],
    [536, 178],
    [553, 184],
    [567, 197],
    [575, 216],
    [561, 217],
    [549, 209],
    [535, 206],
  ],
  accent: [
    [539, 190],
    [548, 188],
    [555, 201],
    [565, 210],
    [574, 215],
    [556, 216],
  ],
  seat: [
    [186, 147, 157, 25],
    [229, 151, 169, 48],
    [255, 167, 193, 62],
    [282, 182, 209, 66],
    [324, 192, 217, 69],
    [353, 191, 221, 58],
    [380, 186, 213, 47],
    [404, 171, 199, 27],
  ],
  tail: [
    [166, 151, 159, 13],
    [207, 161, 179, 41],
    [244, 172, 203, 59],
    [287, 207, 235, 62],
    [326, 219, 246, 51],
    [352, 219, 244, 34],
  ],
  fender: [
    [586, 283, 299, 26],
    [615, 258, 275, 37],
    [645, 246, 260, 44],
    [679, 247, 261, 40],
    [710, 254, 264, 29],
    [727, 264, 271, 16],
  ],
  forkTop: [557, 139, 44],
  bars: [528, 109, 118],
  mirror: [
    [538, 111, 104],
    [526, 82, 112],
    [517, 51, 119],
  ],
  lamp: [
    [0, 131, 579],
    [34, 140, 602],
    [33, 160, 614],
    [31, 176, 629],
    [24, 194, 632],
    [13, 205, 616],
    [0, 206, 614],
  ],
  neck: [535, 177],
  caseAt: [431, 309],
  pivot: [369, 306],
  hang: [383, 235],
  muffler: [
    [502, 389, 50],
    [431, 398, 63],
    [367, 387, 77],
    [315, 364, 81],
  ],
};
const ice = {
  wheelbase: 1.395,
  rear: [248, 361],
  front: [673, 362],
  ground: 454,
  paint: 0x91989a,
  rim: 0x2178ba,
  fender: 0x999fa1,
  head: 0x939b9e,
  tank: [
    [357, 218, 241, 44],
    [387, 199, 240, 72],
    [416, 174, 229, 83],
    [451, 152, 225, 93],
    [497, 151, 225, 90],
    [543, 161, 228, 75],
    [577, 180, 230, 45],
    [590, 201, 224, 20],
  ],
  side: [
    [463, 224],
    [487, 200],
    [511, 187],
    [541, 187],
    [565, 190],
    [589, 198],
    [598, 215],
    [568, 224],
    [531, 238],
    [492, 240],
  ],
  intake: [
    [513, 206],
    [540, 192],
    [559, 191],
    [578, 199],
    [585, 213],
    [563, 223],
    [549, 222],
    [533, 221],
  ],
  accent: [
    [486, 175],
    [503, 174],
    [518, 177],
    [508, 181],
    [487, 180],
  ],
  seat: [
    [197, 168, 177, 24],
    [230, 170, 184, 39],
    [269, 178, 196, 57],
    [291, 192, 217, 63],
    [315, 209, 229, 65],
    [344, 220, 241, 64],
    [369, 219, 237, 52],
    [400, 205, 225, 30],
  ],
  tail: [
    [185, 174, 182, 12],
    [226, 181, 203, 43],
    [263, 190, 221, 52],
    [294, 216, 242, 56],
    [330, 236, 261, 53],
    [356, 239, 258, 34],
  ],
  fender: [
    [576, 302, 320, 18],
    [601, 281, 302, 37],
    [635, 269, 284, 43],
    [664, 268, 282, 43],
    [697, 270, 283, 38],
    [724, 276, 286, 15],
  ],
  forkTop: [577, 160, 44],
  bars: [535, 137, 118],
  mirror: [
    [546, 137, 104],
    [539, 107, 112],
    [533, 79, 119],
  ],
  lamp: [
    [0, 151, 602],
    [30, 160, 621],
    [35, 174, 635],
    [33, 193, 644],
    [24, 208, 647],
    [13, 214, 634],
    [0, 216, 628],
  ],
  neck: [562, 181],
  caseAt: [450, 326],
  pivot: [380, 327],
  hang: [404, 253],
  muffler: [
    [530, 405, 46],
    [464, 414, 64],
    [376, 407, 78],
    [316, 384, 79],
  ],
};

function declare(b, e, newer) {
  for (const [id, label, color] of [
    ["tank", "Depósito", e.paint],
    ["left-panel", "Cubredepósito izquierdo", newer ? 0x373b41 : e.paint],
    ["right-panel", "Cubredepósito derecho", newer ? 0x373b41 : e.paint],
    ["nose", "Máscara del faro", e.head],
    ["tail", "Colín", 0x24272a],
    ["fender", "Guardabarros delantero", e.fender],
    ["front-rim", "Rin delantero", e.rim],
    ["rear-rim", "Rin trasero", e.rim],
    ["seat", "Tapizado del asiento", 0x25272a],
    ["muffler", "Protector del silenciador", 0x989c9f],
  ]) {
    const seat = id === "seat",
      alloy = id.endsWith("rim") || id === "muffler";
    b.paint(id, label, color, {
      metalness: seat ? 0.03 : alloy ? 0.5 : 0.25,
      roughness: seat ? 0.79 : alloy ? 0.31 : 0.28,
      clearcoat: seat ? 0 : alloy ? 0.24 : 0.54,
    });
  }
  for (const [id, c, m, r] of [
    ["frame", 0x252729, 0.43, 0.48],
    ["rack", 0x25272a, 0.15, 0.63],
    ["black", 0x1d2024, 0.12, 0.55],
    ["inlet", 0x13171d, 0.07, 0.68],
    ["intake-mesh", 0x343a3d, 0.29, 0.52],
    ["cast", 0x44474a, 0.58, 0.49],
    ["cover", 0x36383b, 0.56, 0.39],
    ["silver", 0xa3a6a8, 0.76, 0.34],
    ["steel", 0x8e9396, 0.8, 0.32],
    ["catalyst", 0x5b5d5b, 0.63, 0.51],
    ["chrome", 0xc0cacf, 0.91, 0.18],
    ["matte", 0x34383b, 0.03, 0.77],
    ["rubber", 0x1c1f21, 0.025, 0.78],
    ["tube", 0x777471, 0.72, 0.47],
    ["rub", 0x333739, 0.11, 0.62],
    ["shock", 0x4a4a49, 0.52, 0.45],
    ["accent", newer ? 0x246b98 : 0x388996, 0.38, 0.41],
    ["led", 0xe2e9e7, 0.19, 0.26],
    ["optics", 0x9aa7af, 0.66, 0.21],
    ["amber", 0xb8642c, 0.16, 0.35],
    ["red", 0xa72926, 0.23, 0.31],
    ["dash", 0x536171, 0.27, 0.46],
    ["mirror", 0xb1bcc1, 0.91, 0.15],
  ])
    b.material(id, c, m, r);
  b.material("lens", 0xa4b2bd, 0.22, 0.13, {
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  });
  b.grain(b.mats.seat, 7, 4, 0.00017);
}

function paintInk(
  b,
  d,
  owner,
  words,
  [cx, cy, cz],
  width,
  height,
  side,
  color,
) {
  if (typeof document === "undefined") return;
  const c = document.createElement("canvas");
  c.width = 640;
  c.height = 128;
  const ctx = c.getContext("2d");
  if (!ctx) return;
  ctx.fillStyle = color;
  ctx.font = "italic 800 88px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(words, 320, 66, 575);
  const map = new T.CanvasTexture(c);
  map.flipY = false;
  map.colorSpace = T.SRGBColorSpace;
  const id = "ink-" + side + "-" + words;
  b.material(id, 0xffffff, 0.03, 0.42, {
    map,
    transparent: true,
    alphaTest: 0.26,
    depthWrite: false,
  });
  d.grid(
    id,
    16,
    6,
    (u, v) => [
      cx + (side === 1 ? u - 0.5 : 0.5 - u) * width,
      cy + (v - 0.5) * height - 0.12 * (u - 0.5) * width,
      side * cz,
    ],
    owner,
  );
}

function bodywork(b, d, e, newer) {
  d.loft("tank", e.tank, 0.5);
  const seam = e.seat[2][0] + 8;
  const ySeam = e.seat[2][1];
  d.loft(
    "seat",
    [...e.seat.slice(0, 2), [seam - 4, ySeam - 2, e.seat[2][2] - 1, 52]],
    0.43,
  );
  d.loft(
    "seat",
    [[seam, ySeam + 3, e.seat[2][2] + 3, 50], ...e.seat.slice(3)],
    0.49,
  );
  d.loft("tail", e.tail, 0.49);
  d.loft("fender", e.fender, 0.51);
  const shape = (x, y) =>
    64 +
    30 * Math.exp(-(((x - 509) * (x - 509)) / 5800)) -
    Math.pow(Math.abs((y - 196) / 65), 1.35) * 22;
  for (const s of [-1, 1]) {
    const id = s === 1 ? "right-panel" : "left-panel";
    const [tx, ty] = e.seat[1];
    const [ux, uy, low] = e.seat.at(-1);
    d.skin(
      "tail",
      [
        [tx - 28, ty + 13],
        [tx + 12, ty + 18],
        [ux - 51, low + 10],
        [ux + 31, uy + 24],
        [ux + 38, low + 21],
        [ux - 25, low + 42],
        [ux - 70, low + 35],
        [tx + 12, ty + 45],
      ],
      s,
      (x, y) =>
        42 +
        21 *
          Math.sin(
            Math.PI * Math.max(0, Math.min(1, (x - tx + 32) / (ux - tx + 68))),
          ) -
        Math.max(0, y - low - 26) * 0.14,
      { thickness: 5.5, n: 5 },
    );
    d.skin(id, e.side, s, shape, { thickness: 6.7, n: 7 });
    d.skin("inlet", e.intake, s, shape, {
      offset: 1.15,
      thickness: 4,
      n: 5,
      owner: id,
    });
    d.skin("accent", e.accent, s, shape, { offset: 2.2, n: 5, owner: id });
    if (newer)
      paintInk(
        b,
        d,
        id,
        "MT-07",
        [498, 178, shape(498, 178) + 2.8],
        44,
        11,
        s,
        "#d3dfec",
      );
    else {
      d.disc("silver", 537, 186, s * (shape(537, 186) + 1.35), 6.1, 1.5, 22);
      d.disc("black", 537, 186, s * (shape(537, 186) + 2.4), 4.6, 1.6, 22);
      for (let i = 0; i < 3; i++) {
        const a = (i * tau) / 3;
        d.rod(
          "silver",
          [
            537 + Math.cos(a) * 1.2,
            186 + Math.sin(a) * 1.2,
            s * (shape(537, 186) + 3.4),
          ],
          [
            537 + Math.cos(a) * 4.0,
            186 + Math.sin(a) * 4.0,
            s * (shape(537, 186) + 3.4),
          ],
          0.84,
          0.36,
          8,
        );
      }
    }
    const [x, y] = e.neck;
    d.skin(
      "rack",
      [
        [x - 15, y + 36],
        [x + 31, y + 44],
        [x + 39, y + 85],
        [x + 12, y + 124],
        [x - 3, y + 106],
        [x - 12, y + 75],
      ],
      s,
      (u, v) => 33 + Math.min(25, Math.max(0, (v - y - 18) * 1.3)),
      { thickness: 5, n: 5 },
    );
  }
  const h = newer ? [470, 156] : [462, 138];
  const close = newer ? 6 : 7;
  d.rod("silver", [h[0], h[1] + 5, 0], [h[0], h[1] - 2, 0], 17, 17, 28, "tank");
  d.rod("black", [h[0], h[1] - 2, 0], [h[0], h[1] - 3.2, 0], close, close, 22);
  const [x, y] = e.tail[0];
  d.oval("red", [x + 3, y + 8, 0], [6, 9, 29], [0, 0, -0.46]);
  d.tube(
    "rack",
    [
      [x + 58, y + 37, 0],
      [x + 34, y + 54, 0],
      [x - 42, y + 74, 0],
      [x - 44, y + 92, 0],
    ],
    7.1,
    23,
  );
  d.loft(
    "black",
    [
      [x - 61, y + 92, y + 127, 31],
      [x - 51, y + 86, y + 115, 37],
      [x - 31, y + 83, y + 93, 23],
    ],
    0.46,
  );
  for (const s of [-1, 1]) {
    d.rod("black", [x - 36, y + 73, 0], [x - 39, y + 77, s * 44], 2.6);
    d.oval("led", [x - 40, y + 77, s * 50], [5, 3, 10], [0, 0, 0.12]);
  }
}

function engineAndFrame(b, drawing, e, newer) {
  let d = componentTools(b, drawing, "engine");
  const [x, y] = e.caseAt,
    [px, py] = e.pivot,
    [nx, ny] = e.neck;
  const yLow = y + 46;
  const frame = componentTools(b, drawing, "frame");
  const swing = componentTools(b, drawing, "swingarm");
  const footpegs = componentTools(b, drawing, "footpegs");
  const cover = componentTools(b, drawing, "engine-cover");
  d.loft(
    "cast",
    [
      [x - 54, y - 22, y + 27, 42],
      [x - 40, y - 39, y + 39, 55],
      [x - 7, y - 53, y + 46, 62],
      [x + 32, y - 39, y + 43, 58],
      [x + 57, y - 24, y + 29, 52],
      [x + 75, y - 13, y + 12, 38],
    ],
    0.6,
  );
  d.loft(
    "cover",
    [
      [x - 16, y - 62, y - 17, 48],
      [x + 9, y - 79, y - 25, 61],
      [x + 41, y - 92, y - 31, 59],
      [x + 66, y - 87, y - 44, 55],
    ],
    0.54,
  );
  componentTools(b, drawing, "engine-head").loft(
    "cast",
    [
      [x - 21, y - 70, y - 54, 45],
      [x + 6, y - 94, y - 55, 54],
      [x + 47, y - 95, y - 62, 61],
      [x + 70, y - 85, y - 64, 40],
    ],
    0.47,
  );
  for (const s of [-1, 1]) {
    cover.oval("cover", [x + 6, y - 3, s * 58], [27, 28, 9], [0, 0, -0.12]);
    cover.oval("cast", [x + 8, y - 3, s * 63], [20, 20, 6], [0, 0, -0.12]);
    const r = s > 0 ? 26 : 22;
    for (let i = 0; i < 7; i++) {
      const a = (i * tau) / 7;
      cover.disc(
        "steel",
        x + 6 + r * Math.cos(a),
        y - 3 + r * Math.sin(a),
        s * 64,
        2.6,
        2.1,
        8,
      );
    }
    d.skin(
      "cast",
      [
        [x - 51, y - 13],
        [x - 40, y - 33],
        [x - 18, y - 29],
        [x - 8, y - 10],
        [x - 20, y + 12],
        [x - 40, y + 17],
      ],
      s,
      (u, v) => 57 + 5 * Math.sin((u - x + 52) * 0.065),
      { thickness: 6, n: 4 },
    );
    for (const [dx, dy] of [
      [-39, -20],
      [-32, 12],
      [32, -19],
      [42, 19],
      [53, -34],
      [61, -52],
    ])
      d.disc("steel", x + dx, y + dy, s * (dx > 30 ? 55 : 62), 2.7, 2.8, 9);
    d.rod(
      "tube",
      [x - 6, y - 57, s * 56],
      [x + 41, y - 64, s * 59],
      5.6,
      6.1,
      12,
    );
    d.tube(
      "rub",
      [
        [x + 9, y - 31, s * 61],
        [x + 27, y - 45, s * 64],
        [x + 46, y - 51, s * 60],
        [x + 69, y - 40, s * 56],
      ],
      3.2,
      15,
    );
    frame.tube(
      "frame",
      [
        [nx + 3, ny + 8, s * 33],
        [nx - 32, ny + 38, s * 49],
        [e.hang[0], e.hang[1], s * 64],
        [px, py, s * 68],
      ],
      12.0,
      24,
    );
    frame.tube(
      "frame",
      [
        [e.tail[1][0], e.tail[1][2], s * 42],
        [e.seat[4][0], e.seat[4][2], s * 54],
        [px - 7, py + 3, s * 69],
      ],
      6.0,
      24,
    );
    const [rx, ry] = e.rear;
    swing.skin(
      "frame",
      [
        [rx - 12, ry - 8],
        [rx + 29, ry - 19],
        [px - 38, py - 17],
        [px - 15, py - 26],
        [px + 10, py - 16],
        [px + 14, py + 10],
        [px - 21, py + 19],
        [rx + 29, ry + 13],
        [rx - 11, ry + 12],
      ],
      s,
      (u, v) => 66 + (11 * (px - u)) / (px - rx) + 3 * Math.cos((v - ry) / 15),
      { thickness: 10, n: 5 },
    );
    swing.disc("cast", rx, ry, s * 82, 9.5, 3, 20);
    swing.disc("silver", rx, ry, s * 85, 5, 3, 12);
    footpegs.skin(
      "cast",
      [
        [px + 5, py - 18],
        [px + 15, py - 10],
        [px + 6, py + 17],
        [px - 8, py + 39],
        [px - 20, py + 33],
        [px - 7, py + 10],
      ],
      s,
      (x, y) => 69 + Math.min(14, (y - py + 18) * 0.25),
      { thickness: 7, n: 4 },
    );
    footpegs.rod(
      "silver",
      [px - 10, py + 23, s * 65],
      [px - 11, py + 40, s * 100],
      3.4,
      4.3,
      8,
    );
    footpegs.rod(
      "black",
      [px - 11, py + 40, s * 83],
      [px - 12, py + 41, s * 115],
      5.2,
      5.1,
      10,
    );
    d.tube(
      "rub",
      [
        [x + 17, y - 55, s * 43],
        [x + 44, y - 62, s * 60],
        [x + 62, y - 83, s * 49],
        [x + 80, y - 61, s * 46],
      ],
      4.8,
      13,
    );
    d.tube(
      "rack",
      [
        [x - 26, y - 39, s * 54],
        [x - 42, y - 65, s * 58],
        [x - 53, y - 80, s * 52],
      ],
      5.0,
      13,
    );
  }
  d = componentTools(b, drawing, "rear-suspension");
  d.rod("shock", [px - 52, py - 33, 0], [px + 9, py - 76, 0], 10, 7);
  for (let i = 0; i < 12; i++) {
    const t = (i + 0.5) / 12;
    d.rod(
      "steel",
      [px - 52 + 61 * t, py - 33 - 43 * t, 0],
      [px - 49 + 61 * t, py - 35 - 43 * t, 0],
      12,
      12,
      14,
    );
  }
  d = componentTools(b, drawing, "drivetrain");
  const [aX, aY] = e.rear;
  d.disc("steel", aX, aY, -75, 31, 6, 50);
  for (const s of [-1, 1])
    d.rod(
      "tube",
      [aX, aY + s * 30, -78],
      [px + 20, py + 1 + s * 16, -78],
      3.4,
      3.6,
      12,
    );
  d = componentTools(b, drawing, "radiator");
  const radiator = [nx - 7, ny + 76];
  d.loft(
    "rack",
    [
      [radiator[0] - 15, radiator[1] - 24, radiator[1] + 27, 38],
      [radiator[0] - 3, radiator[1] - 26, radiator[1] + 25, 51],
      [radiator[0] + 7, radiator[1] - 26, radiator[1] + 20, 47],
    ],
    0.48,
  );
  for (let i = 0; i < 21; i++) {
    const yR = radiator[1] - 23 + i * 2.15;
    d.rod(
      "intake-mesh",
      [radiator[0] + 6, yR, -44],
      [radiator[0] + 6, yR, 44],
      0.77,
      0.77,
      7,
    );
  }
  for (const s of [-1, 1]) {
    const [rx, ry] = radiator;
    d.skin(
      "frame",
      [
        [rx - 14, ry - 25],
        [rx + 9, ry - 24],
        [rx + 11, ry - 1],
        [rx + 2, ry + 20],
        [rx - 13, ry + 26],
      ],
      s,
      (u, v) => 47 + 6 * Math.cos((v - ry) * 0.052),
      { thickness: 4, n: 4 },
    );
    d.tube(
      "rubber",
      [
        [rx - 8, ry + 23, s * 46],
        [rx - 18, ry + 33, s * 49],
        [x + 47, y - 26, s * 52],
        [x + 35, y - 27, s * 56],
      ],
      5,
      18,
    );
  }
  for (const s of [-1, 1]) {
    const z = s * 35;
    d.tube(
      "tube",
      [
        [x + 72, y - 61, z],
        [x + 99, y - 47, z],
        [x + 104, y - 11, z * 1.09],
        [x + 94, y + 25, z * 1.03],
        [x + 69, yLow + 11, z],
        [x + 15, yLow + 24, z * 0.7],
        [x - 38, yLow + 29, z * 0.46],
      ],
      6.7,
      25,
    );
  }
  d.loft(
    "catalyst",
    e.muffler
      .toReversed()
      .map(([mx, my, z], i) => [mx, my - (i < 2 ? 9 : 10), my + 4, z * 0.62]),
    0.52,
  );
  d.skin(
    "silver",
    [
      [x + 84, y + 26],
      [x + 97, y + 14],
      [x + 111, y + 23],
      [x + 105, y + 47],
      [x + 83, yLow + 29],
      [x + 67, yLow + 24],
      [x + 74, yLow + 7],
    ],
    1,
    (u, v) => 46 + Math.min(10, Math.max(0, (v - y - 15) * 0.23)),
    { thickness: 4, n: 5 },
  );
  for (const [dx, dy] of [
    [102, 26],
    [78, 67],
  ])
    d.disc("steel", x + dx, y + dy, 57, 2.6, 1.3, 10);
  for (let i = 0; i < 3; i++) {
    d.rod(
      "rack",
      [x + 88 - i * 3, y + 43 + i * 6, 56],
      [x + 92 - i * 3, y + 38 + i * 6, 56],
      1.2,
      1.2,
      7,
    );
  }
  d = componentTools(b, drawing, "exhaust");
  const [ax, ay, az] = e.muffler.at(-1);
  d.rod("muffler", [ax + 69, ay + 23, az - 5], [ax, ay, az], 14, 15, 24);
  d.rod("cover", [ax, ay, az], [ax - 13, ay - 4, az], 15, 13, 22);
  d.rod("black", [ax - 10, ay - 4, az], [ax - 14, ay - 4.5, az], 7.1, 7.2, 22);
}

function frontEnd(b, d, e, newer) {
  const fork = componentTools(b, d, "front-suspension");
  const [fx, fy] = e.front,
    [sx, sy, w] = e.forkTop,
    [x, y, span] = e.bars;
  const point = (u, v, lift = 0) => {
    const stations = e.lamp;
    const n = v * (stations.length - 1),
      i = Math.min(stations.length - 2, Math.floor(n)),
      f = n - i;
    const [w, y, x] = stations[i].map(
      (n, j) => n + (stations[i + 1][j] - n) * f,
    );
    return [
      x + 7 * (1 - u * u) + lift,
      y + (u * u - 1) * 3,
      Math.max(2, w) * u,
    ];
  };
  d.grid("nose", 20, 30, (a, v) => point(2 * a - 1, v), "nose");
  d.grid("black", 18, 22, (a, v) => point(2 * a - 1, v, -14));
  for (const s of [-1, 1]) {
    const limb = (t, off = 0) => [
      fx + (sx - fx) * t,
      fy + (sy - fy) * t,
      s * (w + off),
    ];
    fork.rod(
      newer ? "chrome" : "black",
      limb(0.03),
      limb(newer ? 0.45 : 0.55),
      newer ? 7 : 8,
      newer ? 7.4 : 9.3,
      20,
    );
    if (newer) fork.rod("black", limb(0.42), limb(1.07), 10, 9.8, 22);
    else {
      fork.rod("chrome", limb(0.52), limb(0.7), 6.3, 6.3, 22);
      fork.rod("cover", limb(0.67), limb(1.07), 7.5, 7.25, 22);
    }
    fork.rod("frame", limb(0.04), limb(0.23), 9, 8, 16);
    fork.tube(
      "rubber",
      [limb(0.21, 5), limb(0.57, 9), limb(0.97, 4), [sx - 18, sy - 19, s * 20]],
      1.15,
      15,
    );
    d.oval("amber", limb(0.2, 13), [6, 7, 2.8]);
    d.tube(
      "frame",
      [
        [sx - 5, sy - 20, 0],
        [sx - 10, sy - 20, s * 43],
        [x + 10, y + 5, s * 87],
        [x, y, s * 110],
      ],
      3.8,
      20,
    );
    d.rod(
      "rubber",
      [x + 4, y, s * (span - 23)],
      [x - 6, y - 1, s * span],
      6.0,
      5.6,
      14,
    );
    d.rod(
      "rack",
      [x + 14, y + 7, s * (span - 20)],
      [x + 10, y + 9, s * (span + 1)],
      2.8,
      1.8,
      10,
    );
    const path = e.mirror.map(([x, y, z]) => [x, y, s * z]);
    d.tube("rack", path, 2.1, 20);
    const [mx, my, mz] = path.at(-1);
    d.oval("black", [mx, my, mz], [5.8, 10.8, 17.8], [0, s * 0.52, -0.26]);
    d.oval("mirror", [mx - 4, my, mz], [2.7, 8.7, 15.2], [0, s * 0.52, -0.26]);
    const q = point(s * 0.68, 0.64, -14);
    d.rod("rack", q, [q[0] - 4, q[1] + 44, s * 64], 2.2, 2.2, 12);
    d.oval("optic", [q[0] - 5, q[1] + 44, s * 68], [5.5, 2.7, 11.5]);
    const line = [
      [0.59, 0.21],
      [0.72, 0.29],
      [0.68, 0.41],
      [newer ? 0.43 : 0.48, 0.46],
    ];
    d.tube(
      "led",
      line.map(([u, v]) => point(u * s, v, newer ? 2.1 : 2.7)),
      newer ? 2.55 : 2.1,
      16,
      "nose",
    );
    d.grid("nose", 2, 26, (u, v) => point(s, v, -u * 14), "nose");
  }
  fork.rod("frame", [sx - 7, sy, w], [sx - 7, sy, -w], 7, 7, 18);
  fork.rod("frame", [sx + 8, sy + 23, w], [sx + 8, sy + 23, -w], 8, 8, 18);
  const p = point(0, newer ? 0.62 : 0.57, 3);
  const c = [p[0], p[1], 0];
  d.oval(
    "inlet",
    c,
    [7, newer ? 8 : 12, newer ? 12 : 14],
    [0, 0, 0.11],
    "nose",
  );
  d.oval(
    "optics",
    [c[0] + 4, c[1] + 1, 0],
    [4.2, newer ? 4.2 : 6.2, newer ? 7.2 : 8.1],
    [0, 0, 0.12],
    "nose",
  );
  d.oval(
    "lens",
    [c[0] + 7, c[1] + 1, 0],
    [2.6, newer ? 5.1 : 7.2, newer ? 8 : 9],
    [0, 0, 0.12],
    "nose",
  );
  d.loft(
    "frame",
    [
      [x - 15, y - 21, y + 5, 20],
      [x + 12, y - 20, y + 3, 25],
      [x + 28, y - 5, y + 11, 17],
    ],
    0.55,
  );
  d.grid("dash", 3, 3, (u, v) => [
    x - 15 + v * 23,
    y - 20 + v * 3,
    (2 * u - 1) * 20,
  ]);
}

export function buildMT07Model(m) {
  const newer = Number(m.year) === 2025,
    e = newer ? ice : midnight;
  const scale = e.wheelbase / (e.front[0] - e.rear[0]),
    origin = (e.front[0] + e.rear[0]) / 2;
  const b = studioBuilder();
  const d = rallyTools(
    b,
    ([x, y, z = 0]) =>
      new T.Vector3((x - origin) * scale, (e.ground - y) * scale, z * scale),
    scale,
  );
  declare(b, e, newer);
  for (const front of [true, false]) {
    const radius = front ? 0.2999 : 0.3149,
      width = front ? 0.12 : 0.18;
    const wheel = makeR6Wheel({
      front,
      radius,
      width,
      paint: b.mats[front ? "front-rim" : "rear-rim"],
      spokes: 10,
      spokeWidth: 0.56,
      frontRotor: 0.149,
      rearRotor: 0.1225,
    });
    wheel.name = front ? "Rueda delantera de 17″" : "Rueda trasera de 17″";
    wheel.position.set(((front ? 1 : -1) * e.wheelbase) / 2, radius, 0);
    b.root.add(wheel);
  }
  bodywork(b, d, e, newer);
  engineAndFrame(b, d, e, newer);
  frontEnd(b, d, e, newer);
  b.finish();
  b.root.name = newer
    ? "Yamaha MT-07 2025 · Ice Storm"
    : "Yamaha MT-07 2024 · Midnight Cyan";
  return {
    root: b.root,
    parts: b.parts,
    dispose: b.dispose,
    studioLighting: "neutral",
    description: newer
      ? "MT-07 2025 Ice Storm. Reconstrucción sobre los perfiles de estudio Yamaha con salida inferior, horquilla invertida y la máscara LED de la generación 2025."
      : "MT-07 2024 Midnight Cyan. Reconstrucción contrastada con el giro de fábrica de Yamaha. Horquilla convencional, proyector central, tapas con tomas de aire y rines cian.",
  };
}
