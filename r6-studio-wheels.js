// Ruedas de la reconstrucción YZF-R6 de 2006. Las unidades son metros y el eje es Z.
import * as THREE from "./vendor/three.module.js";

const TAU = Math.PI * 2;

function metal(color, roughness, metalness = 0.68) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function surface(group, geometry, material, name, paintId) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  if (paintId) mesh.userData.paintId = paintId;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

// Torneado de una sección [posición axial, radio] con UV circunferenciales.
function revolve(profile, segments = 112, lastTextureRow = profile.length - 1) {
  const positions = [],
    uvs = [],
    indices = [];
  const columns = profile.length;
  for (let i = 0; i <= segments; i++) {
    const angle = (i / segments) * TAU;
    const x = Math.cos(angle),
      y = Math.sin(angle);
    for (let j = 0; j < columns; j++) {
      const [z, r] = profile[j];
      positions.push(r * x, r * y, z);
      uvs.push(i / segments, Math.min(1, j / lastTextureRow));
      if (j === columns - 1 || i === segments) continue;
      const a = i * columns + j;
      indices.push(a, a + columns, a + columns + 1, a, a + columns + 1, a + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  // Average duplicate seam normals to remove the vertical crease from chrome and rubber.
  const normals = geometry.attributes.normal;
  const normal = new THREE.Vector3(),
    opposite = new THREE.Vector3();
  for (let j = 0; j < columns; j++) {
    const k = segments * columns + j;
    normal
      .fromBufferAttribute(normals, j)
      .add(opposite.fromBufferAttribute(normals, k))
      .normalize();
    normals.setXYZ(j, normal.x, normal.y, normal.z);
    normals.setXYZ(k, normal.x, normal.y, normal.z);
  }
  return geometry;
}

function tyreRubber(front, marking) {
  if (typeof document === "undefined") return metal(0x35373a, 0.66, 0.02);
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  const { width, height } = canvas;
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  [
    [0, "#393b3d"],
    [0.12, "#3e4042"],
    [0.19, "#303235"],
    [0.26, "#4c4e50"],
    [0.4, "#535557"],
    [0.5, "#565759"],
    [0.6, "#535557"],
    [0.74, "#4c4e50"],
    [0.81, "#303235"],
    [0.88, "#3e4042"],
    [1, "#393b3d"],
  ].forEach(([stop, color]) => gradient.addColorStop(stop, color));
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  // Deterministic mould grain. The same height pattern supplies the bump map.
  let seed = front ? 2307 : 1986;
  const grain = ctx.getImageData(0, 0, width, height);
  for (let i = 0; i < grain.data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const variation = (seed >>> 28) - 7;
    for (let channel = 0; channel < 3; channel++)
      grain.data[i + channel] += variation;
  }
  ctx.putImageData(grain, 0, 0);
  ctx.lineCap = "round";
  const grooves = front ? 27 : 25;
  const interval = width / grooves;
  for (let i = -2; i <= grooves + 1; i++) {
    const x = i * interval;
    for (const sign of [-1, 1]) {
      const start = x + (sign < 0 ? interval * 0.46 : 0);
      const short = i % 3 === 1;
      const row = (d) => height * (0.5 + d * sign);
      const groove = new Path2D();
      groove.moveTo(start, row(short ? 0.18 : 0.052));
      groove.bezierCurveTo(
        start + 1,
        row(0.19),
        start + interval * 0.33,
        row(0.263),
        start + interval * 0.66,
        row(0.33),
      );
      ctx.strokeStyle = "#646569";
      ctx.lineWidth = short ? 4.1 : 6.1;
      ctx.stroke(groove);
      ctx.strokeStyle = "#1b1c1e";
      ctx.lineWidth = short ? 2.7 : 4.1;
      ctx.stroke(groove);
      if (i % 2 === 0) {
        ctx.beginPath();
        ctx.moveTo(start + interval * 0.46, row(0.23));
        ctx.quadraticCurveTo(
          start + interval * 0.59,
          row(0.28),
          start + interval * 0.78,
          row(0.305),
        );
        ctx.strokeStyle = "#27282b";
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }
    }
  }
  for (const side of [-1, 1]) {
    for (const band of [0.35, 0.39, 0.445]) {
      ctx.fillStyle = band === 0.39 ? "#45474a" : "#2b2d30";
      ctx.fillRect(0, height * (0.5 + band * side), width, 1.5);
    }
    for (let k = 0; k < 3; k++) {
      const word =
        k === 0
          ? (marking ?? (front ? "120/70  ZR 17  M/C" : "180/55  ZR 17  M/C"))
          : k === 1
            ? "RADIAL  ·  TUBELESS"
            : "ROTATION   ›";
      ctx.save();
      ctx.translate(width * (0.1 + k / 3), height * (0.5 + 0.4 * side));
      if (side > 0) ctx.rotate(Math.PI);
      ctx.font = "bold 12px sans-serif";
      ctx.textBaseline = "middle";
      ctx.textAlign = "center";
      ctx.fillStyle = "#535456";
      ctx.fillText(word, 0, 1);
      ctx.fillStyle = "#303235";
      ctx.fillText(word, 0, 0);
      ctx.restore();
    }
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.anisotropy = 4;
  return new THREE.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.00075,
    color: 0xc5c7c9,
    metalness: 0.02,
    roughness: 0.66,
  });
}

function polygon(points) {
  const shape = new THREE.Shape();
  points.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  shape.closePath();
  return shape;
}

function circlePath(radius, x = 0, y = 0) {
  const path = new THREE.Path();
  path.absarc(x, y, radius, 0, TAU, true);
  return path;
}

function extrusion(shape, thickness, bevel = 0, curves = 4) {
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    curveSegments: curves,
    bevelEnabled: bevel > 0,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 2,
    steps: 1,
  });
  geometry.translate(0, 0, -thickness / 2);
  return geometry;
}

