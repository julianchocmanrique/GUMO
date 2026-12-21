import * as THREE from "./vendor/three.module.js";

// The red RE's right profile is an 8-angle KOVE factory press image. These
// stations use its 720 px elevation, with wheel centres 372 px / 1490 mm apart.
export const unit = 1.49 / 372;
export const tau = Math.PI * 2;
export function point([x, y, z]) {
  const correctedY = y < 155 ? 155 + 0.9 * (y - 155) : y;
  return new THREE.Vector3(
    (x - 362) * unit,
    0.3406 + (325 - correctedY) * unit - (x - 176) * 0.0000242,
    z * unit,
  );
}
function indexed(b, key, vertices, indices, uv, owner) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  if (uv) g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  // Sections that close to a point are triangle fans. On that final row
  // adjacent grid vertices coincide, so emit only the surviving triangle.
  const positions = g.getAttribute("position"),
    a = new THREE.Vector3(),
    edge1 = new THREE.Vector3(),
    edge2 = new THREE.Vector3();
  let write = 0;
  for (let i = 0; i < indices.length; i += 3) {
    a.fromBufferAttribute(positions, indices[i]);
    edge1.fromBufferAttribute(positions, indices[i + 1]).sub(a);
    edge2.fromBufferAttribute(positions, indices[i + 2]).sub(a);
    if (edge1.cross(edge2).lengthSq() < 1e-24) continue;
    indices[write++] = indices[i];
    indices[write++] = indices[i + 1];
    indices[write++] = indices[i + 2];
  }
  indices.length = write;
  g.setIndex(indices);
  g.computeVertexNormals();
  return b.add(key, g, owner);
}
export function rallyTools(b, projection = point, scale = unit) {
  function rod(key, a, c, r, r2 = r, seg = 16, owner = key) {
    const A = projection(a),
      B = projection(c),
      delta = B.clone().sub(A);
    const m = b.add(
      key,
      new THREE.CylinderGeometry(r2 * scale, r * scale, delta.length(), seg),
      owner,
    );
    m.position.copy(A).lerp(B, 0.5);
    m.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      delta.normalize(),
    );
    return m;
  }
  function disc(k, x, y, z, r, d, seg = 20) {
    return rod(k, [x, y, z - d / 2], [x, y, z + d / 2], r, r, seg);
  }
  function tube(k, path, r, n = 24, owner = k) {
    return b.add(
      k,
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(path.map(projection), false, "centripetal"),
        n,
        r * scale,
        8,
        false,
      ),
      owner,
    );
  }
  function oval(k, c, d, rot = [0, 0, 0], owner = k) {
    const m = b.add(k, new THREE.SphereGeometry(1, 24, 14), owner);
    m.position.copy(projection(c));
    m.scale.set(...d.map((v) => v * scale));
    m.rotation.set(...rot);
    return m;
  }
  function grid(k, nu, nv, fn, owner = k) {
    const verts = [],
      uv = [],
      ind = [];
    for (let u = 0; u <= nu; u++)
      for (let v = 0; v <= nv; v++) {
        const p = projection(fn(u / nu, v / nv));
        verts.push(p.x, p.y, p.z);
        uv.push(u / nu, v / nv);
        if (u < nu && v < nv) {
          const a = u * (nv + 1) + v;
          ind.push(a, a + nv + 1, a + 1, a + 1, a + nv + 1, a + nv + 2);
        }
      }
    return indexed(b, k, verts, ind, uv, owner);
  }
  function loft(k, stations, exp = 0.72, owner = k) {
    // Smooth upper, lower and width stations along the length.
    const c = new THREE.CatmullRomCurve3(
      stations.map(([x, hi, lo]) => new THREE.Vector3(x, hi, lo)),
      false,
      "centripetal",
    );
    const w = new THREE.CatmullRomCurve3(
      stations.map(([x, hi, lo, z]) => new THREE.Vector3(x, z, 0)),
      false,
      "centripetal",
    );
    const surface = (u, v, shrink = 1) => {
      const p = c.getPoint(u),
        radius = w.getPoint(u).y,
        a = v * tau,
        x = Math.cos(a),
        y = Math.sin(a);
      return [
        p.x,
        (p.y + p.z) / 2 -
          ((shrink * (p.z - p.y)) / 2) * Math.sign(x) * Math.abs(x) ** exp,
        shrink * radius * Math.sign(y) * Math.abs(y) ** exp,
      ];
    };
    grid(k, stations.length * 5, 28, surface, owner);
    for (const edge of [0, 1])
      grid(k, 24, 1, (u, v) => surface(edge, u, v), owner);
  }
  // Curved fairing faces and their graphics use the same thickness field.
  // Barycentric subdivision bends the interior rather than only the boundary.
  function skin(key, boundary, side, z, options = {}) {
    const {
      holes = [],
      offset = 0,
      owner = key,
      n = 4,
      thickness = 0,
    } = options;
    const loops = [boundary, ...holes].map((poly) =>
      poly.map(([x, y]) => new THREE.Vector2(x, y)),
    );
    const triangles = THREE.ShapeUtils.triangulateShape(
        loops[0],
        loops.slice(1),
      ),
      points = loops.flat();
    const vertices = [],
      uv = [],
      indices = [];
    const vertex = (x, y, d) => {
      const p = projection([x, y, side * (z(x, y) + offset + d)]);
      vertices.push(p.x, p.y, p.z);
      uv.push(x / 720, 1 - y / 480);
    };
    for (const [a, b1, c] of triangles) {
      const A = points[a],
        B = points[b1],
        C = points[c],
        base = vertices.length / 3;
      for (let i = 0; i <= n; i++)
        for (let j = 0; j <= n - i; j++)
          vertex(
            A.x + ((B.x - A.x) * i) / n + ((C.x - A.x) * j) / n,
            A.y + ((B.y - A.y) * i) / n + ((C.y - A.y) * j) / n,
            0,
          );
      const idx = (i, j) => base + i * (n + 1) - (i * (i - 1)) / 2 + j;
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n - i; j++) {
          const a1 = idx(i, j),
            a2 = idx(i + 1, j),
            a3 = idx(i, j + 1);
          indices.push(a1, a2, a3);
          if (j < n - i - 1) indices.push(a2, idx(i + 1, j + 1), a3);
        }
    }
    if (thickness)
      for (const poly of [boundary, ...holes])
        for (let i = 0; i < poly.length; i++) {
          const [x, y] = poly[i],
            [x1, y1] = poly[(i + 1) % poly.length],
            k = vertices.length / 3;
          vertex(x, y, 0);
          vertex(x1, y1, 0);
          vertex(x, y, -thickness);
          vertex(x1, y1, -thickness);
          indices.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
        }
    if (side > 0)
      for (let i = 0; i < indices.length; i += 3)
        [indices[i], indices[i + 1]] = [indices[i + 1], indices[i]];
    return indexed(b, key, vertices, indices, uv, owner);
  }
  function bolt(x, y, z, side, r = 1.3) {
    disc("rallyWasher", x, y, z, r * 1.25, 0.85, 15);
    disc("rallyMetal", x, y, z + 0.6 * side, r, 0.75, 6);
  }
  return {
    rod,
    disc,
    tube,
    oval,
    grid,
    loft,
    skin,
    bolt,
    mechanic: b.mechanic,
  };
}

