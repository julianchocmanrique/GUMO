// Yamaha 2014 Team Yamaha Blue/White. Coordinates are stations on the 800 px right
// elevation; cross-sections and the face are registered to the front and rear views.
import * as T from "./vendor/three.module.js";
import { draw13SFinish } from "./r6-13s-finish.js";

const unit = 1.375 / 509;
const W = ([x, y, z = 0]) =>
  new T.Vector3(
    (x - 409.5) * unit,
    0.315 + (405 - y) * unit - (x - 155) * 0.00000294,
    z * unit,
  );
const lerp = T.MathUtils.lerp;
const clamp = T.MathUtils.clamp;
const mix = (a, b, f) => a.map((v, i) => lerp(v, b[i], f));
const curve = (pts) =>
  new T.CatmullRomCurve3(
    pts.map((p) => new T.Vector3(...p)),
    false,
    "centripetal",
  );
const ring = (cx, cy, rx, ry, n = 30) =>
  Array.from({ length: n }, (_, i) => [
    cx + rx * Math.cos((i * 2 * Math.PI) / n),
    cy + ry * Math.sin((i * 2 * Math.PI) / n),
  ]);

// Shape-preserving cubic interpolation, including the flat crown of the tank.
function station(rows, x, column = 1) {
  let j = 0;
  while (j < rows.length - 2 && x > rows[j + 1][0]) j++;
  const a = rows[j],
    b = rows[j + 1],
    h = b[0] - a[0],
    u = clamp((x - a[0]) / h, 0, 1);
  const slope = (i) =>
    (rows[i + 1][column] - rows[i][column]) / (rows[i + 1][0] - rows[i][0]);
  const tangent = (i) => {
    if (i === 0) return slope(0);
    if (i === rows.length - 1) return slope(i - 1);
    const p = slope(i - 1),
      q = slope(i);
    return p * q <= 0 ? 0 : (2 * p * q) / (p + q);
  };
  return (
    lerp(a[column], b[column], u * u * (3 - 2 * u)) +
    h * (tangent(j) * u * (1 - u) * (1 - u) - tangent(j + 1) * u * u * (1 - u))
  );
}

export function r6PanelDrafts(b, projectPoint = W, componentScale = unit) {
  function mesh(key, pos, norm, uv, indices, owner) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.setIndex(indices);
    if (norm) g.setAttribute("normal", new T.Float32BufferAttribute(norm, 3));
    else g.computeVertexNormals();
    return b.add(key, g, owner ?? key);
  }
  function grid(key, sample, nu, nv, owner, flip = false) {
    const pos = [],
      uv = [],
      ids = [];
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const u = i / nu,
          v = j / nv;
        pos.push(...projectPoint(sample(u, v)).toArray());
        uv.push(u, 1 - v);
        if (i < nu && j < nv) {
          const a = j * (nu + 1) + i,
            b = a + 1,
            c = a + nu + 1,
            d = c + 1;
          if (flip) ids.push(a, c, b, b, c, d);
          else ids.push(a, b, c, b, d, c);
        }
      }
    return mesh(key, pos, null, uv, ids, owner);
  }
  // Cut each outline triangle on common grid lines. Curved skins therefore share
  // precisely the same silhouette at the edges of apertures and decal islands.
  function trim(
    key,
    outline,
    project,
    { owner = key, holes = [], step = 7, flip = false, uvAt } = {},
  ) {
    const pts = [...outline, ...holes.flat()];
    const toV = (a) => a.map((p) => new T.Vector2(...p));
    const tris = T.ShapeUtils.triangulateShape(toV(outline), holes.map(toV));
    const pos = [],
      norm = [],
      uv = [],
      ids = [],
      vertices = new Map();
    function vertex([x, y]) {
      const hash = Math.round(x * 20000) + "," + Math.round(y * 20000);
      if (vertices.has(hash)) return vertices.get(hash);
      const p = projectPoint(project(x, y));
      const dx = projectPoint(project(x + 0.035, y)).sub(
        projectPoint(project(x - 0.035, y)),
      );
      const dy = projectPoint(project(x, y + 0.035)).sub(
        projectPoint(project(x, y - 0.035)),
      );
      const n = dx.cross(dy).normalize();
      if (flip) n.negate();
      const id = pos.length / 3;
      pos.push(p.x, p.y, p.z);
      norm.push(n.x, n.y, n.z);
      uv.push(...(uvAt ? uvAt(x, y) : [x * 0.005, 1 - y * 0.005]));
      vertices.set(hash, id);
      return id;
    }
    function cut(poly, axis, value, sign) {
      const out = [];
      let last = poly.at(-1);
      for (const e of poly) {
        const d1 = sign * (last[axis] - value),
          d2 = sign * (e[axis] - value);
        if (d1 >= 0 !== d2 >= 0) out.push(mix(last, e, d1 / (d1 - d2)));
        if (d2 >= 0) out.push(e);
        last = e;
      }
      return out;
    }
    for (const tri of tris) {
      const p = tri.map((i) => pts[i]);
      const minY = Math.floor(Math.min(...p.map((v) => v[1])) / step),
        maxY = Math.ceil(Math.max(...p.map((v) => v[1])) / step);
      for (let yi = minY; yi < maxY; yi++) {
        let row = cut(p, 1, yi * step, 1);
        if (!row.length) continue;
        row = cut(row, 1, (yi + 1) * step, -1);
        if (row.length < 3) continue;
        const minX = Math.floor(Math.min(...row.map((v) => v[0])) / step),
          maxX = Math.ceil(Math.max(...row.map((v) => v[0])) / step);
        for (let xi = minX; xi < maxX; xi++) {
          let patch = cut(row, 0, xi * step, 1);
          if (!patch.length) continue;
          patch = cut(patch, 0, (xi + 1) * step, -1);
          if (patch.length < 3) continue;
          const a = vertex(patch[0]);
          for (let j = 1; j + 1 < patch.length; j++) {
            const turn =
              (patch[j][0] - patch[0][0]) * (patch[j + 1][1] - patch[0][1]) -
              (patch[j][1] - patch[0][1]) * (patch[j + 1][0] - patch[0][0]);
            if (Math.abs(turn) < 0.00002) continue;
            const q = vertex(patch[j]),
              r = vertex(patch[j + 1]);
            if (turn < 0 !== flip) ids.push(a, r, q);
            else ids.push(a, q, r);
          }
        }
      }
    }
    return mesh(key, pos, norm, uv, ids, owner);
  }
  function panel(key, s, outline, width, opts = {}) {
    const widthAt = typeof width === "number" ? () => width : width;
    const project = (x, y) => [x, y, s * widthAt(x, y)];
    const flip = s > 0;
    trim(key, outline, project, { ...opts, flip });
    if (opts.depth)
      for (const contour of [outline, ...(opts.holes || [])])
        for (let j = 0; j < contour.length; j++) {
          const a = contour[j],
            c = contour[(j + 1) % contour.length];
          grid(
            opts.edge ?? key,
            (u, v) => {
              const [x, y] = mix(a, c, u);
              return [x, y, s * (widthAt(x, y) - v * opts.depth)];
            },
            Math.max(1, Math.ceil(Math.hypot(c[0] - a[0], c[1] - a[1]) / 7)),
            1,
            opts.owner ?? key,
            flip,
          );
        }
  }
  function shell(key, rows, power = 0.77, owner = key) {
    const sample = (x, y) => {
      const top = station(rows, x, 1),
        bottom = station(rows, x, 2),
        wid = station(rows, x, 3);
      const h = Math.max(0.1, (bottom - top) * 0.5);
      const a = clamp(((top + bottom) * 0.5 - y) / h, -1, 1),
        c = Math.sign(a) * Math.abs(a) ** (1 / power);
      return wid * Math.max(0, 1 - c * c) ** (power / 2) * (0.98 + 0.02 * c);
    };
    grid(
      key,
      (u, v) => {
        const x = lerp(rows[0][0], rows.at(-1)[0], u),
          top = station(rows, x, 1),
          bottom = station(rows, x, 2),
          wid = station(rows, x, 3);
        const c = Math.cos(v * 2 * Math.PI),
          sn = Math.sin(v * 2 * Math.PI);
        return [
          x,
          (top + bottom) * 0.5 -
            (bottom - top) * 0.5 * Math.sign(c) * Math.abs(c) ** power,
          wid * Math.sign(sn) * Math.abs(sn) ** power * (0.98 + 0.02 * c),
        ];
      },
      Math.ceil((rows.at(-1)[0] - rows[0][0]) / 3),
      40,
      owner,
      true,
    );
    return sample;
  }
  function rod(key, a, z, r, r2 = r, owner = key, seg = 16) {
    const start = projectPoint(a),
      end = projectPoint(z),
      v = end.clone().sub(start);
    const m = b.add(
      key,
      new T.CylinderGeometry(
        r2 * componentScale,
        r * componentScale,
        v.length(),
        seg,
      ),
      owner,
    );
    m.position.copy(start).lerp(end, 0.5);
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize());
    return m;
  }
  function tube(key, p, r, owner = key) {
    return b.add(
      key,
      new T.TubeGeometry(
        new T.CatmullRomCurve3(p.map(projectPoint)),
        Math.max(9, p.length * 5),
        r * componentScale,
        8,
        false,
      ),
      owner,
    );
  }
  function orb(key, p, r, rot = [0, 0, 0], owner = key) {
    const m = b.add(key, new T.SphereGeometry(1, 28, 18), owner);
    m.position.copy(projectPoint(p));
    m.scale.set(...r.map((v) => v * componentScale));
    m.rotation.set(...rot);
    return m;
  }
  return { grid, trim, panel, shell, rod, tube, orb };
}