function polar(radius, angle) {
  return [radius * Math.cos(angle), radius * Math.sin(angle)];
}

function annulus(radius, inner) {
  const points = Array.from({ length: 112 }, (_, i) =>
    polar(radius, (i * TAU) / 112),
  );
  const shape = polygon(points);
  shape.holes.push(circlePolygon(inner));
  return shape;
}

function instances(group, geometry, material, poses, name) {
  const mesh = new THREE.InstancedMesh(geometry, material, poses.length);
  const transform = new THREE.Object3D();
  poses.forEach(([x, y, z, rotation = 0], i) => {
    transform.position.set(x, y, z);
    transform.rotation.set(0, 0, rotation);
    transform.updateMatrix();
    mesh.setMatrixAt(i, transform.matrix);
  });
  mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function boltGeometry(radius, height, sides) {
  const geometry = new THREE.CylinderGeometry(radius, radius, height, sides);
  geometry.rotateX(Math.PI / 2);
  return geometry;
}

function radialPoses(count, radius, z, offset = 0) {
  return Array.from({ length: count }, (_, i) => {
    const a = offset + (i * TAU) / count;
    return [...polar(radius, a), z, a];
  });
}

function castWheel(
  group,
  front,
  bead,
  width,
  paint,
  spokes,
  spokeWidth,
  spokeLayout,
) {
  const id = front ? "front-rim" : "rear-rim";
  const half = width * (front ? 0.385 : 0.39);
  const profile = [
    [-half, bead - 0.01],
    [-half - 0.001, bead + 0.002],
    [-half + 0.0015, bead + 0.004],
    [-half + 0.005, bead + 0.004],
    [-half + 0.008, bead - 0.003],
    [-half * 0.52, bead - 0.012],
    [0, bead - 0.017],
    [half * 0.52, bead - 0.012],
    [half - 0.008, bead - 0.003],
    [half - 0.005, bead + 0.004],
    [half - 0.0015, bead + 0.004],
    [half + 0.001, bead + 0.002],
    [half, bead - 0.01],
    [half - 0.005, bead - 0.015],
    [half * 0.5, bead - 0.021],
    [0, bead - 0.025],
    [-half * 0.5, bead - 0.021],
    [-half + 0.005, bead - 0.015],
    [-half, bead - 0.01],
  ];
  surface(group, revolve(profile), paint, "Aro de aluminio fundido", id);

  // Five single, gently swept alloy spokes. The dished center reaches the inner rim bed.
  const stations = [
    [0.037, -0.08, 0.021, 0.002],
    [0.06, -0.055, 0.018, 0.011],
    [0.092, 0.0, 0.013, 0.017],
    [0.148, 0.085, 0.0115, 0.015],
    [bead - 0.027, 0.135, 0.013, 0.01],
    [bead - 0.015, 0.15, 0.02, 0.006],
  ];
  const arms =
    spokeLayout === "split"
      ? [
          stations.slice(0, 3),
          [
            [0.085, 0, 0.01, 0.014],
            [0.143, 0.15, 0.008, 0.013],
            [bead - 0.015, 0.245, 0.012, 0.006],
          ],
          [
            [0.085, 0, 0.01, 0.014],
            [0.143, -0.12, 0.008, 0.013],
            [bead - 0.015, -0.195, 0.012, 0.006],
          ],
        ]
      : [
          stations.map(([r, tilt, w, depth]) => [
            r,
            spokeLayout === "tangential" ? tilt * 2.65 : tilt,
            w,
            depth,
          ]),
        ];
  for (let i = 0; i < spokes; i++) {
    const points = [],
      indices = [],
      startAngle = (i * TAU) / spokes + 0.07;
    for (const arm of arms) {
      const offset = points.length / 3;
      for (let j = 0; j < arm.length; j++) {
        const [r, tilt, halfWidth, depth] = arm[j];
        const a = startAngle + tilt,
          x = Math.cos(a),
          y = Math.sin(a);
        const faces = 8;
        for (let k = 0; k < faces; k++) {
          const phi = (k / faces) * TAU;
          const along =
            Math.cos(phi) * halfWidth * spokeWidth * (spokes === 3 ? 1.6 : 1);
          const z = Math.sin(phi) * (depth + (front ? 0.004 : 0.006));
          points.push(r * x - along * y, r * y + along * x, z);
          if (!j) continue;
          const a0 = offset + (j - 1) * faces + k,
            b = offset + (j - 1) * faces + ((k + 1) % faces);
          indices.push(a0, b, a0 + faces, b, b + faces, a0 + faces);
        }
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(points, 3),
    );
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    surface(group, geometry, paint, "Radio de aluminio fundido", id);
  }
  const hub = front ? 0.052 : 0.073;
  surface(
    group,
    revolve(
      [
        [-hub, 0.014],
        [-hub, 0.029],
        [-hub + 0.007, 0.04],
        [-hub * 0.58, 0.043],
        [-hub * 0.31, 0.053],
        [0, 0.056],
        [hub * 0.31, 0.053],
        [hub * 0.58, 0.043],
        [hub - 0.007, 0.04],
        [hub, 0.029],
        [hub, 0.014],
        [-hub, 0.014],
      ],
      64,
    ),
    paint,
    "Cubo de rueda",
    id,
  );
  const valve = new THREE.Group();
  const stem = surface(
    valve,
    boltGeometry(0.0035, 0.019, 10),
    metal(0x27282a, 0.75, 0.1),
    "Válvula",
  );
  stem.rotation.x = Math.PI / 2;
  stem.position.y = bead - 0.022;
  const cap = surface(
    valve,
    boltGeometry(0.0038, 0.007, 8),
    metal(0x42464b, 0.49),
    "Tapón de válvula",
  );
  cap.rotation.x = Math.PI / 2;
  cap.position.y = bead - 0.033;
  valve.rotation.z = front ? -0.44 : 0.84;
  group.add(valve);
}

function circlePolygon(radius, steps = 88) {
  const p = new THREE.Path();
  for (let i = 0; i < steps; i++) {
    const [x, y] = polar(radius, (-i / steps) * TAU);
    if (i) p.lineTo(x, y);
    else p.moveTo(x, y);
  }
  p.closePath();
  return p;
}

function carrierShape(outer, inner) {
  const shape = annulus(outer, inner);
  for (let i = 0; i < 5; i++) {
    const start = (i * TAU) / 5;
    const xy = [
      [outer * 0.44, 0.21],
      [outer * 0.55, 0.065],
      [outer * 0.89, 0.065],
      [outer * 0.95, 0.18],
      [outer * 0.93, 0.67],
      [outer * 0.88, 0.99],
      [outer * 0.69, 0.9],
      [outer * 0.46, 0.57],
    ].map(([r, a]) => polar(r, start + a));
    shape.holes.push(polygon(xy));
  }
  return shape;
}

function brushedTrack(radius) {
  if (typeof document === "undefined") return metal(0xbfc2c5, 0.35, 0.66);
  const image = document.createElement("canvas");
  image.width = image.height = 384;
  const ctx = image.getContext("2d");
  const pixels = ctx.createImageData(image.width, image.height);
  const half = image.width / 2;
  for (let y = 0; y < image.height; y++) {
    for (let x = 0; x < image.width; x++) {
      const dx = (x - half) / half,
        dy = (y - half) / half;
      const r = Math.hypot(dx, dy),
        phi = Math.atan2(dy, dx);
      const bands =
        Math.sin(465 * r) * 3.7 +
        Math.sin(230 * r + 0.65) * 2 +
        Math.sin(994 * r) * 1.5;
      const brush = Math.cos(2 * phi + 0.4) * 5 + Math.sin(phi * 4 - 1) * 1.8;
      const luma = 213 + bands + brush;
      const offset = (y * image.width + x) * 4;
      pixels.data[offset] = luma;
      pixels.data[offset + 1] = luma + 2;
      pixels.data[offset + 2] = luma + 4;
      pixels.data[offset + 3] = 255;
    }
  }
  ctx.putImageData(pixels, 0, 0);
  const map = new THREE.CanvasTexture(image);
  map.colorSpace = THREE.SRGBColorSpace;
  // ExtrudeGeometry sets the front/back UVs from each point's local x/y in metres.
  map.repeat.setScalar(1 / (2 * radius));
  map.offset.set(0.5, 0.5);
  map.anisotropy = 4;
  return new THREE.MeshStandardMaterial({
    map,
    color: 0xf1f2f3,
    metalness: 0.66,
    roughness: 0.35,
  });
}

function brake(group, front, sign, face, mat, radius, paired = false) {
  const first = group.children.length;
  const end = front ? "front" : "rear";
  const suffix = paired ? (sign < 0 ? "-left" : "-right") : "";
  const inner = radius * (front ? 0.745 : 0.58);
  const z = sign * face,
    track = annulus(radius, inner);
  const rows = front ? 16 : 12;
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < 3; j++) {
      const r = inner + (radius - inner) * (0.2 + j * 0.294);
      const [x, y] = polar(r, (TAU * i) / rows + 0.072 * j);
      track.holes.push(circlePath(front ? 0.0024 : 0.0026, x, y));
    }
  }
  const disc = surface(
    group,
    extrusion(track, front ? 0.0045 : 0.0048),
    mat.track,
    "Pista de freno perforada",
  );
  disc.position.z = z;

  const mount = surface(
    group,
    extrusion(carrierShape(inner + 0.0017, front ? 0.035 : 0.029), 0.0038),
    front ? mat.carrier : mat.rearCarrier,
    front ? "Araña flotante del disco" : "Portadisco trasero",
  );
  mount.position.z = z;
  const exposed = z + sign * 0.003;
  if (front) {
    const buttons = radialPoses(10, inner + 0.0002, exposed, 0.1);
    const rivet = annulus(0.0058, 0.00245);
    instances(
      group,
      extrusion(rivet, 0.002),
      mat.bobbin,
      buttons,
      "Remaches flotantes de freno",
    );
  }
  const mountingBolts = radialPoses(5, front ? 0.048 : 0.039, exposed, 0.35);
  instances(
    group,
    boltGeometry(0.00575, 0.0029, 6),
    mat.bolt,
    mountingBolts,
    "Tornillos del disco",
  );
  instances(
    group,
    boltGeometry(0.00225, 0.0033, 6),
    mat.shadow,
    mountingBolts.map(([x, y, z, r]) => [x, y, z + 0.0005 * sign, r]),
    "Alojamientos hexagonales",
  );

  // Fine concentric wear tracks on the two outer steel edges, clear of drilled holes.
  const marks = [];
  for (const r of [inner + 0.0015, radius - 0.0016]) {
    for (let j = 0; j < 112; j++) {
      marks.push(
        ...polar(r, (TAU * j) / 112),
        z + sign * 0.00252,
        ...polar(r, (TAU * (j + 1)) / 112),
        z + sign * 0.00252,
      );
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(marks, 3));
  const rings = new THREE.LineSegments(
    geometry,
    new THREE.LineBasicMaterial({
      color: 0x757b80,
      transparent: true,
      opacity: 0.37,
    }),
  );
  rings.name = "Huellas de mecanizado";
  group.add(rings);

  const caliper = new THREE.Group();
  const form = front
    ? [
        [-0.023, -0.042],
        [0.008, -0.043],
        [0.023, -0.033],
        [0.025, -0.019],
        [0.017, -0.009],
        [0.021, 0.015],
        [0.013, 0.035],
        [0.003, 0.044],
        [-0.018, 0.042],
        [-0.028, 0.026],
        [-0.025, 0.005],
        [-0.031, -0.016],
      ]
    : [
        [-0.023, -0.027],
        [0.015, -0.029],
        [0.025, -0.015],
        [0.021, 0.014],
        [0.006, 0.033],
        [-0.022, 0.03],
        [-0.031, 0.01],
      ];
  const body = surface(
    caliper,
    extrusion(polygon(form), front ? 0.03 : 0.026, 0.003),
    mat.caliper,
    "Cuerpo de la pinza",
  );
  body.position.z = sign * 0.004;
  const pistons = front ? [-0.021, 0.019] : [0];
  for (const at of pistons) {
    const pistonCenter = [[-0.002, at, sign * (front ? 0.022 : 0.02)]];
    instances(
      caliper,
      boltGeometry(front ? 0.0138 : 0.0147, 0.004, 24),
      mat.carrier,
      pistonCenter,
      "Alojamiento del pistón",
    );
    const plug = [[-0.002, at, sign * (front ? 0.025 : 0.0235)]];
    instances(
      caliper,
      boltGeometry(front ? 0.0101 : 0.0106, 0.004, 12),
      front ? mat.plug : mat.bolt,
      plug,
      "Tapa de pistón",
    );
    instances(
      caliper,
      boltGeometry(0.0046, 0.0009, 6),
      front ? mat.bobbin : mat.shadow,
      [[-0.002, at, sign * (front ? 0.0274 : 0.0258)]],
      "Detalle del tapón",
    );
  }
  const bridge = [
    [-0.016, -0.029, sign * 0.022],
    [-0.013, 0.03, sign * 0.022],
  ];
  instances(
    caliper,
    boltGeometry(0.0034, 0.003, 6),
    mat.bolt,
    bridge,
    "Tornillos de pinza",
  );
  if (front) caliper.position.set(-0.133, 0.024, z);
  else caliper.position.set(-0.044, 0.087, z);
  caliper.rotation.z = front ? -0.24 : -0.78;
  for (const object of group.children.slice(first))
    object.userData.mechanicalId = end + "-disc" + suffix;
  caliper.userData.mechanicalId = end + "-caliper" + suffix;
  group.add(caliper);
}

function sprocket(group, width, mat) {
  const outer = 0.106,
    teeth = 45,
    toothPoints = [];
  for (let i = 0; i < teeth; i++) {
    for (const [phase, r] of [
      [0, outer - 0.005],
      [0.2, outer - 0.004],
      [0.34, outer],
      [0.57, outer],
      [0.78, outer - 0.004],
    ]) {
      toothPoints.push(polar(r, (TAU * (i + phase)) / teeth));
    }
  }
  const shape = polygon(toothPoints);
  shape.holes.push(circlePolygon(0.032, 48));
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6;
    const coords = [
      [0.055, 0.31],
      [0.065, 0.24],
      [0.085, 0.3],
      [0.091, 0.39],
      [0.09, 0.64],
      [0.087, 0.74],
      [0.067, 0.69],
      [0.055, 0.53],
    ];
    shape.holes.push(polygon(coords.map(([r, t]) => polar(r, a + t))));
  }
  const z = -width / 2 - 0.013;
  const ring = surface(
    group,
    extrusion(shape, 0.0055),
    mat.sprocket,
    "Corona dentada de transmisión",
  );
  ring.position.z = z;
  const bolts = radialPoses(6, 0.047, z - 0.005);
  instances(
    group,
    boltGeometry(0.0065, 0.004, 6),
    mat.bolt,
    bolts,
    "Pernos de corona",
  );
}

