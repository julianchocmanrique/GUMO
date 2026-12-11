import * as T from "./vendor/three.module.js";
import { studioBuilder } from "./r6-studio-model.js";
import { rallyTools } from "./kove-450-rally-geometry.js";
import { addNinja650Chassis } from "./ninja650-2025-chassis.js";

// Kawasaki Canada's 2025 orange right elevation, 1000 × 667; the US sheet
// lists this orange/black/purple ABS colour. Dimensions below are in metres.
const wheelbase = 55.5 * 0.0254,
  unit = wheelbase / 533;
const rearRadius = 0.2159 + 0.16 * 0.6,
  frontRadius = 0.2159 + 0.12 * 0.7;
const point = ([x, y, z]) =>
  new T.Vector3(
    (x - 510.5) * unit,
    rearRadius +
      (434 - y) * unit +
      ((x - 244) * (frontRadius - rearRadius + 5 * unit)) / 533,
    z * unit,
  );
const mix = (a, c, t) => a.map((n, i) => n + (c[i] - n) * t),
  side = (p, s) => [p[0], p[1], s * p[2]];
const spline = (rows) => {
  const c = new T.CatmullRomCurve3(
    rows.map((p) => new T.Vector3(...p)),
    false,
    "centripetal",
  );
  return (t) => c.getPoint(t).toArray();
};
const gauss = (a, w) => Math.exp(-((a / w) ** 2));
const coating = {
  tank: ["Depósito", 0xd46c25],
  nose: ["Frontal", 0xda7026],
  "left-panel": ["Carenado izquierdo", 0xd66b25],
  "right-panel": ["Carenado derecho", 0xd66b25],
  tail: ["Colín", 0x49365d],
  fender: ["Guardabarros delantero", 0xd1742e],
  belly: ["Quilla", 0x27282c],
  seat: ["Tapizado del asiento", 0x282a2e],
  "front-rim": ["Rin delantero", 0x292a2c],
  "rear-rim": ["Rin trasero", 0x292a2c],
  muffler: ["Protector del escape inferior", 0xa7aaa9],
};
function register(b) {
  for (const [k, label] of Object.entries(coating)) {
    const [name, color] = label;
    const options =
      k === "seat"
        ? { metalness: 0.03, roughness: 0.82, clearcoat: 0 }
        : k === "muffler"
          ? { metalness: 0.61, roughness: 0.36, clearcoat: 0.06 }
          : k.endsWith("rim")
            ? { metalness: 0.46, roughness: 0.4, clearcoat: 0.25 }
            : {
                metalness: 0.37,
                roughness: 0.285,
                clearcoat: 0.63,
                clearcoatRoughness: 0.2,
              };
    const m = b.paint(k, name, color, options);
    if (k === "seat") b.grain(m, 7, 4, 0.00022);
  }
  const fixed = [
    ["nxBlack", 0x24272b, 0.21, 0.53],
    ["nxDark", 0x16191d, 0.17, 0.62],
    ["nxGraphite", 0x454a50, 0.37, 0.42],
    ["nxGrey", 0x5a5f66, 0.4, 0.4],
    ["nxPurple", 0x3f2e55, 0.39, 0.29],
    ["nxOrange", 0xce702c, 0.39, 0.3],
    ["nxSilver", 0xc4c5c2, 0.58, 0.34],
    ["nxChrome", 0xd5d8da, 0.86, 0.2],
    ["nxBolt", 0x969d9e, 0.69, 0.36],
    ["nxCase", 0x393c40, 0.45, 0.45],
    ["nxCover", 0x41454a, 0.48, 0.39],
    ["nxRubber", 0x26272a, 0.02, 0.82],
    ["nxTread", 0x141618, 0.02, 0.85],
    ["nxGlass", 0xa8bdca, 0.18, 0.18],
    ["nxMirror", 0xbac6cd, 0.88, 0.18],
    ["nxReflector", 0xb9c1c7, 0.77, 0.15],
    ["nxCrystal", 0xe4edf3, 0.45, 0.14],
    ["nxRed", 0xa52325, 0.25, 0.28],
    ["nxBronze", 0x857e74, 0.67, 0.32],
  ];
  for (const [k, color, m, r] of fixed) b.material(k, color, m, r);
  b.material("nxScreen", 0xb7c4cf, 0.09, 0.18, {
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });
  b.material("nxLens", 0xbac5d1, 0.2, 0.13, {
    transparent: true,
    opacity: 0.17,
    depthWrite: false,
  });
  b.mats.nxCrystal.emissive.setHex(0xb8ccdc);
  b.mats.nxCrystal.emissiveIntensity = 0.28;
}
function ribbons(d, key, s, rows, owner = key) {
  const curves = rows.map(spline);
  for (let i = 1; i < curves.length; i++)
    d.grid(
      key,
      32,
      6,
      (u, v) => side(mix(curves[i - 1](u), curves[i](u), v), s),
      owner,
    );
}
function imageLayer(b, key, mesh, window, paint, owner) {
  if (typeof document === "undefined") return;
  const [x, y, w, h] = window,
    c = document.createElement("canvas");
  c.width = Math.ceil(w * 3);
  c.height = Math.ceil(h * 3);
  const ctx = c.getContext("2d");
  if (!ctx) return;
  ctx.scale(3, 3);
  ctx.translate(-x, -y);
  paint(ctx);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 8;
  b.material(key, 0xffffff, 0.19, 0.36, {
    map: tex,
    transparent: true,
    alphaTest: 0.2,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const g = mesh.geometry.clone(),
    uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const px = uv.getX(i) * 720,
      py = (1 - uv.getY(i)) * 480;
    uv.setXY(i, (px - x) / w, 1 - (py - y) / h);
  }
  b.add(key, g, owner);
}
function polygon(c, color, p) {
  c.fillStyle = color;
  c.beginPath();
  p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fill();
}
function lettering(c, text, x, y, w, font, col, slope = 0, mirror = false) {
  c.save();
  c.translate(x, y);
  if (mirror) {
    c.translate(w, 0);
    c.scale(-1, 1);
  }
  c.transform(1, slope, 0, 1, 0, 0);
  c.fillStyle = col;
  c.font = font;
  c.scale(w / c.measureText(text).width, 1);
  c.fillText(text, 0, 0);
  c.restore();
}
function tankSeatTail(b, d) {
  const stations = [
    [431, 249, 263, 5],
    [440, 228, 270, 31],
    [455, 211, 273, 47],
    [474, 192, 271, 60],
    [500, 179, 262, 66],
    [525, 169, 253, 65],
    [544, 172, 245, 59],
    [565, 180, 230, 44],
    [584, 193, 208, 13],
    [588, 198, 202, 3],
  ];
  d.loft("tank", stations, 0.65);
  const hi = spline(stations.map(([x, h, l]) => [x, h, l])),
    wd = spline(stations.map(([x, h, l, w]) => [x, w, 0]));
  const chart = Array.from({ length: 161 }, (_, i) => {
    const [x, t, l] = hi(i / 160);
    return [x, t, l, wd(i / 160)[1]];
  });
  const tankZ = (x, y) => {
    let j = 0,
      k = chart.length - 1;
    while (k - j > 1) {
      const v = (k + j) >> 1;
      if (chart[v][0] < x) j = v;
      else k = v;
    }
    const [, t, l, w] = mix(
      chart[j],
      chart[k],
      T.MathUtils.clamp((x - chart[j][0]) / (chart[k][0] - chart[j][0]), 0, 1),
    );
    const normalized = T.MathUtils.clamp((t + l - 2 * y) / (l - t), -1, 1);
    return (
      w * Math.max(0, 1 - Math.abs(normalized) ** (2 / 0.65)) ** (0.65 / 2)
    );
  };
  const skinTank = [
    [432, 251],
    [442, 226],
    [467, 199],
    [491, 185],
    [525, 176],
    [545, 178],
    [566, 185],
    [584, 194],
    [586, 202],
    [570, 218],
    [555, 240],
    [530, 253],
    [478, 273],
    [441, 268],
  ];
  for (const s of [-1, 1]) {
    const panel = d.skin("tank", skinTank, s, tankZ, {
      n: 10,
      offset: 0.27,
      thickness: 0.9,
    });
    imageLayer(
      b,
      "nxTankArt" + s,
      panel,
      [427, 169, 165, 110],
      (c) => {
        for (const points of [
          [
            [440, 252],
            [456, 254],
            [491, 262],
            [476, 267],
            [443, 262],
          ],
          [
            [445, 244],
            [459, 246],
            [460, 250],
            [489, 256],
            [497, 253],
            [507, 255],
            [497, 259],
            [443, 250],
          ],
          [
            [454, 237],
            [469, 238],
            [505, 247],
            [515, 249],
            [507, 253],
            [469, 244],
            [460, 243],
          ],
        ])
          polygon(c, "#422f56", points);
        lettering(
          c,
          "Kawasaki",
          505,
          194,
          54,
          "bold 13px Arial",
          "#231e23",
          0.21,
          s < 0,
        );
      },
      "tank",
    );
  }
  d.loft(
    "nxBlack",
    [
      [545, 174, 184, 10],
      [561, 173, 195, 20],
      [578, 176, 206, 31],
      [592, 179, 212, 37],
      [607, 186, 217, 29],
      [625, 202, 217, 15],
    ],
    0.63,
  );
  d.rod("nxGraphite", [551, 178, 0], [551.8, 173.5, 0], 10, 10.4, 27, "tank");
  d.rod("nxSilver", [551.8, 173.5, 0], [552, 172.6, 0], 8.8, 8.7, 29, "tank");
  d.rod("nxBlack", [552, 172.7, 0], [552.2, 172, 0], 5.5, 5.6, 26, "tank");
  d.loft(
    "seat",
    [
      [306, 234, 247, 17],
      [317, 236, 252, 38],
      [337, 244, 266, 48],
      [357, 248, 276, 50],
      [383, 252, 285, 48],
      [405, 252, 281, 43],
      [425, 248, 277, 32],
      [435, 247, 271, 17],
      [440, 259, 269, 5],
    ],
    0.62,
  );
  d.loft(
    "seat",
    [
      [198, 190, 195, 9],
      [211, 187, 200, 38],
      [238, 188, 208, 51],
      [266, 191, 215, 54],
      [291, 192, 225, 52],
      [302, 195, 229, 46],
      [315, 210, 237, 40],
      [327, 237, 245, 20],
    ],
    0.57,
  );
  d.loft(
    "nxDark",
    [
      [198, 193, 201, 6],
      [217, 202, 221, 36],
      [246, 213, 241, 45],
      [279, 228, 262, 40],
      [308, 245, 282, 40],
      [342, 260, 299, 34],
      [377, 274, 301, 24],
      [408, 289, 299, 14],
    ],
    0.6,
    "tail",
  );
  for (const s of [-1, 1]) {
    const z = (x, y) =>
      42 +
      7 * gauss(x - 268, 51) -
      0.00058 * (x - 289) ** 2 -
      0.035 * (y - 239);
    const rear = d.skin(
      "tail",
      [
        [202, 195],
        [221, 198],
        [243, 205],
        [275, 214],
        [301, 220],
        [308, 224],
        [320, 247],
        [344, 263],
        [368, 277],
        [400, 292],
        [409, 296],
        [373, 300],
        [343, 298],
        [325, 286],
        [308, 273],
        [281, 252],
        [259, 235],
        [228, 215],
      ],
      s,
      z,
      { n: 7, thickness: 3 },
    );
    imageLayer(
      b,
      "nxTailArt" + s,
      rear,
      [194, 186, 226, 123],
      (c) => {
        polygon(c, "#e2b595", [
          [204, 195],
          [228, 201],
          [254, 210],
          [279, 220],
          [270, 222],
          [237, 211],
        ]);
        polygon(c, "#b4afb5", [
          [217, 202],
          [243, 209],
          [276, 221],
          [293, 224],
          [306, 226],
          [300, 223],
          [279, 217],
          [236, 204],
        ]);
      },
      "tail",
    );
  }
  d.loft(
    "nxRed",
    [
      [195, 193, 195, 8],
      [201, 196, 201, 23],
      [213, 202, 208, 27],
      [225, 206, 212, 11],
    ],
    0.6,
    "tail",
  );
}
const shellZ = (x, y) =>
  70 +
  13 * gauss(x - 643, 70) -
  0.00055 * (x - 652) ** 2 -
  0.12 * (y - 305) +
  9 * gauss(y - 278 + 0.049 * (x - 658), 12) * gauss(x - 670, 90) +
  7 * gauss(x - 644, 14) * gauss(y - 422, 49);
const waistZ = (x, y) =>
  52 + 16 * gauss(x - 582, 81) - 0.065 * (y - 264) - 0.0004 * (x - 566) ** 2;
function sidePanels(b, d) {
  const panel = [
    [540, 326],
    [558, 310],
    [580, 292],
    [607, 276],
    [634, 266],
    [660, 262],
    [692, 263],
    [726, 265],
    [756, 272],
    [781, 277],
    [785, 283],
    [773, 295],
    [750, 311],
    [728, 328],
    [707, 344],
    [687, 365],
    [669, 390],
    [651, 410],
    [652, 440],
    [657, 483],
    [648, 484],
    [632, 462],
    [620, 437],
    [604, 416],
    [584, 396],
    [554, 376],
    [574, 378],
    [590, 381],
    [600, 378],
    [603, 372],
    [598, 366],
    [575, 352],
    [553, 341],
  ];
  const slot = [
    [566, 328],
    [579, 311],
    [598, 296],
    [620, 282],
    [635, 280],
    [642, 284],
    [629, 298],
    [605, 319],
    [582, 340],
    [570, 335],
  ];
  const seam = [
    [325, 254],
    [364, 274],
    [399, 285],
    [433, 275],
    [458, 268],
    [491, 257],
    [528, 239],
    [552, 222],
    [570, 207],
    [605, 207],
    [638, 213],
    [671, 218],
    [703, 244],
    [714, 259],
    [684, 264],
    [653, 261],
    [630, 265],
    [603, 281],
    [580, 298],
    [553, 324],
    [551, 336],
    [532, 326],
    [515, 318],
    [492, 310],
    [466, 307],
    [439, 301],
    [408, 299],
    [377, 293],
  ];
  for (const s of [-1, 1]) {
    const id = s > 0 ? "right-panel" : "left-panel";
    d.skin("nxDark", seam, s, waistZ, { n: 7, thickness: 5 });
    d.skin(
      "nxGraphite",
      [
        [489, 304],
        [498, 295],
        [520, 278],
        [544, 260],
        [566, 241],
        [574, 225],
        [602, 218],
        [627, 216],
        [656, 222],
        [687, 236],
        [708, 252],
        [716, 261],
        [690, 262],
        [653, 261],
        [632, 267],
        [606, 278],
        [580, 296],
        [556, 318],
        [546, 329],
        [524, 316],
      ],
      s,
      waistZ,
      { n: 7, offset: 0.7 },
    );
    d.skin(
      "nxGrey",
      [
        [492, 304],
        [513, 290],
        [547, 266],
        [572, 245],
        [583, 232],
        [618, 225],
        [604, 239],
        [579, 258],
        [554, 282],
        [528, 303],
        [516, 312],
      ],
      s,
      waistZ,
      { n: 6, offset: 1.25 },
    );
    const p = d.skin(id, panel, s, shellZ, {
      n: 10,
      thickness: 4.5,
      holes: [slot],
    });
    imageLayer(
      b,
      "nxSideArt" + s,
      p,
      [534, 252, 260, 239],
      (c) => {
        const purple = "#473152";
        const burgundy = "#543650";
        polygon(c, purple, [
          [554, 375],
          [576, 380],
          [593, 387],
          [611, 390],
          [639, 404],
          [639, 424],
          [648, 476],
          [620, 448],
          [588, 405],
        ]);
        polygon(c, burgundy, [
          [605, 376],
          [626, 384],
          [642, 390],
          [639, 398],
          [618, 390],
          [608, 387],
          [597, 384],
        ]);
        for (let i = 0; i < 7; i++) {
          const y = 290 + i * 8.9,
            ax = 637 - i * 9.4,
            bx = 699 - i * 5.9;
          polygon(c, purple, [
            [ax, y],
            [ax + 25, y + 9.1],
            [ax + 25.5, y + 10.3],
            [bx, y + 21],
            [bx - 2.8, y + 23],
            [ax + 19, y + 12],
            [ax + 18, y + 11.1],
            [ax - 1.5, y + 4.1],
          ]);
        }
        lettering(
          c,
          "Ninja",
          652,
          299,
          53,
          'bold 19px "Brush Script MT","Snell Roundhand",cursive',
          "#2b2227",
          0.23,
          s < 0,
        );
        lettering(
          c,
          "650",
          619,
          360,
          44,
          "italic 11px Arial,sans-serif",
          "#533851",
          0.36,
          s < 0,
        );
      },
      id,
    );
    d.skin(
      "nxDark",
      [
        [561, 331],
        [578, 308],
        [609, 287],
        [637, 276],
        [647, 281],
        [640, 294],
        [618, 318],
        [583, 344],
      ],
      s,
      (x, y) => shellZ(x, y) - 8,
      { n: 6, thickness: 3, owner: id },
    );
    for (const [x, y] of [
      [578, 323],
      [593, 310],
      [609, 297],
    ])
      d.tube(
        "nxCase",
        [
          [x, y, s * (shellZ(x, y) - 6)],
          [x + 3, y + 9, s * (shellZ(x, y) - 5)],
        ],
        0.9,
        7,
        id,
      );
    const shoulder = spline([
      [609, 224, 56],
      [638, 218, 61],
      [673, 216, 67],
      [703, 216, 73],
      [729, 228, 71],
      [751, 240, 67],
      [773, 250, 61],
      [790, 262, 47],
    ]);
    const ridge = spline([
      [610, 225, 56],
      [643, 224, 67],
      [675, 226, 77],
      [707, 229, 82],
      [732, 239, 75],
      [753, 249, 69],
      [776, 258, 60],
      [790, 263, 47],
    ]);
    const lower = spline([
      [612, 226, 54],
      [647, 232, 62],
      [679, 240, 68],
      [699, 253, 70],
      [709, 265, 71],
      [737, 270, 70],
      [759, 275, 65],
      [784, 280, 52],
    ]);
    for (const [a, c] of [
      [shoulder, ridge],
      [ridge, lower],
    ])
      d.grid(id, 38, 8, (u, v) => side(mix(a(u), c(u), v), s), id);
    const corner = spline(
      [
        [783, 284],
        [762, 302],
        [731, 325],
        [707, 344],
        [685, 366],
        [668, 390],
        [652, 411],
        [653, 444],
        [656, 483],
      ].map(([x, y]) => [x, y, shellZ(x, y) - 1]),
    );
    const inner = spline([
      [773, 283, 28],
      [750, 305, 31],
      [719, 326, 34],
      [696, 344, 36],
      [674, 367, 42],
      [661, 392, 44],
      [653, 410, 41],
      [650, 444, 40],
      [653, 482, 32],
    ]);
    d.grid("nxDark", 8, 39, (u, v) => side(mix(corner(v), inner(v), u), s), id);
    // Clear forward indicators occupy a beveled triangular recess in each blade.
    const sig = [
      [699, 326],
      [702, 314],
      [720, 303],
      [742, 304],
      [745, 306],
      [731, 317],
      [708, 336],
      [696, 343],
    ];
    d.skin("nxBlack", sig, s, shellZ, { n: 5, offset: 1.1, owner: id });
    d.skin(
      "nxReflector",
      [
        [701, 326],
        [705, 316],
        [720, 306],
        [739, 307],
        [728, 317],
        [700, 338],
      ],
      s,
      shellZ,
      { n: 5, offset: 1.7, owner: id },
    );
    for (let i = 0; i < 6; i++) {
      const x = 704 + i * 4.8,
        y = 326 - i * 3.2;
      d.tube(
        "nxSilver",
        [
          [x, y, s * (shellZ(x, y) + 2)],
          [x + 2, y - 5, s * (shellZ(x + 2, y - 5) + 2)],
        ],
        0.6,
        6,
        id,
      );
    }
    for (const [x, y, w] of [
      [504, 305, waistZ],
      [576, 225, waistZ],
      [600, 372, shellZ],
      [651, 468, shellZ],
    ]) {
      d.rod(
        "nxBolt",
        [x, y, s * w(x, y)],
        [x, y, s * (w(x, y) + 1.2)],
        1.7,
        1.4,
        9,
      );
    }
    const belly = [
      [478, 448],
      [499, 441],
      [527, 435],
      [546, 425],
      [558, 429],
      [579, 447],
      [610, 465],
      [640, 477],
      [656, 482],
      [657, 490],
      [616, 488],
      [579, 483],
      [558, 478],
      [520, 471],
      [495, 463],
    ];
    d.skin(
      "belly",
      belly,
      s,
      (x, y) => 40 + 0.051 * (x - 505) - 0.07 * (y - 464),
      { n: 6, thickness: 4 },
    );
  }
  d.loft(
    "belly",
    [
      [472, 450, 455, 4],
      [495, 450, 467, 31],
      [550, 461, 478, 40],
      [610, 475, 486, 44],
      [650, 478, 489, 37],
      [658, 479, 486, 18],
    ],
    0.58,
  );
}
function frontMask(b, d) {
  const central = [
    [765, 187, 0],
    [774, 197, 0],
    [790, 214, 0],
    [807, 228, 0],
    [825, 241, 0],
    [839, 253, 0.25],
  ];
  const orangeEdge = [
    [759, 189, 15],
    [765, 201, 24],
    [777, 212, 27],
    [797, 229, 27],
    [819, 246, 18],
    [835, 253, 7],
  ];
  const cowlSide = [
    [711, 191, 49],
    [724, 200, 61],
    [746, 207, 68],
    [769, 218, 72],
    [789, 230, 63],
    [806, 239, 49],
    [823, 249, 27],
    [834, 254, 9],
  ];
  const frontLine = [
    [716, 209, 51],
    [736, 215, 63],
    [754, 221, 69],
    [770, 229, 69],
    [791, 234, 58],
    [810, 242, 41],
    [826, 249, 24],
    [834, 254, 8],
  ];
  const lid = [
    [834, 253, 6],
    [826, 249, 20],
    [811, 243, 38],
    [792, 237, 55],
    [779, 232, 64],
    [765, 230, 69],
  ];
  const lower = [
    [826, 267, 7],
    [819, 272, 19],
    [808, 268, 36],
    [793, 275, 51],
    [779, 260, 63],
    [770, 241, 68],
  ];
  for (const s of [-1, 1]) {
    ribbons(d, "nose", s, [central, orangeEdge], "nose");
    const innerRoof = spline(orangeEdge),
      outerRoof = spline(cowlSide);
    const roofSplit = (t) => mix(innerRoof(t), outerRoof(t), 0.14 + 0.31 * t);
    for (const [k, a, b] of [
      ["nose", innerRoof, roofSplit],
      ["nxBlack", roofSplit, outerRoof],
    ])
      d.grid(k, 38, 6, (u, v) => side(mix(a(u), b(u), v), s), "nose");
    ribbons(d, "nose", s, [cowlSide, frontLine], "nose");
    const top = spline(lid),
      low = spline(lower);
    const lens = (u, v, offset) => {
      const p = mix(top(u), low(u), v);
      p[0] += offset + 0.8 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI);
      p[2] += offset * 0.27;
      return side(p, s);
    };
    d.grid("nxBlack", 32, 13, (u, v) => lens(u, v, 0), "nose");
    d.grid(
      "nxReflector",
      31,
      13,
      (u, v) => lens(0.055 + 0.9 * u, 0.1 + 0.79 * v, 0.46),
      "nose",
    );
    d.grid(
      "nxGraphite",
      22,
      8,
      (u, v) => lens(0.065 + 0.88 * u, 0.1 + 0.17 * v, 0.6),
      "nose",
    );
    d.grid(
      "nxDark",
      6,
      7,
      (u, v) => lens(0.012 + 0.2 * u, 0.19 + 0.56 * v, 0.64),
      "nose",
    );
    // The two reflector banks use a continuous fluted rim and dished facets.
    // Actual depth is estimated from Kawasaki's front-quarter photo.
    function facet(k, poly, depth, lift) {
      const mid = poly.reduce(
        (p, v) => [p[0] + v[0] / poly.length, p[1] + v[1] / poly.length],
        [0, 0],
      );
      const vv = [...point(lens(...mid, depth + lift)).toArray()],
        uv = [0.5, 0.5],
        inds = [];
      for (const [x, y] of poly) {
        vv.push(...point(lens(x, y, depth)).toArray());
        uv.push(x, y);
      }
      for (let i = 0; i < poly.length; i++)
        inds.push(0, i + 1, ((i + 1) % poly.length) + 1);
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(vv, 3));
      g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
      g.setIndex(inds);
      g.computeVertexNormals();
      b.add(k, g, "nose");
    }
    for (const [a, e] of [
      [0.18, 0.51],
      [0.49, 0.77],
      [0.76, 0.94],
    ]) {
      const xs = (q) => a + (e - a) * q;
      facet(
        "nxDark",
        [
          [xs(0), 0.19],
          [xs(1), 0.14],
          [xs(0.95), 0.7],
          [xs(0.42), 0.88],
          [xs(0.04), 0.64],
        ],
        0.72,
        0.7,
      );
      facet(
        "nxReflector",
        [
          [xs(0.07), 0.22],
          [xs(0.87), 0.18],
          [xs(0.94), 0.56],
          [xs(0.65), 0.74],
          [xs(0.28), 0.78],
          [xs(0.09), 0.57],
        ],
        0.92,
        0.65,
      );
      facet(
        "nxCrystal",
        [
          [xs(0.08), 0.25],
          [xs(0.29), 0.22],
          [xs(0.38), 0.52],
          [xs(0.65), 0.68],
          [xs(0.33), 0.72],
          [xs(0.12), 0.58],
        ],
        1.17,
        0.53,
      );
      facet(
        "nxGrey",
        [
          [xs(0.76), 0.23],
          [xs(0.92), 0.17],
          [xs(0.91), 0.52],
          [xs(0.67), 0.7],
          [xs(0.52), 0.64],
          [xs(0.71), 0.49],
        ],
        1.21,
        0.37,
      );
      facet(
        "nxCrystal",
        [
          [xs(0.12), 0.75],
          [xs(0.36), 0.79],
          [xs(0.76), 0.65],
          [xs(0.62), 0.75],
          [xs(0.21), 0.84],
        ],
        1.19,
        0.32,
      );
    }
    d.grid(
      "nxLens",
      29,
      12,
      (u, v) => lens(0.027 + 0.947 * u, 0.06 + 0.87 * v, 2.1),
      "nose",
    );
    const chin = [
      [825, 286, 4],
      [811, 282, 18],
      [799, 280, 34],
      [783, 276, 52],
      [769, 269, 60],
      [750, 253, 65],
    ];
    const chinInner = [
      [817, 285, 0.2],
      [808, 290, 14],
      [787, 288, 31],
      [772, 288, 45],
      [753, 278, 54],
      [739, 257, 61],
    ];
    ribbons(d, "nxGraphite", s, [lower, chin], "nose");
    ribbons(d, "nxBlack", s, [chin, chinInner], "nose");
    ribbons(
      d,
      "nose",
      s,
      [
        [
          [829, 267, 4],
          [822, 267, 15],
          [815, 269, 24],
          [807, 269, 35],
          [797, 274, 48],
        ],
        [
          [827, 276, 4],
          [821, 277, 14],
          [814, 275, 25],
          [806, 274, 35],
          [794, 278, 49],
        ],
        [
          [830, 285, 0.8],
          [819, 286, 15],
          [812, 283, 28],
          [804, 281, 37],
          [790, 280, 48],
        ],
      ],
      "nose",
    );
    // Orange "brow" finishing over the outboard end of the large headlight.
    ribbons(
      d,
      "nose",
      s,
      [
        [
          [711, 193, 47],
          [720, 201, 55],
          [737, 211, 65],
          [754, 223, 68],
          [766, 231, 69],
          [778, 244, 64],
        ],
        [
          [718, 215, 55],
          [735, 218, 68],
          [752, 229, 72],
          [767, 242, 72],
          [780, 253, 65],
          [790, 263, 54],
        ],
      ],
      "nose",
    );
    const qb = spline([
      [776, 214, 0],
      [766, 211, 19],
      [749, 205, 34],
      [727, 193, 47],
      [713, 180, 52],
    ]);
    const qt = spline([
      [700, 120, 0],
      [699, 121, 15],
      [697, 125, 30],
      [693, 132, 39],
      [690, 144, 46],
    ]);
    const ws = (u, v) => {
      const p = mix(qb(u), qt(u), v);
      p[0] += 7.1 * Math.sin(v * Math.PI);
      return side(p, s);
    };
    d.grid("nxScreen", 25, 21, ws, "nose");
    d.grid(
      "nxGrey",
      20,
      13,
      (u, v) => {
        const p = ws(u * 0.93, v * (0.73 - 0.23 * u * u));
        p[0] -= 1.3;
        p[1] += 2.1;
        return p;
      },
      "nose",
    );
    d.tube(
      "nxGlass",
      Array.from({ length: 12 }, (_, i) => ws(i / 11, 1)),
      0.62,
      21,
      "nose",
    );
    const mount = side([739, 191, 54], s);
    d.rod("nxBlack", mount, side([744, 189, 62], s), 6.1, 4.8, 17, "nose");
    d.tube(
      "nxBlack",
      [
        [743, 190, 61],
        [748, 182, 77],
        [751, 168, 99],
        [748, 154, 116],
      ].map((p) => side(p, s)),
      2.6,
      19,
      "nose",
    );
    const outline = [
      [133, 118],
      [129, 125],
      [132, 135],
      [141, 139],
      [153, 139.3],
      [158, 135],
      [162, 116],
      [160, 107],
      [157, 104],
      [150, 107],
    ];
    const pos = (y, z) => [744 + 0.69 * (z - 120) + 0.18 * (y - 145), y, z];
    const shell = outline.map(([y, z]) => pos(y, z)),
      mid = pos(147, 122);
    for (let i = 0; i < shell.length; i++) {
      const a = shell[i],
        n = shell[(i + 1) % shell.length];
      d.grid(
        "nxBlack",
        3,
        4,
        (u, v) => {
          const p = mix(mix(a, n, u), mid, 0.99 * v);
          p[0] += 7.3 * v;
          return side(p, s);
        },
        "nose",
      );
      d.grid(
        "nxGraphite",
        3,
        2,
        (u, v) => {
          const p = mix(mix(a, n, u), mid, 0.15 * v);
          p[0] -= 1.6 * v;
          return side(p, s);
        },
        "nose",
      );
      d.grid(
        "nxMirror",
        3,
        4,
        (u, v) => {
          const p = mix(mix(a, n, u), mid, 0.15 + 0.84 * v);
          p[0] -= 1.65 + 0.5 * v;
          return side(p, s);
        },
        "nose",
      );
    }
    for (const [x, y, z] of [
      [735, 192, 49],
      [718, 181, 49],
    ])
      d.oval(
        "nxBolt",
        side([x, y, z], s),
        [1.8, 1.4, 1.9],
        [0, 0, -0.4],
        "nose",
      );
  }
  d.loft(
    "nxBlack",
    [
      [660, 216, 224, 15],
      [683, 203, 231, 30],
      [706, 199, 238, 42],
      [728, 207, 244, 41],
      [752, 225, 244, 33],
      [775, 237, 245, 14],
    ],
    0.62,
    "nose",
  );
}
function seatSupportAndControls(b, d) {
  d.loft(
    "nxBlack",
    [
      [343, 290, 302, 10],
      [378, 289, 311, 27],
      [439, 261, 311, 44],
      [479, 248, 302, 56],
      [530, 234, 287, 57],
      [575, 207, 269, 45],
      [617, 210, 243, 35],
      [640, 218, 237, 26],
    ],
    0.61,
  );
  for (const s of [-1, 1]) {
    d.skin(
      "nxGraphite",
      [
        [389, 309],
        [412, 307],
        [458, 318],
        [476, 328],
        [464, 345],
        [442, 365],
        [404, 361],
        [395, 346],
      ],
      s,
      () => 43,
      { n: 4, thickness: 5 },
    );
    d.rod(
      "nxGraphite",
      side([658, 214, 23], s),
      side([653, 190, 23], s),
      5.8,
      5.5,
      21,
    );
    d.rod(
      "nxBlack",
      side([651, 188, 18], s),
      side([646, 177, 33], s),
      4.9,
      5.3,
      19,
    );
    d.tube(
      "nxBlack",
      [
        [660, 189, 0],
        [651, 187, 24],
        [642, 176, 42],
        [634, 170, 55],
        [625, 174, 78],
        [605, 184, 108],
      ].map((p) => side(p, s)),
      3.1,
      23,
    );
    d.rod(
      "nxRubber",
      side([628, 173, 71], s),
      side([599, 186, 111], s),
      5.1,
      4.9,
      17,
    );
    for (let i = 0; i < 7; i++) {
      const v = i / 7;
      d.rod(
        "nxDark",
        side([626 - 26 * v, 174 + 11 * v, 74 + 32 * v], s),
        side([625 - 26 * v, 174.4 + 11 * v, 75.2 + 32 * v], s),
        5.1,
        5.0,
        14,
      );
    }
    d.oval("nxBlack", side([632, 168, 64], s), [6.8, 8.0, 6.1], [0.15, 0, 0.4]);
    d.tube(
      "nxSilver",
      [
        [644, 177, 51],
        [641, 177, 68],
        [623, 183, 91],
        [608, 189, 109],
      ].map((p) => side(p, s)),
      1.5,
      18,
    );
    d.tube(
      "nxDark",
      [
        [631, 168, 55],
        [643, 165, 44],
        [663, 177, 26],
        [679, 203, 28],
        [678, 231, 32],
      ].map((p) => side(p, s)),
      1.45,
      18,
    );
    for (const [x, y] of [
      [646, 198],
      [653, 191],
    ])
      d.rod(
        "nxBolt",
        side([x, y + 1, 17], s),
        side([x - 0.6, y, 17], s),
        2.1,
        2.1,
        6,
      );
  }
  d.rod("nxGraphite", [656, 207, -27], [656, 207, 27], 6.0, 6.0, 21);
  d.rod("nxSilver", [650, 211, 0], [650, 206, 0], 6.2, 6.2, 18);
  d.oval("nxBlack", [646, 154, 61], [9.4, 4.0, 6.4]);
  d.rod("nxGraphite", [642, 166, 61], [646, 157, 61], 2.0, 2.1);
  const device = (u, v, depth = 0) => [
    675 + 24 * v - depth * 0.7,
    209 - 34 * v - depth * 0.72,
    (u - 0.5) * 60,
  ];
  d.grid("nxBlack", 3, 3, (u, v) => device(u, v, 0));
  if (typeof document !== "undefined") {
    const c = document.createElement("canvas");
    c.width = 496;
    c.height = 256;
    const ctx = c.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#12191e";
      ctx.fillRect(0, 0, 496, 256);
      const txt = (str, x, y, font, col) => {
        ctx.fillStyle = col;
        ctx.font = font;
        ctx.fillText(str, x, y);
      };
      ctx.strokeStyle = "#e3e5dc";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(32, 155);
      ctx.bezierCurveTo(44, 65, 127, 48, 230, 53);
      ctx.lineTo(441, 53);
      ctx.stroke();
      for (let i = 0; i < 14; i++) {
        const x = 73 + 27 * i;
        txt(
          i + "",
          x,
          80 - i * 0.5,
          "9px Arial",
          i > 10 ? "#d36a65" : "#d0d7d5",
        );
      }
      txt("N", 50, 184, "bold 42px Arial", "#86cc81");
      txt("0", 224, 182, "bold 82px Arial", "#e4ebee");
      txt("mph", 294, 172, "bold 17px Arial", "#e1e9e9");
      txt("12:00", 401, 27, "16px Arial", "#ebeeeb");
      txt("KTRC 1", 30, 224, "15px Arial", "#bdc7cd");
      txt("TRIP A    0.0 mi", 287, 224, "16px Arial", "#d0dadc");
      const tex = new T.CanvasTexture(c);
      tex.colorSpace = T.SRGBColorSpace;
      b.material("nxTft", 0xffffff, 0.04, 0.44, {
        map: tex,
        emissiveMap: tex,
        emissive: 0xa2b0b6,
        emissiveIntensity: 0.22,
      });
    }
  }
  d.grid(b.mats.nxTft ? "nxTft" : "nxGraphite", 3, 3, (u, v) =>
    device(0.037 + 0.926 * u, 0.073 + 0.854 * v, 1.05),
  );
  d.loft(
    "nxDark",
    [
      [147, 257, 263, 8],
      [175, 248, 262, 15],
      [199, 246, 257, 15],
      [229, 235, 254, 15],
      [246, 231, 249, 16],
    ],
    0.68,
  );
  d.skin(
    "nxBlack",
    [
      [219, 233],
      [247, 231],
      [255, 247],
      [243, 258],
      [210, 253],
      [174, 264],
      [144, 278],
      [122, 316],
      [111, 328],
      [110, 323],
      [125, 288],
      [129, 273],
      [133, 262],
      [143, 255],
      [178, 248],
    ],
    1,
    () => 4,
    { n: 4, thickness: 8 },
  );
  d.grid("nxDark", 2, 2, (u, v) => [
    128 - 17 * v,
    284 + 44 * v,
    (u - 0.5) * 56,
  ]);
  // The red side reflectors sit proud of the separate plate and indicator carrier.
  for (const s of [-1, 1]) {
    d.skin(
      "nxBlack",
      [
        [130, 287],
        [159, 287],
        [159, 304],
        [130, 304],
      ],
      s,
      () => 26,
      { thickness: 3 },
    );
    d.skin(
      "nxRed",
      [
        [132, 290],
        [151, 290],
        [151, 303],
        [132, 303],
      ],
      s,
      () => 27,
      { thickness: 0.8 },
    );
    d.skin(
      "nxDark",
      [
        [119, 253],
        [177, 249],
        [182, 253],
        [165, 260],
        [120, 266],
        [116, 263],
      ],
      s,
      () => 12,
      { thickness: 3 },
    );
  }
  for (const s of [-1, 1]) {
    d.rod("nxBlack", [155, 259, 4 * s], [177, 260, 34 * s], 2.1, 2.5, 13);
    d.oval("nxDark", [180, 260, 39 * s], [6.1, 4.2, 7.8]);
    d.oval("nxGlass", [176, 260, 40 * s], [3.3, 2.6, 5.0]);
  }
}
export function buildNinja6502025Model() {
  const b = studioBuilder();
  register(b);
  const d = rallyTools(b, point, unit);
  addNinja650Chassis(b, d, point, unit, frontRadius, rearRadius);
  tankSeatTail(b, d);
  seatSupportAndControls(b, d);
  sidePanels(b, d);
  frontMask(b, d);
  b.finish();
  b.root.name = "Kawasaki Ninja 650 ABS · Candy Steel Furnace Orange · 2025";
  return {
    root: b.root,
    parts: b.parts,
    dispose: b.dispose,
    description:
      "Reconstrucción exterior de la Ninja 650 ABS naranja, negra y púrpura de 2025. Geometría calibrada a la batalla estadounidense y trazada sobre las fotografías de Kawasaki del mismo acabado.",
  };
}
