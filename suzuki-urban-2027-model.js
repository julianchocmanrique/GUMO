import { studioBuilder } from "./r6-studio-model.js";
import { tau } from "./kove-450-rally-geometry.js";
import { studioProfile, studioSideLettering } from "./studio-profile-tools.js";
import { studioCompactWheel } from "./studio-compact-wheel.js";
import { mountStudioBody } from "./studio-body-asset.js";

const streetBody = "assets/models/suzuki-burgman-street-125-2027-body.glb";
const engineReference = {
  label: "Suzuki Global · Motor SEP y transmisión",
  url: "https://www.globalsuzuki.com/motorcycle/smgs/products/2027burgman-street-125/pdf/product_catalog.pdf#page=4",
};
const burgmanCoolingReference = {
  label: "Suzuki Colombia · Catálogo Burgman 15",
  url: "https://www.suzuki.com.co/sites/default/files/2026-09/CATALOGO%20SUZUKI%20B15%20V2%2002%2006%202026%20%281%29.pdf#page=1",
};
const fillerReference = {
  label: "Suzuki Global · Tapón bajo el piloto trasero",
  url: "https://www.globalsuzuki.com/motorcycle/smgs/products/digitalbook/2027burgman-street-125/pdf/9.pdf#page=1",
};

// Suzuki Colombia cutout elevations, measured separately for each reference.
// Widths and axle heights use the tires from the Colombian catalog.
const address = {
  rear: [95, 260],
  front: [407, 265],
  ground: 325,
  wheelbase: 1.26,
  rims: [14, 14],
  tires: [
    [0.09, 0.9],
    [0.08, 0.9],
  ],
  discs: [0, 0.19],
  spokes: 5,
  color: 0x20262a,
  seat: [
    [66, 117, 127, 13],
    [101, 120, 135, 36],
    [143, 127, 144, 40],
    [189, 135, 156, 44],
    [228, 139, 167, 44],
    [257, 151, 175, 33],
    [268, 169, 176, 19],
  ],
  flank: [
    [35, 116],
    [70, 124],
    [112, 133],
    [147, 145],
    [194, 160],
    [229, 170],
    [251, 184],
    [263, 233],
    [249, 257],
    [226, 254],
    [200, 238],
    [179, 218],
    [146, 199],
    [103, 182],
    [63, 161],
    [42, 146],
  ],
  floor: [
    [208, 248, 274, 25],
    [251, 247, 285, 49],
    [287, 251, 288, 48],
    [321, 250, 286, 46],
    [340, 239, 275, 33],
    [349, 219, 250, 25],
  ],
  inner: [
    [263, 244],
    [286, 249],
    [300, 217],
    [310, 160],
    [323, 112],
    [349, 114],
    [369, 139],
    [348, 159],
    [340, 223],
    [343, 252],
    [332, 275],
    [282, 276],
  ],
  shield: [
    [310, 97],
    [337, 99],
    [367, 112],
    [386, 124],
    [408, 145],
    [417, 169],
    [396, 184],
    [374, 196],
    [354, 225],
    [340, 253],
    [315, 247],
    [304, 224],
    [312, 176],
  ],
  frontRibs: [
    [11, 97, 327],
    [28, 117, 366],
    [34, 143, 406],
    [31, 169, 414],
    [23, 186, 395],
    [13, 203, 379],
  ],
  fender: [
    [353, 193, 200, 24],
    [378, 179, 197, 33],
    [403, 184, 202, 35],
    [428, 195, 210, 28],
    [460, 208, 213, 10],
  ],
  bar: [316, 70, 67],
  shock: [115, 188],
  exhaust: [
    [54, 228],
    [70, 217],
    [116, 226],
    [161, 248],
    [192, 257],
    [180, 280],
    [154, 282],
    [111, 267],
    [76, 250],
    [56, 240],
  ],
  lamp: [0.22, 0.48, 0.66],
  logo: [139, 163, "Address"],
  tail: [44, 138],
};
const avenis = {
  rear: [97, 270],
  front: [412, 265],
  ground: 325,
  wheelbase: 1.265,
  rims: [10, 12],
  tires: [
    [0.09, 1],
    [0.09, 0.9],
  ],
  discs: [0, 0.19],
  spokes: 5,
  color: 0x25272b,
  accent: 0xc0272d,
  seat: [
    [66, 113, 124, 13],
    [104, 114, 135, 35],
    [149, 120, 144, 40],
    [193, 133, 157, 44],
    [234, 138, 170, 47],
    [263, 149, 178, 37],
    [276, 172, 181, 21],
  ],
  flank: [
    [31, 117],
    [66, 125],
    [133, 135],
    [178, 150],
    [219, 161],
    [248, 169],
    [266, 188],
    [275, 231],
    [243, 253],
    [209, 239],
    [183, 228],
    [151, 203],
    [117, 189],
    [78, 174],
    [52, 157],
  ],
  floor: [
    [204, 244, 267, 26],
    [247, 238, 272, 45],
    [278, 242, 279, 47],
    [319, 243, 280, 42],
    [350, 226, 266, 34],
    [361, 208, 242, 22],
  ],
  inner: [
    [256, 232],
    [293, 240],
    [311, 224],
    [313, 168],
    [314, 108],
    [335, 98],
    [374, 131],
    [376, 188],
    [355, 236],
    [347, 267],
    [284, 272],
  ],
  shield: [
    [313, 88],
    [344, 94],
    [373, 112],
    [404, 133],
    [430, 151],
    [427, 169],
    [432, 192],
    [412, 210],
    [390, 218],
    [366, 250],
    [334, 241],
    [322, 205],
    [322, 148],
  ],
  frontRibs: [
    [10, 83, 327],
    [26, 108, 362],
    [38, 135, 407],
    [34, 166, 424],
    [27, 192, 423],
    [17, 213, 404],
  ],
  fender: [
    [355, 200, 209, 23],
    [381, 186, 205, 35],
    [406, 188, 207, 36],
    [434, 203, 215, 29],
    [467, 222, 227, 11],
  ],
  bar: [314, 66, 65],
  shock: [131, 204],
  exhaust: [
    [47, 259],
    [65, 243],
    [113, 246],
    [155, 250],
    [204, 256],
    [199, 279],
    [169, 286],
    [112, 290],
    [65, 283],
    [47, 275],
  ],
  lamp: [0.6, 0.83, 0.76],
  logo: [142, 176, "AVENIS"],
  tail: [42, 147],
};
const burgman15 = {
  rear: [101, 269],
  front: [426, 267],
  ground: 325,
  wheelbase: 1.315,
  rims: [14, 14],
  tires: [
    [0.13, 0.7],
    [0.11, 0.8],
  ],
  discs: [0.2, 0.22],
  spokes: 5,
  split: true,
  color: 0x93999e,
  seat: [
    [64, 110, 125, 17],
    [106, 112, 131, 40],
    [147, 114, 144, 47],
    [184, 134, 158, 47],
    [222, 136, 164, 46],
    [259, 154, 178, 38],
    [278, 180, 190, 21],
  ],
  flank: [
    [42, 121],
    [85, 127],
    [129, 134],
    [174, 147],
    [213, 161],
    [266, 179],
    [292, 200],
    [304, 219],
    [277, 245],
    [243, 248],
    [212, 231],
    [185, 207],
    [155, 190],
    [116, 175],
    [66, 160],
    [50, 146],
  ],
  floor: [
    [202, 241, 273, 30],
    [240, 230, 288, 53],
    [286, 232, 292, 57],
    [326, 224, 293, 56],
    [353, 206, 275, 45],
    [374, 184, 237, 31],
  ],
  inner: [
    [249, 234],
    [279, 202],
    [331, 176],
    [320, 129],
    [307, 96],
    [336, 85],
    [379, 126],
    [396, 167],
    [370, 201],
    [361, 249],
    [337, 279],
    [287, 278],
  ],
  shield: [
    [315, 84],
    [345, 86],
    [374, 98],
    [404, 119],
    [433, 142],
    [447, 166],
    [437, 177],
    [420, 187],
    [405, 208],
    [383, 208],
    [363, 197],
    [342, 176],
    [334, 148],
  ],
  frontRibs: [
    [9, 78, 332],
    [36, 96, 375],
    [48, 125, 420],
    [47, 151, 444],
    [37, 176, 438],
    [29, 195, 416],
    [17, 211, 397],
  ],
  fender: [
    [370, 208, 220, 21],
    [392, 201, 216, 34],
    [423, 199, 217, 39],
    [446, 204, 221, 33],
    [476, 219, 224, 12],
  ],
  bar: [311, 71, 69],
  shock: [107, 185],
  exhaust: [
    [57, 231],
    [73, 218],
    [103, 227],
    [139, 246],
    [174, 262],
    [173, 279],
    [150, 289],
    [124, 282],
    [91, 269],
    [63, 253],
  ],
  screen: [
    [6, 44, 359],
    [30, 69, 370],
    [36, 88, 383],
    [35, 112, 399],
  ],
  lamp: [0.25, 0.51, 0.84],
  logo: [131, 156, "BURGMAN 15"],
  tail: [52, 145],
};
const street = {
  rear: [99, 270],
  front: [406, 266],
  ground: 325,
  wheelbase: 1.285,
  rims: [12, 12],
  tires: [
    [0.1, 0.8],
    [0.09, 0.9],
  ],
  discs: [0, 0.19],
  spokes: 5,
  color: 0x1b314c,
  seat: [
    [68, 115, 125, 16],
    [107, 114, 137, 40],
    [150, 120, 147, 44],
    [205, 134, 160, 46],
    [235, 134, 167, 42],
    [255, 151, 174, 35],
    [265, 174, 185, 19],
  ],
  flank: [
    [19, 108],
    [53, 118],
    [101, 130],
    [147, 141],
    [193, 155],
    [236, 171],
    [256, 194],
    [267, 234],
    [237, 261],
    [211, 245],
    [175, 229],
    [144, 205],
    [109, 191],
    [61, 178],
    [32, 159],
  ],
  floor: [
    [201, 242, 267, 23],
    [240, 241, 279, 47],
    [282, 243, 286, 50],
    [324, 239, 283, 44],
    [349, 218, 270, 33],
    [368, 194, 228, 22],
  ],
  inner: [
    [253, 228],
    [289, 241],
    [320, 226],
    [329, 178],
    [331, 140],
    [308, 103],
    [337, 94],
    [372, 114],
    [394, 172],
    [372, 217],
    [350, 263],
    [318, 273],
  ],
  shield: [
    [315, 94],
    [343, 91],
    [370, 108],
    [399, 130],
    [419, 146],
    [438, 165],
    [437, 192],
    [424, 204],
    [402, 210],
    [382, 231],
    [353, 244],
    [327, 223],
    [332, 175],
    [326, 145],
  ],
  frontRibs: [
    [10, 89, 331],
    [30, 104, 366],
    [42, 135, 408],
    [41, 158, 434],
    [36, 188, 437],
    [29, 211, 413],
    [17, 231, 383],
  ],
  fender: [
    [356, 210, 221, 21],
    [379, 201, 220, 34],
    [407, 202, 220, 37],
    [432, 209, 226, 30],
    [463, 225, 229, 12],
  ],
  bar: [307, 70, 68],
  shock: [113, 219],
  exhaust: [
    [49, 248],
    [65, 239],
    [114, 241],
    [157, 250],
    [194, 264],
    [189, 282],
    [159, 291],
    [111, 292],
    [61, 279],
  ],
  screen: [
    [5, 50, 355],
    [25, 74, 366],
    [32, 106, 374],
  ],
  lamp: [0.44, 0.72, 0.76],
  logo: [91, 153, "BURGMAN"],
  tail: [31, 142],
};
const viva = {
  rear: [101, 253],
  front: [417, 248],
  ground: 321,
  wheelbase: 1.22,
  rims: [17, 17],
  tires: [
    [0.08, 0.9],
    [0.07, 0.9],
  ],
  discs: [0, 0.22],
  spokes: 5,
  color: 0x23272c,
  accent: 0x9eb72a,
  seat: [
    [59, 110, 120, 16],
    [96, 114, 129, 38],
    [142, 118, 138, 45],
    [180, 124, 148, 42],
    [215, 123, 150, 42],
    [247, 137, 157, 36],
    [256, 151, 161, 20],
  ],
  flank: [
    [28, 112],
    [68, 122],
    [117, 134],
    [170, 145],
    [217, 153],
    [242, 163],
    [252, 179],
    [276, 194],
    [245, 223],
    [224, 218],
    [199, 201],
    [165, 177],
    [116, 159],
    [65, 143],
    [46, 135],
  ],
  floor: [
    [218, 158, 176, 21],
    [256, 171, 197, 35],
    [290, 169, 203, 41],
    [317, 151, 214, 36],
    [336, 143, 203, 25],
  ],
  inner: [
    [230, 159],
    [268, 175],
    [300, 165],
    [312, 142],
    [318, 109],
    [351, 125],
    [357, 149],
    [347, 191],
    [337, 227],
    [332, 264],
    [305, 254],
    [304, 226],
    [286, 198],
    [245, 181],
  ],
  shield: [
    [317, 99],
    [337, 98],
    [365, 106],
    [384, 121],
    [404, 137],
    [404, 149],
    [390, 155],
    [365, 156],
    [350, 184],
    [340, 224],
    [329, 251],
    [315, 245],
    [314, 208],
    [320, 171],
    [313, 147],
  ],
  frontRibs: [
    [8, 91, 325],
    [22, 102, 352],
    [29, 121, 379],
    [30, 138, 401],
    [22, 156, 399],
    [16, 173, 375],
  ],
  fender: [
    [351, 171, 184, 26],
    [382, 158, 176, 31],
    [412, 157, 174, 32],
    [438, 168, 177, 26],
    [463, 181, 184, 13],
  ],
  bar: [312, 68, 66],
  shock: [146, 170],
  chain: true,
  exhaust: [
    [52, 218],
    [65, 207],
    [90, 213],
    [125, 230],
    [161, 246],
    [203, 255],
    [205, 270],
    [172, 279],
    [134, 267],
    [91, 253],
    [64, 235],
  ],
  lamp: [0.12, 0.44, 0.68],
  logo: [131, 151, "VIVA FI"],
  tail: [40, 132],
};
const editions = {
  "suzuki-address-nm-2027-co": address,
  "suzuki-avenis-2027-co": avenis,
  "suzuki-burgman-15-2027-co": burgman15,
  "suzuki-burgman-street-125-2027-co": street,
  "suzuki-viva-fi-abs-2027-co": viva,
};

