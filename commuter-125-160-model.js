import { componentTools } from "./mechanical-tags.js";
import { studioBuilder } from "./r6-studio-model.js";
import { makeKoveWheel, tau } from "./kove-450-rally-geometry.js";
import { studioProfile, studioSideLettering } from "./studio-profile-tools.js";
import { studioCompactWheel } from "./studio-compact-wheel.js";

// Traced separately from Suzuki Colombia elevations. NKD uses the factory
// dimensions and the distributor's three-quarter photo for its section depths.
const editions = {
  "suzuki-ax4-abs-2027-co": {
    rear: [110, 254],
    front: [412, 255],
    ground: 323,
    wheelbase: 1.215,
    tyres: [
      [17, 0.08, 1],
      [17, 0.07, 1],
    ],
    disc: 0.23,
    color: 0x272b2e,
    accent: 0x8e969b,
    muffler: 0xabb0b2,
    seat: [
      [55, 107, 121, 17],
      [102, 114, 137, 29],
      [158, 125, 158, 37],
      [195, 129, 163, 34],
      [235, 129, 164, 21],
    ],
    tank: [
      [208, 134, 152, 22],
      [229, 124, 167, 34],
      [261, 118, 170, 47],
      [291, 118, 173, 46],
      [317, 129, 169, 31],
      [337, 149, 165, 19],
    ],
    side: [
      [144, 159],
      [197, 162],
      [233, 158],
      [252, 166],
      [241, 186],
      [213, 210],
      [192, 199],
      [176, 181],
    ],
    head: [368, 121, 18],
    pivot: [207, 229],
    motor: [258, 238],
    fork: [330, 89, 24],
    bar: [307, 75, 81],
    fender: [
      [344, 215, 223, 17],
      [364, 195, 209, 29],
      [396, 184, 201, 35],
      [430, 183, 195, 30],
      [452, 191, 198, 16],
    ],
    shock: [145, 178],
    muff: [
      [71, 266],
      [182, 274],
    ],
    mark: "SUZUKI",
    markAt: [284, 134],
    style: "ax",
  },
  "suzuki-gn-125-abs-2027-co": {
    rear: [102, 251],
    front: [415, 252],
    ground: 321,
    wheelbase: 1.285,
    tyres: [
      [16, 0.0889, 1],
      [18, 0.06985, 1],
    ],
    disc: 0.24,
    color: 0xd57022,
    accent: 0x423633,
    muffler: 0xb2b6b8,
    seat: [
      [51, 131, 144, 18],
      [94, 133, 158, 33],
      [144, 142, 167, 38],
      [199, 145, 171, 36],
      [232, 143, 167, 25],
    ],
    tank: [
      [212, 163, 173, 15],
      [233, 137, 169, 30],
      [253, 116, 160, 49],
      [285, 108, 152, 51],
      [305, 108, 146, 40],
      [319, 120, 142, 22],
    ],
    side: [
      [143, 152],
      [184, 149],
      [226, 160],
      [243, 174],
      [229, 197],
      [208, 205],
      [169, 202],
      [157, 181],
    ],
    head: [355, 107, 17],
    pivot: [203, 231],
    motor: [259, 239],
    fork: [315, 77, 24],
    bar: [289, 69, 83],
    fender: [
      [349, 206, 213, 18],
      [378, 184, 197, 35],
      [407, 177, 189, 35],
      [430, 177, 189, 29],
      [449, 184, 193, 15],
    ],
    shock: [149, 181],
    muff: [
      [69, 256],
      [187, 274],
    ],
    mark: "SUZUKI",
    markAt: [278, 128],
    style: "gn",
  },
  "suzuki-gn-160-2027-co": {
    rear: [103, 252],
    front: [418, 251],
    ground: 322,
    wheelbase: 1.28,
    tyres: [
      [18, 0.09, 0.9],
      [18, 0.08, 1],
    ],
    disc: 0.24,
    color: 0xb62824,
    accent: 0x3a3738,
    muffler: 0x45494b,
    seat: [
      [61, 130, 145, 18],
      [96, 134, 152, 30],
      [139, 145, 165, 35],
      [185, 146, 169, 38],
      [226, 146, 171, 23],
    ],
    tank: [
      [212, 159, 171, 13],
      [237, 133, 166, 26],
      [262, 115, 160, 44],
      [285, 112, 159, 47],
      [312, 120, 155, 34],
      [327, 135, 145, 18],
    ],
    side: [
      [139, 160],
      [178, 173],
      [214, 164],
      [236, 170],
      [239, 204],
      [214, 239],
      [175, 220],
      [158, 194],
    ],
    head: [365, 124, 17],
    pivot: [200, 232],
    motor: [261, 237],
    fork: [333, 95, 25],
    bar: [302, 83, 84],
    fender: [
      [344, 210, 224, 19],
      [367, 190, 206, 29],
      [399, 178, 193, 36],
      [428, 176, 190, 30],
      [451, 185, 193, 21],
    ],
    shock: [144, 183],
    muff: [
      [71, 268],
      [193, 271],
    ],
    mark: "SUZUKI",
    markAt: [293, 135],
    style: "gn160",
  },
  "akt-nkd-125-2027-colombia": {
    rear: [91, 254],
    front: [404, 255],
    ground: 328,
    wheelbase: 1.27,
    tyres: [
      [18, 0.0762, 1],
      [18, 0.06985, 1],
    ],
    disc: 0.24,
    wire: true,
    color: 0x8e999f,
    accent: 0x2e6a9f,
    muffler: 0xb7babe,
    seat: [
      [56, 120, 136, 17],
      [90, 124, 142, 29],
      [132, 128, 149, 33],
      [171, 131, 155, 34],
      [228, 129, 151, 22],
    ],
    tank: [
      [209, 145, 159, 17],
      [226, 125, 158, 31],
      [249, 107, 154, 46],
      [278, 104, 154, 49],
      [307, 106, 147, 37],
      [324, 117, 136, 20],
    ],
    side: [
      [137, 144],
      [184, 145],
      [229, 147],
      [249, 162],
      [232, 205],
      [203, 213],
      [173, 188],
    ],
    head: [355, 106, 19],
    pivot: [202, 228],
    motor: [263, 240],
    fork: [319, 83, 25],
    bar: [287, 68, 82],
    fender: [
      [347, 203, 217, 17],
      [373, 185, 201, 30],
      [402, 180, 194, 33],
      [427, 182, 193, 27],
      [452, 187, 194, 16],
    ],
    shock: [143, 168],
    muff: [
      [54, 247],
      [184, 274],
    ],
    mark: "AKT",
    markAt: [281, 125],
    style: "nkd",
  },
  "suzuki-dr-150-abs-2027-co": {
    rear: [104, 253],
    front: [412, 254],
    ground: 323,
    wheelbase: 1.36,
    tyres: [
      [17, 0.11, 0.9],
      [19, 0.09, 0.9],
    ],
    disc: 0.25,
    wire: true,
    trail: true,
    color: 0x73828f,
    accent: 0xb7c529,
    muffler: 0x858b8c,
    seat: [
      [60, 94, 109, 17],
      [91, 101, 120, 30],
      [130, 110, 136, 34],
      [163, 122, 155, 37],
      [192, 123, 158, 38],
      [216, 115, 150, 34],
      [241, 110, 126, 19],
    ],
    tank: [
      [221, 120, 153, 20],
      [239, 108, 157, 31],
      [258, 95, 157, 40],
      [289, 96, 154, 48],
      [315, 111, 147, 37],
      [326, 124, 143, 24],
    ],
    side: [
      [74, 121],
      [114, 130],
      [163, 143],
      [204, 152],
      [236, 139],
      [269, 125],
      [313, 117],
      [347, 130],
      [350, 162],
      [319, 178],
      [293, 179],
      [262, 174],
      [227, 185],
      [190, 192],
      [152, 179],
      [117, 163],
      [84, 149],
    ],
    head: [352, 98, 17],
    pivot: [222, 220],
    motor: [268, 230],
    fork: [327, 107, 25],
    bar: [299, 77, 88],
    fender: [
      [333, 122, 137, 18],
      [365, 123, 139, 30],
      [400, 131, 143, 27],
      [430, 141, 151, 24],
      [466, 158, 163, 8],
    ],
    shock: [188, 167],
    muff: [
      [64, 143],
      [177, 202],
    ],
    mark: "SUZUKI",
    markAt: [147, 168],
    style: "dr150",
  },
  "suzuki-dr-160x-2027-co": {
    rear: [106, 259],
    front: [390, 252],
    ground: 325,
    wheelbase: 1.365,
    tyres: [
      [17, 0.11, 0.9],
      [19, 0.09, 0.9],
    ],
    disc: 0.25,
    discRear: 0.22,
    wire: true,
    trail: true,
    color: 0x1278b2,
    accent: 0x2169a2,
    muffler: 0x4c535a,
    seat: [
      [59, 100, 109, 16],
      [91, 108, 123, 28],
      [133, 115, 139, 34],
      [154, 129, 156, 37],
      [185, 132, 167, 38],
      [213, 125, 159, 34],
      [231, 117, 135, 18],
    ],
    tank: [
      [215, 133, 151, 19],
      [237, 120, 161, 30],
      [255, 107, 160, 42],
      [279, 107, 158, 44],
      [300, 114, 151, 37],
      [320, 129, 142, 20],
    ],
    side: [
      [66, 126],
      [107, 137],
      [149, 153],
      [193, 163],
      [222, 152],
      [254, 140],
      [284, 126],
      [317, 121],
      [342, 130],
      [335, 158],
      [308, 175],
      [293, 170],
      [263, 172],
      [238, 181],
      [198, 188],
      [160, 183],
      [125, 170],
      [82, 148],
    ],
    head: [350, 111, 17],
    pivot: [211, 223],
    motor: [253, 233],
    fork: [319, 115, 24],
    bar: [289, 83, 88],
    fender: [
      [329, 139, 150, 18],
      [357, 141, 154, 26],
      [387, 147, 159, 26],
      [416, 159, 174, 22],
      [451, 177, 182, 8],
    ],
    shock: [183, 168],
    muff: [
      [60, 146],
      [169, 199],
    ],
    mark: "SUZUKI",
    markAt: [306, 136],
    style: "dr160",
  },
};
const sides = [-1, 1];

