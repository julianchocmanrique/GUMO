import * as THREE from "./vendor/three.module.js";

// The 2006 studio drawing uses 590 units between the wheel axles.
const unit = 1.38 / 590;
const tau = Math.PI * 2;
const pitch = 0.015875;
const linkCount = 114;
const rearPitchRadius = pitch / (2 * Math.sin(Math.PI / 45));
const frontPitchRadius = pitch / (2 * Math.sin(Math.PI / 16));

function outline(points, path) {
  for (const [i, [x, y]] of points.entries()) {
    if (i) path.lineTo((x - 460) * unit, (515 - y) * unit);
    else path.moveTo((x - 460) * unit, (515 - y) * unit);
  }
  path.closePath();
  return path;
}

function plate(b, material, points, holes, depth, z, bevel) {
  const shape = outline(points, new THREE.Shape());
  for (const hole of holes) shape.holes.push(outline(hole, new THREE.Path()));
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: depth * unit,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel * unit,
    bevelSize: bevel * unit,
    bevelSegments: 2,
    steps: 1,
  });
  // Cast box section tapers inward near the pivot and wheel adjuster.
  const p = geo.getAttribute("position");
  for (let i = 0; i < p.count; i++) {
    const drawX = p.getX(i) / unit + 460;
    p.setZ(i, p.getZ(i) + (z(drawX) - depth / 2) * unit);
  }
  geo.computeVertexNormals();
  return b.add(material, geo);
}

function swingarm(b) {
  const arm = [
    [156, 376],
    [173, 364],
    [203, 343],
    [237, 317],
    [266, 292],
    [294, 271],
    [311, 260],
    [322, 259],
    [338, 266],
    [363, 282],
    [393, 303],
    [408, 314],
    [415, 320],
    [415, 331],
    [406, 341],
    [392, 346],
    [366, 344],
    [337, 343],
    [308, 348],
    [267, 359],
    [233, 372],
    [200, 386],
    [171, 396],
    [159, 395],
    [154, 389],
  ];
  const aperture = [
    [244, 333],
    [262, 317],
    [284, 299],
    [303, 284],
    [314, 278],
    [321, 278],
    [339, 285],
    [361, 299],
    [378, 311],
    [384, 317],
    [381, 321],
    [363, 322],
    [339, 323],
    [314, 325],
    [287, 328],
    [266, 332],
    [249, 338],
    [243, 337],
  ];
  const face = (x) =>
    -46 -
    6.9 * Math.sin(Math.PI * THREE.MathUtils.clamp((x - 158) / 253, 0, 1));
  plate(b, "r06Graphite", arm, [aperture], 7.4, face, 0.95);
  // A raised casting ridge sits just under the upper edge of the drive side.
  const ridge = [
    [194, 353],
    [234, 322],
    [266, 294],
    [292, 274],
    [313, 263],
    [323, 264],
    [338, 270],
    [358, 283],
  ];
  b.tube(
    "r06Weld",
    ridge.map(([x, y]) => [x, y, face(x) - 4]),
    0.72,
    34,
  );
  const adjuster = [
    [155, 377],
    [164, 371],
    [190, 364],
    [197, 364],
    [194, 375],
    [181, 381],
    [163, 387],
    [155, 386],
  ];
  const slot = [
    [161, 378],
    [185, 370],
    [185, 373],
    [163, 382],
  ];
  for (const side of [-1, 1]) {
    plate(
      b,
      "r06Axle",
      adjuster,
      [slot],
      1.9,
      (x) => side * (48.9 + (1.4 * (x - 154)) / 42),
      0.55,
    );
    b.cyl("r06Axle", 168, 380, 51.6 * side, 8.0, 2.2, 6);
    b.cyl("black", 168, 380, 53.3 * side, 3.9, 1.3, 10);
    b.rod("brushed", [155, 383, 48 * side], [149, 385, 48 * side], 1.7, 1.7, 8);
    b.rod("r06Axle", [155, 383, 48 * side], [158, 382, 48 * side], 2.7, 2.7, 6);
  }
  // Chain guard and its two rivets, above the top run on the drive side.
  const guard = [
    [143, 317],
    [169, 316],
    [235, 307],
    [271, 298],
    [302, 287],
    [310, 288],
    [309, 293],
    [283, 304],
    [244, 313],
    [176, 322],
    [144, 322],
  ];
  plate(b, "black", guard, [], 1.7, () => -46, 0.45);
  b.cyl("r06Axle", 264, 304, -47.3, 1.5, 1.2, 8);
  b.cyl("r06Axle", 294, 294, -47.3, 1.5, 1.2, 8);
}