function materials(b, e) {
  for (const [id, label, color] of [
    ["center", e.chain ? "Cubierta central" : "Plataforma central", 0x292d30],
    ["left-panel", "Pasta izquierda", e.color],
    ["right-panel", "Pasta derecha", e.color],
    ["nose", "Frontal", e.color],
    ["tail", "Colín", e.color],
    ["fender", "Guardabarros delantero", e.color],
    ["front-rim", "Rin delantero", 0x2b2d32],
    ["rear-rim", "Rin trasero", 0x2b2d32],
    ["seat", "Tapizado del asiento", 0x292b2e],
    ["muffler", "Protector del escape", e === burgman15 ? 0x8e969e : 0x515658],
  ])
    b.paint(id, label, color, {
      roughness: id === "seat" ? 0.8 : e === street ? 0.39 : 0.32,
      metalness: id.includes("rim") ? 0.5 : 0.14,
      clearcoat: id === "seat" ? 0 : e === street ? 0.29 : 0.43,
    });
  for (const [id, c, m, r] of [
    ["black", 0x1e2325, 0.12, 0.65],
    ["frame", 0x2f3337, 0.37, 0.51],
    ["inner", 0x34383b, 0.07, 0.73],
    ["tire", 0x292b2e, 0.03, 0.87],
    ["tread", 0x1e2022, 0.02, 0.86],
    ["hardware", 0xa1a7a9, 0.68, 0.34],
    ["carrier", 0x3b4043, 0.53, 0.43],
    ["rotor", 0xa6a8a9, 0.73, 0.38],
    ["blackSteel", 0x4a4d50, 0.59, 0.44],
    ["case", 0x565b5e, 0.59, 0.42],
    ["pipe", 0x8d8274, 0.73, 0.39],
    ["spring", 0x878c8c, 0.54, 0.4],
    ["rubber", 0x282a2c, 0.025, 0.77],
    ["mirror", 0x8a959b, 0.77, 0.28],
    ["lens", 0xaec4cf, 0.6, 0.25],
    ["light", 0xcfdce2, 0.35, 0.27],
    ["red", 0x9f2027, 0.21, 0.38],
    ["orange", 0xc47528, 0.17, 0.4],
    [
      "graphic",
      e.accent || (e === burgman15 ? 0xa7a9a8 : 0x687481),
      0.17,
      0.54,
    ],
  ])
    b.material(id, c, m, r);
  b.material("glass", e === street ? 0x37434f : 0x7d9aaa, 0.12, 0.27, {
    opacity: e === street ? 0.72 : 0.49,
    transparent: true,
    depthWrite: false,
  });
  b.grain(b.mats.seat, 7, 4, 0.00014);
}