function materials(b, e) {
  for (const [id, label, color] of [
    ["tank", "Depósito", e.color],
    ["left-panel", "Pasta izquierda", e.trail ? 0x273038 : 0x272b2e],
    ["right-panel", "Pasta derecha", e.trail ? 0x273038 : 0x272b2e],
    ["nose", "Carcasa del faro", e.trail ? 0x272e34 : 0x2c3033],
    ["tail", "Colín", 0x2b3032],
    [
      "fender",
      "Guardabarros delantero",
      e.style === "nkd" ? e.color : 0x252a2d,
    ],
    ["seat", "Asiento", 0x26282a],
    ["front-rim", "Rin delantero", e.wire ? 0x90999e : 0x2b2d30],
    ["rear-rim", "Rin trasero", e.wire ? 0x90999e : 0x2b2d30],
    ["muffler", "Protector del silenciador", e.muffler],
  ])
    b.paint(id, label, color, {
      metalness: id.includes("rim") || id === "muffler" ? 0.61 : 0.15,
      roughness: id === "seat" ? 0.8 : 0.36,
      clearcoat: id === "seat" ? 0 : 0.37,
    });
  for (const [id, c, m, r] of [
    ["frame", 0x272a2c, 0.43, 0.5],
    ["black", 0x222629, 0.15, 0.62],
    ["tire", 0x25282a, 0.01, 0.83],
    ["tread", 0x202225, 0.01, 0.87],
    ["hardware", 0x9da4a6, 0.73, 0.39],
    ["carrier", 0x4a5052, 0.57, 0.47],
    ["rotor", 0xa1a6a9, 0.69, 0.41],
    ["cover", e.style === "ax" || e.trail ? 0x9ba1a3 : 0x4a5054, 0.62, 0.43],
    ["case", 0x53595e, 0.58, 0.46],
    ["steel", 0xa4adb1, 0.71, 0.36],
    ["chrome", 0xb8c1c5, 0.85, 0.27],
    ["rubber", 0x242729, 0.04, 0.79],
    ["pipe", 0x626063, 0.65, 0.47],
    ["lens", 0xb8cdd5, 0.45, 0.26],
    ["mirror", 0x8c9ba1, 0.77, 0.28],
    ["red", 0xab252b, 0.18, 0.43],
    ["amber", 0xc6772a, 0.19, 0.37],
    ["accent", e.accent, 0.22, 0.44],
  ])
    b.material(id, c, m, r);
  for (const [id, local] of Object.entries({
    rallyRubber: "tire",
    rallyTread: "tread",
    rallyCast: "carrier",
    rallyMetal: "hardware",
    rallyAxle: "hardware",
    rallySpoke: "steel",
    rallyDisc: "rotor",
    rallySprocket: "case",
  }))
    b.mats[id] = b.mats[local];
  b.grain(b.mats.seat, 7, 4, 0.00015);
}

