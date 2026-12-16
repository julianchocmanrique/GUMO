import { studioBuilder } from "./r6-studio-model.js";
import { makeR6Wheel } from "./r6-studio-wheels.js";
import { makeKoveWheel, tau } from "./kove-450-rally-geometry.js";
import { studioProfile, studioSideLettering } from "./studio-profile-tools.js";

// The 1050 DE and SV-7GX use the factory 360 right and left elevations;
// the small Colombian models use their respective studio cutouts.
const editions = {
  "suzuki-v-strom-1050-de-2027-co": {
    rear: [129, 300],
    front: [507, 295],
    ground: 384,
    wheelbase: 1.595,
    tyres: [
      [17, 0.15, 0.7],
      [21, 0.09, 0.9],
    ],
    twin: true,
    wire: true,
    tour: "1050",
    color: 0x22272a,
    side: 0xf2d227,
    rim: 0x254ead,
    accent: 0x234799,
    fork: 0xbb8a47,
    tank: [
      [256, 165, 198, 28],
      [281, 144, 202, 42],
      [320, 119, 195, 51],
      [349, 111, 195, 59],
      [386, 115, 191, 66],
      [417, 121, 177, 52],
      [458, 131, 161, 26],
    ],
    seat: [
      [110, 139, 151, 19],
      [149, 143, 163, 38],
      [175, 150, 171, 46],
      [205, 167, 193, 48],
      [248, 168, 196, 45],
      [281, 151, 178, 25],
    ],
    tail: [
      [54, 148, 157, 14],
      [88, 148, 168, 34],
      [131, 159, 186, 44],
      [175, 175, 205, 44],
      [213, 198, 217, 31],
    ],
    cowling: [
      [313, 123],
      [352, 109],
      [385, 115],
      [413, 126],
      [451, 136],
      [490, 149],
      [518, 164],
      [487, 166],
      [465, 163],
      [446, 168],
      [433, 183],
      [419, 198],
      [409, 226],
      [379, 224],
      [345, 205],
      [354, 185],
      [334, 172],
      [313, 157],
    ],
    fender: [
      [433, 225, 233, 19],
      [454, 214, 231, 32],
      [489, 204, 222, 34],
      [526, 206, 221, 30],
      [551, 218, 224, 16],
    ],
    optical: [
      [9, 68, 455],
      [28, 82, 465],
      [33, 105, 482],
      [31, 128, 487],
      [20, 146, 492],
    ],
    screen: [
      [7, 18, 437],
      [21, 33, 445],
      [28, 58, 463],
      [31, 96, 480],
    ],
    forkTop: [411, 131, 35],
    bar: [379, 82, 104],
    pivot: [239, 274],
    engine: [320, 271],
    exhaust: [
      [99, 248],
      [233, 298],
    ],
    badge: [362, 134],
  },
  "suzuki-v-strom-250-sx-2027-co": {
    rear: [116, 295],
    front: [506, 298],
    ground: 383,
    wheelbase: 1.44,
    tyres: [
      [17, 0.14, 0.7],
      [19, 0.1, 0.9],
    ],
    tour: "250",
    color: 0xf1d925,
    side: 0xefd028,
    rim: 0x292d31,
    accent: 0x253b82,
    fork: 0x292d31,
    tank: [
      [248, 152, 191, 25],
      [268, 138, 194, 40],
      [300, 115, 186, 56],
      [327, 110, 183, 62],
      [361, 115, 181, 63],
      [404, 120, 167, 49],
      [452, 129, 151, 27],
    ],
    seat: [
      [99, 122, 140, 22],
      [138, 125, 149, 38],
      [176, 142, 170, 49],
      [221, 145, 186, 44],
      [251, 145, 181, 40],
      [273, 136, 162, 25],
    ],
    tail: [
      [42, 129, 143, 13],
      [87, 131, 160, 38],
      [136, 154, 185, 43],
      [181, 174, 214, 42],
      [217, 193, 219, 37],
    ],
    cowling: [
      [275, 155],
      [305, 123],
      [340, 114],
      [369, 117],
      [411, 117],
      [447, 115],
      [481, 138],
      [514, 174],
      [495, 172],
      [466, 162],
      [444, 165],
      [429, 191],
      [409, 217],
      [396, 244],
      [376, 239],
      [364, 206],
      [349, 176],
      [320, 166],
      [292, 189],
      [269, 185],
    ],
    fender: [
      [428, 224, 231, 15],
      [455, 205, 222, 27],
      [495, 199, 212, 34],
      [527, 201, 215, 29],
      [557, 210, 215, 14],
    ],
    optical: [
      [8, 63, 436],
      [19, 70, 448],
      [24, 87, 459],
      [26, 107, 472],
      [14, 123, 480],
    ],
    screen: [
      [5, 21, 432],
      [18, 37, 439],
      [25, 61, 452],
      [31, 98, 471],
    ],
    forkTop: [415, 143, 31],
    bar: [375, 86, 102],
    pivot: [232, 268],
    engine: [315, 268],
    exhaust: [
      [146, 271],
      [260, 312],
    ],
    badge: [389, 143],
  },
  "suzuki-v-strom-160-2027-co": {
    rear: [103, 308],
    front: [466, 309],
    ground: 391,
    wheelbase: 1.345,
    tyres: [
      [17, 0.13, 0.7],
      [17, 0.1, 0.8],
    ],
    tour: "160",
    color: 0xe7ce14,
    side: 0x233d75,
    rim: 0x292d31,
    accent: 0xead339,
    fork: 0x35383c,
    tank: [
      [245, 166, 195, 25],
      [266, 154, 197, 41],
      [294, 132, 194, 53],
      [326, 124, 190, 57],
      [360, 134, 192, 51],
      [395, 152, 189, 34],
    ],
    seat: [
      [96, 140, 154, 22],
      [127, 145, 170, 38],
      [160, 163, 192, 46],
      [198, 168, 198, 48],
      [234, 168, 195, 43],
      [266, 162, 180, 24],
    ],
    tail: [
      [47, 145, 161, 15],
      [92, 155, 174, 34],
      [131, 168, 194, 42],
      [173, 187, 213, 44],
      [204, 203, 227, 37],
    ],
    cowling: [
      [235, 217],
      [268, 201],
      [306, 187],
      [343, 177],
      [373, 182],
      [399, 173],
      [429, 180],
      [421, 197],
      [393, 205],
      [374, 220],
      [339, 229],
      [306, 229],
      [285, 252],
      [276, 275],
      [251, 280],
      [235, 256],
    ],
    fender: [
      [400, 248, 259, 19],
      [428, 238, 252, 30],
      [460, 227, 244, 34],
      [489, 228, 241, 27],
      [518, 242, 250, 14],
    ],
    optical: [
      [9, 88, 405],
      [21, 101, 421],
      [24, 123, 435],
      [23, 142, 440],
      [13, 162, 451],
    ],
    screen: [
      [5, 74, 405],
      [16, 88, 413],
      [24, 108, 428],
    ],
    forkTop: [388, 146, 31],
    bar: [352, 98, 99],
    pivot: [216, 279],
    engine: [314, 284],
    exhaust: [
      [116, 266],
      [244, 316],
    ],
    badge: [336, 220],
  },
  "suzuki-sv-7gx-2027-co": {
    rear: [126, 298],
    front: [520, 311],
    ground: 387,
    wheelbase: 1.445,
    tyres: [
      [17, 0.16, 0.6],
      [17, 0.12, 0.7],
    ],
    tour: "sv",
    twin: true,
    color: 0x086db4,
    side: 0xe1e7ec,
    rim: 0x2164af,
    accent: 0x2e4a83,
    fork: 0x30383b,
    tank: [
      [272, 164, 198, 27],
      [294, 140, 192, 46],
      [324, 117, 186, 57],
      [356, 113, 180, 60],
      [385, 115, 174, 48],
      [413, 126, 161, 24],
    ],
    seat: [
      [110, 119, 136, 18],
      [152, 126, 149, 34],
      [198, 148, 176, 46],
      [233, 166, 195, 48],
      [275, 165, 191, 41],
      [301, 156, 175, 25],
    ],
    tail: [
      [68, 123, 138, 15],
      [106, 134, 155, 34],
      [155, 157, 179, 43],
      [197, 179, 214, 43],
      [228, 199, 217, 34],
    ],
    cowling: [
      [362, 136],
      [393, 136],
      [424, 123],
      [455, 123],
      [483, 133],
      [518, 150],
      [528, 159],
      [504, 172],
      [474, 192],
      [443, 207],
      [406, 222],
      [378, 238],
      [364, 228],
      [381, 206],
      [413, 183],
      [416, 173],
      [381, 166],
    ],
    fender: [
      [458, 232, 245, 18],
      [484, 222, 240, 28],
      [519, 220, 237, 34],
      [546, 222, 233, 28],
      [570, 228, 234, 15],
    ],
    optical: [
      [8, 77, 486],
      [20, 97, 502],
      [27, 118, 513],
      [32, 144, 528],
      [21, 162, 527],
      [13, 176, 512],
    ],
    screen: [
      [5, 36, 453],
      [19, 51, 464],
      [28, 81, 488],
      [33, 115, 504],
    ],
    forkTop: [427, 126, 33],
    bar: [402, 90, 107],
    pivot: [244, 273],
    engine: [322, 284],
    exhaust: [
      [106, 250],
      [250, 315],
    ],
    badge: [470, 156],
  },
};
const sides = [-1, 1];
const coolingSources = {
  1050: {
    label: "Suzuki Colombia · V-Strom 1050 DE",
    url: "https://www.suzuki.com.co/motocicletas/aventura/v-strom-1050-de",
  },
  250: {
    label: "Suzuki Colombia · Refrigeración de la V-Strom 250 SX",
    url: "https://www.suzuki.com.co/motocicletas/aventura/v-strom-250-sx",
  },
  sv: {
    label: "Suzuki Global · SV-7GX y motor bicilíndrico",
    url: "https://www.globalsuzuki.com/motorcycle/smgs/products/2027sv-7gx/",
  },
};
function declare(b, e) {
  for (const [id, label, c] of [
    ["tank", "Depósito", e.color],
    ["left-panel", "Pasta izquierda", e.side],
    ["right-panel", "Pasta derecha", e.side],
    [
      "nose",
      e.tour === "sv" ? "Máscara frontal" : "Pico y máscara",
      e.tour === "1050" ? e.side : e.color,
    ],
    ["tail", "Colín", 0x282f33],
    ["seat", "Asientos", e.tour === "1050" ? 0x202d58 : 0x24282b],
    ["fender", "Guardabarros delantero", 0x272d32],
    ["front-rim", "Rin delantero", e.rim],
    ["rear-rim", "Rin trasero", e.rim],
    ["belly", "Protector inferior", 0x555c60],
    ["muffler", "Protector del escape", e.tour === "sv" ? 0xb2b8bd : 0x444a50],
  ])
    b.paint(id, label, c, {
      metalness: id.includes("rim") ? 0.6 : 0.15,
      roughness: id === "seat" ? 0.8 : 0.32,
      clearcoat: id === "seat" ? 0 : 0.39,
    });
  for (const [id, c, m, r] of [
    ["black", 0x202427, 0.15, 0.63],
    ["frame", 0x2b3034, 0.44, 0.5],
    ["case", 0x4b5154, 0.59, 0.44],
    ["cover", e.twin ? 0x656962 : 0x5c6264, 0.63, 0.4],
    ["silver", 0xa6afb4, 0.75, 0.38],
    ["chrome", 0xc2cacf, 0.85, 0.26],
    ["tube", 0x867965, 0.69, 0.4],
    ["rubber", 0x282a2d, 0.02, 0.82],
    ["spring", 0x6d7478, 0.56, 0.44],
    ["lens", 0xb1c6d1, 0.65, 0.25],
    ["light", 0xe2ecee, 0.27, 0.27],
    ["amber", 0xc37326, 0.21, 0.41],
    ["red", 0xad2328, 0.17, 0.42],
    ["mirror", 0x8799a4, 0.78, 0.31],
    ["Fork", e.fork, 0.72, 0.32],
    ["graphic", e.accent, 0.25, 0.48],
    ["blue", 0x285bb0, 0.38, 0.4],
    ["rallyDisc", 0xa7aeb0, 0.69, 0.37],
    ["tail-marking", e.tour === "1050" ? e.side : e.color, 0.15, 0.42],
  ])
    b.material(id, c, m, r);
  for (const [id, name] of Object.entries({
    rallyRubber: "rubber",
    rallyTread: "black",
    rallyCast: "case",
    rallyMetal: "silver",
    rallyAxle: "silver",
    rallySpoke: "chrome",
    rallySprocket: "case",
  }))
    b.mats[id] = b.mats[name];
  b.material("screen", e.tour === "1050" ? 0x57646b : 0xa8c4d4, 0.07, 0.22, {
    transparent: true,
    opacity: e.tour === "1050" ? 0.59 : 0.38,
    depthWrite: false,
  });
  b.grain(b.mats.seat, 7, 4, 0.00018);
}
function body(b, d, e) {
  const [x, y] = e.engine,
    [tx, ty] = e.tail[0],
    [bx, by] = e.badge;
  const field = (x, y) =>
    44 +
    19 * Math.exp(-((x - bx) ** 2 + (y - by) ** 2) / 17300) -
    Math.max(0, y - by - 33) * 0.13;
  d.loft("tank", e.tank, 0.56);
  d.loft("seat", e.seat, 0.48);
  d.loft("tail", e.tail, 0.49);
  d.loft("fender", e.fender, 0.49);
  d.loft(
    "belly",
    [
      [x - 77, y + 47, y + 57, 22],
      [x - 41, y + 40, y + 62, 45],
      [x + 14, y + 39, y + 62, 49],
      [x + 49, y + 27, y + 57, 38],
      [x + 75, y + 20, y + 42, 25],
    ],
    0.51,
  );
  for (const s of sides) {
    const id = s === 1 ? "right-panel" : "left-panel";
    d.skin(id, e.cowling, s, field, { thickness: 8, n: 8 });
    const slash =
      e.tour === "sv"
        ? [
            [384, 140],
            [418, 142],
            [445, 154],
            [469, 167],
            [453, 170],
            [423, 161],
            [403, 149],
          ]
        : [
            [bx - 32, by + 13],
            [bx + 2, by + 14],
            [bx + 40, by + 23],
            [bx + 58, by + 42],
            [bx + 39, by + 37],
            [bx + 18, by + 24],
            [bx - 5, by + 23],
          ];
    d.skin("graphic", slash, s, field, { offset: 0.58, n: 5, owner: id });
    if (e.tour === "1050") {
      d.skin(
        "black",
        [
          [317, 158],
          [361, 177],
          [412, 173],
          [441, 164],
          [422, 188],
          [393, 200],
          [350, 183],
        ],
        s,
        field,
        { offset: 1.15, n: 8, owner: id },
      );
      d.skin(
        "blue",
        [
          [347, 184],
          [399, 203],
          [423, 195],
          [411, 210],
          [399, 214],
          [374, 208],
        ],
        s,
        field,
        { offset: 1.18, n: 7, owner: id },
      );
      d.skin(
        "black",
        [
          [388, 139],
          [418, 138],
          [485, 154],
          [491, 158],
          [461, 154],
          [416, 146],
        ],
        s,
        field,
        { offset: 1.2, n: 7, owner: id },
      );
    }
    studioSideLettering(b, d, {
      id: "brand",
      text: "SUZUKI",
      side: s,
      owner: id,
      x: bx,
      y: by,
      width: 52,
      height: 10,
      slant: 13,
      shell: field,
      color: e.tour === "160" ? "#e7d948" : "#23262c",
      lift: 1.4,
    });
    studioSideLettering(b, d, {
      id: "version",
      text:
        e.tour === "sv"
          ? "SV-7GX"
          : e.tour === "250"
            ? "SX"
            : e.tour === "160"
              ? "160"
              : "1050 DE",
      side: s,
      owner: id,
      x: bx + 22,
      y: by + 21,
      width: e.tour === "1050" ? 48 : 35,
      height: 9,
      slant: 11,
      shell: field,
      color: e.tour === "160" ? "#f1e8a1" : "#27292b",
      lift: 1.45,
    });
    d.skin(
      "black",
      [
        [tx + 23, ty + 8],
        [tx + 60, ty + 9],
        [tx + 90, ty + 20],
        [tx + 113, ty + 27],
        [tx + 145, ty + 53],
        [tx + 158, ty + 69],
        [tx + 116, ty + 55],
        [tx + 74, ty + 28],
        [tx + 28, ty + 21],
      ],
      s,
      (u) => 25 + (u - tx) * 0.15,
      { thickness: 5, n: 6 },
    );
    if (e.tour !== "sv")
      d.skin(
        "tail-marking",
        [
          [tx + 17, ty + 8],
          [tx + 53, ty + 10],
          [tx + 82, ty + 18],
          [tx + 108, ty + 24],
          [tx + 131, ty + 39],
          [tx + 121, ty + 44],
          [tx + 89, ty + 30],
          [tx + 61, ty + 22],
          [tx + 36, ty + 18],
        ],
        s,
        (u) => 28 + (u - tx) * 0.147,
        { thickness: 3, n: 6, owner: "tail" },
      );
    d.tube(
      "frame",
      [
        [tx - 14, ty - 7, s * 25],
        [tx + 16, ty - 6, s * 39],
        [tx + 52, ty + 1, s * 45],
        [tx + 77, ty + 19, s * 44],
      ],
      3.1,
      23,
    );
    d.oval("red", [tx + 5, ty + 15, s * 18], [7, 3.6, 19], [0, 0, 0.3]);
    d.rod("black", [tx - 2, ty + 27, s * 17], [tx - 12, ty + 28, s * 43], 2.7);
    d.oval("lens", [tx - 14, ty + 29, s * 47], [7, 3.2, 8.7]);
  }
  d.loft(
    "black",
    [
      [tx - 38, ty + 99, ty + 109, 20],
      [tx - 29, ty + 72, ty + 91, 26],
      [tx - 14, ty + 43, ty + 73, 27],
      [tx + 19, ty + 30, ty + 48, 20],
    ],
    0.48,
  );
}
function running(b, d, e) {
  const [x, y] = e.engine,
    [rx, ry] = e.rear,
    [fx, fy] = e.front,
    [px, py] = e.pivot,
    [nx, ny, w] = e.forkTop;
  for (const f of [false, true]) {
    const [diam, width, aspect] = e.tyres[Number(f)],
      bead = diam * 0.0127,
      r = bead + width * aspect,
      id = f ? "front-rim" : "rear-rim";
    const wheel = e.wire
      ? makeKoveWheel(b, f, r, width, bead, true, {
          frontDisc: 0.155,
          rearDisc: 0.13,
        })
      : makeR6Wheel({
          front: f,
          bead,
          width,
          radius: r,
          paint: b.mats[id],
          spokes: 5,
          spokeWidth: 0.92,
          spokeLayout: "split",
          frontRotor: e.twin ? 0.145 : 0.13,
          frontRotorSides: e.twin ? [1, -1] : [1],
          rearRotor: 0.12,
        });
    wheel.position.copy(d.point(f ? e.front : e.rear));
    wheel.position.y = r;
    wheel.name = f ? "Rueda delantera" : "Rueda trasera";
    wheel.userData.mechanicalId = f ? "front-wheel" : "rear-wheel";
    b.root.add(wheel);
    if (e.wire) {
      const [axleX] = f ? e.front : e.rear;
      const axleY = e.ground - r / d.scale;
      if (f) {
        b.mechanic("front-caliper", () => {
          for (const s of sides) {
            const caliperZ = (s * 0.06) / d.scale;
            d.oval(
              "case",
              [axleX - 27, axleY - 20, caliperZ],
              [7.4, 11.5, 5],
              [0, 0, -0.27],
            );
            for (const dy of [-4.3, 4.3])
              d.disc(
                "silver",
                axleX - 27,
                axleY - 20 + dy,
                caliperZ + s * 4.5,
                1.75,
                1.6,
                10,
              );
          }
        });
      } else {
        b.mechanic("rear-caliper", () =>
          d.oval(
            "case",
            [axleX + 8, axleY + 28, 0.069 / d.scale],
            [8.8, 7.4, 4.6],
            [0, 0, -0.18],
          ),
        );
      }
    }
  }
  b.mechanic("engine", () => {
    d.loft(
      "cover",
      [
        [x - 58, y - 14, y + 37, 19],
        [x - 29, y - 32, y + 45, 39],
        [x + 10, y - 37, y + 47, 44],
        [x + 49, y - 23, y + 35, 39],
        [x + 67, y - 10, y + 20, 24],
      ],
      0.57,
    );
    const cylinders = e.twin
      ? [
          [x - 19, y - 25, -0.38],
          [x + 25, y - 20, Math.PI / 2 - 0.38],
        ]
      : [[x + 10, y - 25, e.tour === "160" ? 0.15 : 0.26]];
    for (const [cx, cy, tilt] of cylinders) {
      const cylinderLength =
        e.tour === "1050" ? 58 : e.tour === "160" ? 41 : 50;
      const dx = Math.sin(tilt),
        dy = -Math.cos(tilt);
      const sx = cx + dx * cylinderLength,
        sy = cy + dy * cylinderLength;
      d.rod(
        "case",
        [cx, cy, 0],
        [sx, sy, 0],
        e.twin ? 23 : 24,
        e.twin ? 19 : 21,
        25,
      );
      b.mechanic("engine-head", () => {
        d.rod(
          "cover",
          [sx - dx * 7, sy - dy * 7, 0],
          [sx + dx * 9, sy + dy * 9, 0],
          22,
          19.8,
          25,
        );
        for (const s of sides) {
          d.oval("case", [sx, sy, s * 15], [13, 12, 10], [0, 0, tilt]);
          d.tube(
            "rubber",
            [
              [sx, sy - 3, s * 10],
              [sx - 9, sy - 13, s * 16],
              [x + 8, y - 79, s * 14],
            ],
            1.7,
            18,
          );
          d.disc("silver", sx - 4, sy + 4, s * 24, 1.8, 1.2, 9);
        }
      });
      if (e.tour === "160")
        for (let i = 0; i < 8; i++)
          d.rod(
            "case",
            [cx + ((sx - cx) * i) / 8, cy + ((sy - cy) * i) / 8, 0],
            [
              cx + ((sx - cx) * (i + 0.36)) / 8,
              cy + ((sy - cy) * (i + 0.36)) / 8,
              0,
            ],
            25 - 0.31 * i,
            24.4 - 0.31 * i,
            23,
          );
    }
  });
  for (const s of sides) {
    b.mechanic("engine-cover", () => {
      if (e.tour === "1050") {
        d.skin(
          "case",
          [
            [269, 263],
            [287, 253],
            [318, 248],
            [346, 255],
            [362, 271],
            [355, 296],
            [334, 316],
            [306, 316],
            [278, 301],
            [267, 288],
          ],
          s,
          (x, y) =>
            41 + 6 * Math.exp(-((x - 315) ** 2 + (y - 285) ** 2) / 1200),
          { n: 9, thickness: 7 },
        );
        d.disc("cover", x + 3, y + 12, s * 50, 20, 6, 33);
        d.disc("case", x + 3, y + 12, s * 54, 16.2, 3, 32);
        d.disc("black", x + 5, y + 11, s * 56, 5.4, 1.4, 32);
        for (const [cx, cy] of [
          [285, 281],
          [344, 275],
          [336, 313],
          [294, 302],
        ])
          d.disc("silver", cx, cy, s * 49, 2.3, 2.5, 9);
      } else {
        d.oval("cover", [x + 8, y + 12, s * 43], [25, 27, 8]);
        d.oval("case", [x + 9, y + 12, s * 49], [18, 20, 6]);
      }
      for (let j = 0; j < 7; j++) {
        const a = (j * tau) / 7;
        d.disc(
          "silver",
          x + 9 + 22 * Math.cos(a),
          y + 11 + 24 * Math.sin(a),
          s * 50,
          2.1,
          1.7,
          9,
        );
      }
    });
    b.mechanic("frame", () => {
      d.tube(
        "frame",
        [
          [px, py, s * 43],
          [x - 11, y - 65, s * 42],
          [x + 52, y - 91, s * 34],
          [nx, ny + 32, s * 31],
        ],
        5.6,
        31,
      );
      d.tube(
        "frame",
        [
          [e.tail[1][0], e.tail[1][2], s * 30],
          [px - 38, py - 59, s * 37],
          [px, py, s * 44],
        ],
        4.9,
        26,
      );
    });
    b.mechanic("swingarm", () => {
      d.skin(
        "case",
        [
          [rx - 13, ry - 7],
          [rx + 12, ry - 14],
          [px - 14, py - 14],
          [px + 11, py - 7],
          [px + 10, py + 11],
          [rx + 15, ry + 13],
          [rx - 11, ry + 12],
        ],
        s,
        (u) => 41 + (px - u) * 0.12,
        { thickness: 10, n: 7 },
      );
      d.disc("silver", rx, ry, s * 61, 6.9, 4.2, 18);
      d.disc("silver", px, py, s * 51, 7.2, 4.5, 16);
    });
    b.mechanic("footpegs", () => {
      d.rod(
        "silver",
        [px + 10, py - 3, s * 45],
        [px + 11, py + 14, s * 67],
        3.4,
        3.1,
        14,
      );
    });
    const fork = (t) => [fx + (nx - fx) * t, fy + (ny - fy) * t, s * w];
    b.mechanic("front-suspension", () => {
      d.rod("case", fork(0.01), fork(0.4), 8.1, 8.0, 21);
      d.rod("chrome", fork(0.26), fork(0.83), 5.1, 5.3, 24);
      d.rod("Fork", fork(e.wire ? 0.49 : 0.69), fork(1.06), 8.3, 7.6, 23);
      if (e.tour === "1050") {
        const guardTop = fork(0.45),
          guardBase = fork(0.025);
        d.skin(
          "nose",
          [
            [guardTop[0] - 9, guardTop[1]],
            [guardTop[0] + 9, guardTop[1] - 3],
            [guardBase[0] + 12, guardBase[1] - 11],
            [guardBase[0] + 5, guardBase[1] + 3],
            [guardBase[0] - 7, guardBase[1] - 4],
          ],
          s,
          () => w + 6,
          { n: 7, thickness: 3 },
        );
        d.skin(
          "blue",
          [
            [guardTop[0] - 5, guardTop[1] + 4],
            [guardTop[0] + 7, guardTop[1] + 2],
            [guardTop[0] + 10, guardTop[1] + 23],
            [guardTop[0] - 1, guardTop[1] + 26],
          ],
          s,
          () => w + 7.1,
          { n: 5 },
        );
        b.mechanic("frame", () => {
          d.tube(
            "frame",
            [
              [x + 36, y - 48, s * 31],
              [x + 68, y - 37, s * 57],
              [x + 64, y - 10, s * 64],
              [x + 28, y + 7, s * 62],
              [x + 12, y - 11, s * 35],
            ],
            3.4,
            21,
          );
        });
      }
      d.oval(
        "amber",
        fork(0.21).map((p, i) => (i === 2 ? p + s * 8 : p)),
        [4.6, 9.2, 1.8],
        [0, 0, 0.3],
      );
    });
    b.mechanic("frame", () => {
      d.skin(
        "black",
        [
          [x + 44, y - 64],
          [x + 68, y - 61],
          [x + 81, y - 47],
          [x + 71, y - 21],
          [x + 53, y - 20],
        ],
        s,
        () => 38,
        { thickness: 8, n: 6 },
      );
    });
  }
  const a = e.exhaust[0],
    c = e.exhaust[1];
  b.mechanic("exhaust", () => {
    d.rod(
      "black",
      [a[0], a[1], 48],
      [c[0], c[1], 49],
      e.tour === "1050" ? 19 : 15,
      14,
      21,
    );
    d.skin(
      "muffler",
      [
        [a[0] - 7, a[1] - 5],
        [a[0] + 9, a[1] - 14],
        [a[0] + 38, a[1] - 5],
        [c[0] + 6, c[1] - 8],
        [c[0] + 8, c[1] + 7],
        [c[0] - 14, c[1] + 14],
        [a[0] + 20, a[1] + 16],
        [a[0] - 4, a[1] + 9],
      ],
      1,
      (u) => 53 + 8 * Math.sin(((u - a[0]) * Math.PI) / (c[0] - a[0])),
      { thickness: 7, n: 7 },
    );
    d.rod("case", [a[0] - 8, a[1], 48], [a[0] - 2, a[1], 48], 7, 7, 20);
    d.tube(
      "tube",
      [
        [x + 53, y - 47, 17],
        [x + 73, y - 16, 24],
        [x + 72, y + 28, 31],
        [x + 54, y + 45, 44],
        [x + 11, y + 50, 46],
        [x - 33, y + 46, 43],
        [c[0], c[1], 49],
      ],
      4.8,
      33,
    );
    if (e.twin)
      d.tube(
        "tube",
        [
          [x - 26, y - 41, -13],
          [x - 30, y - 3, -22],
          [x - 15, y + 36, -27],
          [x + 10, y + 46, 12],
          [x + 33, y + 46, 36],
        ],
        4.3,
        26,
      );
  });
  b.mechanic("rear-suspension", () => {
    d.rod("chrome", [px - 13, py - 77, 0], [px - 4, py - 6, 0], 4.9, 4.2, 19);
    d.tube(
      "spring",
      Array.from({ length: 73 }, (_, i) => {
        const t = i / 72,
          a = t * 10 * tau;
        return [
          px - 13 + t * 9 + 7.6 * Math.cos(a),
          py - 77 + t * 69,
          7.6 * Math.sin(a),
        ];
      }),
      1.4,
      80,
    );
  });
  b.mechanic("drivetrain", () => {
    for (const s of [-1, 1])
      d.tube(
        "case",
        [
          [rx - 6, ry + s * 24, -55],
          [(px + rx) / 2, (py + ry) / 2 + s * 18, -51],
          [px + 16, py + s * 11, -44],
        ],
        1.5,
        19,
      );
  });
}