function chainPath(rear) {
  // External tangents between the pitch circles. This center distance gives
  // a 114-pitch loop on 45/16-tooth sprockets, including both curved runs.
  const distance = 0.6581623,
    inclination = 0.223;
  const front = new THREE.Vector2(
    rear.x + distance * Math.cos(inclination),
    rear.y + distance * Math.sin(inclination),
  );
  const a = Math.acos((rearPitchRadius - frontPitchRadius) / distance);
  const top = inclination + a,
    low = inclination - a;
  const circle = (center, r, t) =>
    new THREE.Vector2(center.x + r * Math.cos(t), center.y + r * Math.sin(t));
  const topA = circle(rear, rearPitchRadius, top),
    topB = circle(front, frontPitchRadius, top);
  const lowA = circle(rear, rearPitchRadius, low),
    lowB = circle(front, frontPitchRadius, low);
  const straight = topA.distanceTo(topB),
    frontArc = frontPitchRadius * 2 * a,
    rearArc = rearPitchRadius * (tau - 2 * a);
  const length = 2 * straight + frontArc + rearArc;
  const point = (t) => {
    let s = t * length;
    if (s < straight) return topA.clone().lerp(topB, s / straight);
    s -= straight;
    if (s < frontArc)
      return circle(front, frontPitchRadius, top - s / frontPitchRadius);
    s -= frontArc;
    if (s < straight) return lowB.clone().lerp(lowA, s / straight);
    return circle(
      rear,
      rearPitchRadius,
      low - (s - straight) / rearPitchRadius,
    );
  };
  return Array.from({ length: linkCount }, (_, i) => point(i / linkCount));
}

function sidePlate() {
  const half = pitch / 2,
    r = 0.0041,
    w = 0.0028;
  const p = new THREE.Shape();
  p.moveTo(-half, r);
  p.quadraticCurveTo(0, w * 0.47, half, r);
  p.absarc(half, 0, r, Math.PI / 2, -Math.PI / 2, true);
  p.quadraticCurveTo(0, -w * 0.47, -half, -r);
  p.absarc(-half, 0, r, -Math.PI / 2, Math.PI / 2, true);
  p.closePath();
  const g = new THREE.ExtrudeGeometry(p, {
    depth: 0.00145,
    bevelEnabled: false,
    curveSegments: 4,
  });
  g.translate(0, 0, -0.000725);
  return g;
}

function linkInstances(group, name, geometry, material, poses) {
  const mesh = new THREE.InstancedMesh(geometry, material, poses.length);
  const m = new THREE.Matrix4();
  for (const [i, [x, y, z, a]] of poses.entries()) {
    m.makeRotationZ(a);
    m.setPosition(x, y, z);
    mesh.setMatrixAt(i, m);
  }
  mesh.instanceMatrix.needsUpdate = true;
  mesh.name = name;
  group.add(mesh);
}