function body(b, d, e) {
  d.loft("tank", e.tank, 0.52);
  d.loft("seat", e.seat, 0.47);
  d.loft("fender", e.fender, 0.52);
  d.loft(
    "tail",
    e.seat.slice(0, 4).map(([x, y, l, z]) => [x - 9, l - 2, l + 11, z * 0.91]),
    0.51,
  );
  const [tx, ty] = e.seat[0],
    tw = e.trail ? 39 : 32;
  const field = (x, y) =>
    37 + 10 * Math.exp(-((x - 218) ** 2 + (y - 169) ** 2) / 13400);
  for (const s of sides) {
    const id = s === 1 ? "right-panel" : "left-panel";
    d.skin(id, e.side, s, field, { thickness: 6, n: 7 });
    if (e.trail) {
      const [x, y] = e.markAt;
      const stripes =
        e.style === "dr150"
          ? [
              [x - 23, y - 14],
              [x + 31, y - 12],
              [x + 60, y - 4],
              [x + 43, y + 1],
              [x + 12, y - 4],
            ]
          : [
              [84, 149],
              [119, 158],
              [166, 175],
              [157, 185],
              [128, 177],
              [97, 162],
            ];
      d.skin("accent", stripes, s, field, { offset: 0.65, owner: id, n: 5 });
      studioSideLettering(b, d, {
        id: "suzuki",
        text: e.mark,
        side: s,
        owner: id,
        x,
        y,
        width: 47,
        height: 10,
        slant: 11,
        shell: field,
        lift: 1.25,
      });
    } else {
      const [x, y] = e.markAt;
      const tankField = (u, v) =>
        37 + 8 * Math.exp(-((u - x) ** 2 + (v - y) ** 2) / 1200);
      const data =
        e.style === "gn160"
          ? [
              [x - 68, y + 23],
              [x - 52, y + 4],
              [x - 29, y - 4],
              [x - 23, y + 3],
              [x - 41, y + 23],
            ]
          : [
              [x - 31, y + 10],
              [x - 14, y + 8],
              [x + 6, y + 15],
              [x + 2, y + 21],
              [x - 39, y + 22],
            ];
      d.skin("accent", data, s, tankField, {
        offset: 0.63,
        owner: "tank",
        n: 4,
      });
      studioSideLettering(b, d, {
        id: "tank-badge",
        text: e.mark,
        side: s,
        owner: "tank",
        x,
        y,
        width: 40,
        height: 8.4,
        slant: e.style === "gn" ? -8 : 0,
        shell: tankField,
        lift: 1.25,
      });
      if (e.style.startsWith("gn"))
        studioSideLettering(b, d, {
          id: "gn-plate",
          text: e.style === "gn" ? "GN125" : "GN160",
          side: s,
          owner: id,
          x: 192,
          y: 190,
          width: 33,
          height: 8,
          shell: field,
        });
    }
    d.tube(
      "frame",
      [
        [tx - 22, ty + 4, s * tw],
        [tx + 12, ty + 1, s * tw],
        [tx + 37, ty + 21, s * (tw - 2)],
      ],
      2.8,
      19,
    );
    d.oval("red", [tx - 15, ty + 24, s * 17], [6, 5, 16], [0, 0, 0.29]);
    d.rod("black", [tx - 10, ty + 41, s * 16], [tx - 12, ty + 41, s * 42], 2.3);
    d.oval("amber", [tx - 12, ty + 41, s * 45], [5, 3.3, 8]);
  }
  d.loft(
    "black",
    [
      [tx - 42, ty + 95, ty + 99, 16],
      [tx - 33, ty + 73, ty + 90, 24],
      [tx - 16, ty + 38, ty + 66, 29],
      [tx + 8, ty + 26, ty + 36, 24],
    ],
    0.46,
  );
}