function exterior(b, d, e, sculpted) {
  const flank = (x, y) =>
    35 +
    14 * Math.exp(-((x - 170) ** 2 + (y - 172) ** 2) / 10100) -
    Math.max(0, y - 212) * 0.13;
  const shield = (x, y) =>
    29 +
    15 * Math.exp(-((x - 381) ** 2 + (y - 162) ** 2) / 8000) -
    Math.max(0, y - 213) * 0.13;
  d.loft("seat", e.seat, 0.45);
  d.loft(
    "tail",
    e.seat.slice(0, 4).map(([x, y, l, z]) => [x - 3, l - 3, l + 11, z * 0.94]),
    0.51,
  );
  d.loft("center", e.floor, 0.49);
  d.loft("fender", e.fender, 0.48);
  const [tx, ty] = e.tail;
  d.loft(
    "black",
    [
      [tx - 22, ty + 92, ty + 101, 10],
      [tx - 9, ty + 66, ty + 91, 21],
      [tx + 4, ty + 29, ty + 70, 23],
      [tx + 25, ty + 13, ty + 41, 25],
    ],
    0.5,
  );
  if (sculpted) {
    for (const s of [-1, 1]) {
      d.skin(
        "inner",
        e.inner,
        s,
        (x, y) => 24 + 7 * Math.exp(-((x - 325) ** 2 + (y - 188) ** 2) / 5000),
        { n: 7, thickness: 6, owner: "center" },
      );
      d.oval("orange", [366, 186, s * 42], [6, 6, 1.55], [0, 0, 0], "nose");
      d.tube(
        "black",
        [
          [24, 110, s * 23],
          [48, 108, s * 36],
          [83, 118, s * 42],
          [117, 138, s * 44],
        ],
        3.1,
        24,
        "tail",
      );
      d.rod("black", [142, 216, s * 40], [169, 228, s * 43], 4.4, 4.3, 12);
      d.rod("hardware", [145, 216, s * 42], [167, 225, s * 45], 2.1, 1.9, 12);
      for (let i = 0; i < 8; i++)
        d.rod(
          "rubber",
          [251 + i * 9, 243, s * 27],
          [250 + i * 9, 248, s * 39],
          0.77,
          0.64,
          9,
          "center",
        );
    }
    windscreen(d, e);
    return;
  }
  for (const s of [-1, 1]) {
    const side = s === 1 ? "right-panel" : "left-panel";
    d.skin(side, e.flank, s, flank, { n: 8, thickness: 6.7 });
    d.skin("nose", e.shield, s, shield, { n: 7, thickness: 6 });
    d.skin(
      "inner",
      e.inner,
      s,
      (x, y) => 25 + 6 * Math.exp(-((x - 326) ** 2 + (y - 188) ** 2) / 5200),
      { n: 6, thickness: 7, owner: "center" },
    );
    const [lx, ly, words] = e.logo;
    studioSideLettering(b, d, {
      id: "side-name",
      text: words,
      side: s,
      owner: side,
      x: lx,
      y: ly,
      width: e === burgman15 ? 74 : 57,
      height: 13,
      slant: e === street ? 7 : 18,
      shell: flank,
    });
    d.skin(
      "graphic",
      [
        [lx - 20, ly - 9],
        [lx + 1, ly - 8],
        [lx + 59, ly + 20],
        [lx + 75, ly + 30],
        [lx + 49, ly + 26],
        [lx + 14, ly + 10],
      ],
      s,
      flank,
      { offset: 0.61, owner: side, n: 5 },
    );
    if (e.accent)
      d.skin(
        "graphic",
        [
          [lx + 12, ly + 15],
          [lx + 29, ly + 20],
          [lx + 32, ly + 25],
          [lx + 68, ly + 38],
          [lx + 47, ly + 35],
          [lx + 31, ly + 30],
        ],
        s,
        flank,
        { offset: 0.67, owner: side, n: 5 },
      );
    d.oval("red", [tx, ty, s * 22], [7.4, 5.2, 22], [0, 0, 0.33], "tail");
    d.oval(
      "lens",
      [tx + 3, ty + 5, s * 21],
      [5.3, 2, 16],
      [0, 0, 0.32],
      "tail",
    );
    if (e !== viva)
      d.oval(
        "orange",
        [e.front[0] - 46, e.front[1] - 116, s * 43],
        [6, 6, 1.5],
      );
    if (!e.chain)
      for (let i = 0; i < 7; i++) {
        d.rod(
          "rubber",
          [259 + i * 9, 246, s * 34],
          [258 + i * 9, 249, s * 44],
          0.93,
          0.84,
          8,
          "center",
        );
      }
  }
  const p = (u, v, l = 0) => {
    const a = v * (e.frontRibs.length - 1),
      i = Math.min(e.frontRibs.length - 2, Math.floor(a)),
      f = a - i;
    const [w, y, x] = e.frontRibs[i].map(
      (p, k) => p + f * (e.frontRibs[i + 1][k] - p),
    );
    return [x + (1 - u * u) * 7 + l, y + (u * u - 1) * 2, u * w];
  };
  d.grid("nose", 28, 28, (u, v) => p(2 * u - 1, v));
  d.grid("black", 19, 21, (u, v) => p(2 * u - 1, v, -12), "nose");
  for (const side of [-1, 1]) {
    d.grid("nose", 4, 23, (u, v) => p(side, v, -12 * u));
    if (e === address || e === viva) continue;
    const [first, last, width] = e.lamp;
    const optic = (u, v, lift) => {
      const arc = e === avenis ? 0.085 * u : 0.11 * u * u;
      const inner = first + arc + 0.047 * Math.abs(v - 0.5);
      const outer = last + arc - (e === avenis ? 0.12 : 0.08) * u;
      return p(side * (0.075 + u * width), inner + v * (outer - inner), lift);
    };
    d.grid("black", 15, 11, (u, v) => optic(u, v, 1.5), "nose");
    d.grid(
      "lens",
      14,
      10,
      (u, v) => optic(0.045 + u * 0.91, 0.11 + v * 0.75, 2.8),
      "nose",
    );
    d.tube(
      "light",
      [0.14, 0.38, 0.63, 0.86].map((u) => optic(u, 0.47, 3.35)),
      0.79,
      18,
      "nose",
    );
  }
  windscreen(d, e);
}

