import { componentTools } from "./mechanical-tags.js";
import * as THREE from "./vendor/three.module.js";
import { studioBuilder } from "./r6-studio-model.js";
import {
  rallyTools,
  addRallyWheels,
  unit,
  tau,
  point,
} from "./kove-450-rally-geometry.js";

// KOVE 450 Rally Regular Edition (red), Colombia. Source views 01–08 are
// assets/media/estudio/kove-450-rally-2027-co from KOVE's RE E5+ gallery.
// The importer's 2027 sheet specifies 1490 mm wheelbase and 960 mm saddle.
const rearPanel = [
  [167, 164],
  [182, 164],
  [225, 176],
  [264, 187],
  [301, 197],
  [321, 198],
  [330, 202],
  [332, 211],
  [327, 218],
  [310, 226],
  [301, 237],
  [297, 252],
  [298, 258],
  [294, 264],
  [289, 268],
  [280, 267],
  [255, 258],
  [237, 250],
  [220, 236],
  [205, 217],
  [183, 186],
];
const frontPanel = [
  [322, 202],
  [341, 190],
  [361, 175],
  [384, 160],
  [403, 150],
  [424, 145],
  [448, 141],
  [480, 140],
  [500, 146],
  [499, 157],
  [484, 164],
  [471, 175],
  [461, 192],
  [451, 220],
  [447, 238],
  [437, 246],
  [425, 248],
  [414, 264],
  [405, 279],
  [398, 290],
  [380, 296],
  [371, 296],
  [368, 277],
  [358, 261],
  [344, 252],
  [330, 247],
  [320, 237],
  [326, 223],
  [333, 215],
  [334, 209],
];
const duct = [
  [391, 226],
  [396, 207],
  [400, 196],
  [405, 190],
  [413, 187],
  [420, 189],
  [418, 199],
  [414, 217],
  [416, 226],
  [425, 231],
  [427, 236],
  [416, 235],
  [404, 233],
];
const rearWidth = (x, y) =>
  21 +
  (x - 165) * 0.084 +
  7 * Math.sin(Math.PI * Math.max(0, Math.min(1, (x - 169) / 164))) +
  3.5 * Math.sin(((y - 167) / 100) * Math.PI);
const frontWidth = (x, y) =>
  34 +
  9 * Math.exp(-((x - 400) ** 2) / 3700) -
  0.086 * (y - 220) -
  0.095 * Math.max(0, x - 440);
