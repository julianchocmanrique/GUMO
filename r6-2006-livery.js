import { completeR62006Cowl } from "./r6-2006-cowl.js";

// Original livery geometry for the 2C0 exterior. Coordinates of the speed blocks
// are registered to the 2006 white/red right elevation. The passenger-seat cover
// follows the pearl solo-seat configuration rather than the factory red pad.
import * as T from "./vendor/three.module.js";

const UNIT = 1.38 / 590;
const WHITE = 0xe8e9ed;
const CRIMSON = 0xba162a;
const DERBY_RED = 0xb32c39;
const ink = {
  red: "r606-decal-red",
  black: "r606-decal-charcoal",
  silver: "r606-decal-silver",
  white: "r606-decal-letter",
};
const sidePanel = (key) => key === "left-panel" || key === "right-panel";
const modelX = (v) => 460 + v / UNIT;
const modelY = (v) => 515 - v / UNIT;
const lerp = T.MathUtils.lerp;
const cross = (a, b, c) =>
  (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);

// UV rows in the existing 2C0 mould follow its upper crease and lower return.
// Register each to the same physical features in the studio elevation.
const bladeRows = [
  [
    [424, 410],
    [468, 325],
    [501, 292],
    [535, 277],
    [578, 261],
    [620, 246],
    [665, 230],
    [711, 225],
    [754, 234],
    [783, 245],
  ],
  [
    [428, 413],
    [475, 340],
    [513, 303],
    [548, 282],
    [583, 265],
    [624, 250],
    [673, 235],
    [717, 229],
    [756, 237],
    [783, 245],
  ],
  [
    [430, 417],
    [483, 371],
    [526, 348],
    [571, 325],
    [611, 305],
    [652, 285],
    [694, 268],
    [732, 256],
    [763, 249],
    [783, 245],
  ],
];
function bladeChart(_position, u, v) {
  const column = Math.min(8, Math.floor(u * 9));
  const f = u * 9 - column;
  const row = Math.min(1, Math.floor(v * 2)),
    t = v * 2 - row;
  return [0, 1].map((k) =>
    lerp(
      lerp(bladeRows[row][column][k], bladeRows[row][column + 1][k], f),
      lerp(bladeRows[row + 1][column][k], bladeRows[row + 1][column + 1][k], f),
      t,
    ),
  );
}

function cutEdge(poly, a, b, orientation) {
  if (!poly.length) return poly;
  const out = [];
  let last = poly[poly.length - 1],
    distance = orientation * cross(a, b, last);
  for (const p of poly) {
    const next = orientation * cross(a, b, p);
    if (distance >= 0 !== next >= 0) {
      const f = distance / (distance - next);
      out.push([lerp(last[0], p[0], f), lerp(last[1], p[1], f)]);
    }
    if (next >= 0) out.push(p);
    distance = next;
    last = p;
  }
  return out;
}