const K = (name) => "r14-" + name;
function materials(b) {
  for (const [name, color, metal, rough] of [
    ["inner", 0x16191c, 0.08, 0.57],
    ["seam", 0x1b1d23, 0.19, 0.39],
    ["knee", 0x22252b, 0.1, 0.75],
    ["satin", 0x434850, 0.59, 0.33],
    ["metal", 0xa0a2a5, 0.78, 0.28],
    ["bolt", 0x767a80, 0.73, 0.32],
    ["rubber", 0x181a1c, 0.04, 0.8],
    ["pearl", 0xe9ebee, 0.31, 0.24],
    ["stripe", 0xc0c4cf, 0.45, 0.33],
    ["blue", 0x263594, 0.36, 0.26],
    ["navy", 0x12245d, 0.37, 0.28],
    ["bezel", 0x16181c, 0.19, 0.26],
    ["reflector", 0xa8b2c1, 0.87, 0.17],
    ["flute", 0xd8dfeb, 0.8, 0.17],
    ["lens-edge", 0x71808e, 0.43, 0.23],
    ["amber", 0xeb7417, 0.21, 0.23],
    ["red", 0xa72029, 0.2, 0.19],
    ["mirror", 0xbac4cb, 0.9, 0.16],
    ["clock", 0x737c74, 0.23, 0.42],
  ])
    b.material(K(name), color, metal, rough);
  b.material(K("glass"), 0xceebf5, 0.03, 0.12, {
    transparent: true,
    opacity: 0.13,
    depthWrite: false,
  });
  b.material(K("screen"), 0xb4c3d4, 0.12, 0.13, {
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
  });
  b.material(K("smoke"), 0x5a6570, 0.15, 0.27, {
    transparent: true,
    opacity: 0.54,
    depthWrite: false,
  });
  b.material(K("crystal"), 0xafbdcc, 0.18, 0.2, {
    transparent: true,
    opacity: 0.57,
    depthWrite: false,
  });
  b.material(K("red-lens"), 0xc73339, 0.23, 0.21, {
    emissive: 0x580404,
    emissiveIntensity: 0.15,
  });
}