function running(b, drawing, e) {
  let d = drawing;
  const [rx, ry] = e.rear,
    [fx, fy] = e.front,
    [px, py] = e.pivot,
    [x, y] = e.motor;
  for (const f of [false, true]) {
    const [inches, width, aspect] = e.tyres[Number(f)],
      center = f ? e.front : e.rear;
    const bead = inches * 0.0127,
      r = bead + width * aspect;
    const disc = f ? e.disc : e.discRear || 0;
    if (e.wire) {
      const wheel = makeKoveWheel(b, f, r, width, bead, false, {
        frontDisc: e.disc / 2,
        rearDisc: disc / 2,
        streetTread: !e.trail,
      });
      wheel.position.copy(d.point(center));
      wheel.position.y = r;
      wheel.name = f ? "Rueda delantera de radios" : "Rueda trasera de radios";
      b.root.add(wheel);
    } else
      studioCompactWheel(b, d, {
        front: f,
        x: center[0],
        y: e.ground - r / d.scale,
        width,
        aspect,
        inches,
        spokes: e.style === "gn160" ? 10 : 5,
        split: e.style === "gn",
        disc,
      });
  }
  const frame = componentTools(b, drawing, "frame");
  const fork = componentTools(b, drawing, "front-suspension");
  const rear = componentTools(b, drawing, "rear-suspension");
  const swingarm = componentTools(b, drawing, "swingarm");
  d = componentTools(b, drawing, "engine");
  d.loft(
    "cover",
    [
      [x - 32, y - 11, y + 19, 16],
      [x - 18, y - 28, y + 26, 29],
      [x + 6, y - 30, y + 29, 31],
      [x + 33, y - 20, y + 19, 29],
      [x + 47, y - 7, y + 11, 17],
    ],
    0.55,
  );
  d.loft(
    "case",
    [
      [x - 16, y - 48, y - 13, 15],
      [x - 8, y - 64, y - 4, 24],
      [x + 13, y - 67, y - 5, 28],
      [x + 30, y - 55, y - 14, 24],
    ],
    0.52,
  );
  for (const s of sides) {
    d.oval("cover", [x + 3, y + 6, s * 31], [22, 20, 8], [0, 0, 0.1]);
    d.oval("case", [x + 5, y + 7, s * 38], [14, 13, 4], [0, 0, 0.1]);
    for (let i = 0; i < 9; i++) {
      const top = y - 59 + i * 5.2;
      d.tube(
        "case",
        [
          [x - 8, top, s * 19],
          [x - 3, top - 1, s * 27],
          [x + 14, top + 1, s * 31],
          [x + 25, top + 4, s * 28],
        ],
        1.1,
        13,
      );
    }
    frame.tube(
      "frame",
      [
        [px - 10, py + 11, s * 26],
        [x - 12, y + 29, s * 24],
        [x + 35, y + 24, s * 26],
        [x + 49, y + 10, s * 25],
        [x + 59, y - 19, s * 24],
        [e.fork[0] - 12, e.fork[1] + 33, s * 20],
      ],
      4.7,
      30,
    );
    frame.tube(
      "frame",
      [
        [e.seat[1][0], e.seat[1][2], s * 22],
        [px - 24, py - 44, s * 28],
        [px, py, s * 36],
      ],
      4.0,
      23,
    );
    swingarm.skin(
      "case",
      [
        [rx - 10, ry - 6],
        [rx + 13, ry - 14],
        [px - 9, py - 9],
        [px + 7, py - 4],
        [px + 8, py + 9],
        [rx + 14, ry + 11],
        [rx - 8, ry + 10],
      ],
      s,
      (u) => 36 + 0.13 * (px - u),
      { thickness: 8, n: 5 },
    );
    d.disc("hardware", rx, ry, s * 51, 5, 4, 17);
    d.disc("hardware", px, py, s * 41, 5.3, 3.6, 15);
    d.rod(
      "steel",
      [px + 14, py + 9, s * 32],
      [px + 8, py + 14, s * 60],
      3.2,
      2.7,
      13,
    );
    const [sx, sy] = e.shock,
      ss = e.trail ? 0 : s;
    if (!e.trail || s === 1) {
      const axle = e.trail ? [px - 11, py + 2, 0] : [rx + 5, ry - 11, s * 52];
      const top = [sx, sy, ss * 46];
      rear.rod("chrome", top, axle, 3.2, 4, 17);
      rear.tube(
        "steel",
        Array.from({ length: 70 }, (_, i) => {
          const t = i / 69,
            a = t * 10 * tau;
          return [
            top[0] + (axle[0] - top[0]) * t + 5.2 * Math.cos(a),
            top[1] + (axle[1] - top[1]) * t,
            top[2] + (axle[2] - top[2]) * t + 5.2 * Math.sin(a),
          ];
        }),
        1.14,
        72,
      );
    }
    const [hx, hy, w] = e.fork;
    const limb = (t) => [fx + (hx - fx) * t, fy + (hy - fy) * t, s * w];
    fork.rod("case", limb(0.01), limb(0.42), 6.4, 6.2, 19);
    fork.rod("chrome", limb(0.32), limb(0.94), 4.3, 4.3, 22);
    fork.rod("frame", limb(0.73), limb(1.04), 5.8, 5.9, 20);
    if (e.trail || e.style === "gn160") {
      d.rod("rubber", limb(0.41), limb(0.68), 6, 6, 18);
      for (let i = 0; i < 8; i++)
        d.rod(
          "rubber",
          limb(0.41 + i * 0.032),
          limb(0.424 + i * 0.032),
          7.2,
          6.9,
          13,
        );
    }
  }
  d = componentTools(b, drawing, "exhaust");
  const [a, c] = e.muff;
  d.rod(
    "black",
    [a[0], a[1], 41],
    [c[0], c[1], 42],
    e.trail ? 11 : 10,
    9.5,
    18,
  );
  d.rod(
    "muffler",
    [a[0] + 7, a[1] - 1, 47],
    [c[0] - 5, c[1] - 1, 46],
    8.3,
    6.2,
    19,
  );
  d.rod("case", [a[0] - 4, a[1], 41], [a[0], a[1], 41], 5, 4.8, 16);
  d.tube(
    "pipe",
    [
      [x + 23, y - 48, 12],
      [x + 51, y - 33, 16],
      [x + 56, y + 10, 21],
      [x + 38, y + 27, 27],
      [x - 8, y + 29, 38],
      [c[0], c[1], 42],
    ],
    4.2,
    32,
  );
  d = componentTools(b, drawing, "drivetrain");
  d.disc("steel", rx, ry, -49, 19, 3.4, 26);
  d.disc("case", px + 14, py, -39, 9, 4, 22);
  for (const s of [-1, 1])
    d.tube(
      "case",
      [
        [rx - 6, ry + s * 19, -49],
        [(px + rx) / 2, (py + ry) / 2 + s * 14, -45],
        [px + 14, py + s * 9, -39],
      ],
      1.75,
      18,
    );
}