function coolingAssembly(b, d, e) {
  if (e.tour === "160") return;
  const [x, y] = e.engine;
  const oil = e.tour === "250";
  const halfWidth = oil ? 32 : e.tour === "1050" ? 55 : 47;
  const height = oil ? 25 : 59;
  const radiatorX = x + (oil ? 72 : 99);
  const top = y - (oil ? 79 : 105);
  b.mechanic(oil ? "oil-cooler" : "cooling", () => {
    const radiator = (u, v, depth = 0) => {
      const across = 2 * u - 1;
      return [
        radiatorX + depth - 7 * across * across - 10 * v,
        top + v * height,
        across * halfWidth,
      ];
    };
    d.grid("black", 22, 13, (u, v) => radiator(u, v, -5));
    d.grid("case", 22, 13, (u, v) => radiator(u, v));
    for (let i = 0; i < (oil ? 8 : 19); i++) {
      const v = (i + 1) / (oil ? 9 : 20);
      d.tube(
        "frame",
        [0.02, 0.22, 0.5, 0.78, 0.98].map((u) => radiator(u, v, 0.8)),
        oil ? 0.57 : 0.71,
        15,
      );
    }
    for (const u of [0, 1]) {
      d.rod("black", radiator(u, 0), radiator(u, 1), oil ? 3 : 4.4, 3.3, 14);
      const z = (2 * u - 1) * (halfWidth - 5);
      d.tube(
        "rubber",
        [
          [radiatorX - 11, top + height - 5, z],
          [radiatorX - 23, top + height + 9, z * 0.75],
          [x + 43, y - 26, z * 0.52],
          [x + 29, y - 12, z * 0.45],
        ],
        oil ? 1.55 : 3.1,
        23,
      );
    }
  });
}