function windscreen(d, e) {
  if (e.screen) {
    d.grid(
      "glass",
      22,
      23,
      (u, v) => {
        const a = v * (e.screen.length - 1),
          i = Math.min(e.screen.length - 2, Math.floor(a)),
          f = a - i;
        const [w, y, x] = e.screen[i].map(
          (s, k) => s + (e.screen[i + 1][k] - s) * f,
        );
        return [
          x - 7 * (1 - (2 * u - 1) ** 2) * (1 - v),
          y + 3 * (2 * u - 1) ** 2,
          (2 * u - 1) * w,
        ];
      },
      "nose",
    );
    const [width, y, x] = e.screen.at(-1);
    for (const s of [-1, 1]) {
      d.rod(
        "frame",
        [x - 3, y + 4, s * width * 0.59],
        [x - 20, y + 21, s * width * 0.55],
        2.6,
        2.6,
        12,
        "nose",
      );
      d.disc("hardware", x - 3, y + 4, s * width * 0.6, 1.8, 2, 11);
    }
  }
}

function scooterEngine(b, d, e, [x, y]) {
  const large = e === burgman15;
  const cylinder = large ? [x + 38, y - 25] : [x + 30, y - 18];
  const head = [cylinder[0] + (large ? 24 : 20), cylinder[1] - 9];
  const halfWidth = large ? 29 : e === street ? 25 : 23;
  b.mechanic("engine", () => {
    d.loft(
      "case",
      [
        [x - 21, y - 8, y + 10, halfWidth * 0.75],
        [x - 11, y - 20, y + 21, halfWidth],
        [x + 12, y - 22, y + 19, halfWidth],
        [cylinder[0] + 5, cylinder[1] - 12, cylinder[1] + 16, halfWidth * 0.82],
      ],
      0.47,
    );
    d.rod(
      "case",
      [x + 13, y - 8, 0],
      [...head, 0],
      large ? 16 : 13,
      large ? 14 : 11,
      24,
    );
    if (!large) {
      for (let i = 0; i < 6; i++) {
        const f = i / 6;
        const px = cylinder[0] + (head[0] - cylinder[0]) * f;
        const py = cylinder[1] + (head[1] - cylinder[1]) * f;
        d.rod("hardware", [px, py, 0], [px + 1.65, py - 0.75, 0], 13, 12.7, 17);
      }
    }
    b.mechanic("engine-head", () => {
      d.loft(
        "hardware",
        [
          [head[0] - 10, head[1] - 8, head[1] + 10, 13],
          [head[0] - 3, head[1] - 13, head[1] + 11, large ? 24 : 19],
          [head[0] + 8, head[1] - 9, head[1] + 9, large ? 24 : 18],
          [head[0] + 13, head[1] - 4, head[1] + 5, 10],
        ],
        0.48,
      );
      d.rod(
        "rubber",
        [head[0] - 2, head[1] - 10, 6],
        [head[0] - 6, head[1] - 21, 7],
        2.7,
        2.35,
        12,
      );
      d.tube(
        "black",
        [
          [head[0] - 6, head[1] - 19, 7],
          [head[0] - 16, head[1] - 27, 9],
          [x + 5, y - 38, 12],
        ],
        0.93,
        17,
      );
    });
    for (const s of [-1, 1]) {
      const cover = halfWidth + 3;
      d.skin(
        "blackSteel",
        [
          [x - 17, y - 8],
          [x - 8, y - 18],
          [x + 9, y - 17],
          [x + 23, y - 9],
          [x + 21, y + 9],
          [x + 7, y + 16],
          [x - 11, y + 13],
        ],
        s,
        (px, py) =>
          halfWidth + 2.5 * Math.exp(-((px - x) ** 2 + (py - y) ** 2) / 320),
        { n: 7, thickness: 3.2 },
      );
      for (const [px, py] of [
        [x - 10, y - 7],
        [x + 13, y - 11],
        [x + 10, y + 9],
        [x - 9, y + 8],
      ])
        d.disc("hardware", px, py, s * cover, 1.25, 2, 10);
    }
    if (e === street) {
      // Sidewall of the compact SEP fan shroud and the upper starting unit.
      d.skin(
        "black",
        [
          [x + 12, y - 19],
          [x + 34, y - 22],
          [x + 44, y - 7],
          [x + 33, y + 9],
          [x + 16, y + 10],
        ],
        1,
        (px) => halfWidth - 3 + (px - x) * 0.12,
        { n: 6, thickness: 3 },
      );
      d.rod("case", [x + 13, y - 22, -10], [x + 16, y - 28, 9], 6.4, 6.4, 17);
      d.rod(
        "hardware",
        [x + 16, y - 28, 9],
        [x + 16, y - 28, 12],
        5.3,
        4.8,
        17,
      );
    }
  });
  return head;
}