const opacityGraphic = {
  transparent: true,
  alphaTest: 0.25,
  depthWrite: false,
  polygonOffset: true,
  polygonOffsetFactor: -1,
  polygonOffsetUnits: -1,
};
function decals(b, s) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 682;
  const ctx = c.getContext("2d");
  ctx.scale(c.width / 720, c.height / 480);
  const polygon = (color, pts) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (const [i, [x, y]] of pts.entries())
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    ctx.closePath();
    ctx.fill();
  };
  // The red, teal and white markings are separate transparent artwork. The
  // painted plastic remains visible around the artwork and in its cutouts.
  polygon("#111c23", [
    [163, 159],
    [195, 166],
    [289, 196],
    [254, 192],
    [293, 210],
    [261, 201],
    [222, 191],
    [263, 221],
    [217, 208],
  ]);
  polygon("#02a8af", [
    [164, 159],
    [214, 171],
    [284, 196],
    [251, 190],
    [222, 183],
    [187, 177],
  ]);
  polygon("#e8eeee", [
    [167, 163],
    [239, 185],
    [294, 210],
    [265, 202],
    [280, 216],
    [257, 210],
    [239, 222],
    [213, 217],
  ]);
  polygon("#202528", [
    [177, 172],
    [214, 217],
    [257, 224],
    [264, 233],
    [246, 241],
    [212, 226],
  ]);
  polygon("#a01424", [
    [202, 204],
    [239, 241],
    [290, 257],
    [298, 250],
    [296, 262],
    [281, 266],
    [228, 244],
  ]);
  polygon("#f1f2ef", [
    [335, 200],
    [363, 179],
    [387, 166],
    [416, 160],
    [390, 173],
    [371, 187],
    [356, 187],
    [365, 191],
    [351, 214],
    [340, 216],
  ]);
  polygon("#efefeb", [
    [402, 155],
    [439, 142],
    [482, 134],
    [475, 148],
    [446, 164],
    [424, 168],
  ]);
  polygon("#00a7ac", [
    [392, 166],
    [415, 155],
    [438, 152],
    [449, 152],
    [419, 162],
  ]);
  polygon("#1a242a", [
    [408, 163],
    [438, 153],
    [452, 153],
    [433, 159],
    [449, 158],
    [429, 164],
  ]);
  polygon("#f0f0ec", [
    [374, 225],
    [391, 206],
    [393, 200],
    [397, 193],
    [400, 194],
    [392, 223],
    [409, 236],
    [419, 237],
    [434, 235],
    [446, 231],
    [445, 239],
    [426, 248],
    [405, 245],
    [390, 237],
  ]);
  polygon("#ecefea", [
    [328, 224],
    [345, 227],
    [366, 237],
    [397, 242],
    [420, 239],
    [432, 243],
    [405, 251],
    [383, 249],
    [357, 241],
  ]);
  polygon("#252a2b", [
    [407, 251],
    [431, 245],
    [441, 246],
    [420, 257],
    [402, 259],
  ]);
  polygon("#f2f1e8", [
    [379, 291],
    [395, 286],
    [410, 259],
    [418, 253],
    [409, 276],
    [402, 291],
    [380, 298],
  ]);
  ctx.save();
  ctx.translate(s > 0 ? 230 : 423, s > 0 ? 226 : 277);
  ctx.rotate(0.25);
  ctx.scale(s > 0 ? 1 : -1, 1);
  ctx.fillStyle = "#f5f4ec";
  ctx.font = "italic 900 31px Arial, sans-serif";
  ctx.transform(190 / ctx.measureText("KOVE").width, 0, -0.19, 1, 0, 0);
  ctx.fillText("KOVE", 0, 0);
  ctx.restore();
  ctx.save();
  ctx.translate(s > 0 ? 389 : 451, s > 0 ? 173 : 158);
  ctx.rotate(-0.22);
  ctx.scale(s > 0 ? 1 : -1, 1);
  ctx.font = "italic bold 7px Arial,sans-serif";
  ctx.fillStyle = "#15212b";
  ctx.fillText("450 RALLY", 0, 0);
  ctx.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const id = s > 0 ? "rallyArtR" : "rallyArtL";
  b.material(id, 0xffffff, 0.06, 0.54, { ...opacityGraphic, map: tex });
  return id;
}
function materials(b) {
  const paint = [
    ["tank", "Depósitos delanteros", 0xe9eded],
    ["left-panel", "Carenado delantero izquierdo", 0xac2635],
    ["right-panel", "Carenado delantero derecho", 0xac2635],
    ["left-rear-panel", "Pasta trasera izquierda", 0xbd2c3a],
    ["right-rear-panel", "Pasta trasera derecha", 0xbd2c3a],
    ["nose", "Máscara de faros", 0xe7e9e7],
    ["tail", "Guardabarros trasero", 0xe4e7e6],
    ["fender", "Guardabarros delantero", 0xdddeda],
    ["fork-guards", "Protectores de horquilla", 0xe6e8e5],
    ["handguards", "Paramanos", 0xe5e8e5],
    ["belly", "Protector inferior", 0x27292a],
    ["front-rim", "Rin delantero", 0x242a2d],
    ["rear-rim", "Rin trasero", 0x242a2d],
    ["muffler", "Silenciador", 0xafaca7],
    ["seat", "Tapizado del asiento", 0x26282a],
  ];
  for (const [id, name, col] of paint) {
    const metal = id === "muffler" || id.endsWith("rim"),
      soft = id === "seat" || id === "belly";
    b.paint(id, name, col, {
      metalness: metal ? 0.78 : soft ? 0.04 : 0.15,
      roughness: metal ? 0.34 : soft ? 0.72 : 0.35,
      clearcoat: soft ? 0 : 0.37,
      clearcoatRoughness: 0.3,
    });
  }
  b.grain(b.mats.seat, 6, 3, 0.00022);
  for (const [id, c, m, r] of [
    ["rallyRubber", 0x1e2123, 0.02, 0.78],
    ["rallyTread", 0x25282a, 0.02, 0.84],
    ["rallyCast", 0x494b4c, 0.65, 0.43],
    ["rallyMetal", 0xa0a6a7, 0.78, 0.33],
    ["rallySpoke", 0xaeb6b5, 0.83, 0.28],
    ["rallyAxle", 0x888d8e, 0.75, 0.33],
    ["rallyDisc", 0xb7baba, 0.83, 0.34],
    ["rallySprocket", 0x96948e, 0.73, 0.36],
    ["rallyBlack", 0x1a1e20, 0.17, 0.55],
    ["rallySteel", 0x424948, 0.7, 0.37],
    ["rallyWasher", 0x373c3f, 0.63, 0.43],
    ["rallyExhaust", 0x8c7865, 0.76, 0.38],
    ["rallyGold", 0xbba26c, 0.75, 0.32],
    ["rallyChrome", 0xc5cbcc, 0.95, 0.18],
    ["rallyWhite", 0xebedeb, 0.18, 0.38],
    ["rallyTeal", 0x06a3a8, 0.18, 0.37],
    ["rallyRed", 0xb42d3a, 0.25, 0.33],
    ["rallyTail", 0x96242b, 0.16, 0.26],
    ["rallyAmber", 0xbc721f, 0.22, 0.28],
    ["rallyLens", 0x91a3ab, 0.68, 0.18],
    ["rallyTft", 0x596b76, 0.19, 0.2],
    ["rallyLamp", 0xc3ced0, 0.45, 0.2],
    ["rallyCase", 0x757a78, 0.65, 0.42],
  ])
    b.material(id, c, m, r);
  b.material("rallyScreen", 0xa7bfcb, 0.02, 0.14, {
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
  });
  b.material("rallyWindrim", 0xc3d1d4, 0.1, 0.26, {
    transparent: true,
    opacity: 0.6,
    depthWrite: false,
  });
}