function tankAndSeats(b, d) {
  const tank = d.shell(
    "tank",
    [
      [335, 209, 215, 2],
      [342, 192, 225, 26],
      [356, 178, 233, 44],
      [379, 165, 230, 58],
      [407, 154, 221, 68],
      [430, 153, 213, 70],
      [453, 155, 209, 67],
      [479, 162, 206, 61],
      [509, 171, 202, 51],
      [528, 181, 197, 36],
      [537, 191, 195, 2],
    ],
    0.78,
  );
  d.shell(
    K("knee"),
    [
      [288, 233, 240, 3],
      [319, 222, 253, 34],
      [357, 216, 267, 45],
      [390, 208, 264, 49],
      [430, 208, 245, 52],
      [473, 203, 222, 44],
      [509, 199, 211, 31],
      [531, 193, 198, 3],
    ],
    0.7,
    "tank",
  );
  d.shell(
    "tail",
    [
      [64, 145, 146, 1],
      [79, 147, 159, 15],
      [102, 150, 178, 29],
      [132, 159, 194, 38],
      [164, 170, 204, 43],
      [189, 181, 207, 44],
      [208, 191, 211, 38],
      [237, 201, 218, 31],
      [256, 213, 218, 2],
    ],
    0.75,
  );
  d.shell(
    K("inner"),
    [
      [100, 157, 161, 3],
      [134, 173, 193, 30],
      [172, 187, 211, 37],
      [213, 209, 232, 43],
      [257, 228, 253, 47],
      [309, 229, 263, 42],
      [348, 225, 257, 42],
      [374, 217, 237, 3],
    ],
    0.81,
    "tail",
  );
  // Narrow tail side extensions are factory blue, with the passenger pad carried on the pearl shell.
  for (const s of [-1, 1]) {
    const coast = (x, y) =>
      station(
        [
          [141, 31],
          [181, 39],
          [216, 47],
          [258, 50],
          [301, 40],
        ],
        x,
      ) -
      0.055 * (y - 210);
    d.panel(
      K("blue"),
      s,
      [
        [142, 182],
        [154, 185],
        [199, 199],
        [247, 215],
        [300, 238],
        [303, 243],
        [264, 247],
        [224, 236],
        [185, 217],
        [155, 197],
      ],
      coast,
      { depth: 3, owner: "tail" },
    );
    d.panel(
      K("navy"),
      s,
      [
        [147, 186],
        [193, 202],
        [220, 213],
        [245, 222],
        [219, 219],
        [181, 203],
        [164, 198],
      ],
      (x, y) => coast(x, y) + 0.3,
      { owner: "tail" },
    );
    d.panel(
      K("pearl"),
      s,
      [
        [112, 167],
        [143, 176],
        [169, 186],
        [193, 190],
        [201, 193],
        [183, 192],
        [143, 183],
        [125, 177],
      ],
      (x, y) =>
        Math.max(
          2,
          station(
            [
              [102, 17],
              [142, 37],
              [177, 41],
              [200, 40],
            ],
            x,
          ),
        ),
      { owner: "tail" },
    );
    d.panel(
      K("navy"),
      s,
      [
        [343, 193],
        [358, 198],
        [395, 208],
        [407, 214],
        [401, 216],
        [370, 209],
        [353, 202],
      ],
      (x, y) => tank(x, y) + 0.5,
      { owner: "tank", step: 3 },
    );
    d.panel(
      K("blue"),
      s,
      [
        [353, 200],
        [384, 212],
        [399, 215],
        [387, 220],
        [368, 212],
      ],
      (x, y) => tank(x, y) + 0.56,
      { owner: "tank", step: 3 },
    );
    d.panel(
      K("stripe"),
      s,
      [
        [359, 206],
        [378, 214],
        [389, 217],
        [381, 219],
        [370, 213],
      ],
      (x, y) => tank(x, y) + 0.62,
      { owner: "tank", step: 3 },
    );
  }
  d.shell(
    "seat",
    [
      [103, 149, 150, 2],
      [113, 150, 158, 13],
      [129, 152, 167, 24],
      [149, 155, 175, 32],
      [174, 160, 182, 34],
      [192, 166, 185, 28],
      [201, 174, 185, 16],
      [203, 180, 183, 2],
    ],
    0.73,
  );
  d.shell(
    "seat",
    [
      [195, 200, 205, 2],
      [204, 193, 212, 29],
      [212, 190, 217, 39],
      [232, 195, 225, 44],
      [263, 205, 235, 49],
      [295, 210, 242, 45],
      [321, 212, 243, 40],
      [341, 211, 239, 34],
      [353, 216, 232, 22],
      [359, 220, 228, 2],
    ],
    0.73,
  );
  for (const s of [-1, 1]) {
    d.tube(
      K("seam"),
      [
        [208, 203, 36 * s],
        [239, 215, 43 * s],
        [271, 226, 46 * s],
        [299, 233, 43 * s],
        [324, 232, 38 * s],
        [346, 226, 30 * s],
      ],
      0.65,
      "seat",
    );
    d.tube(
      K("seam"),
      [
        [165, 160, 27 * s],
        [171, 163, 32 * s],
        [174, 168, 34 * s],
        [177, 176, 32 * s],
        [179, 182, 23 * s],
      ],
      0.7,
      "seat",
    );
  }
  const cap = [437, 154.1, 0];
  d.rod(K("metal"), [cap[0], 155, 0], [cap[0], 152.8, 0], 14, 14, "tank", 40);
  d.rod(K("satin"), [437, 152.7, 0], [437, 152.0, 0], 10.9, 10.9, "tank", 36);
  d.rod(K("metal"), [437, 152.0, 0], [437, 151.6, 0], 7.2, 7.2, "tank", 32);
  for (let j = 0; j < 6; j++) {
    const a = (j * Math.PI) / 3;
    d.orb(
      K("seam"),
      [437 + 12.2 * Math.cos(a), 152.35, 12.2 * Math.sin(a)],
      [0.9, 0.32, 0.9],
      undefined,
      "tank",
    );
  }
  return tank;
}

