import { componentTools } from "./mechanical-tags.js";
import * as T from "./vendor/three.module.js";

const tau = 2 * Math.PI;
const up = new T.Vector3(0, 1, 0);

function wheel(b, data, front) {
  const group = new T.Group();
  const end = front ? "front" : "rear";
  const rimId = end + "-rim";
  const tireId = end + "-tire";
  const width = front ? 0.09 : 0.11;
  const bead = ((front ? 19 : 17) * 0.0254) / 2;
  const radius = bead + width * 0.9;
  const paint = front ? "front-rim" : "rear-rim";
  function mesh(key, geometry, z = 0) {
    const m = new T.Mesh(geometry, b.mats[key]);
    m.name = key;
    m.position.z = z;
    if (key === paint) m.userData.paintId = paint;
    group.add(m);
    return m;
  }
  function lathe(key, profile, resolution = 88) {
    const g = new T.LatheGeometry(
      profile.map((p) => new T.Vector2(...p)),
      resolution,
    );
    g.rotateX(Math.PI / 2);
    return mesh(key, g);
  }
  function cylinder(key, r, depth, z, segments = 36) {
    const g = new T.CylinderGeometry(r, r, depth, segments);
    g.rotateX(Math.PI / 2);
    return mesh(key, g, z);
  }
  const road = data.id === "xtz150";
  const cross = [
    [-0.63, 0],
    [-0.89, 0.11],
    [-0.98, 0.42],
    [-0.95, 0.64],
    [-0.76, 0.82],
    [-0.46, 0.95],
    [0, 1],
    [0.46, 0.95],
    [0.76, 0.82],
    [0.95, 0.64],
    [0.98, 0.42],
    [0.89, 0.11],
    [0.63, 0],
    [-0.63, 0],
  ];
  lathe(
    "rubber",
    cross.map(([w, h]) => [
      bead + (radius - bead - 0.0045) * h,
      w * width * 0.5,
    ]),
  ).userData.mechanicalId = tireId;
  const rimWidth = front ? 0.023 : 0.032;
  const section = [
    [1, 0.002],
    [0.9, 0.007],
    [0.77, 0.008],
    [0.7, 0],
    [0.53, -0.012],
    [0, -0.013],
    [-0.53, -0.012],
    [-0.7, 0],
    [-0.77, 0.008],
    [-0.9, 0.007],
    [-1, 0.002],
    [-0.79, -0.014],
    [0, -0.018],
    [0.79, -0.014],
    [1, 0.002],
  ];
  lathe(
    paint,
    section.map(([w, h]) => [bead + h, rimWidth * w]),
  );
  const rows = front ? 52 : 47;
  const lugs = new T.InstancedMesh(
    new T.BoxGeometry(1, 1, 1),
    b.mats.rubber,
    rows * 5,
  );
  lugs.name = "Bandas de rodadura";
  lugs.userData.mechanicalId = tireId;
  group.add(lugs);
  const dummy = new T.Object3D();
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < 5; j++) {
      const lateral = (j - 2) / 2;
      const angle = ((i + (j % 2) * 0.47) * tau) / rows;
      const r = radius - 0.004 - Math.abs(lateral) ** 1.8 * 0.017;
      dummy.position.set(
        Math.cos(angle) * r,
        Math.sin(angle) * r,
        lateral * width * 0.39,
      );
      dummy.rotation.set(0, 0, angle - Math.PI / 2);
      dummy.rotateX(lateral * 0.47);
      dummy.rotateY((j % 2 ? 1 : -1) * (road ? 0.29 : 0.16));
      dummy.scale.set(
        road ? 0.018 : 0.02,
        road ? 0.006 : 0.009,
        road ? 0.016 : 0.015,
      );
      dummy.updateMatrix();
      lugs.setMatrixAt(i * 5 + j, dummy.matrix);
    }
  }
  lugs.computeBoundingBox();
  const hub = !front && data.rearBrake === "drum" ? 0.069 : 0.042;
  const flange = front ? 0.037 : 0.046;
  const drum = !front && data.rearBrake === "drum";
  const hubId = drum ? "rear-drum" : rimId;
  cylinder("cast-dark", hub, flange * 2, 0).userData.mechanicalId = hubId;
  for (const s of [-1, 1]) {
    cylinder(
      "cast-dark",
      hub + 0.004,
      0.011,
      s * flange,
    ).userData.mechanicalId = hubId;
    cylinder(
      "steel",
      0.019,
      0.017,
      s * (flange + 0.018),
    ).userData.mechanicalId = rimId;
  }
  if (drum) {
    cylinder("cast-dark", 0.058, 0.009, flange + 0.012).userData.mechanicalId =
      "rear-drum";
    const lever = mesh(
      "steel",
      new T.BoxGeometry(0.009, 0.052, 0.007),
      flange + 0.023,
    );
    lever.rotation.z = -0.31;
    lever.position.set(0.026, -0.027, flange + 0.023);
    lever.userData.mechanicalId = "rear-drum";
  }
  const spokes = new T.InstancedMesh(
    new T.CylinderGeometry(1, 1, 1, 7),
    b.mats.steel,
    36,
  );
  spokes.name = "Radios cruzados";
  spokes.userData.mechanicalId = rimId;
  for (let i = 0; i < 36; i++) {
    const s = i % 2 ? 1 : -1;
    const a = (i * tau) / 36;
    const bend = (Math.floor(i / 2) % 2 ? 1 : -1) * 0.45;
    const outer = new T.Vector3(
      (bead - 0.01) * Math.cos(a),
      (bead - 0.01) * Math.sin(a),
      s * 0.009,
    );
    const inner = new T.Vector3(
      hub * Math.cos(a + bend),
      hub * Math.sin(a + bend),
      s * flange,
    );
    const v = outer.clone().sub(inner);
    dummy.position.copy(inner).lerp(outer, 0.5);
    dummy.quaternion.setFromUnitVectors(up, v.clone().normalize());
    dummy.scale.set(0.0016, v.length(), 0.0016);
    dummy.updateMatrix();
    spokes.setMatrixAt(i, dummy.matrix);
  }
  spokes.computeBoundingBox();
  group.add(spokes);
  if (front || data.rearBrake === "disc") {
    const side = front && road ? -1 : 1;
    const r = front ? (road ? 0.1225 : 0.12) : 0.11,
      z = side * (front ? 0.056 : 0.067);
    const rotorStart = group.children.length;
    const shape = new T.Shape();
    for (let i = 0; i < 80; i++) {
      const a = (i * tau) / 80;
      const rr = r - (road ? 0.0011 * (1 - Math.cos(a * 8)) : 0);
      const xy = [rr * Math.cos(a), rr * Math.sin(a)];
      if (i === 0) shape.moveTo(...xy);
      else shape.lineTo(...xy);
    }
    shape.closePath();
    const opening = new T.Path();
    opening.absarc(0, 0, r * 0.53, 0, tau, true);
    shape.holes.push(opening);
    for (let i = 0; i < 30; i++) {
      const a = (i * tau) / 30,
        rr = r * (i % 2 ? 0.86 : 0.91);
      const hole = new T.Path();
      hole.absarc(rr * Math.cos(a), rr * Math.sin(a), 0.0032, 0, tau, true);
      shape.holes.push(hole);
    }
    mesh(
      "rotor",
      new T.ExtrudeGeometry(shape, {
        depth: 0.004,
        bevelEnabled: false,
        curveSegments: 6,
      }),
      z,
    );
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6;
      const arm = mesh(
        "cast-dark",
        new T.BoxGeometry(r * 0.36, 0.02, 0.003),
        z,
      );
      arm.position.set(r * 0.49 * Math.cos(a), r * 0.49 * Math.sin(a), z);
      arm.rotation.z = a;
      const screw = cylinder("steel", 0.007, 0.007, z + side * 0.004, 10);
      screw.position.x = r * 0.57 * Math.cos(a);
      screw.position.y = r * 0.57 * Math.sin(a);
    }
    if (road && front) {
      const ring = new T.Shape();
      ring.absarc(0, 0, 0.077, 0, tau, false);
      const bore = new T.Path();
      bore.absarc(0, 0, 0.057, 0, tau, true);
      ring.holes.push(bore);
      for (let i = 0; i < 40; i++) {
        const a = (i * tau) / 40;
        const slot = new T.Path();
        slot.absarc(
          0.0675 * Math.cos(a),
          0.0675 * Math.sin(a),
          0.0027,
          0,
          tau,
          true,
        );
        ring.holes.push(slot);
      }
      mesh(
        "steel",
        new T.ExtrudeGeometry(ring, {
          depth: 0.0019,
          bevelEnabled: false,
          curveSegments: 6,
        }),
        z - 0.008,
      );
    }
    for (const item of group.children.slice(rotorStart))
      item.userData.mechanicalId = end + "-disc";
    const caliper = new T.Shape(
      [
        [-19, -32],
        [7, -35],
        [20, -24],
        [22, 4],
        [15, 31],
        [-4, 37],
        [-21, 22],
        [-23, -10],
      ].map(([x, y]) => new T.Vector2(x / 1000, y / 1000)),
    );
    const assembly = mesh(
      "cast-dark",
      new T.ExtrudeGeometry(caliper, {
        depth: 0.027,
        bevelEnabled: true,
        bevelSegments: 2,
        bevelSize: 0.003,
      }),
      z + side * 0.013 - 0.015,
    );
    assembly.position.x = front ? -0.091 : 0.05;
    assembly.position.y = front ? 0.071 : 0.098;
    assembly.rotation.z = front ? -0.51 : 0.42;
    assembly.userData.mechanicalId = end + "-caliper";
  }
  group.name = front ? "Rueda delantera 19 in" : "Rueda trasera 17 in";
  group.position.set(((front ? 1 : -1) * data.wheelbase) / 2, radius, 0);
  b.root.add(group);
}