function applyInk(
  b,
  mesh,
  chart,
  design,
  { side = 0, up = false, owner = mesh.userData.paintId } = {},
) {
  const geometry = mesh.geometry,
    position = geometry.getAttribute("position"),
    normal = geometry.getAttribute("normal"),
    uv = geometry.getAttribute("uv");
  const index = geometry.index?.array,
    total = index?.length ?? position.count;
  const coords = new Array(position.count);
  for (let i = 0; i < position.count; i++) {
    coords[i] = chart(
      [position.getX(i), position.getY(i), position.getZ(i)],
      uv.getX(i),
      1 - uv.getY(i),
    );
  }
  const p = new T.Vector3(),
    n = new T.Vector3(),
    each = new T.Vector3();
  for (const { material, outline, raise = 0.45 } of design) {
    const vectors = outline.map((q) => new T.Vector2(...q));
    const pieces = T.ShapeUtils.triangulateShape(vectors, []).map((t) =>
      t.map((i) => outline[i]),
    );
    const xs = outline.map((q) => q[0]),
      ys = outline.map((q) => q[1]);
    const xmin = Math.min(...xs),
      xmax = Math.max(...xs),
      ymin = Math.min(...ys),
      ymax = Math.max(...ys);
    const pos = [],
      norm = [],
      texcoords = [],
      indices = [];
    const offset = raise * UNIT;
    for (let f = 0; f < total; f += 3) {
      const i0 = index ? index[f] : f,
        i1 = index ? index[f + 1] : f + 1,
        i2 = index ? index[f + 2] : f + 2;
      // The loft can be double-sided with inward normals. The circular UV station
      // defines the crown independently of triangle winding and shared seam vertices.
      if (
        up &&
        Math.cos(2 * Math.PI * uv.getY(i0)) +
          Math.cos(2 * Math.PI * uv.getY(i1)) +
          Math.cos(2 * Math.PI * uv.getY(i2)) <
          0.35
      )
        continue;
      const a = coords[i0],
        c = coords[i1],
        d = coords[i2];
      if (
        Math.max(a[0], c[0], d[0]) < xmin ||
        Math.min(a[0], c[0], d[0]) > xmax ||
        Math.max(a[1], c[1], d[1]) < ymin ||
        Math.min(a[1], c[1], d[1]) > ymax
      )
        continue;
      const area = cross(a, c, d);
      if (Math.abs(area) < 0.00001) continue;
      const sign = Math.sign(area);
      for (const tri of pieces) {
        let poly = cutEdge(tri, a, c, sign);
        poly = cutEdge(poly, c, d, sign);
        poly = cutEdge(poly, d, a, sign);
        if (poly.length < 3) continue;
        const start = pos.length / 3;
        for (const q of poly) {
          const wa = cross(c, d, q) / area,
            wb = cross(d, a, q) / area,
            wc = 1 - wa - wb;
          p.fromBufferAttribute(position, i0)
            .multiplyScalar(wa)
            .addScaledVector(each.fromBufferAttribute(position, i1), wb)
            .addScaledVector(each.fromBufferAttribute(position, i2), wc);
          n.fromBufferAttribute(normal, i0)
            .multiplyScalar(wa)
            .addScaledVector(each.fromBufferAttribute(normal, i1), wb)
            .addScaledVector(each.fromBufferAttribute(normal, i2), wc)
            .normalize();
          const outward = side || Math.sign(p.z) || 1;
          if (up ? n.y < 0 : n.z * outward < 0) n.negate();
          if (up) p.y += offset;
          else p.z += outward * offset;
          pos.push(p.x, p.y, p.z);
          norm.push(n.x, n.y, n.z);
          texcoords.push(0, 0);
        }
        for (let j = 1; j + 1 < poly.length; j++) {
          const iA = start,
            iB = start + j,
            iC = start + j + 1;
          const v0 = new T.Vector3().fromArray(pos, iA * 3);
          const edge1 = new T.Vector3().fromArray(pos, iB * 3).sub(v0);
          const edge2 = new T.Vector3().fromArray(pos, iC * 3).sub(v0);
          if (edge1.cross(edge2).lengthSq() < 1e-22) continue;
          if (edge1.dot(each.fromArray(norm, iA * 3)) > 0)
            indices.push(iA, iB, iC);
          else indices.push(iA, iC, iB);
        }
      }
    }
    if (!indices.length) continue;
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new T.Float32BufferAttribute(norm, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(texcoords, 2));
    g.setIndex(indices);
    b.add(material, g, owner);
  }
}

const shape = (material, outline, raise) => ({ material, outline, raise });
function sideDesign(side) {
  const shapes = [
    shape(
      ink.red,
      [
        [524, 312],
        [571, 298],
        [602, 290],
        [657, 276],
        [570, 280],
        [600, 269],
        [658, 254],
        [609, 260],
        [645, 249],
        [692, 233],
        [708, 228],
        [702, 224],
        [726, 229],
        [761, 236],
        [784, 243],
        [765, 250],
        [727, 262],
        [690, 276],
        [652, 291],
        [614, 303],
        [566, 309],
      ],
      0.48,
    ),
    shape(
      ink.black,
      [
        [524, 312],
        [575, 306],
        [614, 300],
        [649, 290],
        [670, 284],
        [649, 295],
        [611, 305],
        [560, 311],
      ],
      0.67,
    ),
    shape(
      ink.black,
      [
        [575, 279],
        [608, 271],
        [648, 259],
        [700, 259],
        [728, 254],
        [703, 263],
        [662, 275],
        [644, 278],
        [655, 271],
        [624, 275],
      ],
      0.68,
    ),
    shape(
      ink.silver,
      [
        [649, 278],
        [685, 268],
        [715, 261],
        [744, 253],
        [711, 265],
        [674, 277],
        [654, 283],
      ],
      0.72,
    ),
    shape(
      ink.white,
      [
        [637, 258],
        [668, 251],
        [706, 249],
        [726, 245],
        [713, 251],
        [692, 255],
        [662, 258],
      ],
      0.78,
    ),
  ];
  // Slanted R and 6 preserve their reading direction on opposite sides.
  const letters = [
    [
      [0, 12],
      [8, 0],
      [23, 0],
      [27, 2],
      [24, 6],
      [18, 8],
      [12, 8],
      [20, 12],
      [13, 12],
      [8, 9],
      [5, 12],
    ],
    [
      [9, 4],
      [10.5, 2],
      [21.5, 2],
      [20, 4.3],
      [17, 5.3],
      [9, 5.3],
    ],
    [
      [49, 0],
      [45, 2.8],
      [35, 2.8],
      [31.5, 5.1],
      [43, 5.1],
      [45.3, 6.0],
      [41, 12],
      [26, 12],
      [23.5, 10],
      [29, 2.5],
      [34, 0],
    ],
    [
      [30.0, 9.6],
      [37.4, 9.6],
      [39.3, 7.5],
      [31.5, 7.5],
    ],
  ];
  for (let i = 0; i < letters.length; i++) {
    const outline = letters[i].map(([x, y]) => [
      side > 0 ? 689 + x * 0.99 : 737 - x * 0.99,
      250 + y * 0.59 - (x - 24) * 0.025,
    ]);
    shapes.push(shape(i % 2 ? ink.red : ink.white, outline, 1.05 + i * 0.055));
  }
  return shapes;
}