function fairings(b, d) {
  const sideWing = (x, y) =>
    station(
      [
        [397, 43],
        [430, 61],
        [477, 73],
        [535, 79],
        [584, 84],
        [619, 85],
        [648, 78],
        [671, 66],
        [689, 49],
        [708, 14],
      ],
      x,
    ) +
    2.2 * Math.cos((y - 250) * 0.044);
  const fairWidth = (x, y) =>
    station(
      [
        [334, 42],
        [371, 54],
        [406, 61],
        [447, 69],
        [501, 75],
        [554, 82],
        [601, 85],
        [647, 80],
        [683, 62],
      ],
      x,
    ) +
    2.8 * Math.cos((y - (393 - (x - 400) * 0.4)) * 0.054);
  const lower = (x, y) =>
    station(
      [
        [269, 7],
        [294, 27],
        [341, 44],
        [404, 58],
        [461, 65],
        [509, 71],
        [535, 70],
        [551, 64],
        [572, 61],
        [609, 73],
        [629, 74],
      ],
      x,
    ) -
    Math.max(0, y - 403) * 0.16 +
    2 * Math.cos((y - 413) * 0.047);
  const brow = [
    [397, 287],
    [415, 276],
    [448, 257],
    [475, 246],
    [502, 238],
    [541, 230],
    [575, 227],
    [600, 224],
    [619, 219],
    [632, 211],
    [642, 199],
    [647, 181],
    [651, 177],
    [666, 193],
    [694, 225],
    [707, 245],
    [711, 251],
    [707, 256],
    [688, 259],
    [675, 266],
    [650, 259],
    [624, 253],
    [591, 252],
    [567, 256],
    [540, 261],
    [509, 273],
    [481, 285],
    [454, 295],
    [448, 300],
    [459, 304],
    [444, 308],
    [423, 303],
    [404, 296],
  ];
  const blade = [
    [402, 373],
    [410, 351],
    [420, 325],
    [432, 308],
    [453, 297],
    [482, 284],
    [523, 268],
    [553, 258],
    [577, 255],
    [607, 254],
    [636, 259],
    [665, 266],
    [680, 271],
    [665, 278],
    [646, 291],
    [618, 294],
    [593, 299],
    [568, 307],
    [541, 319],
    [506, 335],
    [477, 349],
    [443, 363],
    [414, 379],
  ];
  const belly = [
    [272, 462],
    [297, 440],
    [323, 432],
    [348, 412],
    [373, 388],
    [399, 373],
    [410, 375],
    [405, 383],
    [393, 392],
    [384, 404],
    [380, 417],
    [421, 418],
    [437, 413],
    [446, 401],
    [455, 373],
    [453, 361],
    [461, 352],
    [492, 339],
    [512, 331],
    [530, 337],
    [546, 327],
    [552, 310],
    [575, 302],
    [604, 294],
    [623, 291],
    [619, 307],
    [604, 323],
    [584, 344],
    [571, 364],
    [559, 385],
    [554, 405],
    [553, 426],
    [560, 463],
  ];
  for (const s of [-1, 1]) {
    const owner = s > 0 ? "right-panel" : "left-panel";
    d.panel(
      K("inner"),
      s,
      [
        [398, 288],
        [417, 276],
        [495, 244],
        [560, 233],
        [619, 228],
        [657, 225],
        [676, 253],
        [636, 272],
        [572, 272],
        [529, 280],
        [474, 298],
        [445, 310],
        [414, 299],
      ],
      (x, y) => sideWing(x, y) - 9,
      { depth: 5, owner: "nose" },
    );
    d.panel("nose", s, brow, sideWing, {
      depth: 3.1,
      owner: "nose",
      edge: K("seam"),
    });
    d.panel(
      K("inner"),
      s,
      [
        [444, 298],
        [450, 292],
        [465, 285],
        [487, 276],
        [514, 268],
        [541, 261],
        [558, 258],
        [567, 258],
        [555, 264],
        [528, 275],
        [502, 283],
        [477, 294],
        [455, 302],
        [447, 303],
      ],
      (x, y) => Math.max(sideWing(x, y) + 0.4, fairWidth(x, y) + 0.18),
      { owner: "nose", step: 4 },
    );
    d.panel(owner, s, blade, fairWidth, { depth: 3.5, owner, edge: K("seam") });
    // The upper shoulder turns forward above the leading edge of the main blade.
    const shoulder = (x, y) =>
      sideWing(x, y) + 0.55 + Math.max(0, (y - 250) * 0.065);
    d.panel(
      owner,
      s,
      [
        [549, 260],
        [575, 253],
        [594, 249],
        [599, 247],
        [593, 243],
        [581, 238],
        [592, 238],
        [615, 241],
        [646, 247],
        [669, 253],
        [681, 261],
        [685, 267],
        [678, 272],
        [655, 276],
        [626, 281],
        [603, 278],
        [581, 269],
      ],
      shoulder,
      { depth: 1.7, owner },
    );
    d.panel("belly", s, belly, lower, {
      depth: 4,
      owner: "belly",
      edge: K("inner"),
    });
    const dec = (key, poly, surface, off = 0.45, id = owner) =>
      d.panel(K(key), s, poly, (x, y) => surface(x, y) + off, {
        owner: id,
        step: 5,
      });
    dec(
      "pearl",
      [
        [405, 368],
        [411, 350],
        [422, 325],
        [435, 309],
        [446, 303],
        [457, 302],
        [511, 325],
        [446, 356],
        [415, 375],
        [405, 375],
      ],
      fairWidth,
    );
    dec(
      "stripe",
      [
        [443, 303],
        [452, 299],
        [515, 324],
        [508, 329],
      ],
      fairWidth,
      0.51,
    );
    dec(
      "pearl",
      [
        [510, 282],
        [526, 276],
        [547, 267],
        [587, 284],
        [560, 299],
      ],
      fairWidth,
    );
    dec(
      "pearl",
      [
        [548, 266],
        [559, 262],
        [570, 263],
        [601, 280],
        [589, 284],
      ],
      fairWidth,
    );
    dec(
      "pearl",
      [
        [560, 300],
        [586, 286],
        [598, 286],
        [622, 297],
        [599, 302],
        [579, 308],
      ],
      fairWidth,
    );
    dec(
      "pearl",
      [
        [584, 266],
        [600, 272],
        [614, 278],
        [625, 284],
        [617, 285],
        [599, 277],
      ],
      fairWidth,
      0.56,
    );
    dec(
      "pearl",
      [
        [610, 274],
        [622, 274],
        [635, 282],
        [640, 287],
        [632, 289],
      ],
      fairWidth,
      0.56,
    );
    dec(
      "stripe",
      [
        [513, 280],
        [520, 278],
        [555, 292],
        [560, 295],
        [555, 296],
      ],
      fairWidth,
      0.64,
    );
    dec(
      "stripe",
      [
        [527, 284],
        [532, 284],
        [555, 293],
        [551, 294],
      ],
      fairWidth,
      0.66,
    );
    dec(
      "navy",
      [
        [523, 267],
        [533, 264],
        [611, 293],
        [608, 296],
        [586, 289],
      ],
      fairWidth,
      0.71,
    );
    dec(
      "navy",
      [
        [555, 263],
        [560, 262],
        [622, 285],
        [629, 290],
        [625, 291],
      ],
      fairWidth,
      0.75,
    );
    dec(
      "pearl",
      [
        [529, 341],
        [539, 336],
        [553, 326],
        [576, 336],
        [562, 350],
        [547, 345],
      ],
      lower,
      0.5,
      "belly",
    );
    dec(
      "stripe",
      [
        [548, 349],
        [560, 352],
        [557, 356],
        [542, 349],
        [524, 343],
        [527, 341],
      ],
      lower,
      0.56,
      "belly",
    );
    dec(
      "pearl",
      [
        [384, 419],
        [399, 422],
        [448, 439],
        [501, 452],
        [543, 460],
        [523, 461],
        [486, 457],
        [444, 448],
      ],
      lower,
      0.5,
      "belly",
    );
    dec(
      "stripe",
      [
        [397, 420],
        [404, 420],
        [468, 440],
        [520, 452],
        [539, 458],
        [500, 451],
        [457, 440],
      ],
      lower,
      0.6,
      "belly",
    );
    for (const [x, y, surface, id] of [
      [428, 278, sideWing, "nose"],
      [513, 333, fairWidth, owner],
      [450, 433, lower, "belly"],
    ]) {
      const z = surface(x, y) + 0.5;
      d.rod(
        K("seam"),
        [x, y, z * s],
        [x, y, (z + 1.0) * s],
        2.15,
        2.15,
        id,
        18,
      );
      d.rod(
        K("bolt"),
        [x, y, (z + 1) * s],
        [x, y, (z + 1.4) * s],
        1.38,
        1.38,
        id,
        12,
      );
      d.orb(
        K("inner"),
        [x, y, (z + 1.55) * s],
        [0.53, 0.53, 0.2],
        undefined,
        id,
      );
    }
    const inner = (x, y) => lower(x, y) - 7;
    d.panel(
      K("inner"),
      s,
      [
        [509, 339],
        [518, 331],
        [543, 319],
        [558, 313],
        [551, 329],
        [537, 342],
        [530, 344],
      ],
      inner,
      { owner },
    );
    d.rod(K("rubber"), [567, 318, 68 * s], [574, 321, 89 * s], 3, 3.9, owner);
    d.orb(
      K("bezel"),
      [579, 322, 92 * s],
      [12.1, 8.2, 9.5],
      [0, 0, -0.1],
      owner,
    );
    d.orb(
      K("amber"),
      [582, 322, 96 * s],
      [12.3, 8.15, 7.2],
      [0, 0, -0.12],
      owner,
    );
    for (let n = -3; n <= 3; n++)
      d.tube(
        K("stripe"),
        [
          [582 + n * 2.2, 321, 102 * s],
          [583 + n * 2.15, 324, 101.4 * s],
        ],
        0.15,
        owner,
      );
  }
  // The actual quilla bridges the two lower skins under the sump.
  d.grid(
    "belly",
    (u, v) => {
      const x = lerp(274, 558, u),
        wid = station(
          [
            [274, 1],
            [303, 23],
            [356, 41],
            [423, 48],
            [472, 51],
            [527, 50],
            [558, 52],
          ],
          x,
        );
      const s = v * 2 - 1;
      return [
        x,
        461 + 1.1 * (1 - s * s) - 1.4 * Math.sin(u * Math.PI),
        wid * s,
      ];
    },
    50,
    12,
    "belly",
  );
  return { fairWidth, lower, sideWing };
}

