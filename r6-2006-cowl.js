import * as THREE from "./vendor/three.module.js";

const scale = 1.38 / 590;
const point = ([x, y, z]) =>
  new THREE.Vector3((x - 460) * scale, (515 - y) * scale, z * scale);

// The right elevation of the white/red 2C0 puts the airbox against the
// Deltabox casting. A continuous inner shell must still exist when the
// rider looks across the bike through the gap below the steering head.
function airboxAndFrame(b) {
  b.loft(
    "innerCowl",
    [
      [332, 187, 214, 25],
      [366, 181, 232, 36],
      [391, 172, 253, 40],
      [417, 166, 246, 46],
      [458, 153, 218, 51],
      [506, 141, 197, 54],
      [548, 135, 177, 48],
      [588, 134, 160, 35],
      [623, 139, 153, 21],
    ],
    0.62,
  );
  for (const side of [-1, 1]) {
    b.panel(
      "frameDark",
      [
        [
          [363, 204, 36],
          [395, 210, 47],
          [420, 205, 54],
          [465, 182, 59],
          [511, 164, 63],
          [566, 149, 51],
          [617, 142, 28],
        ],
        [
          [375, 225, 40],
          [398, 235, 50],
          [428, 215, 57],
          [469, 190, 61],
          [518, 168, 60],
          [569, 153, 50],
          [621, 144, 25],
        ],
        [
          [379, 251, 33],
          [405, 259, 49],
          [434, 224, 52],
          [474, 198, 55],
          [520, 176, 54],
          [575, 156, 45],
          [620, 150, 23],
        ],
      ],
      side,
      33,
      9,
    );
    // Inner gusset above the swingarm spindle. The shock remains visible
    // behind the two spars when viewed from the opposite side.
    b.panel(
      "frame",
      [
        [
          [376, 246, 34],
          [387, 238, 39],
          [400, 234, 43],
          [423, 226, 46],
        ],
        [
          [379, 265, 35],
          [390, 260, 41],
          [401, 245, 48],
          [420, 233, 48],
        ],
        [
          [384, 273, 36],
          [391, 270, 42],
          [405, 247, 47],
          [416, 239, 46],
        ],
      ],
      side,
      17,
      5,
    );
  }
}
function rearProtection(b) {
  // A short rounded mudguard over the top/front quadrant of the 180 rear
  // tyre is independent of the diagonal swingarm and the chain guide.
  const stations = [
    [189, 226, 21],
    [202, 231, 28],
    [221, 238, 35],
    [243, 244, 38],
    [262, 254, 38],
    [281, 268, 33],
    [294, 282, 30],
  ];
  const at = new THREE.CatmullRomCurve3(
    stations.map(([x, y, w]) => new THREE.Vector3(x, y, w)),
    false,
    "centripetal",
  );
  b.grid(
    "black",
    (u, v) => {
      const q = at.getPoint(u),
        s = v * 2 - 1;
      return point([q.x, q.y + 9 * Math.pow(Math.abs(s), 2.7), q.z * s]);
    },
    28,
    14,
  );
  for (const side of [-1, 1]) {
    b.grid(
      "innerCowl",
      (u, v) => {
        const q = at.getPoint(u);
        return point([
          q.x - 1.5 * v,
          q.y + 8.7 + v * (2.4 + u * 5),
          side * q.z,
        ]);
      },
      26,
      4,
    );
    b.tube(
      "frameDark",
      [
        [244, 250, 31 * side],
        [271, 265, 36 * side],
        [295, 286, 43 * side],
        [307, 297, 42 * side],
      ],
      2.25,
      18,
    );
  }
  b.loft(
    "innerCowl",
    [
      [29, 165, 186, 5],
      [45, 167, 193, 21],
      [66, 170, 194, 26],
      [87, 166, 184, 17],
      [96, 164, 177, 7],
    ],
    0.66,
  );
}
function rearset(b, side) {
  // Slotted heel guard fitted to the rearset; these are through holes.
  const border = [
    [280, 289],
    [287, 284],
    [306, 287],
    [330, 297],
    [341, 305],
    [337, 313],
    [315, 327],
    [309, 328],
    [299, 316],
    [282, 296],
  ];
  const profile = (p, loop) => {
    for (let i = 0; i < loop.length; i++) {
      const [x, y] = loop[i];
      if (i) p.lineTo((x - 460) * scale, (515 - y) * scale);
      else p.moveTo((x - 460) * scale, (515 - y) * scale);
    }
    p.closePath();
    return p;
  };
  const shape = profile(new THREE.Shape(), border);
  for (const [x, y] of [
    [292, 293],
    [303, 296],
    [314, 300],
    [325, 304],
    [299, 300],
    [310, 304],
    [321, 308],
    [306, 307],
    [316, 312],
    [311, 313],
  ]) {
    const p = [
      [x - 2, y],
      [x + 3, y - 1.6],
      [x + 4.5, y - 0.15],
      [x + 2.3, y + 1.65],
      [x - 2.1, y + 2.3],
      [x - 3.3, y + 0.9],
    ];
    shape.holes.push(profile(new THREE.Path(), p));
  }
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: 1.45 * scale,
    bevelEnabled: false,
  });
  g.translate(0, 0, (side > 0 ? 66.4 : -67.85) * scale);
  b.add("brushed", g);
  for (const [x, y] of [
    [288, 290],
    [335, 307],
  ])
    b.cyl("frameDark", x, y, side * 68.3, 1.5, 1, 6);
  b.rod("frameDark", [300, 316, side * 64], [305, 336, side * 68], 3.5, 3);
  b.rod("brushed", [307, 335, side * 65], [312, 337, side * 83], 3.8, 3.5);
  for (let i = 0; i < 4; i++)
    b.rod(
      "alu",
      [308 + i, 335.4 + i * 0.4, side * (69 + i * 3.2)],
      [308.2 + i, 335.5 + i * 0.4, side * (70 + i * 3.2)],
      4.0,
      4,
      10,
    );
}
function curveLowerEdge(b) {
  // The front of the belly follows the clearance arc of the front wheel.
  // Bend both returns and the undertray together to keep their seams closed.
  const bands = [
    [275, 0],
    [307, 4],
    [334, -9],
    [369, -20],
    [395, -24],
    [426, -21],
    [456, -13],
    [465, -10],
  ];
  for (const mesh of b.root.children) {
    if (
      !mesh.isMesh ||
      ![b.mats.belly, b.mats.innerCowl].includes(mesh.material)
    )
      continue;
    const g = mesh.geometry,
      p = g.attributes.position;
    let changed = false;
    for (let i = 0; i < p.count; i++) {
      const x = 460 + p.getX(i) / scale,
        y = 515 - p.getY(i) / scale;
      if (x <= 540 || x > 652 || y < 275 || y >= 465) continue;
      let j = 1;
      while (j < bands.length - 1 && y > bands[j][0]) j++;
      const [a, da] = bands[j - 1],
        [end, de] = bands[j],
        f = (y - a) / (end - a),
        t = THREE.MathUtils.smoothstep(x, 540, 636);
      p.setX(i, p.getX(i) + scale * t * (da + (de - da) * f));
      changed = true;
    }
    if (changed) {
      g.computeVertexNormals();
      g.computeBoundingBox();
      g.computeBoundingSphere();
    }
  }
}
// The production badge sits on a curved flank, not a vertical plane.
// Project its existing ring, foil and forks together to keep them readable.
function mountTankBadges(b) {
  b.root.updateMatrixWorld(true);
  const shell = b.root.children.filter((o) => o.material === b.mats.tank);
  const cast = new THREE.Raycaster(),
    bounds = new THREE.Box3(),
    center = new THREE.Vector3(),
    vertex = new THREE.Vector3();
  for (const side of [-1, 1]) {
    const badge = point([497, 119, 76.3 * side]);
    const height = (x, y) => {
      cast.set(
        new THREE.Vector3(x, y, side * 0.35),
        new THREE.Vector3(0, 0, -side),
      );
      return cast.intersectObjects(shell, false)[0]?.point.z;
    };
    const z = height(badge.x, badge.y),
      zx = height(badge.x + scale, badge.y),
      zy = height(badge.x, badge.y + scale);
    if ([z, zx, zy].some((v) => v === undefined)) continue;
    for (const mesh of b.root.children) {
      if (
        ![b.mats.brushed, b.mats.blackGloss, b.mats.alu].includes(mesh.material)
      )
        continue;
      bounds.setFromObject(mesh);
      bounds.getCenter(center);
      if (
        Math.abs(center.x - badge.x) > 8 * scale ||
        Math.abs(center.y - badge.y) > 8 * scale ||
        Math.abs(center.z - badge.z) > 4 * scale
      )
        continue;
      const pos = mesh.geometry.attributes.position;
      const fromWorld = mesh.matrixWorld.clone().invert();
      for (let i = 0; i < pos.count; i++) {
        vertex.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
        vertex.z +=
          z -
          badge.z +
          side * scale * 0.72 +
          ((zx - z) * (vertex.x - badge.x)) / scale +
          ((zy - z) * (vertex.y - badge.y)) / scale;
        vertex.applyMatrix4(fromWorld);
        pos.setXYZ(i, vertex.x, vertex.y, vertex.z);
      }
      mesh.geometry.computeVertexNormals();
      mesh.geometry.computeBoundingBox();
      mesh.geometry.computeBoundingSphere();
    }
  }
}
export function completeR62006Cowl(b) {
  curveLowerEdge(b);
  mountTankBadges(b);
  b.mechanic("frame", () => airboxAndFrame(b));
  b.mechanic("rear-fender", () => rearProtection(b));
  for (const s of [-1, 1]) {
    b.mechanic("controls", () => rearset(b, s));
    b.mechanic("belly", () =>
      b.panel(
        "innerCowl",
        [
          [
            [404, 394, 36],
            [427, 382, 45],
            [459, 370, 45],
            [490, 358, 35],
          ],
          [
            [418, 402, 37],
            [436, 392, 45],
            [465, 380, 44],
            [495, 362, 33],
          ],
          [
            [422, 404, 33],
            [453, 401, 35],
            [482, 387, 37],
            [497, 366, 31],
          ],
        ],
        s,
        20,
        6,
      ),
    );
    // Instrument stay and the black rear shell remain behind the gauge face.
    b.mechanic("controls", () =>
      b.panel(
        "innerCowl",
        [
          [
            [643, 108, 15],
            [660, 101, 24],
            [675, 96, 33],
            [694, 106, 43],
          ],
          [
            [647, 122, 18],
            [667, 115, 34],
            [687, 112, 41],
            [702, 118, 42],
          ],
          [
            [651, 139, 17],
            [669, 133, 29],
            [689, 127, 38],
            [707, 123, 37],
          ],
        ],
        s,
        18,
        5,
      ),
    );
  }
}
