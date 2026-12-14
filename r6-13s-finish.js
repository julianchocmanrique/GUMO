// Decals are cut on the same curved surfaces as their parent panels. The points
// below are locations in the 13S right elevation; the left treatment is mirrored.
const lowerBlade = [
  [403, 372],
  [409, 351],
  [420, 326],
  [435, 308],
  [450, 301],
  [499, 329],
  [453, 353],
  [414, 376],
];
const middleFlash = [
  [509, 281],
  [533, 271],
  [555, 265],
  [610, 289],
  [578, 304],
  [555, 306],
];
const forwardSlash = [
  [558, 265],
  [577, 260],
  [642, 280],
  [622, 291],
  [606, 290],
];
const shoulderSlash = [
  [431, 282],
  [474, 254],
  [538, 232],
  [575, 229],
  [549, 238],
  [485, 260],
];
const blue = 0x16439a,
  black = 0x26272b,
  light = 0xe6e8eb;
export const editions13S = {
  2008: {
    name: "Azul metálico · Europa",
    tank: blue,
    nose: blue,
    side: blue,
    tail: blue,
    fender: blue,
    belly: 0x28292b,
    rim: 0xa38855,
    fork: 0xb38d4a,
    accent: 0xe7ebeb,
    sub: 0x566274,
    letters: "#cdb689",
    graphics: "paired",
    shortCan: true,
  },
  2009: {
    name: "Azul metálico · Europa",
    tank: 0x1b479c,
    nose: 0x1b479c,
    side: 0x1b479c,
    tail: 0x1b479c,
    fender: 0x1b479c,
    belly: 0x25282c,
    rim: 0x303137,
    fork: 0x303135,
    accent: 0xf0f1ef,
    sub: 0x8491a5,
    letters: "#d0d0cc",
    graphics: "paired",
    shortCan: true,
  },
  2010: {
    name: "Azul y blanco · Europa",
    tank: 0x24448a,
    nose: 0x233c80,
    side: 0x284a8c,
    tail: 0x224193,
    fender: 0x273b72,
    belly: 0xe9eaeb,
    rim: 0x97845c,
    fork: 0xba985a,
    accent: 0xe5e6e3,
    sub: 0x89909b,
    letters: "#243382",
    graphics: "competition",
  },
  2011: {
    name: "Azul y blanco · Europa",
    tank: 0x263b97,
    nose: 0x263b97,
    side: 0x263b97,
    tail: 0x253891,
    fender: 0x27358b,
    belly: 0x25282c,
    rim: 0x2d3035,
    fork: 0xc1a157,
    accent: light,
    sub: 0x8891a4,
    letters: "#edeeed",
    graphics: "blocks",
  },
  2012: {
    name: "Negro y grafito · Europa",
    tank: 0x383a3d,
    nose: 0x303236,
    side: 0x606368,
    tail: 0x303135,
    fender: 0x282a2b,
    belly: 0x26292b,
    rim: 0x323438,
    fork: 0x37383e,
    accent: 0x393c41,
    sub: 0x73777d,
    letters: "#a6a9a9",
    graphics: "graphite",
  },
  2013: {
    name: "Race Blu · Europa",
    tank: 0x555b63,
    nose: 0x4f555d,
    side: 0x2b3d93,
    tail: 0x4a5059,
    fender: 0x323b83,
    belly: 0x24272c,
    rim: 0x2f3e94,
    fork: 0x30323a,
    accent: 0x354a9f,
    sub: 0xafb4bd,
    letters: "#dedee1",
    graphics: "raceblu",
  },
  2015: {
    name: "Race Blu · Europa",
    tank: 0x253c98,
    nose: 0x2c419c,
    side: 0x9a9da5,
    tail: 0x2b4093,
    fender: 0x263b92,
    belly: 0x8f949b,
    rim: 0x2a3d91,
    fork: 0x37383d,
    accent: 0x26388c,
    sub: 0xc0c2c7,
    letters: "#34383c",
    graphics: "silver",
  },
  2016: {
    name: "Negro mate · Europa",
    tank: 0x343537,
    nose: 0x303134,
    side: 0x414246,
    tail: 0x252629,
    fender: 0x292a2c,
    belly: 0x202224,
    rim: 0xa38a64,
    fork: 0x333335,
    accent: 0x303135,
    sub: 0x75777a,
    letters: "#b1b2af",
    graphics: "black",
    matte: true,
  },
};
export function draw13SFinish(b, d, e, tank, { fairWidth, sideWing, lower }) {
  b.material("annual-decoration", e.accent, 0.27, 0.34);
  b.material("annual-keyline", e.sub, 0.29, 0.34);
  b.decal(
    "annual-r6",
    "R6",
    "italic bold 130px Arial",
    e.graphics === "silver"
      ? "#dee2e7"
      : e.graphics === "black" || e.graphics === "graphite"
        ? "#9c9fa4"
        : "#c9cfd5",
  );
  const triangle = e.graphics === "paired" || e.graphics === "blocks";
  for (const side of [-1, 1]) {
    const owner = side > 0 ? "right-panel" : "left-panel";
    function cut(
      poly,
      map,
      mat = "annual-decoration",
      id = owner,
      lift = 0.58,
    ) {
      d.panel(mat, side, poly, (x, y) => map(x, y) + lift, {
        step: 3,
        owner: id,
      });
    }
    if (triangle) {
      cut(lowerBlade, fairWidth);
      cut(middleFlash, fairWidth);
      if (e.graphics === "blocks") {
        cut(forwardSlash, fairWidth);
        cut(
          [
            [513, 279],
            [518, 278],
            [559, 297],
            [552, 298],
          ],
          fairWidth,
          "annual-keyline",
          owner,
          0.83,
        );
        cut(
          [
            [353, 200],
            [363, 205],
            [386, 216],
            [379, 216],
          ],
          tank,
          "annual-decoration",
          "tank",
        );
      }
      cut(
        [
          [399, 369],
          [406, 347],
          [420, 320],
          [436, 307],
          [433, 313],
          [415, 339],
        ],
        fairWidth,
        "annual-keyline",
        owner,
        0.86,
      );
    } else if (e.graphics === "competition") {
      cut(
        [
          [401, 372],
          [414, 335],
          [444, 307],
          [458, 299],
          [521, 274],
          [539, 270],
          [510, 300],
          [472, 330],
        ],
        fairWidth,
      );
      cut(
        [
          [452, 398],
          [470, 366],
          [504, 340],
          [529, 337],
          [491, 369],
        ],
        lower,
        "annual-decoration",
        "belly",
      );
      cut(shoulderSlash, sideWing, "annual-keyline", "nose");
    } else if (e.graphics === "silver" || e.graphics === "raceblu") {
      cut(
        [
          [405, 371],
          [416, 340],
          [439, 314],
          [479, 295],
          [555, 268],
          [605, 255],
          [649, 264],
          [620, 269],
          [562, 276],
          [493, 302],
          [451, 324],
        ],
        fairWidth,
      );
      cut(
        [
          [434, 316],
          [481, 294],
          [544, 273],
          [594, 262],
          [577, 269],
          [504, 294],
          [460, 315],
        ],
        fairWidth,
        "annual-keyline",
        owner,
        0.84,
      );
      if (e.graphics === "raceblu")
        cut(
          [
            [425, 285],
            [475, 252],
            [529, 234],
            [588, 227],
            [554, 239],
            [486, 260],
          ],
          sideWing,
          "annual-decoration",
          "nose",
        );
    } else {
      cut(
        [
          [435, 311],
          [469, 293],
          [516, 275],
          [569, 262],
          [584, 262],
          [542, 277],
          [493, 294],
          [451, 315],
        ],
        fairWidth,
      );
    }
    if (typeof document !== "undefined") {
      const x0 = e.graphics === "silver" ? 530 : 494,
        y0 = e.graphics === "silver" ? 282 : 296;
      d.grid(
        "annual-r6",
        (u, v) => {
          const f = side > 0 ? u : 1 - u,
            x = x0 + 27 * f,
            y = y0 - 9 * f + 6.7 * v;
          return [x, y, side * (fairWidth(x, y) + 1.24)];
        },
        18,
        6,
        owner,
        side > 0,
      );
    }
  }
}