function head(b, d, e) {
  const [x, y, r] = e.head,
    [bx, by, w] = e.bar,
    [hx, hy, fw] = e.fork;
  if (e.trail) {
    d.loft(
      "nose",
      [
        [x - 28, y - 20, y + 14, 18],
        [x - 13, y - 25, y + 21, 24],
        [x + 7, y - 8, y + 25, 24],
        [x + 18, y + 13, y + 23, 16],
      ],
      0.5,
    );
    for (const s of sides)
      d.grid(
        "lens",
        12,
        12,
        (u, v) => [
          x + 14 + v * 5 - Math.abs(u - 0.5) * 3,
          y - 8 + v * 21,
          s * (3 + u * 19),
        ],
        "nose",
      );
  } else {
    d.rod("nose", [x - 14, y + 3, 0], [x + 4, y, 0], r * 0.88, r, 27);
    d.rod("chrome", [x + 3, y, 0], [x + 7, y, 0], r, r * 0.95, 29, "nose");
    d.oval("lens", [x + 8, y, 0], [4.8, r * 0.89, r * 0.89], [0, 0, 0], "nose");
    d.oval(
      "mirror",
      [x + 12, y, 0],
      [2.1, r * 0.63, r * 0.62],
      [0, 0, 0],
      "nose",
    );
  }
  d.rod("case", [hx, hy, -fw], [hx, hy, fw], 5.5, 5.5, 18);
  for (const s of sides) {
    d.tube(
      "frame",
      [
        [hx - 8, hy - 4, 0],
        [bx + 12, by + 8, s * 31],
        [bx, by, s * (w - 7)],
      ],
      3.2,
      20,
    );
    d.rod(
      "rubber",
      [bx + 4, by + 2, s * (w - 20)],
      [bx - 2, by, s * (w + 6)],
      4.8,
      4.7,
      15,
    );
    d.rod(
      "chrome",
      [bx + 10, by + 8, s * (w - 16)],
      [bx + 4, by + 4, s * (w + 5)],
      1.55,
      1.4,
      13,
    );
    const end = [bx - 11, by - 47, s * (w + 8)];
    d.tube(
      "frame",
      [[bx + 1, by, s * (w - 11)], [bx, by - 24, s * (w + 2)], end],
      1.68,
      18,
    );
    d.oval("black", end, [4.8, 9.1, 14], [0, s * 0.5, -0.29]);
    d.oval(
      "mirror",
      [end[0] - 2.8, end[1], end[2]],
      [2.5, 7.2, 11.6],
      [0, s * 0.5, -0.29],
    );
    d.rod("black", [x - 13, y + 10, s * 13], [x - 13, y + 10, s * 40], 2.0);
    d.oval("amber", [x - 13, y + 10, s * 44], [5, 3.3, 9]);
  }
  d.loft(
    "frame",
    [
      [bx + 10, by - 10, by + 6, 16],
      [bx + 26, by - 10, by + 12, 25],
      [bx + 40, by + 5, by + 12, 21],
    ],
    0.48,
  );
  d.grid("mirror", 5, 5, (u, v) => [
    bx + 14 + v * 19,
    by - 8 + v * 5,
    (2 * u - 1) * 18,
  ]);
}

export function buildCommuter125160Model(model) {
  const e = editions[model.id],
    b = studioBuilder(),
    d = studioProfile(b, e);
  materials(b, e);
  body(b, d, e);
  running(b, d, e);
  head(b, d, e);
  b.finish();
  b.root.name = `${model.brand} ${model.model} 2027 · Colombia`;
  return {
    root: b.root,
    parts: b.parts,
    dispose: b.dispose,
    studioLighting: "neutral",
    description: `${b.root.name}. Carrocería específica, motor monocilíndrico, basculante con cadena y freno trasero de ${e.discRear ? "disco" : "tambor"}. Ejes a ${Math.round(e.wheelbase * 1000)} mm. Se estiman las caras ocultas y varios anclajes.`,
  };
}
