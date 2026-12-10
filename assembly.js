import * as THREE from "./vendor/three.module.js";
import { OrbitControls } from "./vendor/orbit.js";

// The geometry is an original educational assembly, built in metres along the X axis.
const assemblies = [
  {
    id: "frame",
    name: "Chasis",
    detail:
      "Las vigas laterales unen la pipa de dirección con el pivote del basculante.",
    move: [0, 0.55, -0.75],
    anchor: [0.45, 1.42, 0.25],
  },
  {
    id: "engine",
    name: "Motor",
    detail:
      "Cuatro cilindros en línea comparten un cigüeñal. El cárter reúne el motor y la caja de cambios.",
    move: [0.05, -0.19, 1],
    anchor: [0.03, 0.9, 0.37],
  },
  {
    id: "exhaust",
    name: "Escape",
    detail:
      "Cuatro colectores salen de la culata, se reúnen bajo el motor y desembocan en el silenciador.",
    move: [-0.05, -0.25, 1.38],
    anchor: [-0.65, 0.61, 0.47],
  },
  {
    id: "fork",
    name: "Dirección y horquilla",
    detail:
      "Las tijas sujetan las barras de la horquilla. El manillar orienta la dirección y las pinzas abrazan los discos.",
    move: [0.76, 0.62, -0.24],
    anchor: [1.2, 1.49, 0.23],
  },
  {
    id: "front",
    name: "Rueda delantera",
    detail:
      "Los discos giran con la llanta. El neumático y el buje comparten el eje delantero.",
    move: [1.16, 0.05, 0.32],
    anchor: [1.55, 0.67, 0.19],
  },
  {
    id: "swing",
    name: "Transmisión y basculante",
    detail:
      "La cadena lleva el par del piñón a la corona. El basculante guía la rueda trasera y trabaja con el amortiguador.",
    move: [-0.7, 0.14, -0.8],
    anchor: [-0.91, 0.8, -0.23],
  },
  {
    id: "rear",
    name: "Rueda trasera",
    detail:
      "La llanta aloja el neumático trasero. El disco y la corona se fijan a lados opuestos del buje.",
    move: [-1.15, 0.03, 0.35],
    anchor: [-1.4, 0.64, 0.22],
  },
  {
    id: "body",
    name: "Depósito y carrocería",
    detail:
      "El depósito queda delante del asiento. El colín, el guardabarros y el frontal completan la carrocería.",
    move: [-0.1, 1.28, 0.13],
    anchor: [-0.12, 1.79, 0.29],
  },
];
const vec = (coords) => new THREE.Vector3(...coords);
const axisY = new THREE.Vector3(0, 1, 0);
const fullTurn = Math.PI * 2;