function panels(b, d) {
  d.loft("rallyBlack", [
    [158, 158, 171, 10],
    [205, 166, 191, 16],
    [268, 180, 215, 20],
    [306, 188, 212, 22],
    [342, 173, 209, 24],
    [388, 151, 198, 28],
    [422, 140, 190, 26],
    [453, 142, 173, 19],
  ]);
  d.loft("tank", [
    [168, 162, 176, 12],
    [182, 166, 187, 17],
    [203, 175, 207, 20],
    [237, 190, 236, 22],
    [270, 201, 252, 23],
    [292, 206, 257, 19],
    [306, 207, 239, 17],
  ]);
  // Three reservoirs: two deep forward lobes and the rear section under the seat.
  for (const s of [-1, 1]) {
    const side = s > 0 ? "right-panel" : "left-panel",
      rear = s > 0 ? "right-rear-panel" : "left-rear-panel";
    const art = decals(b, s);
    d.skin(rear, rearPanel, s, rearWidth, { thickness: 5.5, n: 5 });
    d.skin(art, rearPanel, s, rearWidth, { offset: 0.28, owner: rear, n: 6 });
    d.skin(side, frontPanel, s, frontWidth, {
      holes: [duct],
      thickness: 5,
      n: 6,
    });
    d.skin(art, frontPanel, s, frontWidth, {
      holes: [duct],
      offset: 0.3,
      owner: side,
      n: 6,
    });
    const inner = [
      [323, 206],
      [365, 174],
      [396, 156],
      [449, 146],
      [481, 152],
      [466, 176],
      [450, 190],
      [433, 223],
      [437, 239],
      [414, 247],
      [400, 274],
      [380, 284],
      [368, 263],
      [342, 246],
    ];
    d.skin("tank", inner, s, (x, y) => frontWidth(x, y) - 8, {
      holes: [duct],
      thickness: 6,
      n: 4,
    });
    d.skin("rallyBlack", duct, s, (x, y) => frontWidth(x, y) - 11, {
      thickness: 1,
      n: 3,
    });
    for (let i = 0; i < 7; i++)
      d.rod(
        "rallyCast",
        [401 + i * 1.3, 202, 31 * s],
        [400 + i * 1.3, 224, 31 * s],
        0.48,
        0.48,
        6,
      );
    for (const [x, y, r] of [
      [323, 211, 2.8],
      [287, 259, 2.9],
      [353, 230, 2.7],
      [402, 262, 2.6],
      [472, 156, 1.45],
    ]) {
      const w = x < 334 ? rearWidth(x, y) : frontWidth(x, y);
      d.disc("rallyWhite", x, y, (w + 0.35) * s, r + 1.0, 1.05, 24);
      d.disc("rallyWasher", x, y, (w + 1) * s, r, 0.65, 20);
      d.bolt(x, y, (w + 1.3) * s, s, r * 0.56);
    }
  }
  d.loft("tank", [
    [337, 186, 201, 14],
    [370, 165, 195, 19],
    [398, 150, 184, 26],
    [419, 143, 172, 30],
    [449, 142, 157, 26],
    [470, 143, 151, 14],
  ]);
  d.loft("tail", [
    [124, 156, 158, 3],
    [143, 157, 161, 14],
    [168, 158, 165, 21],
    [194, 161, 170, 23],
    [218, 167, 178, 22],
  ]);
  d.loft("seat", [
    [176, 156, 162, 13],
    [190, 157, 164, 18],
    [223, 162, 174, 20],
    [264, 168, 185, 20],
    [299, 169, 194, 19],
    [325, 167, 197, 19],
    [348, 162, 185, 18],
    [370, 155, 170, 16],
    [386, 151, 158, 11],
  ]);
  // Low full-width polymer sump protection with upward side wings.
  d.loft("belly", [
    [265, 318, 321, 15],
    [277, 318, 330, 24],
    [305, 319, 334, 32],
    [349, 318, 334, 34],
    [382, 303, 332, 34],
    [408, 287, 320, 35],
    [426, 265, 301, 35],
    [438, 248, 272, 33],
    [446, 244, 249, 28],
  ]);
  for (const s of [-1, 1]) {
    const lip = [
      [374, 294],
      [400, 290],
      [415, 262],
      [422, 255],
      [442, 247],
      [425, 299],
      [417, 314],
      [399, 324],
      [378, 331],
      [364, 329],
    ];
    d.skin(
      "belly",
      lip,
      s,
      (x, y) => 34 + Math.sin(((y - 250) / 80) * Math.PI) * 2.5,
      { thickness: 3.0 },
    );
    d.bolt(379, 316, 35 * s, s, 1.5);
  }
  d.rod("rallyBlack", [407, 151, 0], [406, 145, 0], 5.6, 5.1, 26);
  d.tube(
    "rallyRubber",
    [
      [402, 146, 0],
      [402, 142, 0],
      [409, 141, 0],
      [416, 145, 0],
    ],
    1.0,
    12,
  );
}