export function makeR6Wheel({
  front,
  radius,
  width,
  paint,
  spokes = 5,
  spokeWidth = 1,
  frontRotor = 0.155,
  rearRotor = 0.11,
  frontRotorSides = [1, -1],
  tyreMarking,
  spokeLayout = "single",
  bead = 0.2159,
  finalDrive = "chain",
}) {
  const group = new THREE.Group();
  group.userData.mechanicalId = front ? "front-wheel" : "rear-wheel";
  group.name = front ? "Rueda delantera YZF-R6" : "Rueda trasera YZF-R6";
  const half = width / 2,
    height = radius - bead;
  const side = [
    [0.78, 0],
    [0.88, 0.1],
    [0.985, 0.33],
    [1, 0.48],
    [0.94, 0.65],
    [0.81, 0.79],
    [0.62, 0.9],
    [0.37, 0.977],
    [0.15, 0.996],
    [0, 1],
  ];
  const outline = side.map(
    ([factor, level]) =>
      new THREE.Vector2(-half * factor, bead + height * level),
  );
  for (let i = side.length - 2; i >= 0; i--)
    outline.push(
      new THREE.Vector2(half * side[i][0], bead + height * side[i][1]),
    );
  const curve = new THREE.SplineCurve(outline);
  const profile = curve.getPoints(52).map((v) => [v.x, v.y]);
  const lastTextureRow = profile.length - 1;
  const [innerSide, beadRadius] = profile[0];
  profile.push(
    [-innerSide, beadRadius - 0.004],
    [innerSide, beadRadius - 0.004],
    profile[0],
  );
  surface(
    group,
    revolve(profile, 144, lastTextureRow),
    tyreRubber(front, tyreMarking),
    "Neumático radial con surcos y flancos",
  ).userData.mechanicalId = front ? "front-tire" : "rear-tire";
  const firstCastPart = group.children.length;
  castWheel(group, front, bead, width, paint, spokes, spokeWidth, spokeLayout);
  for (const child of group.children.slice(firstCastPart))
    child.userData.mechanicalId = front ? "front-rim" : "rear-rim";

  const mat = {
    track: brushedTrack(front ? frontRotor : rearRotor),
    carrier: metal(0x30343a, 0.39, 0.66),
    rearCarrier: metal(0x92999d, 0.45),
    bobbin: metal(0xa8a086, 0.36, 0.7),
    bolt: metal(0xabb1b2, 0.3, 0.7),
    shadow: metal(0x292b2e, 0.63, 0.25),
    caliper: metal(0x323538, 0.47, 0.54),
    plug: metal(0xaf834b, 0.4, 0.62),
    sprocket: metal(0x787a78, 0.47, 0.72),
  };
  if (front) {
    for (const side of frontRotorSides)
      brake(
        group,
        true,
        side,
        0.067,
        mat,
        frontRotor,
        frontRotorSides.length > 1,
      );
  } else {
    brake(group, false, 1, width * 0.48, mat, rearRotor);
    if (finalDrive === "chain") {
      const first = group.children.length;
      sprocket(group, width, mat);
      for (const object of group.children.slice(first))
        object.userData.mechanicalId = "drivetrain";
    }
  }
  return group;
}