function urbanFrame(b, d, e, [x, y]) {
  b.mechanic("frame", () => {
    const [neck, height] = e.bar;
    for (const s of [-1, 1]) {
      // Low central rails lead to the steering neck and rear seat cradle.
      const lower = e.floor[2];
      d.tube(
        "frame",
        [
          [neck + 16, height + 41, s * 10],
          [neck + 37, 190, s * 16],
          [lower[0], lower[2] - 7, s * 26],
          [x + 7, y - 28, s * 23],
        ],
        e === burgman15 ? 4.2 : 3.2,
        26,
      );
      d.tube(
        "frame",
        [
          [e.seat[1][0], e.seat[1][2] + 9, s * 21],
          [x - 32, y - 78, s * 26],
          [x + 7, y - 28, s * 23],
        ],
        3.6,
        17,
      );
      d.rod(
        "hardware",
        [x + 7, y - 28, -24],
        [x + 7, y - 28, 24],
        3.25,
        3.25,
        15,
      );
    }
  });
}

function burgmanRadiator(b, d, [x, y]) {
  const front = 336;
  b.mechanic("cooling", () => {
    d.loft(
      "blackSteel",
      [
        [front - 8, 213, 254, 25],
        [front - 3, 205, 263, 32],
        [front + 6, 207, 263, 31],
        [front + 9, 215, 257, 25],
      ],
      0.38,
    );
    for (let i = 0; i < 15; i++) {
      const z = -27 + i * 3.8;
      d.rod("carrier", [front + 8, 216, z], [front + 4, 254, z], 0.62, 0.62, 6);
    }
    for (const s of [-1, 1])
      d.tube(
        "rubber",
        [
          [front, 211, s * 28],
          [front - 17, 221, s * 28],
          [x + 62, y - 34, s * 18],
          [x + 48, y - 24, s * 15],
        ],
        2.1,
        23,
      );
  });
}