function addGraphics(b, d, tank, lower, annual) {
  if (typeof document === "undefined") return;
  function ink(name, width, height, render) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    render(ctx, width, height);
    const tex = new T.CanvasTexture(canvas);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 8;
    b.material(K(name), 0xffffff, 0.11, 0.35, {
      map: tex,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
  }
  ink("wordmark", 768, 148, (c, w, h) => {
    c.fillStyle = annual?.letters || "#f7f7f5";
    c.font = "900 139px Arial";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.translate(w / 2, h / 2 + 3);
    c.scale((w - 8) / c.measureText("YAMAHA").width, 1);
    c.fillText("YAMAHA", 0, 0);
  });
  ink("badge", 160, 160, (c, w, h) => {
    c.translate(w / 2, h / 2);
    c.fillStyle = "#e1e3e5";
    c.beginPath();
    c.arc(0, 0, 75, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "#363946";
    c.lineWidth = 3;
    c.beginPath();
    c.arc(0, 0, 71, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = "#363946";
    c.beginPath();
    c.arc(0, 0, 62, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "#f5f5f4";
    c.lineWidth = 4;
    c.lineJoin = "round";
    for (let i = 0; i < 3; i++) {
      c.save();
      c.rotate((i * Math.PI * 2) / 3);
      c.beginPath();
      c.moveTo(0, 50);
      c.lineTo(0, -15);
      c.moveTo(-15, -43);
      c.lineTo(-15, -23);
      c.lineTo(0, -12);
      c.lineTo(15, -23);
      c.lineTo(15, -43);
      c.stroke();
      c.restore();
    }
  });
  for (const s of [-1, 1]) {
    const glyph = (u, v) => {
      const f = s > 0 ? u : 1 - u,
        x = 473 + 67 * f - 3.3 * v,
        y = 423 + 16 * f + 15.2 * v;
      return [x, y, s * (lower(x, y) + 0.95)];
    };
    d.grid(K("wordmark"), glyph, 30, 9, "belly", s > 0);
    d.grid(
      K("badge"),
      (u, v) => {
        const x = 425 + (s > 0 ? u : 1 - u) * 13.3,
          y = 169.9 + 10.8 * v + (u - 0.5) * 0.7;
        return [x, y, s * (tank(x, y) + 0.7)];
      },
      14,
      12,
      "tank",
      s > 0,
    );
  }
}

function reflectorFinish(b) {
  const mat = b.material(K("optic"), 0xe2e5ea, 0.46, 0.22);
  if (typeof document === "undefined") return;
  const can = document.createElement("canvas");
  can.width = 480;
  can.height = 396;
  const ctx = can.getContext("2d");
  if (!ctx) return;
  const result = ctx.createImageData(can.width, can.height);
  // Faceted optical bowls reflect the dark shed, a white softbox and the chrome bulb shield.
  for (let y = 0; y < can.height; y++)
    for (let x = 0; x < can.width; x++) {
      const u = x / (can.width - 1),
        v = y / (can.height - 1),
        rib = u * 21 + 1.85 * (v - 0.4) ** 2 + 0.48 * Math.sin(5 * u);
      const f = rib - Math.floor(rib),
        band = Math.sin((v + 0.053 * Math.sin(u * 37)) * 14 + u * 6.5);
      const contour = Math.sqrt(
        ((u - 0.56) / 0.63) ** 2 + ((v - 0.43) / 0.61) ** 2,
      );
      const highlight =
        Math.exp(-(((f - 0.2) / 0.115) ** 2)) * 0.29 +
        Math.exp(-(((f - 0.53) / 0.035) ** 2)) * 0.21;
      const flare = Math.exp(-(((v - 0.74 + 0.48 * u) / 0.12) ** 2));
      const l = clamp(
        0.2 +
          0.29 * (1 + band) * 0.5 +
          0.15 * (1 - Math.abs(2 * f - 1)) +
          highlight +
          0.39 * flare +
          0.1 * Math.sin(contour * 20),
        0.07,
        1,
      );
      const n = (y * can.width + x) * 4;
      result.data[n] = 245 * l;
      result.data[n + 1] = 249 * l;
      result.data[n + 2] = 255 * l;
      result.data[n + 3] = 255;
    }
  ctx.putImageData(result, 0, 0);
  const cx = can.width * 0.53,
    cy = can.height * 0.39,
    r = can.width * 0.077;
  const lamp = ctx.createRadialGradient(
    cx - r * 0.2,
    cy - r * 0.2,
    1,
    cx,
    cy,
    r,
  );
  lamp.addColorStop(0, "#f3fcff");
  lamp.addColorStop(0.17, "#9aa5b2");
  lamp.addColorStop(0.49, "#474c52");
  lamp.addColorStop(0.72, "#171d25");
  lamp.addColorStop(0.83, "#a1adb4");
  lamp.addColorStop(0.92, "#e7ebef");
  lamp.addColorStop(1, "#454b56");
  ctx.fillStyle = lamp;
  ctx.beginPath();
  ctx.ellipse(cx, cy, r, r * 0.95, -0.32, 0, Math.PI * 2);
  ctx.fill();
  const texture = new T.CanvasTexture(can);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 8;
  mat.map = texture;
}

function frontCowl(b, d) {
  reflectorFinish(b);
  // Front photograph in its own rectified plane. The central intake, both separate lamp
  // openings and screen shoulders are cut in the shell rather than drawn onto an ellipsoid.
  const abscissa = [
    [120, 606],
    [140, 627],
    [153, 643],
    [171, 657],
    [188, 672],
    [209, 688],
    [229, 700],
    [245, 709],
    [253, 710],
    [265, 684],
  ];
  const front = (fx, fy, s, lift = 0) => {
    const z = (fx - 300) * 0.59,
      y = 113.2 + (fy - 31) * 0.609;
    const x = station(abscissa, y) - 0.00195 * z * z - 0.01 * Math.abs(z);
    return [x + lift, y, s * z];
  };
  const wing = [
    [323, 258],
    [325, 242],
    [328, 224],
    [333, 203],
    [340, 182],
    [350, 156],
    [359, 130],
    [369, 104],
    [381, 104],
    [392, 111],
    [409, 119],
    [425, 128],
    [439, 139],
    [449, 152],
    [454, 166],
    [453, 184],
    [447, 199],
    [438, 213],
    [423, 228],
    [408, 246],
    [396, 263],
    [391, 277],
    [383, 272],
    [373, 264],
    [358, 258],
    [342, 257],
    [330, 261],
  ];
  const lens = [
    [334, 246],
    [336, 233],
    [341, 216],
    [346, 207],
    [359, 195],
    [375, 183],
    [395, 172],
    [417, 161],
    [431, 152],
    [438, 150],
    [444, 152],
    [445, 157],
    [442, 169],
    [438, 185],
    [434, 198],
    [428, 209],
    [418, 216],
    [399, 224],
    [379, 232],
    [357, 241],
    [339, 249],
    [335, 249],
  ];
  const center = [389, 200];
  const shrink = (arr, k) => arr.map((p) => mix(center, p, k));
  const lensCore = shrink(lens, 0.946);
  const lampUV = (x, y) => [(x - 334) / 112, 1 - (y - 149) / 101];
  for (const s of [-1, 1]) {
    const plane = (x, y) => front(x, y, s);
    const nose = "nose";
    d.trim(nose, wing, plane, {
      holes: [lens],
      step: 4,
      owner: nose,
      flip: s < 0,
    });
    // A swept return connects the front lip to the side shoulder and the dash surround.
    const hull = [
      [370, 104],
      [385, 107],
      [410, 120],
      [431, 132],
      [448, 148],
      [453, 165],
      [453, 184],
      [446, 201],
      [435, 215],
      [419, 233],
      [406, 249],
      [391, 277],
    ];
    const rear = [
      [608, 146, 43],
      [617, 152, 55],
      [628, 157, 66],
      [635, 165, 74],
      [644, 177, 80],
      [644, 186, 84],
      [640, 198, 86],
      [630, 213, 86],
      [622, 224, 86],
      [632, 235, 81],
      [656, 251, 75],
      [680, 267, 63],
    ];
    const cf = curve(hull.map(([x, y]) => front(x, y, s)));
    const cr = curve(rear.map(([x, y, z]) => [x, y, s * z]));
    d.grid(
      nose,
      (u, v) => {
        const a = cf.getPoint(u).toArray(),
          z = cr.getPoint(u).toArray(),
          p = mix(a, z, v);
        p[2] += s * 3.9 * Math.sin(v * Math.PI) * Math.sin(u * Math.PI);
        return p;
      },
      43,
      13,
      nose,
      s < 0,
    );
    d.trim(
      K("blue"),
      [
        [376, 112],
        [396, 118],
        [423, 133],
        [434, 145],
        [418, 155],
        [401, 167],
        [382, 183],
        [371, 195],
        [381, 161],
        [384, 144],
      ],
      (x, y) => front(x, y, s, 0.42),
      { step: 4, owner: nose, flip: s < 0 },
    );
    d.trim(
      K("stripe"),
      [
        [389, 113],
        [398, 118],
        [419, 132],
        [408, 126],
      ],
      (x, y) => front(x, y, s, 0.55),
      { owner: nose, flip: s < 0 },
    );
    d.trim(
      K("navy"),
      [
        [426, 133],
        [434, 139],
        [439, 145],
        [423, 154],
        [410, 165],
        [416, 153],
      ],
      (x, y) => front(x, y, s, 0.55),
      { owner: nose, flip: s < 0 },
    );
    d.trim(K("bezel"), lens, (x, y) => front(x, y, s, -0.74), {
      step: 4,
      owner: nose,
      flip: s < 0,
    });
    d.trim(
      K("optic"),
      lensCore,
      (x, y) => {
        const p = front(x, y, s, 0.1);
        p[0] -=
          0.85 * Math.max(0, 1 - ((x - 389) / 56) ** 2 - ((y - 199) / 49) ** 2);
        return p;
      },
      { step: 3.5, owner: nose, flip: s < 0, uvAt: lampUV },
    );
    // Thin rim and small prismatic facets are visible on both the silver reflector and bulb.
    for (const a of [2, 5, 8, 11, 14, 17, 20]) {
      const from = shrink([lens[a]], 0.95)[0],
        to = shrink([lens[(a + 1) % lens.length]], 0.95)[0];
      d.tube(
        K("flute"),
        [
          front(...from, s, 0.16),
          front(...mix(from, to, 0.5), s, 0.23),
          front(...to, s, 0.14),
        ],
        0.24,
        nose,
      );
    }
    d.trim(K("glass"), lensCore, (x, y) => front(x, y, s, 1.15), {
      step: 6,
      owner: nose,
      flip: s < 0,
    });
  }
  // The outboard edge of each headlamp is also visible in a strict side elevation.
  // Its oblique crystal has a darker return, with a polished bright edge on the inner bevel.
  const lampRim = [
    [179, 80],
    [185, 83],
    [194, 83],
    [202, 81],
    [213, 77],
    [224, 68],
    [235, 49],
    [242, 38],
    [248, 29],
  ];
  const lensWidth = (x, y) =>
    station(lampRim, y) + (x - (653 + (y - 183) * 0.8)) * 0.12;
  for (const s of [-1, 1]) {
    const cheek = [
      [650, 181],
      [660, 185],
      [670, 193],
      [681, 206],
      [692, 222],
      [701, 238],
      [705, 246],
      [695, 241],
      [684, 235],
      [677, 230],
      [670, 219],
      [665, 207],
      [660, 193],
    ];
    d.panel(K("bezel"), s, cheek, (x, y) => lensWidth(x, y) + 0.65, {
      owner: "nose",
      step: 3,
    });
    const inset = [
      [657, 186],
      [664, 191],
      [675, 202],
      [686, 216],
      [695, 231],
      [702, 242],
      [694, 238],
      [683, 231],
      [675, 221],
      [671, 211],
      [666, 198],
    ];
    d.panel(K("lens-edge"), s, inset, (x, y) => lensWidth(x, y) + 1.05, {
      owner: "nose",
      step: 3,
    });
    d.panel(
      K("satin"),
      s,
      [
        [662, 190],
        [668, 195],
        [679, 209],
        [692, 229],
        [697, 237],
        [687, 229],
        [678, 215],
      ],
      (x, y) => lensWidth(x, y) + 1.26,
      { owner: "nose", step: 3 },
    );
    for (const [x, y] of [
      [670, 202],
      [674, 209],
      [680, 218],
      [685, 225],
      [691, 233],
    ]) {
      d.tube(
        K("reflector"),
        [
          [x - 1.5, y - 2.4, s * (lensWidth(x - 1.5, y - 2.4) + 1.46)],
          [x + 1, y + 2.2, s * (lensWidth(x + 1, y + 2.2) + 1.46)],
        ],
        0.36,
        "nose",
      );
    }
    const ridge = (x, y) =>
      station(
        [
          [619, 53],
          [635, 61],
          [650, 70],
          [666, 74],
          [676, 70],
          [685, 61],
        ],
        x,
      );
    d.panel(
      K("navy"),
      s,
      [
        [619, 148],
        [630, 154],
        [645, 164],
        [661, 177],
        [673, 191],
        [681, 203],
        [671, 193],
        [656, 183],
        [642, 175],
      ],
      ridge,
      { owner: "nose", step: 3 },
    );
  }
  const throat = [
    [252, 159],
    [266, 165],
    [283, 175],
    [292, 190],
    [300, 203],
    [308, 190],
    [318, 175],
    [337, 165],
    [348, 159],
    [340, 189],
    [330, 224],
    [323, 258],
    [313, 262],
    [299, 264],
    [284, 261],
    [278, 255],
    [271, 222],
    [261, 189],
  ];
  const throatFace = (x, y, w = 0) => front(x, y, 1, w);
  d.trim(K("inner"), throat, (x, y) => throatFace(x, y, -12), {
    step: 5,
    owner: "nose",
  });
  for (let i = 0; i < throat.length; i++) {
    const a = throat[i],
      c = throat[(i + 1) % throat.length];
    d.grid(
      K("seam"),
      (u, v) => {
        const [x, y] = mix(a, c, u);
        return throatFace(x, y, -12 * v);
      },
      5,
      4,
      "nose",
    );
  }
  for (const [y, w] of [
    [204, 32],
    [224, 25],
    [242, 21],
  ]) {
    d.tube(
      K("satin"),
      [
        throatFace(300 - w, y - 5, -5.1),
        throatFace(300, y + 3, -5.7),
        throatFace(300 + w, y - 5, -5.1),
      ],
      0.66,
      "nose",
    );
  }
  d.tube(
    K("satin"),
    [
      throatFace(300, 193, -5),
      throatFace(300, 223, -4),
      throatFace(300, 255, -4),
    ],
    0.67,
    "nose",
  );
  // The small central point sits ahead of the screen, dividing the ram-air channel.
  const spine = [
    [279, 155],
    [288, 151],
    [300, 138],
    [313, 151],
    [321, 158],
    [313, 171],
    [308, 188],
    [305, 202],
    [300, 207],
    [296, 203],
    [293, 187],
    [289, 171],
  ];
  d.trim(
    K("satin"),
    spine,
    (x, y) => throatFace(x, y, -0.2 + 2.3 * (1 - Math.abs(x - 300) / 22)),
    { owner: "nose", step: 3 },
  );
  d.trim(
    K("reflector"),
    [
      [293, 156],
      [300, 147],
      [307, 155],
      [306, 172],
      [301, 198],
      [298, 180],
    ],
    (x, y) => throatFace(x, y, 2.35),
    { owner: "nose", step: 4 },
  );
  windscreenAndMirrors(b, d, front);
}

function windscreenAndMirrors(b, d, front) {
  const upper = [
    [210, 65],
    [223, 53],
    [246, 40],
    [270, 33],
    [292, 30],
    [300, 30],
  ];
  const lower = [
    [236, 96],
    [246, 113],
    [255, 142],
    [264, 163],
    [282, 175],
    [300, 189],
  ];
  for (const s of [-1, 1]) {
    function glass(u, v) {
      const at = (rows, t) => {
        const n = t * (rows.length - 1),
          i = Math.min(rows.length - 2, Math.floor(n));
        return mix(rows[i], rows[i + 1], n - i);
      };
      const [fx, fy] = mix(at(upper, u), at(lower, u), v);
      const z = (300 - fx) * 0.59;
      const y = 113.2 + (fy - 31) * 0.609;
      const x =
        station(
          [
            [112, 592],
            [132, 610],
            [160, 636],
            [182, 651],
            [204, 674],
          ],
          y,
        ) +
        0.03 * z -
        3.4 * (1 - u) * Math.sin(Math.PI * v);
      return [x, y, s * z];
    }
    d.grid(K("screen"), glass, 34, 23, "nose", s > 0);
    const edge = Array.from({ length: 20 }, (_, i) => glass(i / 19, 0));
    d.tube(K("lens-edge"), edge, 0.64, "nose");
    const foot = Array.from({ length: 15 }, (_, i) => glass(0, i / 14));
    d.tube(K("seam"), foot, 0.9, "nose");
    // Mirror stems emerge from the upper corners of the fairing and taper outboard.
    const anchor = [624, 152, s * 62],
      stalk = [615, 136, s * 83],
      end = [611, 126, s * 112];
    d.orb(K("seam"), anchor, [8.3, 4.0, 6.8], [0, 0, -0.4], "nose");
    d.tube(K("seam"), [anchor, stalk, end], 2.0, "nose");
    d.rod(
      K("rubber"),
      [622, 147, 66 * s],
      [618, 143, 73 * s],
      3.8,
      2.8,
      "nose",
    );
    // Molded asymmetric housing and an inset silver back face, both in a local XY outline.
    const shape = [
      [-23, -3],
      [-21, -10],
      [-13, -15],
      [3, -19],
      [15, -19],
      [21, -15],
      [22, -8],
      [21, 1],
      [18, 10],
      [11, 14],
      [-9, 14],
      [-20, 10],
      [-23, 5],
    ];
    const mirrorFace = (p, k = 1, depth = 0) => [
      609 + 0.18 * p[0] - 0.46 * p[1] + depth,
      122 + p[1] * k,
      s * (109 + p[0] * k),
    ];
    for (let i = 0; i < shape.length; i++) {
      const a = shape[i],
        z = shape[(i + 1) % shape.length];
      d.grid(
        K("seam"),
        (u, v) => {
          const f = v * Math.PI * 0.5;
          return mirrorFace(mix(a, z, u), Math.cos(f), 12 * Math.sin(f));
        },
        5,
        12,
        "nose",
        s > 0,
      );
      d.grid(
        K("rubber"),
        (u, v) => mirrorFace(mix(a, z, u), lerp(0.89, 1, v), lerp(-1.65, 0, v)),
        4,
        2,
        "nose",
      );
    }
    d.trim(K("mirror"), shape, (x, y) => mirrorFace([x, y], 0.89, -1.65), {
      step: 3,
      owner: "nose",
      flip: s > 0,
    });
    for (const [x, y, z] of [
      [627, 153, 55],
      [646, 173, 50],
      [661, 191, 39],
    ]) {
      d.orb(K("bolt"), [x, y, s * z], [1.5, 1.3, 1.0], undefined, "nose");
    }
  }
}

function cockpit(b, d) {
  // Clip-ons, instrument binnacle and top yoke sit behind the screen.
  d.tube(
    K("satin"),
    [
      [561, 178, -41],
      [570, 174, -25],
      [576, 175, 0],
      [570, 174, 25],
      [561, 178, 41],
    ],
    4.4,
    "nose",
  );
  for (const s of [-1, 1]) {
    d.rod(
      K("metal"),
      [561, 172, 36 * s],
      [562.2, 168, 36 * s],
      5.1,
      4.7,
      "nose",
      24,
    );
    d.rod(K("inner"), [568, 176, 36 * s], [542, 188, 73 * s], 3.1, 2.8, "nose");
    d.rod(
      K("rubber"),
      [551, 183, 58 * s],
      [536, 192, 79 * s],
      4.2,
      4.4,
      "nose",
    );
    for (let i = 0; i < 9; i++) {
      const f = i / 10,
        a = mix([550, 183.5, 59 * s], [536, 191.6, 78 * s], f),
        c = mix([550, 183.5, 59 * s], [536, 191.6, 78 * s], f + 0.025);
      d.rod(K("seam"), a, c, 4.38, 4.38, "nose", 13);
    }
    d.orb(K("seam"), [550, 184, 57 * s], [5.2, 5.3, 4.3], undefined, "nose");
    d.tube(
      K("metal"),
      [
        [558, 175, 53 * s],
        [563, 176, 66 * s],
        [560, 178, 76 * s],
        [547, 187, 82 * s],
        [538, 191, 83 * s],
      ],
      1.5,
      "nose",
    );
    d.orb(K("metal"), [537, 191.7, 83 * s], [2.0, 2, 2], undefined, "nose");
    d.tube(
      K("rubber"),
      [
        [554, 186, 53 * s],
        [578, 178, 39 * s],
        [591, 187, 22 * s],
        [580, 202, 14 * s],
      ],
      1.2,
      "nose",
    );
  }
  d.rod(K("bolt"), [567, 171, 50], [566, 151, 52], 1.45, 1.45, "nose");
  d.rod(K("clock"), [567, 153, 52], [567, 140, 52], 5.7, 7.2, "nose", 24);
  d.rod(K("rubber"), [567, 140, 52], [567, 137, 52], 7.5, 7.5, "nose", 24);
  const binnacle = [
    [-29, 0],
    [-23, -6],
    [-15, -10],
    [-6, -12],
    [8, -11],
    [22, -6],
    [28, -1],
    [26, 5],
    [17, 10],
    [-15, 10],
    [-23, 7],
  ];
  const dash = (z, y, offset = 0) => [593 + y * 0.48 + offset, 164 + y, z];
  for (let i = 0; i < binnacle.length; i++) {
    const a = binnacle[i],
      c = binnacle[(i + 1) % binnacle.length];
    d.grid(
      K("inner"),
      (u, v) => {
        const [z, y] = mix(a, c, u);
        return dash(z * (1 - 0.14 * v), y * (1 - 0.12 * v), v * 6);
      },
      4,
      4,
      "nose",
    );
  }
  d.trim(K("inner"), binnacle, (z, y) => dash(z * 0.86, y * 0.88, 6), {
    owner: "nose",
  });
  d.trim(K("bezel"), binnacle, (z, y) => dash(z, y, -0.3), {
    owner: "nose",
    flip: true,
  });
  d.trim(
    K("clock"),
    [
      [-3, -4],
      [18, -4],
      [21, 0],
      [17, 6],
      [-3, 6],
    ],
    (z, y) => dash(z, y, -0.8),
    { owner: "nose", flip: true },
  );
  d.trim(K("satin"), ring(-12, -1, 8.6, 8, 26), (z, y) => dash(z, y, -0.95), {
    owner: "nose",
    flip: true,
  });
  for (let i = 0; i < 13; i++) {
    const a = 2.3 + i * 0.36;
    d.tube(
      K("flute"),
      [
        dash(-12 + 6.5 * Math.cos(a), -1 + 6.3 * Math.sin(a), -1.02),
        dash(-12 + 7.5 * Math.cos(a), -1 + 7.1 * Math.sin(a), -1.02),
      ],
      0.21,
      "nose",
    );
  }
  d.tube(K("red"), [dash(-12, -1, -1.1), dash(-16, 3, -1.1)], 0.37, "nose");
  d.rod(K("metal"), [574, 173, 0], [575, 170, 0], 5.9, 5.3, "nose");
  d.rod(K("seam"), [574, 169.9, 0], [574, 169.4, 0], 2.6, 2.6, "nose");
}

function rearLights(b, d) {
  // Rear lamp face sits below the tail point, tapering into the undertail.
  const outline = [
    [0, 0],
    [12, 4],
    [21, 15],
    [22, 22],
    [16, 30],
    [0, 31],
    [-16, 30],
    [-22, 22],
    [-21, 15],
    [-12, 4],
  ];
  const face = (a, h, dx = 0) => [
    66 + h * 1.3 + Math.abs(a) * 0.12 + dx,
    147 + h,
    a,
  ];
  d.trim(K("seam"), outline, (x, y) => face(x, y), {
    step: 2,
    owner: "tail",
    flip: true,
  });
  d.trim(K("crystal"), outline, (x, y) => face(0.89 * x, 2 + y * 0.85, -0.6), {
    step: 2,
    owner: "tail",
    flip: true,
  });
  for (const s of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const x = (2.5 + i * 2.4) * s;
      d.tube(
        K("lens-edge"),
        [
          face(x, 6 + Math.abs(x) * 0.46, -0.3),
          face(x, 19, -0.5),
          face(x, 26, -0.5),
        ],
        0.38,
        "tail",
      );
    }
  for (const s of [-1, 1]) {
    const bracket = [
      [95, 228],
      [110, 219],
      [144, 200],
      [166, 193],
      [173, 199],
      [149, 211],
      [117, 226],
      [105, 231],
    ];
    const holes = [
      [
        [128, 214],
        [140, 205],
        [147, 207],
        [141, 212],
        [132, 216],
      ],
      [
        [111, 222],
        [121, 215],
        [126, 215],
        [119, 222],
        [113, 224],
      ],
    ];
    d.panel(K("metal"), s, bracket, 19, {
      holes,
      depth: 1.9,
      owner: "tail",
      step: 3,
    });
  }
  d.shell(
    K("inner"),
    [
      [28, 228, 231, 1],
      [33, 220, 233, 11],
      [49, 220, 236, 19],
      [70, 223, 243, 24],
      [91, 224, 245, 18],
      [108, 230, 242, 5],
    ],
    0.7,
    "tail",
  );
  d.trim(
    K("red-lens"),
    [
      [-20, 0],
      [-15, -4],
      [13, -4],
      [20, 0],
      [16, 6],
      [-16, 6],
    ],
    (z, y) => [51 + y * 0.3, 234 + y, z],
    { step: 2.7, owner: "tail", flip: true },
  );
  for (const s of [-1, 1]) {
    d.rod(K("rubber"), [91, 242, s * 15], [100, 248, 47 * s], 2.2, 2.2, "tail");
    d.orb(K("bezel"), [102, 249, 49 * s], [7, 4.8, 9], [0, 0, 0.08], "tail");
    d.orb(K("amber"), [99, 250, 53 * s], [6.3, 4.2, 7.6], undefined, "tail");
  }
  d.panel(
    K("seam"),
    1,
    [
      [69, 240],
      [76, 245],
      [68, 257],
      [54, 271],
      [40, 280],
      [31, 295],
      [29, 295],
      [32, 284],
      [44, 262],
      [51, 253],
    ],
    3.8,
    { depth: 7.6, owner: "tail" },
  );
  const plate = [
    [-22, 0],
    [22, 0],
    [23, 22],
    [-23, 22],
  ];
  d.trim(K("inner"), plate, (z, y) => [57 - 0.63 * y, 251 + y, z], {
    owner: "tail",
    flip: true,
    step: 5,
  });
}

// The annual bodies keep the physical mouldings. The small islands below belong
// to the 2014 US graphics package and are replaced by the artwork of each market.
function yearDrafts(base) {
  const livery = new Set(["r14-blue", "r14-pearl", "r14-navy", "r14-stripe"]);
  return {
    ...base,
    panel(key, side, outline, width, options) {
      if (!livery.has(key))
        return base.panel(key, side, outline, width, options);
      if (key === "r14-blue" && options?.owner === "tail" && options.depth)
        return base.panel("tail", side, outline, width, options);
    },
    trim(key, ...args) {
      if (!livery.has(key)) return base.trim(key, ...args);
    },
    tube(key, ...args) {
      if (key !== "r14-stripe") return base.tube(key, ...args);
    },
  };
}
export function buildR62014Body(b, annual) {
  materials(b);
  const raw = r6PanelDrafts(b);
  const d = annual ? yearDrafts(raw) : raw;
  const tank = tankAndSeats(b, d);
  const maps = fairings(b, d);
  if (annual) draw13SFinish(b, raw, annual, tank, maps);
  addGraphics(b, d, tank, maps.lower, annual);
  frontCowl(b, d);
  cockpit(b, d);
  rearLights(b, d);
}