function suspension(d) {
  for (const s of [-1, 1]) {
    const A = (t, z = 0) => [548 - 105 * t, 321 - 192 * t, (24 + z) * s];
    d.rod("rallyCast", A(0), A(0.13), 5.4, 5.7, 23);
    d.rod("rallyChrome", A(0.11), A(0.43), 4.8, 5.2, 24);
    d.rod("rallyBlack", A(0.38), A(0.422), 6.2, 6.3, 22);
    d.rod("rallyGold", A(0.42), A(0.986), 6.5, 7.7, 30);
    for (const t of [0.457, 0.73, 0.945])
      d.rod("rallyMetal", A(t), A(t + 0.017), 7.4, 7.4, 24);
    d.rod("rallyMetal", A(0.99), A(1.012), 6.6, 6.6, 20);
    d.disc("rallyMetal", 548, 321, 25 * s, 5.4, 4.7, 24);
    d.disc("rallyWasher", 548, 321, 28 * s, 2.7, 1.2, 8);
    const guard = [
      [499, 246],
      [504, 241],
      [510, 242],
      [514, 248],
      [518, 260],
      [524, 270],
      [537, 293],
      [543, 309],
      [541, 315],
      [534, 317],
      [527, 314],
      [517, 291],
      [510, 272],
      [503, 258],
    ];
    const fg = (x, y) => 25.6 + 2.1 * Math.sin(((y - 242) * Math.PI) / 75);
    d.skin("fork-guards", guard, s, fg, { thickness: 4, n: 4 });
    d.skin(
      "rallyRed",
      [
        [499, 246],
        [504, 241],
        [510, 242],
        [514, 248],
        [514, 252],
        [504, 255],
      ],
      s,
      fg,
      { offset: 0.23, owner: "fork-guards" },
    );
    d.skin(
      "rallyTeal",
      [
        [507, 258],
        [514, 259],
        [530, 283],
        [536, 298],
        [538, 307],
        [532, 306],
        [521, 284],
      ],
      s,
      fg,
      { offset: 0.23, owner: "fork-guards" },
    );
    d.skin(
      "rallyAmber",
      [
        [524, 283],
        [526, 282],
        [534, 297],
        [532, 300],
      ],
      s,
      fg,
      { offset: 0.42 },
    );
    d.bolt(535, 311, 28 * s, s, 1.3);
  }
  for (const [x, y] of [
    [451, 145],
    [467, 170],
  ])
    d.rod("rallySteel", [x, y, -25], [x, y, 25], 4.7, 4.7, 22);
  d.tube(
    "rallyBlack",
    [
      [517, 318, -18],
      [518, 292, -20],
      [508, 269, -22],
      [493, 235, -27],
      [471, 200, -37],
      [453, 181, -39],
      [441, 141, -17],
      [416, 120, -48],
    ],
    1.25,
    42,
  );
  d.oval("rallyCast", [520, 327, -15], [5.0, 7.3, 3.0], [0, 0, 0.22]);
  d.rod("rallySteel", [546, 323, -18], [522, 337, -18], 2.7, 2.7);
  d.oval("rallyCast", [198, 314, 21], [6.1, 4.1, 2.4], [0, 0, -0.55]);
  // Front fender sits high under the headlights, with its own rear section.
  const crown = [
    [452, 188, 9, 1.6],
    [462, 175, 14, 3.9],
    [484, 168, 18, 4.8],
    [511, 170, 17.5, 3.9],
    [543, 174, 15, 3.3],
    [563, 181, 12.5, 2.5],
    [579, 193, 8.7, 1.7],
    [593, 209, 2, 1],
  ];
  const path = new THREE.CatmullRomCurve3(
    crown.map(([x, y, w]) => new THREE.Vector3(x, y, w)),
    false,
    "centripetal",
  );
  const fender = (u, v, raise = 0) => {
    const p = path.getPoint(u),
      t = v * 2 - 1;
    return [
      p.x,
      p.y + (2.9 + 1.4 * Math.sin(u * Math.PI)) * t * t + raise,
      p.z * t,
    ];
  };
  d.grid("fender", 42, 18, fender);
  d.grid(
    "rallyRed",
    42,
    10,
    (u, v) =>
      fender(
        u * 0.94 + 0.02,
        0.5 + (v - 0.5) * (0.57 + 0.18 * Math.sin(u * Math.PI)),
        -0.2,
      ),
    "fender",
  );
  for (const s of [-1, 1])
    d.grid(
      "rallyTeal",
      14,
      4,
      (u, v) => fender(0.68 + u * 0.16, 0.5 + s * (0.28 + v * 0.1), -0.31),
      "fender",
    );
}
function tower(b, d) {
  d.loft("rallyBlack", [
    [493, 147, 159, 15],
    [506, 143, 160, 16],
    [514, 146, 156, 13],
    [515, 150, 153, 9],
  ]);
  // Two independent low projector pods flank the central navigation tower.
  d.loft("nose", [
    [426, 132, 151, 20],
    [443, 130, 158, 28],
    [473, 126, 164, 33],
    [493, 124, 161, 35],
    [504, 129, 155, 32],
    [510, 137, 147, 23],
  ]);
  for (const s of [-1, 1]) {
    const w = (x, y) =>
      24 + 0.24 * (x - 428) - (0.017 * (x - 468) ** 2) / 8 + 0.075 * (y - 142);
    d.skin(
      "rallyTeal",
      [
        [434, 134],
        [462, 127],
        [484, 125],
        [481, 142],
        [466, 142],
        [447, 141],
      ],
      s,
      w,
      { offset: 0.4, owner: "nose" },
    );
    d.skin(
      "rallyBlack",
      [
        [468, 148],
        [481, 145],
        [489, 149],
        [483, 154],
        [472, 155],
      ],
      s,
      w,
      { offset: 0.8, owner: "nose" },
    );
    const shape = [
      [3, 145],
      [6, 139],
      [15, 134],
      [27, 133],
      [32, 135],
      [32, 141],
      [29, 148],
      [18, 152],
      [7, 152],
    ];
    const section = (y, z, back) => [
      513.5 - (y - 143) * 0.08 - 0.035 * z - back,
      y,
      z * s,
    ];
    const panel = (k, scale, back) => {
      const center = [19, 143];
      d.grid(k, shape.length, 2, (u, v) => {
        const n = Math.min(shape.length - 1, Math.floor(u * shape.length)),
          a = shape[n],
          next = shape[(n + 1) % shape.length],
          q = u * shape.length - n;
        const z =
          center[0] + (a[0] + (next[0] - a[0]) * q - center[0]) * v * scale;
        const y =
          center[1] + (a[1] + (next[1] - a[1]) * q - center[1]) * v * scale;
        return section(y, z, back);
      });
    };
    panel("rallyBlack", 1.0, -0.4);
    panel("rallyLens", 0.82, -1.1);
    panel("rallyWasher", 0.65, -1.6);
    const eye = section(142.6, 22, -2.1);
    d.oval("rallyLamp", eye, [1.8, 3.4, 4.2], [0, 0.09 * s, 0]);
    d.rod("rallyBlack", [474, 156, 26 * s], [477, 157, 46 * s], 1.55, 1.35);
    d.oval("rallyLens", [478, 157, 50 * s], [3.4, 1.5, 5], [0, 0, -0.1]);
    d.oval("rallyAmber", [480, 157, 50 * s], [1.05, 0.83, 3.1]);
  }
  d.loft("rallyBlack", [
    [462, 143, 154, 19],
    [473, 118, 154, 24],
    [479, 96, 146, 19],
    [487, 105, 144, 23],
    [493, 130, 144, 16],
  ]);
  d.tube(
    "rallySteel",
    [
      [437, 146, -15],
      [454, 136, -18],
      [470, 107, -14],
      [478, 97, -10],
    ],
    2.1,
  );
  d.tube(
    "rallySteel",
    [
      [437, 146, 15],
      [454, 136, 18],
      [470, 107, 14],
      [478, 97, 10],
    ],
    2.1,
  );
  // Windscreen flares around the optics at its foot. The middle bows ahead
  // of each edge, catching distinct highlights in the front and 3/4 views.
  const wind = (u, v) => {
    const t = 2 * v - 1;
    const y =
      53 + u * 86 + 5.3 * Math.abs(t) ** 2 * (1 - u) - 1.3 * Math.abs(t) * u;
    const half = 17.3 + u * 16 + 3.4 * Math.sin(u * Math.PI);
    return [
      497 + u * 15 - 7.5 * t * t - 1.8 * Math.sin(u * Math.PI),
      y,
      t * half,
    ];
  };
  d.grid("rallyScreen", 27, 26, wind);
  for (const edge of [0, 1])
    d.tube(
      "rallyWindrim",
      Array.from({ length: 14 }, (_, i) => wind(i / 13, edge)),
      0.55,
      20,
    );
  d.tube(
    "rallyWindrim",
    Array.from({ length: 14 }, (_, i) => wind(0, i / 13)),
    0.55,
    20,
  );
  for (const s of [-1, 1]) {
    d.rod("rallyBlack", [477, 129, 20 * s], [495, 121, 27 * s], 1.8, 2.0);
    d.bolt(494, 121, 27 * s, s, 1.6);
  }
  // A rectangular TFT faces the rider on an independent support.
  d.oval("rallyBlack", [478, 99, 0], [5.1, 12.4, 17.2], [0, 0, -0.45]);
  const rect = (key, x, cy, w, h) =>
    d.grid(key, 4, 4, (u, v) => [
      x + (v - 0.5) * 3.6,
      cy + (v - 0.5) * h,
      (u - 0.5) * w,
    ]);
  rect("rallyWasher", 474.6, 100, 31.6, 17.7);
  rect("rallyTft", 473.8, 100, 27, 13.9);
  rect("rallyLamp", 473.5, 100, 15, 0.75);
  d.tube(
    "rallySteel",
    [
      [431, 132, -14],
      [424, 121, -19],
      [418, 120, -38],
      [412, 114, -54],
      [406, 103, -69],
      [407, 103, -87],
    ],
    2.4,
  );
  d.tube(
    "rallySteel",
    [
      [431, 132, 14],
      [424, 121, 19],
      [418, 120, 38],
      [412, 114, 54],
      [406, 103, 69],
      [407, 103, 87],
    ],
    2.4,
  );
  for (const s of [-1, 1]) {
    d.rod("rallyRubber", [407, 102, 70 * s], [407, 102, 91 * s], 2.8, 2.8);
    d.rod("rallyCast", [402, 104, 91 * s], [401, 104, 95 * s], 2.7, 2.3);
    d.tube(
      "rallyMetal",
      [
        [405, 103, 58 * s],
        [399, 104, 65 * s],
        [397, 104, 79 * s],
        [396, 106, 86 * s],
      ],
      1.25,
    );
    d.tube(
      "rallyBlack",
      [
        [410, 101, 63 * s],
        [409, 86, 61 * s],
        [405, 71, 71 * s],
        [403, 60, 75 * s],
      ],
      1.15,
      20,
    );
    d.oval(
      "rallyBlack",
      [403, 48, 74 * s],
      [3.5, 14, 10.4],
      [0, -0.2 * s, -0.18],
    );
    d.oval(
      "rallyLens",
      [401, 48.5, 74 * s],
      [2.15, 12.2, 9.1],
      [0, -0.2 * s, -0.18],
    );
    d.grid("handguards", 19, 8, (u, v) => [
      398 + 7.3 * Math.sin(u * Math.PI) + 3.0 * v,
      104 - 9 * Math.sin(u * Math.PI) - v * 6.5 + (1 - u) * 2,
      (52 + u * 48) * s,
    ]);
    d.rod("rallyBlack", [403, 105, 37 * s], [415, 106, 45 * s], 2.3, 2.6);
  }
  d.tube(
    "rallyRubber",
    [
      [409, 103, 57],
      [427, 114, 42],
      [449, 119, 24],
      [453, 144, 16],
    ],
    1.5,
  );
}