function burgmanFiller(b, d, [x, y]) {
  b.mechanic("fuel-cap", () => {
    d.rod("blackSteel", [x + 9, y + 23, 0], [x + 22, y + 26, 0], 7.6, 6, 20);
    d.rod("hardware", [x + 7, y + 23, 0], [x + 11, y + 24, 0], 5.1, 5.5, 22);
    d.rod("black", [x + 5, y + 23, 0], [x + 7, y + 23, 0], 4.2, 4.2, 16);
  });
}

function assembly(b, d, e) {
  const [rx, ry] = e.rear,
    [fx, fy] = e.front,
    [bx, by, w] = e.bar;
  for (const front of [false, true]) {
    const i = Number(front),
      [width, aspect] = e.tires[i],
      inches = e.rims[i];
    const x = front ? fx : rx,
      y = e.ground - (inches * 0.0127 + width * aspect) / d.scale;
    studioCompactWheel(b, d, {
      front,
      x,
      y,
      width,
      aspect,
      inches,
      spokes: e.spokes,
      disc: e.discs[i],
      drum: e === street && !front ? 0.13 : 0,
      split: e.split,
      rotorSide: front ? 1 : -1,
    });
  }
  const [shx, shy] = e.shock,
    pivot = [e.chain ? 223 : 197, ry - 7];
  for (const s of [-1, 1]) {
    const fork = (t) => [
      fx + (bx + 18 - fx) * t,
      fy + (by + 55 - fy) * t,
      s * 29,
    ];
    b.mechanic("front-suspension", () => {
      d.rod("blackSteel", fork(0.018), fork(0.29), 6.3, 6.2, 17);
      d.rod("hardware", fork(0.19), fork(0.68), 4.1, 4.1, 21);
      d.rod("frame", fork(0.55), fork(0.97), 4.9, 4.9, 18);
      d.tube(
        "rubber",
        [
          [fx - 8, fy - 21, s * 36],
          [fx - 23, fy - 48, s * 34],
          [bx + 31, by + 68, s * 24],
          [bx + 7, by + 23, s * 23],
        ],
        1.25,
        18,
      );
    });
    const low = [rx + 8, ry - 5, s * 33],
      top = [shx, shy, s * 38];
    b.mechanic("rear-suspension", () => {
      d.rod("hardware", low, top, 2.8, 2.7, 18);
      d.tube(
        "spring",
        Array.from({ length: 73 }, (_, i) => {
          const t = i / 72,
            a = t * tau * 9;
          return [
            low[0] + (top[0] - low[0]) * t + 4.5 * Math.cos(a),
            low[1] + (top[1] - low[1]) * t,
            low[2] + (top[2] - low[2]) * t + 4.5 * Math.sin(a),
          ];
        }),
        1.1,
        77,
      );
    });
    b.mechanic("handlebar", () => {
      d.tube(
        "frame",
        [
          [bx + 9, by + 19, 0],
          [bx - 4, by + 10, s * 36],
          [bx - 10, by + 5, s * w],
        ],
        3.15,
        22,
      );
      d.rod(
        "rubber",
        [bx - 7, by + 6, s * (w - 18)],
        [bx - 11, by + 5, s * (w + 4)],
        4.9,
        4.8,
        14,
      );
      d.rod(
        "hardware",
        [bx + 1, by + 12, s * (w - 14)],
        [bx - 3, by + 7, s * (w + 5)],
        1.5,
        1.25,
        12,
      );
      d.tube(
        "black",
        [
          [bx - 2, by + 6, s * (w - 15)],
          [bx - 9, by - 17, s * (w + 3)],
          [bx - 20, by - 45, s * (w + 12)],
        ],
        1.68,
        18,
      );
      d.oval(
        "black",
        [bx - 21, by - 47, s * (w + 12)],
        [3.8, 8.8, 13],
        [0, s * 0.54, -0.29],
      );
      d.oval(
        "mirror",
        [bx - 23, by - 47, s * (w + 12)],
        [2, 7.1, 11],
        [0, s * 0.54, -0.29],
      );
    });
  }
  b.mechanic("front-suspension", () => {
    d.rod(
      "frame",
      [fx - 26, fy - 59, -29],
      [fx - 26, fy - 59, 29],
      5.7,
      5.7,
      19,
    );
  });
  b.mechanic("handlebar", () => {
    d.loft(
      "frame",
      [
        [bx - 22, by - 5, by + 12, 21],
        [bx - 8, by - 15, by + 16, 34],
        [bx + 12, by - 12, by + 26, 32],
        [bx + 28, by - 3, by + 19, 23],
      ],
      0.5,
    );
    if (e === address || e === viva)
      d.oval("lens", [bx + 29, by + 5, 0], [4, 10, 21], [0, 0, 0.29], "nose");
    d.grid("mirror", 8, 5, (u, v) => [
      bx - 17 + v * 22,
      by - 10 + v * 4,
      (2 * u - 1) * 20,
    ]);
  });
  urbanFrame(b, d, e, pivot);
  const head = e.chain ? [281, 242] : scooterEngine(b, d, e, pivot);
  if (e === burgman15) burgmanRadiator(b, d, pivot);
  if (e === street) burgmanFiller(b, d, e.tail);
  if (e.chain) {
    b.mechanic("engine", () => {
      d.loft(
        "case",
        [
          [214, 233, 267, 23],
          [240, 218, 273, 24],
          [266, 229, 267, 22],
          [281, 237, 253, 16],
        ],
        0.52,
      );
      for (let i = 0; i < 6; i++)
        d.tube(
          "hardware",
          [
            [234 + i * 5, 226, 16],
            [236 + i * 5, 226, 28],
            [241 + i * 5, 242, 28],
            [239 + i * 5, 244, 17],
          ],
          0.71,
          14,
        );
    });
    b.mechanic("swingarm", () => {
      d.rod("frame", [rx, ry, -28], [215, 244, -25], 5.2, 5.3, 14);
    });
    b.mechanic("drivetrain", () => {
      for (const s of [-1, 1])
        d.tube(
          "pipe",
          [
            [rx - 5, ry + s * 17, -32],
            [155, 252 + s * 13, -33],
            [219, 251 + s * 11, -27],
          ],
          1.65,
          19,
        );
    });
  } else {
    b.mechanic("cvt", () => {
      d.skin(
        "blackSteel",
        [
          [rx - 18, ry - 11],
          [rx - 5, ry - 21],
          [rx + 38, ry - 22],
          [pivot[0] - 12, ry - 25],
          [pivot[0] + 19, ry - 17],
          [pivot[0] + 31, ry - 2],
          [pivot[0] + 16, ry + 14],
          [rx + 24, ry + 17],
          [rx - 17, ry + 10],
        ],
        -1,
        (x) => 35 + 4 * Math.sin((x - rx) * 0.016),
        { n: 7, thickness: 9 },
      );
      d.oval("case", [rx + 4, ry - 1, -38], [19, 15, 4]);
      d.oval("carrier", [rx + 4, ry - 1, -41], [13, 11, 3]);
      d.tube(
        "inner",
        [
          [rx - 16, ry - 26, -34],
          [rx + 6, ry - 32, -38],
          [rx + 60, ry - 29, -39],
          [pivot[0] + 9, ry - 31, -32],
        ],
        5,
        21,
      );
      for (let i = 0; i < 8; i++)
        d.disc(
          "hardware",
          rx - 10 + i * 15,
          ry + (i % 2 === 0 ? 11 : -15),
          -41,
          1.32,
          1.8,
          9,
        );
    });
  }
  const tail = e.exhaust[0];
  b.mechanic("exhaust", () => {
    d.rod(
      "black",
      [tail[0] + 6, tail[1] + 4, 35],
      [pivot[0] - 6, ry + 2, 39],
      12,
      11,
      18,
    );
    d.tube(
      "pipe",
      [
        [head[0] - 4, head[1] + 8, 13],
        [head[0] - 21, ry + 8, 22],
        [pivot[0] + 14, ry + 14, 25],
        [pivot[0] - 7, ry + 14, 36],
      ],
      2.8,
      17,
    );
    d.skin(
      "muffler",
      e.exhaust,
      1,
      (x) => 38 + 5 * Math.sin(((x - tail[0]) * Math.PI) / 160),
      { thickness: 6, n: 7 },
    );
    d.oval(
      "black",
      [tail[0] + 5, tail[1] + 2, 41],
      [6, 4.3, 2],
      [0, 0, -0.25],
      "muffler",
    );
  });
}

