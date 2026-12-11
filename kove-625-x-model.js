import * as T from "./vendor/three.module.js";
import { studioBuilder } from "./r6-studio-model.js";
import { rallyTools, makeKoveWheel } from "./kove-450-rally-geometry.js";
import { build625RunningGear } from "./kove-625-x-running.js";

// Right-hand factory elevation of the black 625 X Pro. The calibrated origin
// is halfway between the axle centres, 623 image units / 1470 mm apart.
// Positive X points forwards, positive Z toward the right-hand silencer.
const unit = 1.47 / 623;
const world = ([x, y, z]) =>
  new T.Vector3((x - 480.5) * unit, 0.3209 + (494 - y) * unit, z * unit);
const mix = (a, b, f) => a.map((n, i) => T.MathUtils.lerp(n, b[i], f));
const smooth = (rows) => {
  const c = new T.CatmullRomCurve3(
    rows.map((p) => new T.Vector3(...p)),
    false,
    "centripetal",
  );
  return (t) => c.getPoint(t).toArray();
};
const mirror = (p, s) => [p[0], p[1], s * p[2]];
const colorRows = [
  ["rallyRubber", 0x222326, 0.02, 0.81],
  ["rallyTread", 0x242628, 0.03, 0.82],
  ["rallyCast", 0x414448, 0.59, 0.37],
  ["rallyMetal", 0xacafb1, 0.78, 0.32],
  ["rallySpoke", 0xb4b6b9, 0.83, 0.31],
  ["rallyAxle", 0x676b70, 0.74, 0.32],
  ["rallyDisc", 0xb6babd, 0.8, 0.3],
  ["rallySprocket", 0x777a76, 0.72, 0.43],
  ["k6Black", 0x24272b, 0.18, 0.52],
  ["k6Under", 0x101317, 0.15, 0.63],
  ["k6Edges", 0x4a4c51, 0.45, 0.41],
  ["k6SilverPanel", 0xd2d5d7, 0.19, 0.34],
  ["k6Pressed", 0xc7cbce, 0.46, 0.37],
  ["k6Metal", 0xacb0b2, 0.77, 0.3],
  ["k6Pipe", 0x5b5955, 0.66, 0.46],
  ["k6Engine", 0x30343a, 0.48, 0.46],
  ["k6Cast", 0x41454b, 0.55, 0.38],
  ["k6Chrome", 0xd1d9db, 0.85, 0.21],
  ["k6Gold", 0xb77a44, 0.51, 0.36],
  ["k6Reflector", 0xbdc7ca, 0.88, 0.22],
  ["k6Glass", 0x7292a2, 0.3, 0.19],
  ["k6Brake", 0x8f1921, 0.17, 0.26],
  ["k6Lamp", 0xe7eff4, 0.18, 0.21],
  ["k6Amber", 0xde8b34, 0.25, 0.27],
  ["k6Blue", 0x375065, 0.22, 0.38],
  ["k6Lettering", 0xe2e3df, 0.26, 0.39],
];
const finishes = {
  tank: ["Depósito", 0x37383d],
  "left-panel": ["Pasta lateral izquierda", 0x333438],
  "right-panel": ["Pasta lateral derecha", 0x333438],
  nose: ["Pico y frontal", 0x323338],
  tail: ["Colín", 0x35373a],
  fender: ["Guardabarros delantero", 0x303234],
  belly: ["Protector inferior", 0xc5c6c4],
  seat: ["Tapizado del asiento", 0x28292e],
  "front-rim": ["Rin delantero", 0xc88e3b],
  "rear-rim": ["Rin trasero", 0xc88e3b],
  muffler: ["Silenciador", 0xbfc1bf],
  "tank-guards": ["Defensas tubulares", 0x282b2f],
};
function materials(b) {
  for (const [id, c, m, r] of colorRows) b.material(id, c, m, r);
  for (const [id, [label, col]] of Object.entries(finishes)) {
    const painted = b.paint(
      id,
      label,
      col,
      id === "seat"
        ? { roughness: 0.8, metalness: 0.03, clearcoat: 0 }
        : ["front-rim", "rear-rim", "muffler", "belly"].includes(id)
          ? { roughness: 0.34, metalness: 0.74, clearcoat: 0.18 }
          : {
              roughness: 0.32,
              metalness: 0.39,
              clearcoat: 0.44,
              clearcoatRoughness: 0.24,
            },
    );
    if (id === "seat") b.grain(painted, 8, 5, 0.00018);
  }
  b.material("k6Shield", 0x84909d, 0.09, 0.14, {
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });
  b.mats.k6Lamp.emissive.setHex(0xaebfd0);
  b.mats.k6Lamp.emissiveIntensity = 0.4;
  b.mats.k6Brake.emissive.setHex(0x4b1117);
  b.mats.k6Brake.emissiveIntensity = 0.35;
}
function bodyTools(b, d) {
  // Longitudinal compound sections with real fan caps; no collapsed grid faces.
  function hull(key, rows, exp = 0.65, owner = key) {
    const top = smooth(rows.map(([x, h, l, z]) => [x, h, z])),
      low = smooth(rows.map(([x, h, l]) => [x, l, 0]));
    const sample = (u, v) => {
      const [x, h, z] = top(u),
        l = low(u)[1],
        c = Math.cos(v * 2 * Math.PI),
        s = Math.sin(v * 2 * Math.PI);
      return [
        x,
        (h + l) / 2 - (l - h) * 0.5 * Math.sign(c) * Math.abs(c) ** exp,
        z * Math.sign(s) * Math.abs(s) ** exp,
      ];
    };
    d.grid(
      key,
      Math.max(15, rows.length * 4),
      32,
      (u, v) => sample(u, 1 - v),
      owner,
    );
    for (const u of [0, 1]) {
      const [x, h, z] = top(u),
        l = low(u)[1],
        vv = [...world([x, (h + l) / 2, 0]).toArray()],
        ix = [],
        uv = [0.5, 0.5];
      for (let i = 0; i < 32; i++) {
        vv.push(...world(sample(u, i / 32)).toArray());
        uv.push(
          0.5 + 0.5 * Math.cos((i * Math.PI) / 16),
          0.5 + 0.5 * Math.sin((i * Math.PI) / 16),
        );
        const a = i + 1,
          c = 1 + ((i + 1) % 32);
        u ? ix.push(0, a, c) : ix.push(0, c, a);
      }
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(vv, 3));
      g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
      g.setIndex(ix);
      g.computeVertexNormals();
      b.add(key, g, owner);
    }
  }
  function blade(key, s, rows, owner = key) {
    const splines = rows.map(smooth);
    for (let i = 0; i < splines.length - 1; i++)
      d.grid(
        key,
        32,
        6,
        (u, v) => mirror(mix(splines[i](u), splines[i + 1](u), v), s),
        owner,
      );
  }
  function textTexture(id, text, color, bg, options = {}) {
    if (typeof document === "undefined") return;
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 144;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, c.width, c.height);
    if (bg) {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, c.width, c.height);
    }
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    ctx.fillStyle = color;
    ctx.font = options.font || "italic bold 124px Arial, sans-serif";
    ctx.translate(c.width / 2, c.height / 2 + 7);
    ctx.scale(482 / Math.max(1, ctx.measureText(text).width), 0.91);
    ctx.fillText(text, 0, 0);
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 4;
    b.material(id, 0xffffff, 0.28, 0.47, {
      map: tex,
      transparent: !bg,
      alphaTest: bg ? 0 : 0.25,
      depthWrite: !!bg,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
  }
  return { hull, blade, textTexture };
}
const upperZ = (x, y) =>
  77 +
  14 * Math.exp(-(((x - 576) / 105) ** 2)) -
  0.00065 * (x - 597) ** 2 -
  0.055 * (y - 206);