export function makeKoveWheel(
  b,
  front,
  radius,
  width,
  bead,
  adventure = false,
  {
    frontDisc = adventure ? 0.16 : 0.15,
    rearDisc = 0.12,
    streetTread = false,
  } = {},
) {
  const group = new THREE.Group();
  const end = front ? "front" : "rear";
  group.userData.mechanicalId = end + "-wheel";
  group.name = front
    ? "Rueda delantera 21 pulgadas"
    : "Rueda trasera 18 pulgadas";
  const mesh = (key, g) => {
    const m = new THREE.Mesh(g, b.mats[key]);
    group.add(m);
    return m;
  };
  // Elliptical radial tire section around a 21/18-inch bead seat.
  const baseRadius = radius - (streetTread ? 0.001 : adventure ? 0.004 : 0.011),
    side = width / 2;
  const section = [
    [-0.76, 0],
    [-0.92, 0.17],
    [-1, 0.42],
    [-0.98, 0.58],
    [-0.8, 0.78],
    [-0.54, 0.93],
    [-0.25, 0.982],
    [0, 1],
    [0.25, 0.982],
    [0.54, 0.93],
    [0.8, 0.78],
    [0.98, 0.58],
    [1, 0.42],
    [0.92, 0.17],
    [0.76, 0],
    [-0.76, 0],
  ];
  const profile = section.map(
    ([w, h]) => new THREE.Vector2(bead + (baseRadius - bead) * h, side * w),
  );
  const tireG = new THREE.LatheGeometry(profile, 96);
  tireG.rotateX(Math.PI / 2);
  const tyre = mesh("rallyRubber", tireG);
  tyre.name = "Carcasa del neumático";
  tyre.userData.mechanicalId = end + "-tire";
  // Alternating crown and shoulder blocks: broad truncated, chamfered lugs
  // follow the radial profile; the narrow front uses a different tread pitch.
  const rows = streetTread ? 0 : adventure ? 48 : front ? 43 : 37,
    cols = front ? 3 : 5;
  const lug = new THREE.CylinderGeometry(1, adventure ? 1.04 : 1.17, 1, 4, 1);
  lug.rotateY(Math.PI / 4);
  const tread = new THREE.InstancedMesh(lug, b.mats.rallyTread, rows * cols);
  const dummy = new THREE.Object3D();
  let k = 0;
  for (let i = 0; i < rows; i++)
    for (let c = 0; c < cols; c++) {
      const lane = (2 * c) / (cols - 1) - 1,
        shoulder = Math.abs(lane),
        a = ((i + (c % 2) * 0.46) * tau) / rows;
      const z = lane * side * 0.75,
        r = baseRadius + 0.0025 - (front ? 0.021 : 0.024) * shoulder ** 1.6;
      dummy.position.set(Math.cos(a) * r, Math.sin(a) * r, z);
      dummy.rotation.set(0, 0, a - Math.PI / 2);
      dummy.rotateX(lane * 0.59);
      dummy.rotateY((i % 2 ? 1 : -1) * (0.12 + shoulder * 0.12));
      if (adventure)
        dummy.scale.set(front ? 0.024 : 0.027, 0.004, front ? 0.021 : 0.02);
      else dummy.scale.set(front ? 0.015 : 0.023, 0.011, front ? 0.016 : 0.015);
      dummy.updateMatrix();
      tread.setMatrixAt(k++, dummy.matrix);
    }
  tread.name = "Tacos alternos de campo";
  tread.userData.mechanicalId = end + "-tire";
  tread.instanceMatrix.needsUpdate = true;
  if (rows) group.add(tread);
  else lug.dispose();
  const rim = front ? "front-rim" : "rear-rim",
    rimWidth = front ? 0.023 : 0.039;
  const rolled = new THREE.LatheGeometry(
    [
      [-1, 0],
      [-1, 0.005],
      [-0.86, 0.007],
      [-0.77, -0.001],
      [-0.55, -0.009],
      [0, -0.013],
      [0.55, -0.009],
      [0.77, -0.001],
      [0.86, 0.007],
      [1, 0.005],
      [1, 0],
      [0.74, -0.011],
      [0, -0.019],
      [-0.74, -0.011],
      [-1, 0],
    ].map(([w, h]) => new THREE.Vector2(bead + h, w * rimWidth)),
    96,
  );
  rolled.rotateX(Math.PI / 2);
  const m = mesh(rim, rolled);
  m.userData.paintId = rim;
  m.name = "Aro de aluminio";
  const axis = (k, r, r2, depth, z) => {
    const g = new THREE.CylinderGeometry(r, r2, depth, 32);
    g.rotateX(Math.PI / 2);
    const m = mesh(k, g);
    m.position.z = z;
    m.userData.mechanicalId = end + "-rim";
    return m;
  };
  axis("rallyCast", 0.034, 0.034, front ? 0.091 : 0.124, 0);
  for (const sign of [-1, 1])
    axis("rallyMetal", 0.049, 0.042, 0.011, sign * (front ? 0.032 : 0.045));
  // Per-side crosses and alternating flanges give the real open wire wheel.
  const spoke = new THREE.CylinderGeometry(1, 1, 1, 6),
    nip = new THREE.CylinderGeometry(1, 1, 1, 6);
  const sp = new THREE.InstancedMesh(spoke, b.mats.rallySpoke, 36),
    nipples = new THREE.InstancedMesh(nip, b.mats.rallyAxle, 36);
  for (let i = 0; i < 36; i++) {
    const s = i % 2 === 0 ? 1 : -1,
      turn = Math.floor(i / 2) % 2 === 0 ? 1 : -1,
      a = (tau * i) / 36,
      ang = a + turn * 0.38;
    const outer = new THREE.Vector3(
      Math.cos(a) * (bead - 0.012),
      Math.sin(a) * (bead - 0.012),
      s * rimWidth * 0.32,
    );
    const inner = new THREE.Vector3(
        Math.cos(ang) * 0.043,
        Math.sin(ang) * 0.043,
        s * (front ? 0.037 : 0.049),
      ),
      delta = outer.clone().sub(inner);
    dummy.rotation.set(0, 0, 0);
    dummy.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      delta.clone().normalize(),
    );
    dummy.position.copy(inner).lerp(outer, 0.5);
    dummy.scale.set(0.00175, delta.length(), 0.00175);
    dummy.updateMatrix();
    sp.setMatrixAt(i, dummy.matrix);
    dummy.position.copy(outer).lerp(inner, 0.022);
    dummy.scale.set(0.0028, 0.011, 0.0028);
    dummy.updateMatrix();
    nipples.setMatrixAt(i, dummy.matrix);
  }
  sp.name = "Radios cruzados";
  nipples.name = "Cabecillas";
  sp.userData.mechanicalId = end + "-rim";
  nipples.userData.mechanicalId = end + "-rim";
  group.add(sp, nipples);
  function perforated(k, ro, ri, z, holes, count, wave = 0, teeth = 0) {
    const s = new THREE.Shape();
    for (let i = 0; i < 160; i++) {
      const a = (i * tau) / 160,
        rr = ro - wave * (0.5 + 0.5 * Math.cos(a * (teeth || 9)));
      const x = Math.cos(a) * rr,
        y = Math.sin(a) * rr;
      if (i) s.lineTo(x, y);
      else s.moveTo(x, y);
    }
    s.closePath();
    // ExtrudeGeometry samples circular EllipseCurves at eight points here.
    // Exact closure avoids duplicate seam vertices from sin(2π) rounding.
    const addHole = (cx, cy, radius) => {
      const hole = new THREE.Path();
      for (let n = 0; n < 8; n++) {
        const angle = (-tau * n) / 8;
        const x = cx + radius * Math.cos(angle),
          y = cy + radius * Math.sin(angle);
        if (n) hole.lineTo(x, y);
        else hole.moveTo(x, y);
      }
      hole.closePath();
      s.holes.push(hole);
    };
    addHole(0, 0, ri);
    for (const [radius, drill, phase] of holes)
      for (let n = 0; n < count; n++) {
        const angle = ((n + phase) * tau) / count;
        addHole(radius * Math.cos(angle), radius * Math.sin(angle), drill);
      }
    const g = new THREE.ExtrudeGeometry(s, {
      depth: 0.0035,
      curveSegments: 4,
      bevelEnabled: false,
    });
    g.translate(0, 0, -0.00175);
    const m = mesh(k, g);
    m.position.z = z;
    m.userData.mechanicalId =
      k === "rallySprocket"
        ? "drivetrain"
        : front && adventure
          ? z < 0
            ? "front-disc-left"
            : "front-disc-right"
          : end + "-disc";
  }
  if (front && adventure) {
    for (const z of [-0.06, 0.06]) {
      perforated(
        "rallyDisc",
        frontDisc,
        0.11,
        z,
        [
          [frontDisc - 0.018, 0.0038, 0],
          [frontDisc - 0.01, 0.0036, 0.45],
          [frontDisc - 0.028, 0.0038, 0.65],
        ],
        20,
      );
      perforated(
        "rallyCast",
        0.119,
        0.033,
        z,
        [
          [0.076, 0.019, 0.4],
          [0.097, 0.009, 0.1],
        ],
        10,
        0.007,
      );
    }
    axis("rallyAxle", 0.023, 0.023, 0.145, 0);
  } else if (front) {
    perforated(
      "rallyDisc",
      frontDisc,
      0.035,
      -0.049,
      [
        [0.083, 0.021, 0],
        [0.127, 0.0045, 0.25],
        [0.134, 0.004, 0.68],
      ].map(([radius, drill, phase]) => [
        radius * (frontDisc / 0.15),
        drill * (frontDisc / 0.15),
        phase,
      ]),
      12,
      0.007,
    );
    axis("rallyAxle", 0.023, 0.023, 0.126, 0);
  } else {
    if (rearDisc)
      perforated(
        "rallyDisc",
        rearDisc,
        0.035,
        0.069,
        [
          [0.065, 0.013, 0],
          [0.094, 0.004, 0.3],
          [0.108, 0.0035, 0.63],
        ],
        12,
        0.004,
      );
    else
      axis("rallyCast", 0.071, 0.071, 0.066, 0.022).userData.mechanicalId =
        "rear-drum";
    perforated(
      "rallySprocket",
      0.114,
      0.031,
      -0.082,
      [[0.071, 0.021, 0]],
      7,
      0.004,
      42,
    );
    axis("rallyAxle", 0.022, 0.022, 0.174, 0);
  }
  return group;
}
export function addRallyWheels(b) {
  for (const [front, x, y, width, bead] of [
    [true, 0.745, 0.3477, 0.09, 0.2667],
    [false, -0.745, 0.3406, 0.14, 0.2286],
  ]) {
    const wheel = makeKoveWheel(b, front, y, width, bead);
    wheel.position.set(x, y, 0);
    b.root.add(wheel);
  }
}