function motor(b, drawing) {
  let d = componentTools(b, drawing, "cooling");
  // Separate split radiators occupy the space between the 49 mm fork legs,
  // the two fuel lobes and the forward-facing intake openings.
  for (const side of [-1, 1]) {
    const edge = (u, v, offset) => [
      439 + u * 5 - v * 24 + offset,
      172 + v * 76,
      (10 + u * 24) * side,
    ];
    d.grid("rallyBlack", 8, 10, (u, v) => edge(u, v, 0));
    d.grid("rallyBlack", 8, 10, (u, v) => edge(u, v, -4));
    for (let i = 0; i <= 19; i++)
      d.rod(
        "rallyCast",
        edge(0, i / 19, 0.5),
        edge(1, i / 19, 0.5),
        0.48,
        0.48,
        8,
      );
    for (const u of [0, 1])
      d.rod("rallyBlack", edge(u, 0, 0.5), edge(u, 1, 0.5), 1.45, 1.45, 12);
    d.tube(
      "rallyBlack",
      [
        [421, 245, 24 * side],
        [414, 250, 23 * side],
        [384, 249, 22 * side],
        [371, 259, 22 * side],
        [359, 260, 22 * side],
      ],
      2.9,
    );
  }
  d.loft("rallyCast", [
    [350, 279, 307, 19],
    [365, 270, 307, 24],
    [377, 269, 308, 19],
    [385, 278, 306, 15],
    [387, 290, 303, 12],
  ]);
  d = componentTools(b, drawing, "engine");
  const frame = componentTools(b, drawing, "frame");
  const swingarm = componentTools(b, drawing, "swingarm");
  // The single-cylinder engine sits inside two frame cradles and ahead of
  // the swingarm pivot. The two cases and the exhaust differ on each side.
  d.loft("rallyCast", [
    [285, 280, 291, 13],
    [297, 265, 307, 22],
    [320, 253, 311, 26],
    [343, 250, 312, 27],
    [360, 260, 306, 22],
    [371, 277, 292, 12],
  ]);
  d.loft("rallyCase", [
    [311, 250, 266, 16],
    [319, 233, 270, 19],
    [332, 221, 266, 21],
    [351, 229, 266, 19],
    [357, 242, 260, 15],
  ]);
  d.loft("rallyCast", [
    [318, 232, 241, 18],
    [328, 221, 237, 20],
    [348, 220, 234, 21],
    [358, 231, 240, 16],
  ]);
  for (const s of [-1, 1]) {
    const xx = s > 0 ? 344 : 324,
      yy = s > 0 ? 287 : 285,
      rr = s > 0 ? 19 : 15;
    d.disc("rallyCast", xx, yy, 25 * s, rr + 2, 6, 38);
    d.disc("rallyCase", xx, yy, 29 * s, rr, 4, 38);
    d.disc("rallyMetal", xx, yy, 31 * s, rr - 3.2, 1.7, 36);
    if (s < 0) {
      d.disc("rallyCase", xx, yy, 32.2 * s, 6, 1.7, 24);
      d.disc("rallyWasher", xx, yy, 33.5 * s, 2, 1, 8);
    }
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8;
      d.bolt(
        xx + (rr + 2) * Math.cos(a),
        yy + (rr + 2) * Math.sin(a),
        29 * s,
        s,
        1.16,
      );
    }
    for (let i = 0; i < 5; i++)
      d.tube(
        "rallyCase",
        [
          [319 + i * 5, 238, 20 * s],
          [323 + i * 4.8, 249, 21 * s],
          [323 + i * 4.5, 256, 20 * s],
        ],
        0.85,
        9,
      );
    d.tube(
      "rallySteel",
      [
        [454, 161, 16 * s],
        [436, 176, 25 * s],
        [417, 192, 26 * s],
        [384, 206, 28 * s],
        [346, 224, 27 * s],
        [304, 260, 24 * s],
        [292, 289, 24 * s],
        [296, 313, 24 * s],
        [331, 321, 22 * s],
        [367, 318, 23 * s],
        [398, 284, 26 * s],
        [420, 223, 26 * s],
        [446, 178, 19 * s],
      ],
      3.6,
      44,
    );
    frame.tube(
      "rallySteel",
      [
        [303, 275, 25 * s],
        [279, 249, 23 * s],
        [242, 213, 19 * s],
        [187, 175, 14 * s],
      ],
      2.65,
      26,
    );
    const arm = [
      [170, 320],
      [185, 314],
      [226, 301],
      [267, 288],
      [289, 281],
      [299, 283],
      [299, 291],
      [293, 297],
      [258, 305],
      [218, 317],
      [182, 330],
      [169, 331],
    ];
    swingarm.skin("rallyMetal", arm, s, () => 21.7, { thickness: 5.2, n: 3 });
    d.skin(
      "rallyAxle",
      [
        [171, 323],
        [209, 311],
        [250, 298],
        [284, 289],
        [295, 287],
        [293, 291],
        [250, 304],
        [181, 326],
      ],
      s,
      () => 22.2,
      { n: 3 },
    );
    d.disc("rallyAxle", 176, 325, 23 * s, 5, 2.2, 10);
    d.disc("rallySteel", 176, 325, 24 * s, 3.2, 1.4, 8);
    d.bolt(295, 287, 23 * s, s, 2.15);
    d.rod("rallyAxle", [295, 299, 25 * s], [292, 310, 39 * s], 2, 2.3);
    d.rod("rallyMetal", [292, 310, 35 * s], [294, 310, 50 * s], 2.3, 2.3, 8);
    for (let i = 0; i < 5; i++)
      d.rod(
        "rallyWasher",
        [293, 309.6, (37 + i * 2.4) * s],
        [293, 309.6, (37.9 + i * 2.4) * s],
        2.5,
        2.5,
        9,
      );
  }
  d = componentTools(b, drawing, "rear-suspension");
  d.rod("rallyChrome", [273, 279, 0], [312, 219, 0], 2.6, 2.9);
  const coil = [];
  for (let i = 0; i <= 85; i++) {
    const t = i / 85,
      a = t * 7.4 * tau;
    coil.push([
      277 + t * 31 + 3.6 * Math.cos(a),
      274 - 46 * t + 2.7 * Math.cos(a),
      4.3 * Math.sin(a),
    ]);
  }
  d.tube("rallyRed", coil, 1.45, 96);
  d.rod("rallyGold", [290, 241, -9], [296, 227, -11], 4.5, 4.5);
  d = componentTools(b, drawing, "drivetrain");
  const chain = [];
  for (let i = 0; i <= 22; i++) {
    const a = -Math.PI / 2 - (i * Math.PI) / 22;
    chain.push([176 + 28.0 * Math.cos(a), 325 + 28.0 * Math.sin(a), -20.6]);
  }
  for (let i = 0; i <= 14; i++) {
    const a = Math.PI / 2 - (i * Math.PI) / 14;
    chain.push([307 + 8.9 * Math.cos(a), 292 + 8.9 * Math.sin(a), -20.6]);
  }
  chain.push(chain[0]);
  for (let i = 1; i < chain.length; i++)
    d.rod("rallySteel", chain[i - 1], chain[i], 1.03, 1.03, 8);
  for (const s of [-1, 1])
    for (let i = 0; i < 26; i++) {
      const t = i / 25;
      d.disc(
        "rallyAxle",
        176 + 131 * t,
        325 + (292 - 325) * t + (28 - 19.1 * t) * s,
        -21.55,
        1.02,
        0.58,
        8,
      );
    }
  d.tube(
    "rallyBlack",
    [
      [163, 293, -21],
      [187, 292, -21],
      [255, 282, -23],
      [270, 280, -20],
    ],
    1.8,
  );
  d.tube(
    "rallySteel",
    [
      [294, 302, -27],
      [280, 321, -30],
      [232, 338, -29],
      [226, 339, -34],
    ],
    1.9,
    14,
  );
  d.tube(
    "rallyRubber",
    [
      [314, 247, 24],
      [299, 261, 26],
      [293, 282, 27],
    ],
    1.3,
  );
  d = componentTools(b, drawing, "exhaust");
  // Heat-discoloured stainless front pipe wraps beneath the case then runs
  // into the high right silencer. Its mouth faces back and slightly upward.
  d.tube(
    "rallyExhaust",
    [
      [359, 245, 8],
      [374, 256, 15],
      [385, 277, 20],
      [380, 303, 20],
      [367, 315, 19],
      [347, 320, 20],
      [314, 322, 22],
      [290, 324, 26],
      [270, 320, 29],
      [254, 308, 34],
      [237, 295, 38],
    ],
    4,
    38,
  );
  for (const [x, y, z] of [
    [309, 322, 22],
    [272, 321, 29],
    [248, 305, 35],
  ])
    d.rod(
      "rallyMetal",
      [x - 1, y + 0.1, z],
      [x + 0.75, y - 0.1, z],
      4.5,
      4.5,
      18,
    );
  d.rod("rallyCast", [253, 307, 34], [236, 291, 39], 6.4, 7.3, 26);
  const ring = [
    [250, 301, 35, 6.4],
    [242, 293, 38, 7.5],
    [231, 282, 39, 8.1],
    [177, 235, 43, 9.6],
    [151, 211, 45, 9.7],
    [143, 208, 45, 8.2],
  ];
  const emit = (u, v, shrink = 1, shift = 0) => {
    const f = u * (ring.length - 1),
      i = Math.min(ring.length - 2, Math.floor(f)),
      q = f - i;
    const [x, y, z, r] = ring[i].map((v, j) => v + (ring[i + 1][j] - v) * q);
    const a = v * tau;
    return [
      x - shift - r * 0.67 * Math.cos(a) * shrink,
      y - shift + r * 0.74 * Math.cos(a) * shrink,
      z + r * 0.85 * Math.sin(a) * shrink,
    ];
  };
  d.grid("muffler", 36, 40, emit);
  d.grid(
    "rallyMetal",
    5,
    42,
    (u, v) => emit(1, v, 1 - u * 0.47, -0.25 * u),
    "muffler",
  );
  d.grid("rallyBlack", 6, 40, (u, v) => emit(1, v, 0.53 * (1 - u), -2.2 * u));
  d.tube(
    "rallyMetal",
    [
      [215, 261, 39],
      [211, 252, 33],
      [220, 234, 29],
    ],
    1.65,
    16,
  );
  d.skin(
    "rallyMetal",
    [
      [208, 251],
      [213, 247],
      [222, 249],
      [238, 270],
      [242, 285],
      [236, 288],
      [227, 280],
      [217, 263],
    ],
    1,
    () => 46,
    { thickness: 1.1 },
  );
  d.bolt(217, 255, 47, 1, 1.1);
  d.bolt(236, 280, 47, 1, 1.1);
  // Road equipment is present on the homologated RE photographed by KOVE.
  d.tube(
    "rallySteel",
    [
      [160, 162, 0],
      [143, 163, 0],
      [127, 171, 0],
      [110, 188, 0],
    ],
    2.2,
  );
  d.skin(
    "rallyBlack",
    [
      [151, 160],
      [148, 165],
      [134, 169],
      [119, 181],
      [108, 197],
      [100, 204],
      [104, 185],
      [116, 169],
      [128, 160],
    ],
    1,
    () => 7,
    { thickness: 14 },
  );
  d.loft("rallyTail", [
    [122, 158, 162, 8],
    [132, 157, 162, 12],
    [147, 158, 161, 10],
  ]);
  d.grid("rallyBlack", 3, 3, (u, v) => [
    108 - 6 * v,
    176 + 19 * v,
    18 * (2 * u - 1),
  ]);
  for (const s of [-1, 1]) {
    d.rod("rallyBlack", [128, 163, 7 * s], [125, 164, 22 * s], 0.95, 0.95);
    d.oval("rallyLens", [123, 165, 24 * s], [3.1, 1.5, 2.6]);
  }
}
export function buildKove450RallyModel() {
  const b = studioBuilder();
  materials(b);
  const d = rallyTools(b);
  addRallyWheels(b);
  motor(b, d);
  panels(b, d);
  b.mechanic("front-suspension", () => suspension(d));
  tower(b, d);
  b.finish();
  b.root.name = "KOVE 450 RALLY RE · Colombia 2027";
  return {
    root: b.root,
    parts: b.parts,
    dispose: b.dispose,
    description:
      "Reconstrucción exterior de la KOVE 450 RALLY Regular Edition roja. Perfiles, frontal, trasera y tres cuartos de la galería KOVE, calibrados a la batalla de 1.490 mm. La foto de fábrica identifica la versión sin fechar la unidad.",
  };
}