function createMotorcycle() {
  const model = new THREE.Group();
  const groups = new Map();
  const paints = {};
  for (const [name, color, metalness, roughness] of [
    ["enamel", 0x647c85, 0.68, 0.23],
    ["accent", 0xc5f653, 0.38, 0.22],
    ["anthracite", 0x272e32, 0.7, 0.27],
    ["aluminum", 0xb5bfc1, 0.84, 0.31],
    ["steel", 0x596368, 0.86, 0.27],
    ["darkMetal", 0x363b40, 0.78, 0.36],
    ["chrome", 0xcdd4d3, 0.95, 0.17],
    ["copper", 0x907653, 0.78, 0.31],
    ["gold", 0xbe9750, 0.76, 0.23],
    ["rubber", 0x181b1c, 0.04, 0.77],
    ["tread", 0x222627, 0.08, 0.8],
    ["vinyl", 0x25282a, 0.17, 0.63],
    ["red", 0xb02b28, 0.35, 0.32],
    ["glow", 0xeaf8f6, 0.15, 0.15],
    ["glass", 0x41545c, 0.48, 0.16],
  ])
    paints[name] = new THREE.MeshStandardMaterial({
      color,
      metalness,
      roughness,
    });
  paints.glow.emissive.setHex(0xaec9c3);
  paints.glow.emissiveIntensity = 0.7;
  paints.glass.transparent = true;
  paints.glass.opacity = 0.82;
  for (const a of assemblies) {
    const group = new THREE.Group();
    group.userData.assembly = a.id;
    groups.set(a.id, group);
    model.add(group);
  }
  function mesh(id, geometry, paint, position = [0, 0, 0]) {
    const m = new THREE.Mesh(geometry, paints[paint]);
    m.position.set(...position);
    groups.get(id).add(m);
    return m;
  }
  function rod(id, start, end, radius, paint, endRadius = radius, faces = 16) {
    const a = vec(start),
      b = vec(end),
      delta = b.clone().sub(a);
    const m = mesh(
      id,
      new THREE.CylinderGeometry(endRadius, radius, delta.length(), faces),
      paint,
    );
    m.position.copy(a).lerp(b, 0.5);
    m.quaternion.setFromUnitVectors(axisY, delta.normalize());
    return m;
  }
  function box(id, p, size, paint, angle = 0) {
    const m = mesh(id, new THREE.BoxGeometry(...size), paint, p);
    m.rotation.z = angle;
    return m;
  }
  function cylZ(id, x, y, z, r, depth, paint, faces = 48) {
    return rod(
      id,
      [x, y, z - depth / 2],
      [x, y, z + depth / 2],
      r,
      paint,
      r,
      faces,
    );
  }
  function tube(id, points, radius, paint, segments = 24) {
    const curve = new THREE.CatmullRomCurve3(points.map(vec));
    return mesh(
      id,
      new THREE.TubeGeometry(curve, segments, radius, 8, false),
      paint,
    );
  }
  // Cross sections are ordered from tail to nose. Superellipses give panels curved, flattened shoulders.
  function shell(id, sections, paint, exponent = 0.65) {
    const ring = 20,
      positions = [],
      indices = [];
    for (const [x, y, halfHeight, halfWidth] of sections) {
      for (let j = 0; j < ring; j++) {
        const a = (j / ring) * fullTurn,
          c = Math.cos(a),
          s = Math.sin(a);
        positions.push(
          x,
          y + halfHeight * Math.sign(c) * Math.abs(c) ** exponent,
          halfWidth * Math.sign(s) * Math.abs(s) ** exponent,
        );
      }
    }
    for (let i = 0; i < sections.length - 1; i++)
      for (let j = 0; j < ring; j++) {
        const a = i * ring + j,
          b = i * ring + ((j + 1) % ring);
        indices.push(a, b, b + ring, a, b + ring, a + ring);
      }
    for (let j = 1; j < ring - 1; j++) {
      const n = (sections.length - 1) * ring;
      indices.push(0, j + 1, j, n, n + j, n + j + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    return mesh(id, g, paint);
  }
  function disc(id, x, y, z, outer, inner, paint, holes = 0) {
    const shape = new THREE.Shape();
    shape.absarc(0, 0, outer, 0, fullTurn, false);
    function hole(hx, hy, r) {
      const path = new THREE.Path();
      path.absarc(hx, hy, r, 0, fullTurn, true);
      shape.holes.push(path);
    }
    hole(0, 0, inner);
    for (let j = 0; j < holes; j++) {
      const a = (j * fullTurn) / holes,
        r = outer * (j % 2 ? 0.92 : 0.79);
      hole(r * Math.cos(a), r * Math.sin(a), 0.014);
    }
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: 0.014,
      bevelEnabled: false,
      curveSegments: 15,
    });
    mesh(id, g, paint, [x, y, z - 0.007]);
  }
  function torus(id, x, y, z, r, tubeRadius, paint, widthFactor = 1) {
    const m = mesh(id, new THREE.TorusGeometry(r, tubeRadius, 16, 72), paint, [
      x,
      y,
      z,
    ]);
    m.scale.z = widthFactor;
    return m;
  }
  function wheel(id, x, front) {
    const y = 0.62,
      w = front ? 0.205 : 0.28;
    // Elliptical tyre section and distinct rim lips keep the profiles readable end-on as well as from the side.
    torus(id, x, y, 0, 0.515, 0.105, "rubber", w / 0.105);
    for (const sign of [-1, 1]) {
      torus(id, x, y, sign * w * 0.91, 0.495, 0.009, "tread");
      torus(id, x, y, sign * w * 0.82, 0.445, 0.009, "rubber");
      torus(id, x, y, sign * w * 0.65, 0.418, 0.026, "anthracite");
      torus(id, x, y, sign * w * 0.71, 0.425, 0.007, "aluminum");
    }
    for (let i = 0; i < 7; i++) {
      const a = (i * fullTurn) / 7;
      const at = (r, phi, z) => [
        x + r * Math.cos(phi),
        y + r * Math.sin(phi),
        z,
      ];
      for (const sign of [-1, 1]) {
        rod(
          id,
          at(0.085, a, 0),
          at(0.28, a + 0.16, sign * 0.035),
          0.037,
          "anthracite",
          0.026,
          8,
        );
        rod(
          id,
          at(0.265, a + 0.16, sign * 0.035),
          at(0.418, a + 0.32, sign * 0.082),
          0.03,
          "anthracite",
          0.026,
          8,
        );
      }
    }
    cylZ(id, x, y, 0, 0.094, w * 1.32, "steel");
    cylZ(id, x, y, 0, 0.044, w * 2, "aluminum", 12);
    for (const s of front ? [-1, 1] : [1]) {
      const z = s * w * 0.8,
        r = front ? 0.314 : 0.23;
      disc(id, x, y, z, r, r * 0.64, "aluminum", front ? 24 : 16);
      for (let i = 0; i < 6; i++) {
        const a = (i * fullTurn) / 6;
        rod(
          id,
          [x + 0.07 * Math.cos(a), y + 0.07 * Math.sin(a), z],
          [
            x + r * 0.73 * Math.cos(a + 0.25),
            y + r * 0.73 * Math.sin(a + 0.25),
            z,
          ],
          0.018,
          "darkMetal",
          0.024,
          8,
        );
      }
    }
  }
  wheel("front", 1.52, true);
  wheel("rear", -1.42, false);
  // Steering head, twin spar frame, rear subframe and rider foot controls.
  for (const s of [-1, 1]) {
    tube(
      "frame",
      [
        [0.86, 1.69, s * 0.1],
        [0.6, 1.53, s * 0.25],
        [0.15, 1.29, s * 0.35],
        [-0.38, 0.87, s * 0.29],
      ],
      0.092,
      "anthracite",
    );
    tube(
      "frame",
      [
        [0.82, 1.62, s * 0.13],
        [0.72, 1.24, s * 0.28],
        [0.28, 0.73, s * 0.27],
        [-0.37, 0.66, s * 0.24],
      ],
      0.043,
      "steel",
    );
    rod(
      "frame",
      [-0.43, 0.89, s * 0.257],
      [-1.47, 1.55, s * 0.16],
      0.031,
      "aluminum",
    );
    rod(
      "frame",
      [-0.4, 1.25, s * 0.274],
      [-1.47, 1.55, s * 0.16],
      0.03,
      "steel",
    );
    rod(
      "frame",
      [-0.43, 0.88, s * 0.25],
      [-0.55, 0.68, s * 0.39],
      0.024,
      "aluminum",
    );
    rod(
      "frame",
      [-0.55, 0.68, s * 0.36],
      [-0.55, 0.68, s * 0.5],
      0.025,
      "darkMetal",
    );
    cylZ("frame", -0.38, 0.82, s * 0.31, 0.06, 0.026, "aluminum", 8);
  }
  rod("frame", [0.89, 1.56, 0], [0.76, 1.85, 0], 0.112, "darkMetal");
  // Engine cases, bolts, cylinder bank, head and radiator.
  shell(
    "engine",
    [
      [-0.4, 0.82, 0.11, 0.22],
      [-0.3, 0.86, 0.22, 0.33],
      [0.12, 0.87, 0.25, 0.33],
      [0.39, 0.91, 0.13, 0.26],
    ],
    "darkMetal",
  );
  box("engine", [-0.02, 0.6, 0], [0.57, 0.16, 0.43], "darkMetal");
  for (const s of [-1, 1]) {
    const r = s === 1 ? 0.228 : 0.191;
    const x = s === 1 ? -0.12 : 0.05;
    cylZ("engine", x, 0.88, s * 0.315, r, 0.09, "steel");
    cylZ("engine", x, 0.88, s * 0.362, r * 0.75, 0.018, "darkMetal");
    for (let j = 0; j < 8; j++) {
      const a = (j * fullTurn) / 8;
      cylZ(
        "engine",
        x + r * 0.89 * Math.cos(a),
        0.88 + r * 0.89 * Math.sin(a),
        s * 0.366,
        0.014,
        0.013,
        "chrome",
        6,
      );
    }
  }
  box("engine", [0.15, 1.15, 0], [0.39, 0.32, 0.65], "steel", -0.23);
  for (let i = 0; i < 5; i++)
    box(
      "engine",
      [0.13 + i * 0.011, 1.04 + i * 0.05, 0],
      [0.405, 0.012, 0.672],
      "darkMetal",
      -0.23,
    );
  box("engine", [0.2, 1.37, 0], [0.4, 0.09, 0.7], "anthracite", -0.23);
  for (const z of [-0.249, -0.083, 0.083, 0.249]) {
    rod("engine", [0.035, 1.41, z], [0.015, 1.52, z], 0.046, "rubber");
    tube(
      "exhaust",
      [
        [0.38, 1.25, z],
        [0.53, 1.21, z],
        [0.63, 0.93, z],
        [0.64, 0.64, z],
        [0.48, 0.45, z],
        [0.12, 0.43, z * 0.4],
      ],
      0.045,
      "copper",
    );
  }
  box("engine", [0.65, 1.21, 0], [0.074, 0.38, 0.626], "steel", 0.17);
  for (let j = 0; j < 13; j++)
    box(
      "engine",
      [0.69 - (j - 6) * 0.0043, 1.045 + j * 0.026, 0],
      [0.02, 0.009, 0.59],
      "darkMetal",
      0.17,
    );
  tube(
    "exhaust",
    [
      [0.15, 0.44, 0],
      [-0.17, 0.39, 0.08],
      [-0.51, 0.43, 0.26],
      [-0.72, 0.62, 0.33],
    ],
    0.083,
    "copper",
  );
  rod(
    "exhaust",
    [-0.64, 0.53, 0.35],
    [-1.11, 0.85, 0.405],
    0.109,
    "steel",
    0.14,
    12,
  );
  rod(
    "exhaust",
    [-1.11, 0.85, 0.405],
    [-1.16, 0.89, 0.408],
    0.139,
    "anthracite",
    0.117,
    12,
  );
  rod(
    "exhaust",
    [-1.162, 0.893, 0.408],
    [-1.173, 0.902, 0.41],
    0.084,
    "rubber",
    0.08,
    12,
  );
  // Swingarm, rear suspension spring, sprocket, chain paths and alignment hardware.
  for (const s of [-1, 1]) {
    rod(
      "swing",
      [-0.38, 0.81, s * 0.265],
      [-1.42, 0.62, s * 0.24],
      0.088,
      "anthracite",
      0.043,
      8,
    );
    rod(
      "swing",
      [-0.38, 0.82, s * 0.26],
      [-0.78, 0.96, s * 0.25],
      0.048,
      "darkMetal",
      0.041,
      8,
    );
    rod(
      "swing",
      [-0.78, 0.96, s * 0.25],
      [-1.4, 0.63, s * 0.24],
      0.044,
      "darkMetal",
      0.032,
      8,
    );
    cylZ("swing", -1.42, 0.62, s * 0.254, 0.053, 0.034, "aluminum", 6);
  }
  rod("swing", [-0.77, 0.82, 0], [-0.48, 1.34, 0], 0.05, "chrome");
  const springA = vec([-0.77, 0.82, 0]),
    springB = vec([-0.48, 1.34, 0]),
    springDir = springB.clone().sub(springA).normalize(),
    perp = new THREE.Vector3(-springDir.y, springDir.x, 0);
  const spring = [];
  for (let i = 0; i <= 90; i++) {
    const t = i / 90,
      a = t * fullTurn * 8,
      p = springA.clone().lerp(springB, t);
    p.addScaledVector(perp, 0.066 * Math.cos(a));
    p.z += 0.066 * Math.sin(a);
    spring.push(p.toArray());
  }
  tube("swing", spring, 0.013, "red", 100);
  disc("rear", -1.42, 0.62, -0.252, 0.218, 0.145, "gold");
  for (let j = 0; j < 6; j++) {
    const a = (j * fullTurn) / 6;
    rod(
      "rear",
      [-1.42, 0.62, -0.254],
      [-1.42 + 0.166 * Math.cos(a), 0.62 + 0.166 * Math.sin(a), -0.254],
      0.014,
      "steel",
    );
  }
  const chain = [];
  for (let i = 0; i <= 24; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 24;
    chain.push([
      -1.42 + 0.222 * Math.cos(a),
      0.62 + 0.222 * Math.sin(a),
      -0.272,
    ]);
  }
  for (let i = 0; i <= 20; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 20;
    chain.push([
      -0.38 + 0.073 * Math.cos(a),
      0.78 + 0.073 * Math.sin(a),
      -0.272,
    ]);
  }
  chain.push(chain[0]);
  const chainPath = new THREE.CurvePath();
  for (let i = 1; i < chain.length; i++)
    chainPath.add(new THREE.LineCurve3(vec(chain[i - 1]), vec(chain[i])));
  mesh(
    "swing",
    new THREE.TubeGeometry(chainPath, 105, 0.015, 5, false),
    "steel",
  );
  // Inverted forks, brake calipers, triple clamps, grips and levers.
  for (const s of [-1, 1]) {
    const z = s * 0.245;
    rod("fork", [1.52, 0.62, z], [1.28, 1.2, z], 0.045, "chrome");
    rod("fork", [1.29, 1.16, z], [1.013, 1.87, z], 0.06, "gold");
    rod("fork", [1.32, 1.12, z], [1.28, 1.23, z], 0.065, "anthracite");
    box(
      "fork",
      [1.31, 0.75, z * 0.9],
      [0.105, 0.215, 0.086],
      "darkMetal",
      -0.43,
    );
    rod("fork", [1.027, 1.83, z], [0.92, 1.87, s * 0.4], 0.025, "aluminum");
    rod(
      "fork",
      [0.92, 1.87, s * 0.395],
      [0.89, 1.86, s * 0.55],
      0.035,
      "rubber",
    );
    tube(
      "fork",
      [
        [0.99, 1.87, s * 0.37],
        [1.025, 1.86, s * 0.45],
        [1.0, 1.85, s * 0.56],
      ],
      0.012,
      "chrome",
      12,
    );
    tube(
      "fork",
      [
        [1.3, 0.76, z],
        [1.4, 1.14, z],
        [1.2, 1.53, z],
        [0.96, 1.83, s * 0.32],
      ],
      0.009,
      "rubber",
    );
    cylZ("fork", 1.52, 0.62, z, 0.068, 0.07, "steel", 10);
  }
  for (const [x, y] of [
    [1.02, 1.85],
    [1.1, 1.62],
  ])
    box("fork", [x, y, 0], [0.12, 0.065, 0.52], "anthracite", -0.4);
  // Fuel tank, contoured seats, headlight cowl, fender and rear bodywork.
  shell(
    "body",
    [
      [-0.48, 1.47, 0.025, 0.15],
      [-0.34, 1.57, 0.093, 0.22],
      [-0.14, 1.66, 0.16, 0.317],
      [0.12, 1.72, 0.2, 0.342],
      [0.36, 1.75, 0.174, 0.29],
      [0.54, 1.69, 0.103, 0.23],
      [0.61, 1.59, 0.033, 0.153],
    ],
    "enamel",
  );
  const cap = mesh(
    "body",
    new THREE.CylinderGeometry(0.077, 0.078, 0.015, 24),
    "aluminum",
    [0.22, 1.926, 0],
  );
  cap.rotation.z = -0.025;
  mesh(
    "body",
    new THREE.CylinderGeometry(0.05, 0.05, 0.016, 18),
    "darkMetal",
    [0.22, 1.934, 0],
  );
  shell(
    "body",
    [
      [-1.7, 1.65, 0.012, 0.036],
      [-1.49, 1.62, 0.05, 0.147],
      [-1.15, 1.54, 0.085, 0.201],
      [-0.83, 1.46, 0.081, 0.205],
      [-0.52, 1.44, 0.069, 0.19],
      [-0.32, 1.49, 0.027, 0.17],
    ],
    "enamel",
  );
  shell(
    "body",
    [
      [-1.18, 1.61, 0.01, 0.09],
      [-1.01, 1.595, 0.035, 0.193],
      [-0.78, 1.52, 0.048, 0.201],
      [-0.56, 1.5, 0.046, 0.194],
      [-0.36, 1.54, 0.026, 0.15],
    ],
    "vinyl",
  );
  shell(
    "body",
    [
      [-1.62, 1.68, 0.012, 0.09],
      [-1.45, 1.69, 0.024, 0.143],
      [-1.2, 1.65, 0.026, 0.157],
      [-1.12, 1.62, 0.012, 0.12],
    ],
    "vinyl",
  );
  box("body", [-1.62, 1.644, 0], [0.059, 0.034, 0.2], "red", 0.18);
  // A shallow arch over the front tyre leaves the wheel and steering independently selectable.
  const fenderPos = [],
    fenderIndex = [];
  for (let i = 0; i <= 24; i++) {
    const a = 0.62 + (i / 24) * 1.98;
    for (let j = 0; j < 7; j++) {
      const b = -Math.PI / 2 + (Math.PI * j) / 6,
        r = 0.653 + 0.027 * Math.cos(b);
      fenderPos.push(
        1.52 + r * Math.cos(a),
        0.62 + r * Math.sin(a),
        0.191 * Math.sin(b),
      );
    }
  }
  for (let i = 0; i < 24; i++)
    for (let j = 0; j < 6; j++) {
      const a = i * 7 + j;
      fenderIndex.push(a, a + 1, a + 7, a + 1, a + 8, a + 7);
    }
  const fender = new THREE.BufferGeometry();
  fender.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(fenderPos, 3),
  );
  fender.setIndex(fenderIndex);
  fender.computeVertexNormals();
  paints.enamel.side = THREE.DoubleSide;
  mesh("body", fender, "enamel");
  shell(
    "body",
    [
      [1.06, 1.73, 0.075, 0.16],
      [1.19, 1.72, 0.136, 0.247],
      [1.33, 1.71, 0.088, 0.194],
      [1.42, 1.71, 0.02, 0.08],
    ],
    "enamel",
  );
  for (const s of [-1, 1]) {
    tube(
      "body",
      [
        [1.389, 1.728, s * 0.07],
        [1.358, 1.752, s * 0.148],
        [1.298, 1.77, s * 0.215],
      ],
      0.017,
      "glow",
      12,
    );
    tube(
      "body",
      [
        [0.51, 1.66, s * 0.255],
        [0.42, 1.55, s * 0.32],
        [0.24, 1.49, s * 0.324],
      ],
      0.012,
      "accent",
      12,
    );
    tube(
      "body",
      [
        [0.97, 1.83, s * 0.285],
        [0.94, 1.97, s * 0.37],
        [0.86, 2.02, s * 0.43],
      ],
      0.012,
      "steel",
      8,
    );
    const mirror = mesh(
      "body",
      new THREE.SphereGeometry(1, 12, 8),
      "anthracite",
      [0.85, 2.024, s * 0.45],
    );
    mirror.scale.set(0.039, 0.048, 0.078);
  }
  shell(
    "body",
    [
      [0.95, 1.96, 0.015, 0.125],
      [1.01, 1.945, 0.024, 0.155],
      [1.13, 1.87, 0.031, 0.193],
      [1.22, 1.81, 0.025, 0.179],
    ],
    "glass",
  );
  return { model, groups, paints };
}