function fork(b, d, data) {
  const [fx, fy] = data.front;
  const [sx, sy, w] = data.steering;
  const pixel = data.wheelbase / (fx - data.rear[0]);
  for (const s of [-1, 1]) {
    const f = (t, z = 0) => [
      fx + (sx - fx) * t,
      fy + (sy - fy) * t,
      s * (w + z),
    ];
    const lowerRadius = (data.id === "xtz150" ? 0.0238 : 0.022) / pixel;
    d.rod(
      data.frontLower,
      f(0.03),
      f(0.52),
      lowerRadius * 0.86,
      lowerRadius,
      22,
    );
    d.rod("chrome", f(0.45), f(1.13), 0.0155 / pixel, 0.0164 / pixel, 20);
    d.rod("rubber", f(0.51), f(0.79), 0.0203 / pixel, 0.019 / pixel, 20);
    for (let i = 0; i < 12; i++) {
      const t = 0.52 + i * 0.022;
      d.rod("rubber", f(t), f(t + 0.0104), 0.0262 / pixel, 0.0228 / pixel, 18);
    }
    d.disc("steel", fx, fy, s * (w + 3), 0.012 / pixel, 0.012 / pixel, 14);
    const hose = [
      f(0.24, 4),
      f(0.46, 7),
      f(0.69, 10),
      f(0.94, 2),
      [sx - 10, sy - 17, s * 14],
    ];
    d.tube("rubber", hose, 0.0041 / pixel, 24);
    d.oval(
      "amber",
      [fx + (sx - fx) * 0.43 - 12, fy + (sy - fy) * 0.43, s * (w + 6)],
      [4.9, 7.2, 2.4],
    );
  }
  d.rod("cast-dark", [sx, sy, -w * 1.19], [sx, sy, w * 1.19], 7.7, 7.7, 22);
  d.rod(
    "cast-dark",
    [sx + 18, sy + 33, -w * 1.19],
    [sx + 18, sy + 33, w * 1.19],
    8.8,
    8.8,
    22,
  );
}