function front(b, d, e) {
  const [bx, by, w] = e.bar,
    [nx, ny, fw] = e.forkTop;
  const shape = (u, v, lift = 0) => {
    const a = v * (e.optical.length - 1),
      i = Math.min(e.optical.length - 2, Math.floor(a)),
      f = a - i;
    const [w, y, x] = e.optical[i].map(
      (p, k) => p + (e.optical[i + 1][k] - p) * f,
    );
    return [x + (1 - u * u) * 7 + lift, y + (u * u - 1) * 2, w * u];
  };
  d.grid("black", 24, 25, (u, v) => shape(2 * u - 1, v, -10), "nose");
  d.grid(
    e.tour === "1050" ? "black" : "nose",
    28,
    25,
    (u, v) => shape(2 * u - 1, v),
    "nose",
  );
  for (const s of sides)
    d.grid(
      e.tour === "1050" ? "black" : "nose",
      4,
      22,
      (u, v) => shape(s, v, -10 * u),
      "nose",
    );
  if (e.tour === "1050") {
    d.grid(
      "case",
      28,
      25,
      (u, v) => shape((2 * u - 1) * 0.84, 0.31 + v * 0.65, 2.0),
      "nose",
    );
    for (const [v, span] of [
      [0.49, 0.72],
      [0.73, 0.64],
    ]) {
      d.grid(
        "black",
        22,
        11,
        (u, t) => shape((2 * u - 1) * span, v + 0.17 * t, 3.7),
        "nose",
      );
      for (const s of sides) {
        d.grid(
          "lens",
          12,
          9,
          (u, t) =>
            shape(s * span * (0.11 + 0.82 * u), v + 0.015 + 0.12 * t, 5.3),
          "nose",
        );
        d.grid(
          "light",
          11,
          2,
          (u, t) =>
            shape(s * span * (0.15 + 0.72 * u), v + 0.027 + 0.018 * t, 5.8),
          "nose",
        );
      }
    }
  } else if (e.tour === "sv") {
    for (const [v, scale] of [
      [0.53, 0.69],
      [0.76, 0.57],
    ]) {
      d.grid(
        "black",
        15,
        8,
        (u, t) => shape((2 * u - 1) * scale, v + 0.16 * t, 1.6),
        "nose",
      );
      d.grid(
        "lens",
        14,
        8,
        (u, t) => shape((2 * u - 1) * scale * 0.87, v + 0.018 + 0.11 * t, 3.1),
        "nose",
      );
    }
  } else
    for (const s of sides) {
      d.grid(
        "black",
        14,
        9,
        (u, v) => shape(s * (0.13 + u * 0.73), 0.46 + v * 0.35 - 0.09 * u, 1.7),
        "nose",
      );
      d.grid(
        "lens",
        12,
        8,
        (u, v) => shape(s * (0.16 + u * 0.62), 0.48 + v * 0.26 - 0.09 * u, 3.3),
        "nose",
      );
    }
  if (e.tour !== "sv") {
    const p = e.cowling.reduce((a, v) => (v[0] > a[0] ? v : a));
    d.loft(
      "nose",
      [
        [nx + 19, ny - 2, ny + 11, 43],
        [p[0] - 39, p[1] - 18, p[1] - 8, 32],
        [p[0] - 14, p[1] - 9, p[1] + 1, 20],
        [p[0], p[1], p[1] + 3, 6],
      ],
      0.51,
    );
  }
  d.grid(
    "screen",
    22,
    24,
    (u, v) => {
      const a = v * (e.screen.length - 1),
        i = Math.min(e.screen.length - 2, Math.floor(a)),
        f = a - i;
      const [w, y, x] = e.screen[i].map(
        (p, k) => p + (e.screen[i + 1][k] - p) * f,
      );
      const s = 2 * u - 1;
      return [x + (1 - s * s) * 7, y + s * s * 4, w * s];
    },
    "nose",
  );
  for (const s of sides) {
    d.tube(
      "frame",
      [
        [nx - 12, ny - 12, 0],
        [bx + 19, by + 11, s * 41],
        [bx + 3, by + 3, s * (w - 17)],
        [bx - 4, by + 2, s * w],
      ],
      3.8,
      25,
    );
    d.rod(
      "rubber",
      [bx + 2, by + 3, s * (w - 20)],
      [bx - 7, by + 1, s * (w + 4)],
      5.1,
      4.8,
      16,
    );
    d.rod(
      "silver",
      [bx + 11, by + 9, s * (w - 13)],
      [bx + 3, by + 3, s * (w + 5)],
      1.9,
      1.4,
      13,
    );
    d.tube(
      "black",
      [
        [bx - 5, by, s * (w - 11)],
        [bx - 6, by - 25, s * (w + 3)],
        [bx + 2, by - 48, s * (w + 9)],
      ],
      1.85,
      21,
    );
    d.oval(
      "black",
      [bx + 3, by - 50, s * (w + 10)],
      [5.1, 9.4, 16.1],
      [0, s * 0.45, -0.29],
    );
    d.oval(
      "mirror",
      [bx, by - 48, s * (w + 10)],
      [2.4, 7.4, 13.5],
      [0, s * 0.45, -0.29],
    );
    d.tube(
      "black",
      [
        [bx - 3, by + 1, s * (w + 7)],
        [bx + 22, by - 3, s * w],
        [bx + 33, by - 7, s * (w - 21)],
      ],
      2.6,
      19,
    );
    d.skin(
      "black",
      [
        [bx - 5, by - 3],
        [bx + 12, by - 10],
        [bx + 37, by - 9],
        [bx + 40, by + 3],
        [bx + 22, by + 10],
        [bx + 2, by + 7],
      ],
      s,
      (u) => w + 7 - (u - bx) * 0.44,
      { thickness: 4, n: 5 },
    );
    d.rod(
      "black",
      [nx + 24, ny + 14, s * 35],
      [nx + 24, ny + 14, s * (fw + 36)],
      2.2,
    );
    d.oval("lens", [nx + 25, ny + 14, s * (fw + 39)], [7.2, 3.7, 9]);
  }
  d.rod("case", [nx, ny, -fw], [nx, ny, fw], 6.0, 6.0, 18);
  d.loft(
    "frame",
    [
      [bx + 18, by - 13, by + 6, 27],
      [bx + 29, by - 15, by + 9, 32],
      [bx + 46, by - 1, by + 12, 21],
    ],
    0.49,
  );
  d.grid("mirror", 7, 5, (u, v) => [
    bx + 21 + v * 21,
    by - 13 + v * 8,
    (2 * u - 1) * 27,
  ]);
}

export function buildSuzukiAdventure2027Model(model) {
  const e = editions[model.id],
    b = studioBuilder(),
    d = studioProfile(b, e);
  declare(b, e);
  body(b, d, e);
  running(b, d, e);
  coolingAssembly(b, d, e);
  front(b, d, e);
  b.finish();
  b.root.name = `Suzuki ${model.model} 2027 · Colombia`;
  return {
    root: b.root,
    parts: b.parts,
    dispose: b.dispose,
    studioLighting: "neutral",
    mechanicalSources: coolingSources[e.tour]
      ? {
          engine: coolingSources[e.tour],
          [e.tour === "250" ? "oil-cooler" : "cooling"]: coolingSources[e.tour],
        }
      : undefined,
    description: `${b.root.name}. Carrocería, ópticas y escape de la referencia de catálogo. Geometría exterior con motor ${e.twin ? "bicilíndrico en V" : "monocilíndrico"} y batalla de ${Math.round(e.wheelbase * 1000)} mm. Los volúmenes ocultos se estiman.`,
  };
}