function chain(b, rear) {
  const z = rear.position.z - 0.103;
  const path = chainPath(new THREE.Vector2(rear.position.x, rear.position.y));
  const group = new THREE.Group();
  group.name = "Transmisión secundaria 525 · 2006";
  group.userData.mechanicalId = "drivetrain";
  const outer = [],
    inner = [],
    rollers = [],
    rivets = [];
  for (let i = 0; i < path.length; i++) {
    const a = path[i],
      c = path[(i + 1) % path.length],
      isOuter = i % 2 === 0;
    const midX = (a.x + c.x) / 2,
      midY = (a.y + c.y) / 2,
      angle = Math.atan2(c.y - a.y, c.x - a.x);
    rollers.push([a.x, a.y, z, 0]);
    for (const sign of [-1, 1]) {
      (isOuter ? outer : inner).push([
        midX,
        midY,
        z + (isOuter ? 0.0062 : 0.0046) * sign,
        angle,
      ]);
      rivets.push([a.x, a.y, z + 0.0075 * sign, 0]);
    }
  }
  const plateGeometry = sidePlate();
  linkInstances(
    group,
    "Placas exteriores",
    plateGeometry,
    b.mats.r06ChainGold,
    outer,
  );
  linkInstances(
    group,
    "Placas interiores",
    plateGeometry,
    b.mats.r06ChainSteel,
    inner,
  );
  const roll = new THREE.CylinderGeometry(0.0048, 0.0048, 0.008, 10);
  roll.rotateX(Math.PI / 2);
  linkInstances(group, "Rodillos", roll, b.mats.r06ChainSteel, rollers);
  const pin = new THREE.CylinderGeometry(0.0018, 0.0018, 0.0012, 8);
  pin.rotateX(Math.PI / 2);
  linkInstances(group, "Remaches", pin, b.mats.r06Axle, rivets);
  b.root.add(group);
  // The wheel builder supplies the six mounting studs and a 45-tooth ring.
  // Expand the toothed annulus to its pitch circle without shifting the studs.
  const sprocket = rear.getObjectByName("Corona dentada de transmisión");
  if (sprocket) {
    const attr = sprocket.geometry.getAttribute("position");
    for (let i = 0; i < attr.count; i++) {
      const x = attr.getX(i),
        y = attr.getY(i),
        r = Math.hypot(x, y);
      const factor = 1 + 0.102 * THREE.MathUtils.smoothstep(r, 0.052, 0.098);
      attr.setXY(i, x * factor, y * factor);
    }
    attr.needsUpdate = true;
    sprocket.geometry.computeVertexNormals();
    sprocket.geometry.computeBoundingSphere();
    sprocket.material.color.setHex(0xa8aaa4);
    sprocket.material.metalness = 0.8;
    sprocket.material.roughness = 0.35;
  }
}

export function applyR62006RunningDetails(b, { stock = false } = {}) {
  for (const [id, col, metal, rough] of [
    ["r06Graphite", 0x3a3c40, 0.62, 0.43],
    ["r06Weld", 0x505254, 0.55, 0.44],
    ["r06Axle", 0xabb1b1, 0.76, 0.32],
    ["r06ChainGold", 0xb39351, 0.72, 0.34],
    ["r06ChainSteel", 0x54585a, 0.75, 0.38],
    ["r06RimLine", 0x992527, 0.3, 0.44],
  ])
    b.material(id, col, metal, rough);
  b.mechanic("swingarm", () => swingarm(b));
  const rear = b.root.getObjectByName("Rueda trasera YZF-R6");
  const front = b.root.getObjectByName("Rueda delantera YZF-R6");
  if (rear) b.mechanic("drivetrain", () => chain(b, rear));
  if (stock) {
    b.mats.r06ChainGold.color.setHex(0x77766d);
    return;
  }
  for (const [wheel, halfWidth, id] of [
    [rear, 0.0702, "rear-rim"],
    [front, 0.0462, "front-rim"],
  ]) {
    if (!wheel) continue;
    for (const s of [-1, 1]) {
      const line = b.add(
        "r06RimLine",
        new THREE.RingGeometry(0.2122, 0.2145, 112),
        id,
      );
      line.position.copy(wheel.position);
      line.position.z += (halfWidth + 0.0015) * s;
    }
  }
}