function engine(b, drawing, data) {
  let d = componentTools(b, drawing, "engine");
  const {
    caseAt: [x, y],
    size: [a, c, w],
    head,
    crank,
    peg,
  } = data.engine;
  const top = [head[0], head[1], 0];
  const mid = [x + 0.12 * a, y - 0.55 * c, 0];
  const foot = [x + 0.17 * a, y + 0.59 * c, 0];
  d.loft(
    "cast-silver",
    [
      [x - a, y - c * 0.17, y + c * 0.62, w * 0.49],
      [x - a * 0.71, y - c * 0.75, y + c * 0.82, w * 0.82],
      [x - a * 0.1, y - c * 0.92, y + c * 0.96, w],
      [x + a * 0.49, y - c * 0.67, y + c * 0.78, w * 0.91],
      [x + a * 0.86, y - c * 0.26, y + c * 0.51, w * 0.64],
    ],
    0.54,
  );
  d.rod("cast-dark", foot, mid, a * 0.61, a * 0.57, 20);
  d.rod("cast-dark", mid, top, a * 0.482, a * 0.43, 18);
  for (let i = 0; i < 9; i++) {
    const t = (i + 0.5) / 9;
    const [dx, dy] = [
      mid[0] + (top[0] - mid[0]) * t,
      mid[1] + (top[1] - mid[1]) * t,
    ];
    d.loft(
      "fin",
      [
        [dx - a * 0.51, dy - 1.6, dy + 1.2, w * 0.6],
        [dx - a * 0.41, dy - 2.1, dy + 2.3, w * 0.82],
        [dx + a * 0.33, dy - 2.7, dy + 1.4, w * 0.87],
        [dx + a * 0.5, dy - 2.8, dy + 0.6, w * 0.59],
      ],
      0.52,
    );
  }
  d.oval(
    "cast-dark",
    [head[0] - a * 0.04, head[1] - c * 0.14, 0],
    [a * 0.57, c * 0.19, w * 0.91],
    [0, 0, -0.22],
  );
  for (const s of [-1, 1]) {
    d.oval(
      "cast-silver",
      [crank[0], crank[1], s * w * 0.88],
      [a * 0.54, c * 0.68, w * 0.23],
      [0, 0, -0.14],
    );
    d.oval(
      "steel",
      [crank[0] + a * 0.1, crank[1] - c * 0.07, s * w * 1.04],
      [a * 0.41, c * 0.49, w * 0.069],
      [0, 0, -0.14],
    );
    for (let i = 0; i < 7; i++) {
      const a0 = (i * tau) / 7;
      d.disc(
        "steel",
        crank[0] + a * 0.48 * Math.cos(a0),
        crank[1] + c * 0.59 * Math.sin(a0),
        s * w * 1.055,
        2.7,
        2.3,
        8,
      );
    }
    d.rod(
      "cast-dark",
      [peg[0] + a * 0.11, peg[1] - c * 0.12, s * w * 0.72],
      [peg[0], peg[1], s * w * 1.62],
      a * 0.11,
    );
    for (let i = 0; i < 6; i++)
      d.disc(
        "rubber",
        peg[0],
        peg[1],
        s * (w * 1.28 + i * w * 0.07),
        a * 0.14,
        w * 0.08,
        10,
      );
    const nose = [data.steering[0] - 14, data.steering[1] + 29, s * w * 0.48];
    const path = [
      nose,
      [x + a * 0.77, y - c * 1.05, s * w * 0.69],
      [x + a * 0.77, y + c * 0.58, s * w * 0.65],
      [x - a * 0.28, y + c * 0.88, s * w * 0.74],
      [data.link.swing[0], data.link.swing[1], s * w * 0.94],
    ];
    componentTools(b, drawing, "frame").tube("frame", path, a * 0.086, 24);
    d.tube(
      "frame",
      [
        [data.tail[1][0], data.tail[1][2], s * w * 0.63],
        [x - a * 1.25, y - c * 1.36, s * w * 0.88],
        [data.link.swing[0], data.link.swing[1], s * w * 0.94],
      ],
      a * 0.095,
      22,
    );
    componentTools(b, drawing, "swingarm").rod(
      "frame",
      [data.rear[0], data.rear[1], s * w * 1.24],
      [data.link.swing[0], data.link.swing[1], s * w],
      a * 0.15,
      a * 0.2,
      10,
    );
  }
  d = componentTools(b, drawing, "exhaust");
  d.tube("header", data.pipe, a * 0.1, 28);
  const m = data.muffler;
  for (let i = 0; i < m.length - 1; i++)
    d.rod(
      "muffler",
      m[i],
      m[i + 1],
      a * (0.27 + 0.04 * i),
      a * (0.31 + 0.037 * i),
      20,
    );
  d.oval("cast-dark", m.at(-1), [a * 0.16, a * 0.41, a * 0.37], [0, 0, -0.31]);
  d.rod(
    "rubber",
    [m.at(-1)[0] - 2, m.at(-1)[1] - 2, m.at(-1)[2]],
    [m.at(-1)[0] - a * 0.14, m.at(-1)[1] - 2, m.at(-1)[2]],
    a * 0.19,
    a * 0.17,
    14,
  );
  const [ra, rb] = data.link.shock;
  d.rod("steel", ra, rb, a * 0.153, a * 0.16);
  const spring = [];
  for (let i = 0; i <= 82; i++) {
    const t = i / 82,
      ang = t * 9 * tau;
    spring.push([
      ra[0] + (rb[0] - ra[0]) * t + Math.cos(ang) * a * 0.24,
      ra[1] + (rb[1] - ra[1]) * t,
      Math.sin(ang) * a * 0.23,
    ]);
  }
  d = componentTools(b, drawing, "rear-suspension");
  d.tube("shock", spring, a * 0.042, 88);
  d = componentTools(b, drawing, "drivetrain");
  const z = -w * 1.28,
    radius = a * 0.49,
    [rx, ry] = data.rear,
    [cx, cy] = data.link.chainFront;
  d.disc("rotor", rx, ry, z, radius, 2.6);
  for (const sign of [-1, 1])
    d.rod(
      "chain",
      [rx, ry + sign * radius, z],
      [cx, cy + sign * radius * 0.36, z],
      a * 0.039,
      a * 0.038,
      10,
    );
  for (let i = 0; i < 38; i++) {
    const t = i / 37,
      a0 = (i * tau) / 38;
    d.disc(
      "chain",
      rx + Math.cos(a0) * radius,
      ry + Math.sin(a0) * radius,
      z,
      a * 0.048,
      3.8,
      10,
    );
    if (i >= 24) continue;
    const q = t * 1.57;
    d.disc(
      "chain",
      rx + (cx - rx) * q,
      ry - radius + (cy - radius * 0.36 - ry + radius) * q,
      z - 1.1,
      a * 0.035,
      2.9,
      8,
    );
  }
}

export function buildTrail150Chassis(b, d, data) {
  b.mechanic("front-wheel", () => wheel(b, data, true));
  b.mechanic("rear-wheel", () => wheel(b, data, false));
  b.mechanic("front-suspension", () => fork(b, d, data));
  engine(b, d, data);
}