function configMaterials(b) {
  for (const key of [
    "tank",
    "nose",
    "tail",
    "left-panel",
    "right-panel",
    "belly",
    "fender",
  ]) {
    const mat = b.mats[key];
    mat.color.setHex(key === "belly" || key === "fender" ? CRIMSON : WHITE);
    mat.metalness = key === "belly" || key === "fender" ? 0.25 : 0.3;
    mat.roughness = 0.285;
    mat.clearcoat = 0.72;
    mat.clearcoatRoughness = 0.17;
    mat.specularIntensity = 0.62;
  }
  const seat = b.mats.seat;
  seat.color.setHex(DERBY_RED);
  seat.roughness = 0.79;
  seat.metalness = 0.018;
  seat.clearcoat = 0.015;
  b.mats.stitch.color.setHex(0x882834);
  const specs = [
    [ink.red, 0xbf172c, 0.24, 0.29],
    [ink.black, 0x29282d, 0.26, 0.35],
    [ink.silver, 0x9b9ba3, 0.43, 0.3],
    [ink.white, 0xf5f4f0, 0.16, 0.32],
  ];
  for (const [key, color, metal, rough] of specs)
    b.material(key, color, metal, rough);
}

export function applyR62006Livery(b) {
  configMaterials(b);
  const parts = [...b.root.children].filter((obj) => obj.isMesh);
  const prepared = new Map();
  for (const mesh of parts) {
    const owner = mesh.userData.paintId,
      mat = mesh.material;
    if (
      sidePanel(owner) &&
      [b.mats.r6Ink, b.mats.silverInk, b.mats.white].includes(mat)
    ) {
      b.root.remove(mesh);
      continue;
    }
    const g = mesh.geometry;
    if (!g.boundingBox) g.computeBoundingBox();
    const bounds = g.boundingBox;
    if (sidePanel(owner) && mat === b.mats[owner]) {
      const last = prepared.get(owner);
      if (!last || bounds.min.y < last.geometry.boundingBox.min.y)
        prepared.set(owner, mesh);
    }
    if (mat === b.mats.frameDark) {
      // The large radiator guide is the continuation of the lower lacquered panel in the white/red trim.
      const p = g.getAttribute("position");
      if (
        p.count === 38 * 13 &&
        Math.abs(modelX(p.getX(0)) - 502) < 1 &&
        Math.abs(modelY(p.getY(0)) - 350) < 1
      ) {
        mesh.material = b.mats.belly;
        mesh.name = "belly";
        mesh.userData.paintId = "belly";
        mesh.userData.mechanicalId = "belly";
      }
    }
    if (mat === b.mats.seat && modelX(bounds.max.x) < 230) {
      mesh.material = b.mats.tail;
      mesh.name = "tail";
      mesh.userData.paintId = "tail";
      mesh.userData.mechanicalId = "tail";
    }
    if (mat === b.mats.stitch && modelX(bounds.max.x) < 225)
      b.root.remove(mesh);
  }
  for (const [owner, mesh] of prepared) {
    const s = owner === "right-panel" ? 1 : -1;
    applyInk(b, mesh, bladeChart, sideDesign(s), { side: s, owner });
  }
  const rearMarks = [
    shape(
      ink.red,
      [
        [96, 94],
        [132, 108],
        [172, 125],
        [216, 144],
        [265, 166],
        [290, 181],
        [274, 175],
        [247, 166],
        [208, 151],
        [176, 134],
        [141, 116],
      ],
      0.51,
    ),
    shape(
      ink.silver,
      [
        [107, 101],
        [150, 120],
        [194, 139],
        [224, 151],
        [252, 165],
        [232, 158],
        [190, 140],
        [149, 122],
      ],
      0.68,
    ),
  ];
  for (const mesh of parts) {
    if (mesh.material === b.mats.tail)
      applyInk(b, mesh, (p) => [modelX(p[0]), modelY(p[1])], rearMarks, {
        owner: "tail",
      });
    if (mesh.material === b.mats.tank) {
      const crown = [
        shape(
          ink.red,
          [
            [379, 0],
            [397, -8],
            [430, -13],
            [459, -12],
            [477, -7],
            [488, -2],
            [474, 3],
            [446, 8],
            [418, 10],
            [395, 7],
          ],
          0.48,
        ),
        shape(
          ink.black,
          [
            [379, 0],
            [398, 7],
            [423, 9],
            [452, 6],
            [470, 2],
            [486, -2],
            [477, 2],
            [451, 9],
            [422, 13],
            [397, 9],
          ],
          0.68,
        ),
        shape(
          ink.silver,
          [
            [385, -3],
            [404, -9],
            [437, -14],
            [465, -11],
            [475, -8],
            [454, -10],
            [434, -11],
            [405, -7],
          ],
          0.73,
        ),
      ];
      applyInk(b, mesh, (p) => [modelX(p[0]), p[2] / UNIT], crown, {
        up: true,
        owner: "tank",
      });
    }
  }
  completeR62006Cowl(b);
}