const radiatorZ = (x, y) =>
  88 +
  13 * Math.exp(-(((x - 615) / 60) ** 2)) -
  0.1 * (y - 268) -
  0.00068 * (x - 622) ** 2;
function bodywork(b, d, h) {
  const { hull, blade } = h;
  hull(
    "tank",
    [
      [397, 299, 325, 11],
      [408, 261, 322, 43],
      [434, 221, 314, 68],
      [466, 194, 300, 79],
      [505, 168, 285, 81],
      [530, 167, 278, 80],
      [557, 173, 276, 78],
      [591, 184, 264, 67],
      [622, 188, 253, 51],
      [645, 198, 230, 22],
    ],
    0.66,
  );
  hull(
    "seat",
    [
      [247, 267, 279, 23],
      [255, 269, 292, 49],
      [280, 276, 310, 61],
      [315, 282, 328, 63],
      [346, 282, 338, 58],
      [369, 278, 331, 55],
      [393, 264, 320, 41],
      [405, 263, 310, 18],
    ],
    0.53,
  );
  hull(
    "seat",
    [
      [96, 215, 228, 19],
      [123, 215, 238, 47],
      [160, 219, 247, 62],
      [204, 226, 256, 64],
      [236, 231, 271, 57],
      [251, 240, 278, 46],
      [260, 263, 277, 22],
    ],
    0.53,
  );
  hull(
    "tail",
    [
      [78, 214, 221, 14],
      [95, 218, 241, 49],
      [128, 227, 260, 55],
      [170, 240, 282, 62],
      [219, 258, 315, 57],
      [256, 279, 338, 48],
      [308, 302, 370, 37],
      [352, 326, 394, 24],
    ],
    0.58,
  );
  hull(
    "k6Black",
    [
      [341, 327, 355, 14],
      [369, 316, 394, 37],
      [411, 313, 413, 49],
      [461, 300, 388, 49],
      [521, 280, 333, 44],
      [552, 273, 313, 22],
    ],
    0.7,
  );
  hull(
    "nose",
    [
      [608, 192, 217, 29],
      [638, 178, 225, 52],
      [683, 155, 229, 65],
      [712, 153, 233, 72],
      [737, 163, 237, 67],
      [755, 179, 229, 44],
      [766, 196, 219, 9],
    ],
    0.73,
  );
  hull(
    "nose",
    [
      [635, 208, 226, 33],
      [677, 212, 241, 67],
      [712, 220, 250, 74],
      [744, 227, 253, 59],
      [775, 238, 258, 47],
      [803, 251, 266, 24],
      [830, 267, 271, 4],
    ],
    0.56,
  );
  const sideContour = [
    [394, 322],
    [402, 288],
    [413, 259],
    [432, 235],
    [456, 212],
    [484, 191],
    [501, 177],
    [515, 177],
    [547, 185],
    [574, 192],
    [611, 193],
    [638, 198],
    [675, 200],
    [706, 209],
    [749, 227],
    [779, 245],
    [739, 240],
    [711, 236],
    [682, 239],
    [652, 247],
    [616, 253],
    [583, 259],
    [550, 266],
    [520, 281],
    [480, 303],
    [449, 317],
    [413, 326],
  ];
  const sidePlate = [
    [577, 268],
    [595, 253],
    [639, 246],
    [688, 243],
    [746, 246],
    [723, 259],
    [689, 274],
    [667, 287],
    [654, 314],
    [641, 348],
    [620, 390],
    [610, 398],
    [589, 381],
    [576, 369],
    [583, 350],
    [582, 305],
    [572, 282],
  ];
  const rearPlate = [
    [93, 234],
    [123, 243],
    [161, 256],
    [207, 270],
    [246, 284],
    [281, 305],
    [331, 330],
    [365, 350],
    [379, 377],
    [378, 397],
    [350, 385],
    [303, 358],
    [258, 331],
    [209, 306],
    [159, 282],
    [117, 258],
  ];
  for (const s of [-1, 1]) {
    const id = s > 0 ? "right-panel" : "left-panel";
    d.skin(id, sideContour, s, upperZ, { n: 8, thickness: 4 });
    d.skin(
      "k6Black",
      [
        [404, 315],
        [413, 287],
        [430, 271],
        [456, 256],
        [492, 247],
        [535, 243],
        [570, 243],
        [613, 230],
        [645, 222],
        [693, 217],
        [710, 219],
        [684, 225],
        [644, 231],
        [612, 246],
        [561, 256],
        [528, 267],
        [491, 280],
        [451, 303],
      ],
      s,
      upperZ,
      { n: 6, offset: 1.25, owner: id },
    );
    d.skin(
      "k6Gold",
      [
        [507, 181],
        [539, 183],
        [586, 193],
        [645, 195],
        [702, 205],
        [735, 220],
        [752, 228],
        [719, 217],
        [686, 210],
        [642, 203],
        [604, 201],
        [564, 194],
      ],
      s,
      upperZ,
      { n: 4, offset: 1.15, owner: id },
    );
    d.skin(
      "k6Edges",
      [
        [469, 221],
        [500, 201],
        [536, 197],
        [569, 200],
        [604, 204],
        [592, 207],
        [533, 206],
        [501, 209],
      ],
      s,
      upperZ,
      { n: 4, offset: 1.1, owner: id },
    );
    // A deep return runs down the leading edge into the cooling intake. Viewed
    // head-on, this white wedge is behind the crash bar and outside the shroud.
    const leading = [
      [741, 246],
      [720, 258],
      [692, 271],
      [670, 286],
      [656, 315],
      [640, 351],
      [620, 390],
    ];
    const ridge = smooth(leading.map(([x, y]) => [x + 2, y, radiatorZ(x, y)]));
    const returnEdge = smooth([
      [715, 247, 62],
      [696, 259, 62],
      [676, 272, 65],
      [658, 287, 67],
      [648, 314, 65],
      [635, 349, 60],
      [617, 386, 52],
    ]);
    const backEdge = smooth([
      [702, 248, 57],
      [688, 258, 55],
      [673, 270, 55],
      [653, 284, 54],
      [640, 312, 52],
      [626, 346, 49],
      [613, 385, 45],
    ]);
    d.grid(
      "k6SilverPanel",
      4,
      27,
      (u, v) => mirror(mix(ridge(v), returnEdge(v), u), s),
      id,
    );
    d.grid(
      "k6Black",
      3,
      27,
      (u, v) => mirror(mix(returnEdge(v), backEdge(v), u), s),
      id,
    );
    d.skin("k6SilverPanel", sidePlate, s, radiatorZ, {
      n: 8,
      thickness: 6,
      owner: id,
    });
    d.skin(
      "k6Edges",
      [
        [585, 275],
        [593, 259],
        [623, 248],
        [682, 242],
        [742, 244],
        [729, 250],
        [664, 253],
        [626, 258],
        [605, 265],
        [591, 284],
      ],
      s,
      radiatorZ,
      { n: 4, offset: 1.1, owner: id },
    );
    d.skin(
      "tail",
      rearPlate,
      s,
      (x, y) =>
        41 + 15 * Math.exp(-(((x - 184) / 100) ** 2)) + 0.06 * (y - 256),
      { n: 6, thickness: 4 },
    );
    d.skin(
      "k6Gold",
      [
        [197, 271],
        [214, 272],
        [241, 281],
        [255, 289],
        [239, 285],
        [207, 280],
      ],
      s,
      (x, y) => 58 + 0.04 * (y - 256),
      { n: 3, owner: "tail" },
    );
    d.skin(
      "k6Black",
      [
        [348, 344],
        [362, 336],
        [411, 320],
        [448, 322],
        [466, 332],
        [455, 351],
        [429, 374],
        [409, 402],
        [398, 454],
        [371, 451],
        [375, 413],
        [361, 386],
      ],
      s,
      () => 55,
      { n: 4, thickness: 4 },
    );
    d.skin(
      "k6Edges",
      [
        [350, 345],
        [372, 339],
        [414, 326],
        [448, 326],
        [458, 331],
        [448, 337],
        [421, 338],
        [375, 354],
        [365, 364],
      ],
      s,
      () => 56.3,
      { n: 3 },
    );
    d.skin(
      "k6Under",
      [
        [391, 364],
        [415, 349],
        [441, 345],
        [430, 361],
        [402, 395],
      ],
      s,
      () => 56.9,
      { n: 3 },
    );
    const guard = [
      [487, 332, 72],
      [525, 323, 87],
      [562, 313, 99],
      [581, 308, 119],
      [586, 285, 128],
      [586, 273, 132],
      [596, 262, 135],
      [624, 251, 133],
      [662, 244, 125],
      [705, 245, 111],
      [737, 251, 91],
      [758, 255, 78],
    ];
    const down = [
      [746, 249, 92],
      [710, 249, 112],
      [676, 265, 126],
      [659, 284, 135],
      [642, 329, 134],
      [626, 366, 125],
      [613, 389, 107],
      [592, 398, 82],
      [565, 414, 61],
    ];
    d.tube(
      "tank-guards",
      guard.map((p) => mirror(p, s)),
      4.6,
      58,
    );
    d.tube(
      "tank-guards",
      down.map((p) => mirror(p, s)),
      4.8,
      64,
    );
    d.tube(
      "tank-guards",
      [
        [584, 302, 119],
        [588, 347, 130],
        [594, 362, 132],
        [618, 383, 114],
      ].map((p) => mirror(p, s)),
      4.2,
      32,
    );
    for (const [x, y, z] of [
      [620, 388, 108],
      [585, 308, 119],
      [743, 252, 89],
      [470, 332, 59],
    ])
      d.disc("rallyAxle", x, y, z * s, 3.0, 2, 8);
    if (b.mats.k6Numbers) {
      d.grid(
        "k6Numbers",
        18,
        6,
        (u, v) => {
          const a = s > 0 ? u : 1 - u,
            x = 492 + 109 * a + 8 * (1 - v),
            y = 201 + 7 * a + 30 * (1 - v);
          return [x, y, s * (upperZ(x, y) + 2.3)];
        },
        id,
      );
    }
  }
  h.hull(
    "k6Under",
    [
      [354, 479, 501, 14],
      [401, 484, 520, 39],
      [436, 483, 535, 50],
      [504, 479, 538, 56],
      [549, 471, 536, 51],
      [578, 459, 517, 39],
      [589, 464, 501, 18],
    ],
    0.61,
    "belly",
  );
  h.hull(
    "belly",
    [
      [403, 521, 534, 25],
      [423, 518, 538, 52],
      [494, 518, 539, 58],
      [544, 510, 536, 55],
      [569, 489, 522, 48],
      [579, 467, 507, 43],
    ],
    0.54,
  );
  const guardContour = [
    [409, 518],
    [484, 517],
    [502, 497],
    [520, 496],
    [545, 481],
    [582, 469],
    [577, 510],
    [548, 533],
    [529, 539],
    [403, 538],
  ];
  const holes = [
    [
      [503, 518],
      [510, 504],
      [525, 502],
      [531, 516],
    ],
    [
      [537, 504],
      [545, 491],
      [553, 501],
      [550, 510],
    ],
    [
      [553, 488],
      [565, 482],
      [564, 495],
    ],
  ];
  for (const s of [-1, 1])
    d.skin("belly", guardContour, s, (x, y) => 52 + 0.08 * (x - 440), {
      n: 5,
      holes,
      thickness: 3,
    });
}
function cockpit(b, d, h) {
  for (const s of [-1, 1]) {
    const ribbon = (key, a, c, owner = "nose") =>
      h.blade(key, s, [a, c], owner);
    const edge = [
      [773, 204, 3],
      [772, 201, 20],
      [767, 193, 42],
      [760, 185, 66],
      [748, 178, 84],
    ];
    const lip = [
      [774, 209, 3],
      [773, 207, 20],
      [768, 199, 42],
      [761, 191, 65],
      [750, 184, 81],
    ];
    const low = [
      [781, 227, 4],
      [779, 226, 21],
      [771, 223, 40],
      [761, 222, 66],
      [755, 215, 76],
    ];
    ribbon(
      "k6Under",
      [
        [766, 195, 2],
        [767, 193, 20],
        [762, 185, 43],
        [754, 177, 66],
        [743, 174, 86],
      ],
      low,
    );
    ribbon("k6Reflector", edge, lip);
    ribbon(
      "k6Lamp",
      edge.map(([x, y, z]) => [x + 1, y + 1, z]),
      lip.map(([x, y, z]) => [x + 1, y - 1, z]),
    );
    ribbon(
      "k6Glass",
      [
        [774, 211, 36],
        [772, 208, 48],
        [769, 208, 60],
        [764, 209, 70],
      ],
      [
        [777, 218, 37],
        [773, 221, 48],
        [769, 220, 61],
        [766, 216, 69],
      ],
    );
    for (let j = 0; j < 5; j++)
      d.rod(
        "k6Reflector",
        [774 - j * 1.7, 213, (42 + j * 5) * s],
        [775 - j * 1.7, 217, (43 + j * 5) * s],
        0.7,
        0.5,
        6,
        "nose",
      );
    ribbon(
      "nose",
      [
        [770, 218, 5],
        [772, 222, 21],
        [765, 224, 53],
        [754, 220, 78],
      ],
      [
        [801, 257, 4],
        [800, 251, 21],
        [781, 244, 51],
        [759, 230, 82],
      ],
    );
    const glassBase = [
      [738, 174, 0],
      [737, 170, 22],
      [735, 162, 40],
      [729, 152, 57],
      [723, 140, 64],
    ];
    const glassTop = [
      [704, 46, 0],
      [705, 47, 24],
      [706, 50, 41],
      [710, 60, 54],
      [717, 80, 63],
    ];
    const base = smooth(glassBase),
      top = smooth(glassTop);
    d.grid("k6Shield", 22, 22, (u, v) => {
      const p = mix(base(u), top(u), v);
      p[0] += 5 * Math.sin(v * Math.PI);
      return mirror(p, s);
    });
    const outer = [
      glassTop[0],
      glassTop[1],
      glassTop[2],
      glassTop[3],
      glassTop[4],
      [720, 98, 66],
      [722, 126, 66],
      glassBase[4],
    ];
    d.tube(
      "k6Glass",
      outer.map((p) => mirror(p, s)),
      0.85,
      28,
    );
    d.tube(
      "k6Under",
      [
        [733, 159, 32],
        [714, 124, 36],
        [698, 86, 37],
        [690, 72, 34],
      ].map((p) => mirror(p, s)),
      3.3,
      26,
    );
    for (const [x, y, z] of [
      [695, 78, 34],
      [717, 132, 37],
    ]) {
      d.oval("k6Edges", mirror([x, y, z], s), [4.2, 4.6, 3.2]);
      d.oval("k6Metal", mirror([x + 1.6, y - 1.3, z], s), [2.1, 2.8, 2.1]);
    }
    d.tube(
      "k6Cast",
      [
        [635, 183, 24],
        [618, 168, 59],
        [591, 152, 93],
        [561, 149, 133],
        [542, 149, 162],
      ].map((p) => mirror(p, s)),
      4.7,
      27,
    );
    d.rod(
      "rallyRubber",
      mirror([550, 145, 143], s),
      mirror([537, 146, 178], s),
      5.8,
      6.2,
    );
    for (let j = 0; j < 6; j++)
      d.rod(
        "k6Under",
        mirror([549 - 1.9 * j, 145, 146 + 5.1 * j], s),
        mirror([548.5 - 1.9 * j, 145, 147 + 5.1 * j], s),
        6.25,
        6.25,
        14,
      );
    d.rod(
      "k6Cast",
      mirror([550, 144, 126], s),
      mirror([550, 144, 143], s),
      8,
      8,
      14,
    );
    d.oval("k6Black", mirror([553, 137, 131], s), [9, 7, 10]);
    d.tube(
      "k6Metal",
      [
        [562, 143, 122],
        [544, 146, 143],
        [536, 151, 168],
        [535, 153, 178],
      ].map((p) => mirror(p, s)),
      1.6,
      13,
    );
    // The hand protectors are faceted cups around the lever and grip.
    ribbon(
      "k6Black",
      [
        [614, 123, 102],
        [592, 117, 123],
        [565, 120, 156],
        [542, 126, 185],
        [529, 131, 197],
      ],
      [
        [614, 143, 103],
        [593, 152, 130],
        [563, 153, 165],
        [540, 150, 188],
        [529, 145, 198],
      ],
      "k6Black",
    );
    ribbon(
      "k6Edges",
      [
        [614, 137, 103],
        [593, 144, 129],
        [563, 144, 164],
        [541, 141, 189],
        [530, 139, 197],
      ],
      [
        [614, 141, 103],
        [593, 148, 129],
        [563, 148, 164],
        [541, 145, 188],
        [530, 141, 197],
      ],
      "k6Black",
    );
    d.tube(
      "k6Cast",
      [
        [576, 135, 120],
        [563, 116, 133],
        [556, 91, 151],
        [544, 78, 167],
      ].map((p) => mirror(p, s)),
      2.5,
      14,
    );
    const mirrorBack = [
      [543, 41, 155],
      [552, 39, 172],
      [560, 43, 192],
      [556, 53, 199],
      [548, 68, 195],
      [538, 77, 175],
      [534, 75, 158],
      [535, 64, 151],
    ];
    const mid = [547, 59, 175],
      tab = mirrorBack.map((p) => mix(p, mid, 0.15));
    for (let i = 0; i < mirrorBack.length; i++) {
      const n = (i + 1) % mirrorBack.length;
      const m = mirrorBack[i],
        k = mirrorBack[n],
        p = tab[i],
        q = tab[n];
      d.grid("k6Black", 1, 2, (u, v) =>
        mirror(mix(mix(m, k, u), mix(p, q, u), v), s),
      );
      d.grid("k6Black", 1, 2, (u, v) => {
        const n = mix(mix(p, q, u), mid, 0.98 * v);
        n[0] += 4 + 5 * v;
        return mirror(n, s);
      });
      d.grid("k6Reflector", 1, 2, (u, v) => {
        const n = mix(mix(p, q, u), mid, 0.98 * v);
        n[0] -= 1.2;
        return mirror(n, s);
      });
    }
    d.tube(
      "k6Under",
      [
        [548, 149, 109],
        [561, 148, 92],
        [609, 157, 64],
        [633, 186, 43],
        [651, 214, 33],
      ].map((p) => mirror(p, s)),
      1.4,
      28,
    );
    d.rod(
      "k6Black",
      mirror([724, 208, 75], s),
      mirror([732, 207, 107], s),
      2.8,
      2.0,
    );
    d.oval("k6Edges", mirror([733, 207, 113], s), [6.4, 3.1, 11]);
    d.oval("k6Amber", mirror([737, 207, 115], s), [2, 1.6, 6]);
    const lamp = mirror([656, 282, 93], s);
    d.rod("k6Black", mirror([642, 273, 68], s), lamp, 4.2, 3.4);
    // Rectangular auxiliary projector, overmolded rubber shell and clear window.
    const fog = (x, y, z, ry, rz, a) => {
      const c = Math.cos(a * 2 * Math.PI),
        v = Math.sin(a * 2 * Math.PI);
      return mirror(
        [
          x,
          y + ry * Math.sign(c) * Math.abs(c) ** 0.54,
          z + rz * Math.sign(v) * Math.abs(v) ** 0.54,
        ],
        s,
      );
    };
    const rings = [
      [646, 283, 93, 8.5, 12],
      [652, 282, 94, 11.5, 15],
      [665, 282, 95, 10.8, 14.5],
      [668, 282, 95, 8.1, 12.4],
      [668.7, 282, 95, 7.0, 10.8],
    ];
    for (let k = 0; k + 1 < rings.length; k++)
      d.grid(k === 3 ? "k6Edges" : "k6Under", 2, 24, (u, v) =>
        mix(fog(...rings[k], v), fog(...rings[k + 1], v), u),
      );
    d.oval("k6Glass", mirror([668, 282, 95], s), [2.5, 7.2, 10.4]);
    for (const dz of [-4, 0, 4])
      d.oval("k6Reflector", mirror([669.8, 282, 95 + dz], s), [0.9, 4.1, 1.15]);
  }
  d.tube(
    "k6Cast",
    [
      [694, 94, -37],
      [695, 94, 0],
      [694, 94, 37],
    ],
    2.3,
    9,
  );
  d.tube(
    "k6Cast",
    [
      [710, 118, -38],
      [711, 118, 0],
      [710, 118, 38],
    ],
    2.3,
    9,
  );
  h.hull(
    "k6Under",
    [
      [650, 166, 173, 24],
      [657, 154, 173, 38],
      [673, 137, 153, 40],
      [687, 124, 141, 40],
      [691, 124, 131, 28],
    ],
    0.6,
  );
  function instrumentPoint(u, v, offset = 0) {
    return [
      647 + 37 * v - offset * 0.72,
      163 - 41 * v - offset * 0.69,
      (u - 0.5) * 89,
    ];
  }
  const tft = documentTexture(b);
  d.grid("k6Edges", 3, 3, (u, v) => instrumentPoint(u, v, 2.0));
  d.grid(tft ? "k6TFT" : "k6Blue", 4, 4, (u, v) =>
    instrumentPoint(0.036 + 0.928 * u, 0.08 + 0.84 * v, 2.7),
  );
  for (const y of [0, 1])
    for (const z of [0, 1]) {
      const p = instrumentPoint(0.016 + 0.968 * z, 0.04 + 0.92 * y, 2.4);
      d.oval("k6Under", p, [0.9, 1.1, 1.4]);
    }
  // The exposed quadruple handlebar clamp, fork caps and keyless dial are
  // landmarks of the rider's view immediately below the landscape TFT.
  d.rod("k6Pressed", [625, 180, -39], [625, 180, 39], 7.3, 7.3, 20);
  d.rod("k6Cast", [619, 170, -41], [619, 170, 41], 5.2, 5.2, 20);
  for (const s of [-1, 1]) {
    d.rod("k6Pressed", [627, 183, 20 * s], [617, 165, 20 * s], 5.6, 5.4, 15);
    d.rod("k6Metal", [616, 165, 20 * s], [615, 163, 20 * s], 2.2, 2.2, 6);
    d.rod("k6Pressed", [632, 188, 40 * s], [630, 181, 40 * s], 6.1, 6.1, 16);
  }
  d.rod("k6Under", [532, 171, 0], [533, 166.2, 0], 14, 14, 30);
  d.rod("k6Pressed", [533, 166.2, 0], [533.5, 165.1, 0], 12.5, 12.5, 34);
  d.rod("k6Edges", [533.5, 165.1, 0], [534, 164.6, 0], 9.3, 9.3, 30);
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5;
    d.oval(
      "k6Black",
      [533.5 + 10.8 * Math.cos(a), 164.9, 10.8 * Math.sin(a)],
      [0.85, 0.75, 0.85],
    );
  }
  d.rod("k6Cast", [631, 185, 0], [633, 179, 0], 8, 6.7, 18);
  h.hull(
    "k6Brake",
    [
      [83, 228, 231, 15],
      [94, 226, 237, 41],
      [114, 230, 245, 45],
      [123, 237, 246, 21],
    ],
    0.63,
  );
  h.hull(
    "k6Edges",
    [
      [51, 209, 214, 21],
      [72, 211, 216, 63],
      [95, 213, 219, 68],
      [133, 218, 224, 61],
      [172, 225, 230, 52],
    ],
    0.58,
  );
  for (const s of [-1, 1]) {
    d.tube(
      "k6Cast",
      [
        [81, 216, 50],
        [102, 225, 57],
        [141, 237, 53],
        [165, 239, 43],
      ].map((p) => mirror(p, s)),
      3.4,
      17,
    );
  }
  d.skin(
    "k6Under",
    [
      [104, 239],
      [122, 252],
      [114, 273],
      [55, 289],
      [24, 343],
      [-24, 370],
      [-25, 359],
      [20, 283],
      [26, 270],
      [73, 265],
    ],
    1,
    () => 3,
    { n: 4, thickness: 6 },
  );
  d.grid("k6Black", 1, 1, (u, v) => [
    -24 + 29 * v,
    369 - 49 * v,
    (u - 0.5) * 56,
  ]);
  d.grid("k6Brake", 1, 1, (u, v) => [-23 + 3 * v, 368 - 5 * v, (u - 0.5) * 39]);
  for (const s of [-1, 1]) {
    d.rod("k6Under", [40, 281, 4 * s], [36, 283, 39 * s], 1.8, 2.8);
    d.oval("k6Amber", [35, 284, 40 * s], [3.4, 2.6, 7.2]);
  }
}
function documentTexture(b) {
  if (typeof document === "undefined") return false;
  const c = document.createElement("canvas");
  c.width = 576;
  c.height = 252;
  const g = c.getContext("2d");
  if (!g) return false;
  g.fillStyle = "#111b24";
  g.fillRect(0, 0, 576, 252);
  const label = (str, x, y, size, color = "#dce6ed") => {
    g.fillStyle = color;
    g.font = "600 " + size + "px Arial, sans-serif";
    g.fillText(str, x, y);
  };
  label("KOVE", 19, 26, 15);
  label("ROAD", 462, 27, 14, "#91adc0");
  label("12:00", 497, 58, 14);
  for (let i = 0; i < 15; i++) {
    const x = 26 + i * 25;
    const y = 61 - i * 1.15;
    g.fillStyle = i < 11 ? "#d0e4ec" : "#ce6053";
    g.fillRect(x, y, 21, 5);
    if (i % 2 === 0) label(i + "", x, y + 17, 10);
  }
  label("0", 127, 158, 79);
  label("km/h", 182, 158, 16);
  label("N", 28, 187, 38, "#80d297");
  label("TRIP A", 26, 223, 13, "#b1bfc5");
  label("0.0 km", 94, 224, 16);
  label("20 °C", 452, 221, 16);
  g.strokeStyle = "#86bdd2";
  g.lineWidth = 3;
  g.beginPath();
  [
    [296, 162],
    [307, 135],
    [328, 127],
    [349, 132],
    [376, 119],
    [419, 121],
    [438, 134],
    [465, 142],
    [474, 161],
  ].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.stroke();
  for (const x of [317, 454]) {
    g.beginPath();
    g.arc(x, 166, 18, 0, Math.PI * 2);
    g.stroke();
  }
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  b.material("k6TFT", 0xf5f6f6, 0.05, 0.52, {
    map: tex,
    emissive: 0xc8ced2,
    emissiveMap: tex,
    emissiveIntensity: 0.2,
  });
  return true;
}
export function buildKove625XModel() {
  const b = studioBuilder();
  materials(b);
  const d = rallyTools(b, world, unit),
    h = bodyTools(b, d);
  h.textTexture("k6Numbers", "625", "#dbddde", null, {
    font: "italic bold 130px Arial, sans-serif",
  });
  for (const [front, x, y, width, bead] of [
    [true, 0.735, 0.3293, 0.11, 0.2413],
    [false, -0.735, 0.3209, 0.15, 0.2159],
  ]) {
    const w = makeKoveWheel(b, front, y, width, bead, true);
    w.name = front
      ? "Rueda delantera de radios · 19 pulgadas"
      : "Rueda trasera de radios · 17 pulgadas";
    w.position.set(x, y, 0);
    b.root.add(w);
  }
  build625RunningGear(b, d, h);
  bodywork(b, d, h);
  cockpit(b, d, h);
  b.finish();
  b.root.name = "KOVE 625 X · Colombia 2027";
  return {
    root: b.root,
    parts: b.parts,
    dispose: b.dispose,
    description:
      "KOVE 625 X de la gama colombiana 2027. Reconstrucción exterior en negro con las ocho vistas de la 625X Pro de fábrica, escalada a la batalla de 1.470 mm. La galería no fecha el ejemplar fotografiado.",
  };
}