function studioReflection(renderer) {
  // A neutral, procedural studio provides broad reflections in the metal and paint.
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d"),
    gradient = ctx.createLinearGradient(0, 0, 0, 256);
  gradient.addColorStop(0, "#eff4f1");
  gradient.addColorStop(0.3, "#aab6b7");
  gradient.addColorStop(0.52, "#394046");
  gradient.addColorStop(0.72, "#65686a");
  gradient.addColorStop(1, "#262b2b");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 512, 256);
  for (const [x, y, w, h, color] of [
    [12, 33, 85, 60, "#ffffff"],
    [216, 69, 78, 40, "#e6edee"],
    [354, 38, 62, 92, "#faf2dd"],
  ]) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  const pmrem = new THREE.PMREMGenerator(renderer),
    env = pmrem.fromEquirectangular(texture);
  pmrem.dispose();
  texture.dispose();
  return env;
}
function shadowTexture() {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d"),
    g = ctx.createRadialGradient(64, 64, 3, 64, 64, 64);
  g.addColorStop(0, "rgba(0,0,0,.72)");
  g.addColorStop(0.47, "rgba(0,0,0,.47)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}
const stylesheetUrl = new URL("./assembly.css", import.meta.url).href;
export function mountAssembly(container) {
  if (!document.querySelector("link[data-assembly-style]")) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = stylesheetUrl;
    link.dataset.assemblyStyle = "true";
    document.head.append(link);
  }
  const root = document.createElement("section");
  root.className = "gm-assembly";
  root.setAttribute("aria-label", "Despiece interactivo en 3D");
  const homeIcon =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M4 9a8 8 0 1 1 0 6m0-11v5h5"/></svg>';
  root.innerHTML = `<div class="gm-stage"><div class="gm-assembly-kind">Esquema didáctico genérico</div><div class="gm-canvas"></div><div class="gm-markers" aria-hidden="true"></div><div class="gm-camera-tools"><button type="button" data-view="in" aria-label="Acercar" title="Acercar">+</button><button type="button" data-view="out" aria-label="Alejar" title="Alejar">−</button><button type="button" data-view="reset" aria-label="Restablecer vista" title="Restablecer vista">${homeIcon}</button></div><span class="gm-gesture">Arrastra para girar · Pellizca para acercar</span></div><div class="gm-controls"><div class="gm-separation"><label>Separación <output>0 %</output><input type="range" min="0" max="100" step="1" value="0" aria-label="Separación de conjuntos"></label></div><div class="gm-choice"><label>Conjunto <select aria-label="Seleccionar conjunto"><option value="">Moto completa</option>${assemblies.map((a, i) => `<option value="${a.id}">${i + 1}. ${a.name}</option>`).join("")}</select></label><button class="gm-isolate" type="button" disabled aria-pressed="false">Aislar</button></div></div><p class="gm-detail" aria-live="polite">Selecciona un conjunto en la moto o en la lista para examinar sus piezas.</p>`;
  container.replaceChildren(root);
  const query = (s) => root.querySelector(s),
    stage = query(".gm-stage"),
    host = query(".gm-canvas"),
    markerLayer = query(".gm-markers"),
    range = query("input"),
    output = query("output"),
    select = query("select"),
    isolate = query(".gm-isolate"),
    detail = query(".gm-detail");
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "low-power",
    });
  } catch {
    host.innerHTML =
      '<p class="gm-webgl-message">El visor necesita WebGL. Puedes consultar la función de cada conjunto en la lista.</p>';
    range.disabled = true;
    root.querySelector(".gm-camera-tools").hidden = true;
    root.querySelector(".gm-gesture").hidden = true;
    select.addEventListener("change", () => {
      const a = assemblies.find((a) => a.id === select.value);
      detail.textContent = a
        ? a.detail
        : "Elige un conjunto para consultar su función.";
    });
    return () => root.remove();
  }
  let disposed = false,
    raf = 0,
    dirty = true,
    moving = false,
    isIsolated = false,
    expanded = 0,
    actualExpand = 0;
  const defaultDetail = detail.textContent;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
  renderer.setClearColor(0x161b1c, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.17;
  host.append(renderer.domElement);
  renderer.domElement.tabIndex = 0;
  renderer.domElement.setAttribute("role", "img");
  renderer.domElement.setAttribute(
    "aria-label",
    "Motocicleta en tres dimensiones. Las flechas giran la vista. Los botones acercan o alejan el modelo.",
  );
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(32, 1, 0.05, 100),
    orbit = new OrbitControls(camera, renderer.domElement);
  orbit.enableDamping = false;
  orbit.enablePan = false;
  orbit.minDistance = 2;
  orbit.maxDistance = 16;
  orbit.maxPolarAngle = Math.PI * 0.86;
  orbit.rotateSpeed = 0.7;
  const { model, groups, paints } = createMotorcycle();
  scene.add(model);
  const env = studioReflection(renderer);
  scene.environment = env.texture;
  scene.add(new THREE.HemisphereLight(0xe6f2f3, 0x514d42, 1.15));
  const key = new THREE.DirectionalLight(0xfff0d5, 2.85);
  key.position.set(3, 6, 5);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xd0e3ec, 3);
  rim.position.set(-3, 4, -4);
  scene.add(rim);
  const grid = new THREE.GridHelper(15, 30, 0x66706a, 0x6c746f);
  grid.position.y = -0.019;
  grid.material.transparent = true;
  grid.material.opacity = 0.16;
  scene.add(grid);
  const shadowMap = shadowTexture(),
    shadowMat = new THREE.MeshBasicMaterial({
      map: shadowMap,
      transparent: true,
      depthWrite: false,
    });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 1.7), shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -0.01;
  scene.add(shadow);
  const anchorVec = new THREE.Vector3(),
    lookAt = new THREE.Vector3(0, 1.05, 0);
  const labels = new Map(
    assemblies.map((a, i) => {
      const l = document.createElement("span");
      l.className = "gm-marker";
      l.textContent = String(i + 1);
      l.title = a.name;
      markerLayer.append(l);
      return [a.id, l];
    }),
  );
  let width = 1,
    height = 1;
  function requestRender() {
    dirty = true;
    if (!raf && !disposed) raf = requestAnimationFrame(draw);
  }
  function fitDistance() {
    // Fit both the vertical model and its projected wheelbase on portrait displays.
    return (
      Math.max(5.28, 4.9 / Math.min(1, camera.aspect * 0.66)) *
      (1 + expanded * 0.66)
    );
  }
  function resetCamera() {
    const direction = new THREE.Vector3(0.53, 0.29, 1).normalize();
    orbit.target.copy(lookAt);
    camera.position.copy(lookAt).addScaledVector(direction, fitDistance());
    orbit.update();
    requestRender();
  }
  function frameIsolated() {
    const item = assemblies.find((a) => a.id === select.value);
    if (!item) return;
    const g = groups.get(item.id),
      old = g.position.clone();
    g.position.fromArray(item.move).multiplyScalar(expanded);
    g.updateMatrixWorld(true);
    const sphere = new THREE.Box3()
      .setFromObject(g)
      .getBoundingSphere(new THREE.Sphere());
    g.position.copy(old);
    const facing = camera.position.clone().sub(orbit.target).normalize();
    orbit.target.copy(sphere.center);
    const halfFov = THREE.MathUtils.degToRad(camera.fov) / 2;
    const distance =
      (sphere.radius * 1.14) / Math.sin(halfFov * Math.min(1, camera.aspect));
    camera.position
      .copy(orbit.target)
      .addScaledVector(facing, Math.max(2.1, distance));
    orbit.update();
    requestRender();
  }
  function applySelection() {
    const chosen = assemblies.find((a) => a.id === select.value);
    if (!chosen) isIsolated = false;
    for (const a of assemblies) {
      groups.get(a.id).visible = !isIsolated || chosen?.id === a.id;
      labels.get(a.id).classList.toggle("selected", a.id === chosen?.id);
    }
    isolate.disabled = !chosen;
    isolate.textContent = isIsolated ? "Ver todos" : "Aislar";
    isolate.setAttribute("aria-pressed", String(isIsolated));
    detail.textContent = chosen ? chosen.detail : defaultDetail;
    if (isIsolated) frameIsolated();
    else requestRender();
  }
  function draw() {
    raf = 0;
    if (disposed || !dirty) return;
    dirty = false;
    const d = expanded - actualExpand;
    if (Math.abs(d) > 0.002) {
      actualExpand += d * 0.21;
      moving = true;
    } else {
      actualExpand = expanded;
      moving = false;
    }
    for (const a of assemblies) {
      const g = groups.get(a.id);
      g.position.fromArray(a.move).multiplyScalar(actualExpand);
    }
    shadowMat.opacity = 1 - actualExpand * 0.75;
    orbit.update();
    camera.updateMatrixWorld();
    const visibleLabels = [];
    for (const a of assemblies) {
      const g = groups.get(a.id),
        label = labels.get(a.id);
      const show =
        g.visible &&
        ((actualExpand > 0.13 && !isIsolated) || select.value === a.id);
      label.hidden = !show;
      if (!show) continue;
      anchorVec.fromArray(a.anchor).add(g.position).project(camera);
      const px = (anchorVec.x * 0.5 + 0.5) * width;
      let py = (-anchorVec.y * 0.5 + 0.5) * height;
      label.hidden =
        px < 9 ||
        px > width - 9 ||
        py < 9 ||
        py > height - 9 ||
        anchorVec.z > 1;
      if (label.hidden) continue;
      while (
        visibleLabels.some(
          (p) => Math.abs(p[0] - px) < 19 && Math.abs(p[1] - py) < 19,
        ) &&
        py > 29
      )
        py -= 20;
      visibleLabels.push([px, py]);
      label.style.left = `${px}px`;
      label.style.top = `${py}px`;
    }
    renderer.render(scene, camera);
    if (moving) requestRender();
  }
  function size() {
    const w = stage.clientWidth,
      h = stage.clientHeight;
    if (!w || !h) return;
    const oldAspect = camera.aspect;
    width = w;
    height = h;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    if (Math.abs(oldAspect - camera.aspect) > 0.12) {
      if (isIsolated) frameIsolated();
      else resetCamera();
    } else requestRender();
  }
  function zoom(scale) {
    const offset = camera.position.clone().sub(orbit.target);
    offset.setLength(
      THREE.MathUtils.clamp(
        offset.length() * scale,
        orbit.minDistance,
        orbit.maxDistance,
      ),
    );
    camera.position.copy(orbit.target).add(offset);
    orbit.update();
    requestRender();
  }
  function separate() {
    const previous = expanded;
    expanded = Number(range.value) / 100;
    output.value = `${range.value} %`;
    const factor = (1 + expanded * 0.66) / (1 + previous * 0.66);
    if (!isIsolated) zoom(factor);
    lookAt.y = 1.05 + expanded * 0.46;
    if (isIsolated) frameIsolated();
    else orbit.target.y = lookAt.y;
    requestRender();
  }
  const controller = new AbortController(),
    listener = (element, event, fn) =>
      element.addEventListener(event, fn, { signal: controller.signal });
  listener(range, "input", separate);
  listener(select, "change", () => {
    const restore = isIsolated && !select.value;
    applySelection();
    if (restore) resetCamera();
  });
  listener(isolate, "click", () => {
    isIsolated = !isIsolated;
    applySelection();
    if (!isIsolated) resetCamera();
  });
  listener(query('[data-view="in"]'), "click", () => zoom(0.84));
  listener(query('[data-view="out"]'), "click", () => zoom(1.19));
  listener(query('[data-view="reset"]'), "click", () => {
    expanded = 0;
    actualExpand = 0;
    range.value = "0";
    output.value = "0 %";
    select.value = "";
    isIsolated = false;
    lookAt.y = 1.05;
    applySelection();
    resetCamera();
  });
  listener(renderer.domElement, "keydown", (e) => {
    const increments = {
      ArrowLeft: [-0.12, 0],
      ArrowRight: [0.12, 0],
      ArrowUp: [0, -0.1],
      ArrowDown: [0, 0.1],
    };
    if (e.key === "+" || e.key === "=") {
      e.preventDefault();
      zoom(0.84);
      return;
    }
    if (e.key === "-") {
      e.preventDefault();
      zoom(1.19);
      return;
    }
    if (!increments[e.key]) return;
    e.preventDefault();
    const s = new THREE.Spherical().setFromVector3(
      camera.position.clone().sub(orbit.target),
    );
    s.theta += increments[e.key][0];
    s.phi = THREE.MathUtils.clamp(
      s.phi + increments[e.key][1],
      0.05,
      orbit.maxPolarAngle,
    );
    camera.position.setFromSpherical(s).add(orbit.target);
    orbit.update();
    requestRender();
  });
  const ray = new THREE.Raycaster();
  let start = null,
    multiTouch = false;
  const pointers = new Set();
  listener(renderer.domElement, "pointerdown", (e) => {
    pointers.add(e.pointerId);
    if (pointers.size > 1) multiTouch = true;
    if (pointers.size === 1) {
      start = [e.clientX, e.clientY];
      multiTouch = false;
    }
  });
  listener(renderer.domElement, "pointercancel", (e) => {
    pointers.delete(e.pointerId);
    start = null;
  });
  listener(renderer.domElement, "pointerup", (e) => {
    pointers.delete(e.pointerId);
    if (
      multiTouch ||
      !start ||
      Math.hypot(start[0] - e.clientX, start[1] - e.clientY) > 5
    ) {
      if (!pointers.size) start = null;
      return;
    }
    start = null;
    const r = renderer.domElement.getBoundingClientRect();
    ray.setFromCamera(
      new THREE.Vector2(
        ((e.clientX - r.left) / r.width) * 2 - 1,
        (-(e.clientY - r.top) / r.height) * 2 + 1,
      ),
      camera,
    );
    const hit = ray.intersectObjects(
      [...groups.values()].filter((g) => g.visible),
      true,
    )[0];
    if (hit) {
      select.value = hit.object.parent.userData.assembly;
      applySelection();
    }
  });
  orbit.addEventListener("change", requestRender);
  const resize = new ResizeObserver(size);
  resize.observe(stage);
  size();
  resetCamera();
  applySelection();
  return () => {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(raf);
    controller.abort();
    resize.disconnect();
    orbit.removeEventListener("change", requestRender);
    orbit.dispose();
    model.traverse((o) => o.geometry?.dispose());
    Object.values(paints).forEach((m) => m.dispose());
    grid.geometry.dispose();
    grid.material.dispose();
    shadow.geometry.dispose();
    shadowMat.dispose();
    shadowMap.dispose();
    env.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    root.remove();
  };
}