export async function buildSuzukiUrban2027Model(model) {
  const e = editions[model.id];
  const b = studioBuilder(),
    d = studioProfile(b, e);
  materials(b, e);
  let sculpted = false;
  if (e === street) {
    try {
      const url = new URL(streetBody, import.meta.url);
      await mountStudioBody(b, url.href, ["left-panel", "right-panel", "nose"]);
      sculpted = true;
    } catch (error) {
      console.warn(
        "El exterior detallado de la Burgman Street no pudo cargarse",
        error,
      );
    }
  }
  exterior(b, d, e, sculpted);
  assembly(b, d, e);
  b.finish();
  b.root.name = `Suzuki ${model.model} 2027 · Colombia`;
  return {
    root: b.root,
    parts: b.parts,
    dispose: b.dispose,
    studioLighting: "neutral",
    bodyAsset: sculpted ? streetBody : null,
    mechanicalSources:
      e === street
        ? {
            engine: engineReference,
            cvt: engineReference,
            "fuel-cap": fillerReference,
          }
        : e === burgman15
          ? {
              engine: burgmanCoolingReference,
              cooling: burgmanCoolingReference,
            }
          : undefined,
    description: `${b.root.name}. ${sculpted ? "Carrocería modelada en Blender a partir de vistas de fábrica comparadas con la edición colombiana." : "Perfil, ópticas y posición de los conjuntos contrastados con la foto colombiana."} Batalla de ${Math.round(e.wheelbase * 1000)} mm, ruedas ${e.rims[1]}/${e.rims[0]} pulgadas y ${e.chain ? "transmisión por cadena" : "conjunto CVT bajo la carrocería"}. Los volúmenes ocultos se estiman.`,
  };
}
