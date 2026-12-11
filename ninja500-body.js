import * as T from "./vendor/three.module.js";
import { buildNinja500Instruments } from "./ninja500-instruments.js";

// Right and left side elevations of the Metallic Matte Whitish Silver 2025 Ninja 500,
// Kawasaki studio photographs. Side-view stations use the axle separation as the
// scale; section widths follow the visible front-quarter silhouette.
const scale = 1.375 / 507;
const world = ([x, y, z = 0]) => [
  (x - 486.5) * scale,
  0.306 + (418 - y) * scale,
  z * scale,
];
const lerp = T.MathUtils.lerp;
const clamp = T.MathUtils.clamp;
const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const sidePt = (a, s) => [a[0], a[1], s * a[2]];
const curve = (a) =>
  new T.CatmullRomCurve3(
    a.map((p) => new T.Vector3(...p)),
    false,
    "centripetal",
  );
const spline = (a) => {
  const c = curve(a);
  return (t) => c.getPoint(t).toArray();
};
const p2 = (a) => a.map((v) => new T.Vector2(...v));

function tools(b) {
  function grid(key, sample, nu = 28, nv = 10, owner = key, reverse = false) {
    const vertices = [],
      uv = [],
      ids = [];
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const u = i / nu,
          v = j / nv;
        vertices.push(...world(sample(u, v)));
        uv.push(u, 1 - v);
        const n = j * (nu + 1) + i;
        if (i < nu && j < nv) {
          const a = n + 1,
            c = n + nu + 1,
            d = c + 1;
          if (reverse) ids.push(n, c, a, a, c, d);
          else ids.push(n, a, c, a, d, c);
        }
      }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.setIndex(ids);
    g.computeVertexNormals();
    return b.add(key, g, owner);
  }
  function shell(key, stations, exponent = 0.75, owner = key) {
    const up = spline(stations.map(([x, t, l, w]) => [x, t, w]));
    const low = spline(stations.map(([x, t, l]) => [x, l, 0]));
    function sample(u, v) {
      const [x, t, w] = up(u),
        l = low(u)[1],
        a = v * 2 * Math.PI,
        c = Math.cos(a),
        s = Math.sin(a);
      return [
        x,
        (l + t) * 0.5 - (l - t) * 0.5 * Math.sign(c) * Math.abs(c) ** exponent,
        w * (0.96 + 0.04 * c) * Math.sign(s) * Math.abs(s) ** exponent,
      ];
    }
    grid(key, sample, stations.length * 5, 40, owner, true);
    return sample;
  }
  function tube(key, path, r, owner = key) {
    const c = curve(path.map(world));
    return b.add(
      key,
      new T.TubeGeometry(
        c,
        Math.max(10, (path.length - 1) * 7),
        r * scale,
        10,
        false,
      ),
      owner,
    );
  }
  function rod(key, a, c, r, r2 = r, sides = 16, owner = key) {
    const from = new T.Vector3(...world(a)),
      to = new T.Vector3(...world(c));
    const vec = to.clone().sub(from);
    const part = b.add(
      key,
      new T.CylinderGeometry(r2 * scale, r * scale, vec.length(), sides),
      owner,
    );
    part.position.copy(from).lerp(to, 0.5);
    part.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), vec.normalize());
    return part;
  }
  function orb(key, p, r, rot = [0, 0, 0], owner = key) {
    const small = Math.max(...r) < 5;
    const part = b.add(
      key,
      new T.SphereGeometry(1, small ? 16 : 26, small ? 10 : 15),
      owner,
    );
    part.position.set(...world(p));
    part.scale.set(...r.map((v) => v * scale));
    part.rotation.set(...rot);
    return part;
  }
  // Tesselated trimmed panel with a return lip. The width field models the fold
  // of the stamped plastic; derivatives keep highlights continuous at triangle joins.
  function panel(
    key,
    s,
    outline,
    width,
    { holes = [], depth = 2, owner = key, edge = key } = {},
  ) {
    const outer = p2(outline),
      cuts = holes.map(p2),
      triangles = T.ShapeUtils.triangulateShape(outer, cuts),
      pt = [...outer, ...cuts.flat()];
    const pos = [],
      norm = [],
      uv = [],
      ix = [],
      widthAt = typeof width === "number" ? () => width : width;
    const vertex = (x, y) => {
      const z = widthAt(x, y),
        dx = (widthAt(x + 0.1, y) - widthAt(x - 0.1, y)) * 5,
        dy = (widthAt(x, y + 0.1) - widthAt(x, y - 0.1)) * 5;
      const n = new T.Vector3(-dx, dy, s).normalize();
      pos.push(...world([x, y, s * z]));
      norm.push(...n.toArray());
      uv.push(x / 200, y / 200);
      return pos.length / 3 - 1;
    };
    for (const face of triangles) {
      const [a, d, e] = face.map((id) => pt[id]);
      const size = Math.max(a.distanceTo(d), e.distanceTo(d), a.distanceTo(e)),
        steps = Math.max(2, Math.ceil(size / 9));
      const rows = [];
      for (let u = 0; u <= steps; u++) {
        const row = [];
        for (let v = 0; v <= steps - u; v++) {
          const j = u / steps,
            k = v / steps,
            h = 1 - j - k;
          row.push(
            vertex(h * a.x + j * d.x + k * e.x, h * a.y + j * d.y + k * e.y),
          );
        }
        rows.push(row);
      }
      for (let u = 0; u < steps; u++)
        for (let v = 0; v < steps - u; v++) {
          const winding = (q, r, t) =>
            s > 0 ? ix.push(q, t, r) : ix.push(q, r, t);
          winding(rows[u][v], rows[u + 1][v], rows[u][v + 1]);
          if (v < steps - u - 1)
            winding(rows[u + 1][v], rows[u + 1][v + 1], rows[u][v + 1]);
        }
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new T.Float32BufferAttribute(norm, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.setIndex(ix);
    b.add(key, g, owner);
    if (depth > 0)
      for (const ring of [outline, ...holes])
        for (let j = 0; j < ring.length; j++) {
          const a = ring[j],
            e = ring[(j + 1) % ring.length];
          grid(
            edge,
            (u, v) => {
              const [x, y] = mix(a, e, u);
              return [x, y, s * (widthAt(x, y) - v * depth)];
            },
            Math.max(2, Math.ceil(Math.hypot(e[0] - a[0], e[1] - a[1]) / 8)),
            1,
            owner,
          );
        }
  }
  function ribbon(key, s, rows, owner = key, nu = 30) {
    const paths = rows.map(spline);
    return grid(
      key,
      (u, v) => {
        const at = v * (paths.length - 1),
          i = Math.min(paths.length - 2, Math.floor(at));
        return sidePt(mix(paths[i](u), paths[i + 1](u), at - i), s);
      },
      nu,
      (rows.length - 1) * 4,
      owner,
    );
  }
  return { grid, shell, tube, rod, orb, panel, ribbon };
}

function addMaterials(b) {
  const values = [
    ["n5-black", 0x191c20, 0.23, 0.49],
    ["n5-under", 0x121517, 0.14, 0.58],
    ["n5-graphite", 0x41474a, 0.53, 0.36],
    ["n5-line", 0x313843, 0.42, 0.37],
    ["n5-satin", 0x9ca2a5, 0.53, 0.34],
    ["n5-bright", 0xc7ccce, 0.8, 0.23],
    ["n5-fastener", 0x777e7f, 0.75, 0.29],
    ["n5-metal", 0x43494a, 0.79, 0.37],
    ["n5-rubber", 0x222426, 0.05, 0.76],
    ["n5-mirror", 0xbac7cc, 0.94, 0.14],
    ["n5-red", 0x971d24, 0.33, 0.22],
    ["n5-clear", 0xa7bac7, 0.13, 0.09],
    ["n5-bezel", 0x15181c, 0.36, 0.26],
    ["n5-reflector", 0xc2ccd2, 0.86, 0.13],
    ["n5-fluted-lens", 0xc3ccce, 0.25, 0.28],
    ["n5-lamp", 0xe3eff2, 0.15, 0.16],
    ["n5-clock", 0x667773, 0.19, 0.31],
    ["n5-orange", 0xd67724, 0.21, 0.29],
    ["n5-mark", 0x6a6f73, 0.49, 0.34],
  ];
  for (const [key, color, metal, rough] of values)
    b.material(key, color, metal, rough);
  Object.assign(b.mats["n5-clear"], {
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
  });
  b.mats["n5-lamp"].emissive.setHex(0xbfced6);
  b.mats["n5-lamp"].emissiveIntensity = 0.33;
  const optic = b.material("n5-optic-map", 0xf5f7f8, 0.08, 0.41);
  if (typeof document !== "undefined") {
    const texture = new T.TextureLoader().load(
      new URL("./assets/studio/ninja500-reflector.webp", import.meta.url).href,
      () => {
        texture.colorSpace = T.SRGBColorSpace;
        texture.anisotropy = 8;
        optic.needsUpdate = true;
        window.dispatchEvent(new Event("gumo:studio-texture-ready"));
      },
    );
    texture.colorSpace = T.SRGBColorSpace;
    optic.map = texture;
    optic.emissiveMap = texture;
    optic.emissive.setHex(0xf1f6ff);
    optic.emissiveIntensity = 0.53;
  }
  b.mats["n5-red"].emissive.setHex(0x4e080b);
  b.mats["n5-red"].emissiveIntensity = 0.35;
}

function seatsTankAndTail(t) {
  const tankStations = [
    [413.5, 239.4, 240, 1],
    [417, 232, 246, 22],
    [426, 214, 254, 41],
    [440, 199, 260, 54],
    [461, 185, 258, 66],
    [485, 171, 255, 73],
    [503, 163.4, 251, 75],
    [527, 164.7, 243, 74],
    [552, 172, 229, 68],
    [580, 184, 220, 57],
    [600, 195, 215, 35],
    [615, 207, 213, 16],
    [617, 211, 212, 1],
  ];
  const tankHigh = spline(tankStations.map(([x, hi, lo, w]) => [x, hi, w]));
  const tankLow = spline(tankStations.map(([x, hi, lo, w]) => [x, lo, 0]));
  const sections = [
    [0, 0],
    [0.014, 0.35],
    [0.074, 0.64],
    [0.194, 0.86],
    [0.303, 0.97],
    [0.55, 1],
    [0.79, 0.88],
    [0.95, 0.54],
    [1, 0],
  ];
  // Keep the pressed crown and shoulders continuous across their measured stations.
  const crossSection = spline(
    sections.map(([height, width]) => [height, width, 0]),
  );
  for (const side of [-1, 1]) {
    function tankPoint(u, v, lift = 0) {
      const [x, high, width] = tankHigh(u);
      const [heightFraction, widthFraction] = crossSection(v);
      // The tank stamping has a diagonal shoulder that turns downward where
      // the rider's knee meets the tank. Preserve its crest and the flatter
      // band below it, as in Kawasaki's front-quarter photograph.
      const active = Math.sin(Math.PI * clamp((x - 423) / 172, 0, 1));
      const crease = .17 + .29 * clamp((x - 498) / 63, 0, 1);
      const distance = heightFraction - crease;
      const shoulder = active * (5.6 * Math.max(0, 1 - Math.abs(distance) / .20)
        - 3.6 * Math.exp(-((distance - .15) ** 2) / .011));
      return [
        x,
        lerp(high, tankLow(u)[1], heightFraction),
        side * ((width + shoulder) * widthFraction + lift),
      ];
    }
    t.grid("tank", tankPoint, 62, 40, "tank", side > 0);
    t.grid(
      "n5-tank-mark",
      (u, v) =>
        tankPoint(
          lerp(0.565, 0.747, side > 0 ? u : 1 - u),
          (4.02 + 0.54 * v) / (sections.length - 1),
          0.55,
        ),
      22,
      7,
      "tank",
      true,
    );
  }
  t.shell(
    "tail",
    [
      [170, 171, 174, 2],
      [183, 170, 183, 13],
      [199, 171, 192, 23],
      [219, 175, 210, 32],
      [241, 180, 222, 37],
      [266, 186, 234, 39],
      [288, 194, 249, 42],
      [310, 219, 263, 44],
      [332, 239, 282, 47],
      [351, 248, 293, 48],
      [376, 253, 288, 49],
      [398, 251, 279, 43],
      [419, 248, 274, 37],
      [443, 256, 267, 17],
      [455, 262, 263, 1],
    ],
    0.7,
  );
  t.shell(
    "n5-under",
    [
      [175, 171, 177, 3],
      [193, 180, 193, 15],
      [216, 186, 213, 25],
      [237, 197, 227, 30],
      [262, 213, 238, 33],
      [294, 236, 258, 35],
      [327, 263, 283, 37],
      [351, 280, 293, 32],
      [371, 283, 290, 10],
    ],
    0.68,
  );
  t.shell(
    "seat",
    [
      [181, 164, 166, 1],
      [189, 163, 170, 13],
      [205, 164, 176, 28],
      [229, 166, 181, 35],
      [251, 169, 184, 37],
      [272, 174, 189, 36],
      [284, 180, 196, 33],
      [294, 186, 211, 26],
      [305, 207, 220, 16],
      [310, 218, 223, 1],
    ],
    0.66,
  );
  t.shell(
    "seat",
    [
      [291, 197, 203, 8],
      [304, 214, 227, 30],
      [319, 226, 244, 41],
      [339, 234, 254, 46],
      [362, 239.8, 267, 49],
      [388, 241.4, 271, 49],
      [406, 241.1, 271, 46],
      [418, 237, 271, 41],
      [430, 246, 269, 34],
      [443, 259, 265, 8],
      [445, 262, 264, 1],
    ],
    0.63,
  );
  t.shell(
    "n5-red",
    [
      [168.5, 171, 174, 1],
      [177, 172, 180, 13],
      [191, 178, 189, 21],
      [205, 184, 195, 24],
      [217, 191, 196, 15],
      [219, 193, 195, 1],
    ],
    0.68,
  );
  for (const s of [-1, 1]) {
    // Pillion ledges, seam in the cowl and textured knee inserts.
    t.panel(
      "n5-under",
      s,
      [
        [194, 180],
        [219, 184],
        [256, 193],
        [277, 200],
        [289, 209],
        [299, 228],
        [279, 210],
        [240, 197],
        [213, 191],
      ],
      (x) => 23 + clamp((x - 194) * 0.19, 0, 20),
      { depth: 0.8, owner: "tail" },
    );
    t.tube(
      "n5-rubber",
      [
        [187, 165, 9],
        [213, 170, 27],
        [244, 175, 34],
        [269, 181, 35],
        [283, 188, 32],
      ].map((a) => sidePt(a, s)),
      0.56,
      "seat",
    );
    t.tube(
      "n5-rubber",
      [
        [315, 229, 20],
        [343, 243, 37],
        [377, 250, 43],
        [406, 248, 42],
        [420, 247, 38],
      ].map((a) => sidePt(a, s)),
      0.57,
      "seat",
    );
  }
  t.rod("n5-bright", [517, 165.7, 0], [517, 162.9, 0], 11.4, 11.1, 40, "tank");
  t.rod("n5-graphite", [517, 163, 0], [517, 162.55, 0], 9.2, 9.2, 34, "tank");
  t.rod("n5-bright", [517, 162.6, 0], [517, 162.25, 0], 6.6, 6.5, 28, "tank");
  for (let j = 0; j < 6; j++) {
    const a = (j * Math.PI) / 3;
    t.rod(
      "n5-line",
      [517 + 9.9 * Math.cos(a), 162.9, 9.9 * Math.sin(a)],
      [517 + 9.9 * Math.cos(a), 162.6, 9.9 * Math.sin(a)],
      0.62,
      0.62,
      6,
      "tank",
    );
  }
}

const upperWidth = (x, y) =>
  68 +
  9 * Math.exp(-((x - 633) ** 2) / 5700) -
  0.00083 * (x - 634) ** 2 -
  0.0012 * (y - 255) ** 2 +
  0.105 * (280 - y) -
  0.34 * Math.max(0, y - 335) +
  11 * Math.sin(Math.PI * clamp((y - 210 - 0.027 * (x - 630)) / 126, 0, 1));
const midWidth = (x, y) => {
  const aft =
    40 +
    19 * Math.exp(-((x - 536) ** 2) / 7400) +
    0.14 * (y - 289) -
    0.0006 * (x - 508) ** 2 +
    5 * Math.sin(clamp((y - 272) / 78, 0, 1) * Math.PI);
  const transition = clamp((x - 495) / 32, 0, 1);
  return lerp(
    aft,
    Math.min(aft, upperWidth(x, y) - 7),
    transition * transition * (3 - 2 * transition),
  );
};
const bellyWidth = (x, y) =>
  43 +
  14 * Math.exp(-((x - 586) ** 2) / 6000) -
  0.0006 * (x - 513) ** 2 -
  0.12 * (y - 415) -
  0.0027 * (y - 420) ** 2;
const frameWidth = (x, y) =>
  Math.max(30, 46 + 0.075 * (x - 470) - 0.09 * (y - 242));
const shifted = (fn, off) => (x, y) => fn(x, y) + off;
function sPt(p, width, s, lift = 0) {
  return [p[0], p[1], s * (width(...p) + lift)];
}

function makeLettering(b, key, type) {
  if (typeof document === "undefined")
    return b.material(key, 0x5a6063, 0.26, 0.46);
  const can = document.createElement("canvas");
  can.width = 768;
  can.height = 218;
  const ctx = can.getContext("2d");
  ctx.fillStyle = type === "tank" ? "#73777b" : "#555b5f";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (type === "side") {
    ctx.save();
    ctx.translate(364, 98);
    ctx.transform(1, -0.055, -0.25, 1, 0, 0);
    ctx.font =
      "italic bold 151px 'Brush Script MT', 'Snell Roundhand', Georgia, serif";
    ctx.fillText("Ninja", 0, 0, 660);
    ctx.restore();
    ctx.save();
    ctx.translate(458, 157);
    ctx.rotate(-0.055);
    ctx.font = "italic bold 42px Arial";
    ctx.fillText("500", 0, 0);
    ctx.restore();
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(111 + 23 * i, 143 + 9 * i);
      ctx.lineTo(380 + 14 * i, 158 + 9 * i);
      ctx.lineTo(432 + 14 * i, 160 + 9 * i);
      ctx.lineTo(192 + 12 * i, 146 + 9 * i);
      ctx.fill();
    }
  } else {
    ctx.font = "bold 126px Arial";
    ctx.fillText("Kawasaki", 384, 110, 735);
  }
  const m = new T.CanvasTexture(can);
  m.colorSpace = T.SRGBColorSpace;
  m.anisotropy = 8;
  return b.material(key, 0xffffff, 0.14, 0.48, {
    map: m,
    transparent: true,
    alphaTest: 0.18,
    depthWrite: false,
    side: T.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -1,
  });
}

// The side panels fold back towards the radiator. These front-facing cheeks
// carry the recessed turn signals and leave the central cooling inlet open.
function frontCheek(t, side) {
  const shoulder = spline(
    [
      [749, 249],
      [710, 264],
      [673, 278],
      [657, 292],
      [652, 310],
      [646, 330],
      [640, 352],
      [633, 373],
    ].map(([x, y]) => [x, y, upperWidth(x, y) - 1]),
  );
  const corner = spline([
    [772, 251, 67],
    [750, 264, 69],
    [728, 278, 70],
    [710, 292, 71],
    [687, 310, 68],
    [673, 330, 65],
    [652, 352, 59],
    [638, 373, 47],
  ]);
  const inner = spline([
    [769, 251, 45],
    [746, 264, 43],
    [721, 278, 44],
    [699, 292, 45],
    [680, 310, 45],
    [662, 330, 44],
    [645, 352, 40],
    [632, 373, 35],
  ]);
  function surface(u, v, offset = 0) {
    const p =
      u < 0.6
        ? mix(inner(v), corner(v), u / 0.6)
        : mix(corner(v), shoulder(v), (u - 0.6) / 0.4);
    p[0] += offset;
    p[2] = (p[2] + offset * 0.28) * side;
    return p;
  }
  t.grid("n5-black", (u, v) => surface(0.6 * u, v), 7, 42, "nose", side < 0);
  t.grid(
    "n5-graphite",
    (u, v) => surface(0.6 + 0.4 * u, v),
    6,
    42,
    "nose",
    side < 0,
  );
  // The fluted clear lens wraps around the corner of the lower cowl.
  function lens(u, v, margin = 0, offset = 0) {
    const a = lerp(0.02 + margin, 0.98 - margin, u),
      h = lerp(0.02 + margin * 0.6, 0.98 - margin * 0.6, v);
    const lower = 0.615 - 0.133 * a,
      upper = 0.409 - 0.04 * a;
    const width = lerp(0.11, 0.69, a) + 0.049 * h;
    return surface(width, lerp(upper, lower, h), offset);
  }
  t.grid("n5-bezel", (u, v) => lens(u, v, 0, 1.3), 12, 8, "nose", side < 0);
  t.grid(
    "n5-reflector",
    (u, v) => lens(u, v, 0.066, 1.91),
    16,
    10,
    "nose",
    side < 0,
  );
  for (let i = 1; i < 9; i++) {
    const u = i / 9;
    t.grid(
      "n5-satin",
      (a, v) => lens(u + a * 0.013, 0.05 + 0.9 * v, 0.071, 2.27),
      1,
      7,
      "nose",
      side < 0,
    );
  }
  const bulb = lens(0.38, 0.53, 0.06, 2.5);
  t.orb("n5-orange", bulb, [0.9, 2.2, 2.6], [0, 0, 0], "nose");
  t.grid("n5-clear", (u, v) => lens(u, v, 0.053, 2.7), 12, 8, "nose", side < 0);
}

function bodyPanels(b, t) {
  for (const s of [-1, 1]) {
    const side = s > 0 ? "right-panel" : "left-panel";
    const knee = [
      [409, 273],
      [442, 261],
      [497, 253],
      [524, 245],
      [541, 225],
      [573, 215],
      [617, 207],
      [653, 196],
      [675, 196],
      [697, 216],
      [670, 225],
      [606, 244],
      [568, 266],
      [525, 303],
      [491, 295],
      [453, 287],
    ];
    t.panel("n5-black", s, knee, frameWidth, { depth: 8, owner: side });
    t.panel(
      "n5-graphite",
      s,
      [
        [528, 245],
        [545, 227],
        [574, 219],
        [599, 216],
        [610, 218],
        [572, 228],
        [551, 244],
      ],
      shifted(frameWidth, 0.9),
      { depth: 1, owner: side },
    );
    // Silver middle cowl connects the pillion and the engine bay. The deep
    // cutout below the side blade is open to the mechanical structure.
    const bridge = [
      [335, 279],
      [351, 278],
      [378, 276],
      [411, 275],
      [450, 283],
      [494, 289],
      [524, 297],
      [544, 309],
      [572, 324],
      [603, 339],
      [629, 353],
      [605, 372],
      [584, 386],
      [542, 370],
      [525, 353],
      [503, 337],
      [478, 334],
      [452, 339],
      [439, 337],
      [406, 310],
      [372, 292],
      [350, 291],
    ];
    const window = [
      [539, 329],
      [555, 333],
      [599, 352],
      [607, 356],
      [585, 373],
      [566, 367],
      [554, 361],
      [544, 347],
    ];
    t.panel("tail", s, bridge, midWidth, {
      holes: [window],
      depth: 4,
      edge: "n5-graphite",
    });
    t.panel(
      "n5-satin",
      s,
      [
        [349, 282],
        [378, 277],
        [423, 279],
        [465, 285],
        [495, 290],
        [521, 297],
        [510, 308],
        [490, 308],
        [448, 296],
        [397, 285],
      ],
      shifted(midWidth, 1.8),
      { depth: 0.4, owner: "tail" },
    );
    const outer = [
      [529, 303],
      [553, 284],
      [577, 266],
      [588, 260],
      [569, 259],
      [543, 253],
      [544, 247],
      [567, 232],
      [584, 225],
      [611, 217],
      [650, 212],
      [679, 213],
      [713, 219],
      [735, 227],
      [747, 239],
      [749, 247],
      [715, 259],
      [680, 272],
      [666, 278],
      [657, 288],
      [650, 317],
      [640, 349],
      [633, 374],
      [629, 380],
      [631, 359],
      [610, 348],
      [566, 324],
      [540, 311],
    ];
    t.panel(side, s, outer, upperWidth, { depth: 5, edge: "n5-graphite" });
    const blade = [
      [547, 249],
      [573, 232],
      [603, 222],
      [649, 214],
      [679, 215],
      [713, 221],
      [732, 227],
      [738, 231],
      [700, 226],
      [669, 225],
      [636, 227],
      [605, 231],
      [582, 241],
      [567, 253],
    ];
    t.panel("n5-satin", s, blade, shifted(upperWidth, 1.3), {
      depth: 1,
      owner: side,
    });
    const vent = [
      [575, 252],
      [591, 238],
      [610, 230],
      [637, 228],
      [664, 232],
      [695, 242],
      [691, 247],
      [634, 242],
      [606, 246],
      [641, 253],
      [655, 259],
      [650, 264],
      [594, 260],
    ];
    t.panel("n5-graphite", s, vent, shifted(upperWidth, 1.1), {
      depth: 0.8,
      owner: side,
    });
    t.panel(
      "n5-black",
      s,
      [
        [589, 248],
        [609, 239],
        [637, 236],
        [673, 240],
        [694, 245],
        [642, 242],
        [620, 243],
        [605, 248],
        [624, 251],
        [649, 256],
        [651, 260],
        [616, 254],
        [592, 253],
      ],
      shifted(upperWidth, 2.1),
      { depth: 0.9, owner: side },
    );
    t.panel(
      "n5-satin",
      s,
      [
        [588, 247],
        [611, 234],
        [633, 231],
        [653, 234],
        [618, 236],
        [601, 244],
        [593, 249],
      ],
      shifted(upperWidth, 2.8),
      { depth: 0.7, owner: side },
    );
    t.grid(
      "n5-script",
      (u, v) => {
        const x = lerp(580, 659, s > 0 ? u : 1 - u),
          y = lerp(265, 292, v) + 0.105 * (x - 580);
        return [x, y, s * (upperWidth(x, y) + 1.3)];
      },
      16,
      7,
      side,
    );
    // The undertail is a separate silver panel from the cowl below the radiator.
    const lower = [
      [399, 440],
      [420, 437],
      [445, 439],
      [470, 438],
      [482, 433],
      [507, 411],
      [526, 390],
      [540, 377],
      [554, 381],
      [584, 387],
      [616, 362],
      [630, 354],
      [623, 377],
      [617, 400],
      [618, 423],
      [622, 441],
      [624, 455],
      [624, 464],
      [575, 463],
      [555, 461],
      [503, 462],
      [464, 459],
      [427, 454],
      [405, 449],
    ];
    const slit = [
      [527, 414],
      [536, 402],
      [544, 397],
      [551, 403],
      [564, 424],
      [547, 420],
      [535, 417],
    ];
    t.panel("belly", s, lower, bellyWidth, {
      holes: [slit],
      depth: 5,
      edge: "n5-under",
    });
    t.panel(
      "n5-satin",
      s,
      [
        [427, 447],
        [468, 451],
        [525, 451],
        [575, 452],
        [620, 448],
        [623, 455],
        [566, 459],
        [501, 459],
        [450, 455],
      ],
      shifted(bellyWidth, 0.7),
      { depth: 0.5, owner: "belly" },
    );
    t.tube(
      "n5-graphite",
      [
        [535, 377],
        [553, 386],
        [569, 412],
        [579, 427],
        [598, 435],
        [619, 441],
      ].map((p) => sPt(p, bellyWidth, s, 0.6)),
      0.6,
      "belly",
    );

    frontCheek(t, s);
    const infill = [
      [666, 270],
      [703, 256],
      [744, 244],
      [782, 250],
      [755, 272],
      [727, 285],
      [702, 301],
      [687, 315],
      [667, 337],
      [648, 367],
      [634, 379],
      [643, 337],
      [651, 297],
      [656, 282],
    ];
    const chinWidth = (x, y) =>
      clamp(upperWidth(x, y) - 1.5, 48, 70) - 0.04 * (y - 268);
    t.panel("n5-black", s, infill, chinWidth, { depth: 5, owner: "nose" });
    t.panel(
      "n5-graphite",
      s,
      [
        [654, 312],
        [662, 292],
        [678, 281],
        [711, 268],
        [745, 256],
        [766, 252],
        [753, 267],
        [723, 282],
        [698, 295],
        [678, 315],
        [659, 343],
      ],
      shifted(chinWidth, 0.63),
      { depth: 0.7, owner: "nose" },
    );
    // The indicator occupies the crease between the cheek return and its
    // side panel. Its widest edge needs to stand proud of both surfaces.
    const lensWidth = (x,y) => Math.max(chinWidth(x,y), 73.5 - .11*(y-294));
    t.panel(
      "n5-bezel",
      s,
      [
        [659, 326],
        [664, 299],
        [679, 292],
        [702, 293],
        [688, 305],
        [680, 312],
      ],
      shifted(lensWidth, 1.65),
      { depth: 1, owner: "nose" },
    );
    t.panel(
      "n5-fluted-lens",
      s,
      [
        [662, 321],
        [668, 301],
        [680, 296],
        [695, 295],
        [686, 303],
        [678, 308],
      ],
      shifted(lensWidth, 2.3),
      { depth: 0.4, owner: "nose" },
    );
    for (let j = 0; j < 4; j++) {
      const x = 668 + j * 4.5,
        y = 313 - j * 3.5;
      t.tube(
        "n5-bright",
        [
          [x, y],
          [x + 1, y - 5],
          [x + 3, y - 8],
        ].map((p) => sPt(p, lensWidth, s, 2.9)),
        0.55,
        "nose",
      );
    }
    t.orb(
      "n5-orange",
      sPt([678, 304], lensWidth, s, 3),
      [3.3, 2.2, 1.1],
      [0, 0, 0.25],
      "nose",
    );
    for (const [x, y] of [
      [611, 452],
      [581, 438],
      [510, 443],
      [532, 305],
    ]) {
      const fn = y > 400 ? bellyWidth : upperWidth;
      const where = sPt([x, y], fn, s, 1.1),
        end = [x, y, where[2] + s * 1.2];
      t.rod("n5-fastener", where, end, 1.9, 1.65, 10, y > 400 ? "belly" : side);
      t.rod(
        "n5-line",
        end,
        [x, y, end[2] + s * 0.35],
        0.72,
        0.72,
        6,
        y > 400 ? "belly" : side,
      );
    }
  }
  for (const s of [-1, 1]) {
    t.ribbon(
      "n5-under",
      s,
      [
        [
          [623, 379, 47],
          [617, 402, 49],
          [620, 429, 49],
          [624, 454, 43],
        ],
        [
          [615, 383, 39],
          [609, 405, 40],
          [609, 430, 35],
          [614, 459, 25],
        ],
      ],
      "belly",
    );
  }
  t.shell(
    "belly",
    [
      [402, 443, 446, 1],
      [415, 445, 450, 26],
      [444, 449, 456, 37],
      [465, 452, 459, 41],
      [507, 452, 462, 43],
      [555, 451, 463, 40],
      [592, 450, 464, 36],
      [620, 445, 462, 26],
      [625, 446, 458, 4],
    ],
    0.52,
  );
}

function headAndWindscreen(t) {
  // Across the front, the silver upper brow meets two separate dark LED recesses.
  // The centre of the V leads the outer corners in X. The lower nose projects
  // forward again below the eyes.
  const browOuter = [
    [676, 186, 48],
    [690, 188, 63],
    [716, 199, 73],
    [738, 212, 74],
    [749, 226, 66],
  ];
  const browCrease = [
    [684, 178, 48],
    [698, 182, 60],
    [724, 195, 62],
    [755, 215, 58],
    [777, 231, 43],
  ];
  const browMid = [
    [700, 181, 22],
    [723, 189, 28],
    [751, 205, 27],
    [779, 223, 25],
    [795, 241, 14],
  ];
  const browCenter = [
    [706, 184, 0],
    [730, 192, 0],
    [758, 207, 0],
    [783, 226, 0],
    [800, 245, 0],
  ];
  const lowerTop = [
    [790, 251, 4],
    [784, 255, 21],
    [770, 257, 47],
    [750, 256, 66],
  ];
  const lowerBottom = [
    [795, 278, 8],
    [793, 277, 18],
    [780, 268, 36],
    [754, 263, 60],
  ];
  for (const s of [-1, 1]) {
    t.ribbon("nose", s, [browOuter, browCrease, browMid, browCenter], "nose");
    t.ribbon(
      "n5-satin",
      s,
      [
        [
          [682, 179, 50],
          [705, 188, 61],
          [735, 202, 63],
          [755, 216, 55],
          [779, 231, 39],
        ],
        [
          [686, 182, 51],
          [710, 190, 60],
          [738, 205, 61],
          [758, 218, 52],
          [781, 233, 36],
        ],
      ],
      "nose",
    );
    t.ribbon(
      "n5-bezel",
      s,
      [
        [
          [800, 244, 0],
          [794, 239, 20],
          [777, 231, 45],
          [751, 225, 65],
          [741, 224, 68],
        ],
        [
          [794, 251, 0],
          [788, 255, 20],
          [768, 261, 48],
          [749, 261, 66],
          [741, 254, 67],
        ],
      ],
      "nose",
    );
    t.ribbon("nose", s, [lowerTop, lowerBottom], "nose");
    t.ribbon(
      "n5-black",
      s,
      [
        lowerBottom,
        [
          [784, 274, 4],
          [777, 274, 14],
          [770, 269, 31],
          [751, 264, 58],
        ],
      ],
      "nose",
    );
    const lensTop = [
      [795, 244, 7],
      [787, 239, 22],
      [776, 234, 41],
      [764, 231, 54],
      [750, 230, 64],
    ];
    const lensBot = [
      [791, 248, 7],
      [786, 251, 23],
      [773, 254, 42],
      [757, 255, 57],
      [749, 249, 64],
    ];
    const top = spline(lensTop),
      bot = spline(lensBot);
    function lens(u, v, extra = 0) {
      const pos = mix(top(u), bot(u), v);
      pos[0] += extra + 1.4 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI);
      pos[2] += extra * 0.2;
      return sidePt(pos, s);
    }
    t.grid("n5-graphite", (u, v) => lens(u, v), 24, 8, "nose");
    t.grid("n5-optic-map", (u, v) => lens(u, v, 3.5), 38, 14, "nose");
    t.tube(
      "n5-fastener",
      [0, 0.22, 0.47, 0.72, 1].map((u) => lens(u, 0.97, 3.3)),
      0.42,
      "nose",
    );
    t.grid("n5-clear", (u, v) => lens(u, v, 3.8), 30, 10, "nose");
    // Outside of the upper cowl folds back behind the lamp and caps its fasteners.
    t.ribbon(
      "nose",
      s,
      [
        [
          [674, 181, 49],
          [687, 197, 67],
          [714, 207, 77],
          [741, 221, 70],
          [747, 229, 66],
        ],
        [
          [679, 197, 52],
          [694, 212, 65],
          [717, 220, 74],
          [739, 227, 70],
          [748, 232, 65],
        ],
      ],
      "nose",
    );
    t.ribbon(
      "n5-black",
      s,
      [
        [
          [659, 201, 45],
          [674, 197, 54],
          [698, 210, 67],
          [723, 218, 74],
          [741, 225, 69],
        ],
        [
          [645, 209, 47],
          [679, 207, 58],
          [699, 217, 70],
          [726, 223, 75],
          [744, 229, 69],
        ],
      ],
      "nose",
    );
    // Transparent flyscreen with the return-fold fastened to the brow.
    const base = [
        [767, 211, 0],
        [759, 207, 22],
        [749, 203, 38],
        [735, 196, 50],
        [719, 187, 54],
      ],
      upper = [
        [673, 119, 0],
        [672, 120.8, 18],
        [670.5, 125, 30],
        [669, 132.4, 39],
        [678, 140, 41],
      ];
    const rb = spline(base),
      rt = spline(upper);
    t.grid(
      "n5-clear",
      (u, v) => {
        const p = mix(rb(u), rt(u), v);
        p[0] += 2.15 * Math.sin(Math.PI * v);
        p[2] += 3 * Math.sin(Math.PI * v);
        return sidePt(p, s);
      },
      24,
      20,
      "nose",
    );
    t.tube(
      "n5-satin",
      upper.map((p) => sidePt(p, s)),
      0.59,
      "nose",
    );
    t.tube(
      "n5-black",
      [
        [721, 188, 54],
        [713, 180, 52],
        [704, 169, 50],
        [690, 153, 45],
        [678, 140, 41],
      ].map((p) => sidePt(p, s)),
      0.65,
      "nose",
    );
    for (const [x, y, z] of [
      [721, 185, 52],
      [738, 198, 42],
      [703, 170, 48],
    ]) {
      t.orb(
        "n5-fastener",
        sidePt([x, y, z], s),
        [1.75, 1.55, 1.25],
        [0, 0, 0],
        "nose",
      );
      t.orb(
        "n5-under",
        sidePt([x, y - 0.28, z + 1], s),
        [0.68, 0.58, 0.54],
        [0, 0, 0],
        "nose",
      );
    }
  }
  // The lamps share a black back cover and the small central intake is
  // recessed between the two silver lower lips. Close each duct against the radiator.
  t.shell(
    "n5-bezel",
    [
      [708, 213, 248, 24],
      [726, 215, 251, 57],
      [748, 220, 257, 65],
      [767, 228, 263, 54],
      [781, 238, 265, 31],
      [788, 244, 265, 11],
      [789, 250, 266, 2],
    ],
    0.64,
    "nose",
  );
  for (const s of [-1, 1]) {
    t.ribbon(
      "n5-black",
      s,
      [
        [
          [749, 256, 67],
          [732, 276, 62],
          [701, 298, 55],
          [679, 325, 45],
          [647, 367, 35],
        ],
        [
          [743, 259, 60],
          [720, 274, 51],
          [689, 296, 48],
          [662, 319, 40],
          [638, 352, 36],
        ],
        [
          [734, 261, 40],
          [709, 276, 39],
          [677, 296, 37],
          [651, 321, 32],
          [630, 345, 28],
        ],
      ],
      "nose",
    );
    t.ribbon(
      "n5-bezel",
      s,
      [
        [
          [789, 251, 15],
          [773, 256, 43],
          [750, 256, 67],
          [720, 244, 70],
        ],
        [
          [781, 262, 15],
          [761, 269, 44],
          [738, 265, 63],
          [714, 249, 62],
        ],
        [
          [774, 271, 16],
          [751, 274, 39],
          [729, 270, 56],
          [713, 254, 51],
        ],
      ],
      "nose",
    );
    t.ribbon(
      "n5-graphite",
      s,
      [
        [
          [791, 251, 4],
          [792, 258, 7],
          [794, 271, 6],
          [796, 278, 5],
        ],
        [
          [785, 253, 2],
          [787, 260, 2.5],
          [788, 269, 2.5],
          [790, 276, 1.5],
        ],
      ],
      "nose",
    );
  }
  t.shell(
    "n5-under",
    [
      [618, 192, 200, 5],
      [640, 183, 203, 27],
      [663, 174, 205, 45],
      [687, 168, 201, 45],
      [708, 179, 202, 41],
      [738, 195, 206, 20],
      [754, 206, 208, 1],
    ],
    0.68,
  );
}

// Kawasaki US quotes 28.7 in overall width and 44.1 in height. The mirror
// bases remain on the fairing when reducing the sweep of the stalks.
function mirrorStation([x, y, width], side) {
  const travel = clamp((width - 57) / 90, 0, 1);
  return [x, y + 9 * travel, side * (57 + (width - 57) * 0.861)];
}

function mirrorsAndControls(t) {
  for (const s of [-1, 1]) {
    t.orb(
      "n5-black",
      sidePt([725, 182, 58], s),
      [7, 3.5, 5],
      [0.25, 0, -0.18],
      "nose",
    );
    t.tube(
      "n5-black",
      [
        [724, 181, 57],
        [729, 175, 67],
        [733, 162, 83],
        [738, 145, 104],
        [739, 139, 108],
      ].map((p) => mirrorStation(p, s)),
      2.7,
      "nose",
    );
    t.tube(
      "n5-graphite",
      [
        [727, 178, 61],
        [733, 172, 69],
        [736, 160, 82],
        [739, 148, 99],
      ].map((p) => mirrorStation(p, s)),
      1.05,
      "nose",
    );
    const sections = [
      [89, 736, 146, 1.8, 1.5],
      [95, 737, 142, 6.1, 5.3],
      [107, 735, 134.5, 11.3, 9.6],
      [126, 730, 126.2, 13.4, 11.6],
      [138, 726, 120.5, 12.5, 10.4],
      [145, 723, 114.5, 4.9, 5.2],
      [147, 722.5, 110.5, 0.7, 1],
    ];
    const geometry = spline(sections.map(([z, x, y]) => [z, x, y]));
    const radii = spline(sections.map(([z, x, y, rx, ry]) => [z, rx, ry]));
    const mirrorPoint = (u, a) => {
      const [z, x, y] = geometry(u),
        [, rx, ry] = radii(u),
        ca = Math.cos(a),
        sa = Math.sin(a);
      return mirrorStation(
        [
          x + rx * Math.sign(ca) * Math.abs(ca) ** 0.45,
          y + ry * Math.sign(sa) * Math.abs(sa) ** 0.45,
          z,
        ],
        s,
      );
    };
    t.grid(
      "n5-black",
      (u, v) => mirrorPoint(u, Math.PI * 2 * v),
      40,
      32,
      "nose",
    );
    t.grid(
      "n5-mirror",
      (u, v) => {
        const p = mirrorPoint(0.1 + 0.82 * u, Math.PI + (0.5 - v) * 2.12);
        p[0] -= 1.1;
        return p;
      },
      26,
      14,
      "nose",
    );
    // Raised clip-on, ridged grip, bar end weight, switches and levers.
    t.rod(
      "n5-metal",
      sidePt([639, 173, 28], s),
      sidePt([633, 163, 39], s),
      5.5,
      4.2,
      18,
    );
    t.rod(
      "n5-fastener",
      sidePt([634, 168, 35], s),
      sidePt([616, 162, 58], s),
      3.9,
      3.5,
      18,
    );
    t.rod(
      "n5-metal",
      sidePt([635, 165, 34], s),
      sidePt([617, 165, 64], s),
      3.2,
      3.4,
      16,
    );
    t.rod(
      "n5-black",
      sidePt([617, 164, 61], s),
      sidePt([609, 167, 74], s),
      6,
      5.6,
      16,
    );
    t.rod(
      "n5-rubber",
      sidePt([608, 166, 72], s),
      sidePt([581, 193, 120], s),
      4.15,
      4.65,
      20,
    );
    for (let j = 0; j < 13; j++) {
      const f = j / 13;
      t.rod(
        "n5-rubber",
        sidePt(mix([607, 167, 74], [581, 193, 120], f), s),
        sidePt(mix([607, 167, 74], [581, 193, 120], f + 0.026), s),
        4.5,
        4.5,
        18,
      );
    }
    t.rod(
      "n5-metal",
      sidePt([583, 190, 119], s),
      sidePt([578, 194, 125], s),
      4.9,
      4.1,
      18,
    );
    t.orb("n5-fastener", sidePt([612, 172, 62], s), [3, 3.6, 2], [0, 0, 0]);
    t.tube(
      "n5-bright",
      [
        [612, 174, 65],
        [617, 175, 70],
        [616, 181, 78],
        [598, 192, 109],
        [588, 199, 118],
      ].map((p) => sidePt(p, s)),
      1.42,
    );
    t.orb("n5-metal", sidePt([588, 199, 118], s), [1.9, 1.9, 1.9]);
    t.tube(
      "n5-black",
      [
        [614, 172, 70],
        [618, 184, 68],
        [624, 196, 48],
        [649, 210, 26],
        [650, 223, 22],
      ].map((p) => sidePt(p, s)),
      1.1,
    );
  }
  t.orb("n5-black", [633, 157, 58], [8.2, 9, 6], [0.15, 0, -0.14]);
  t.orb("n5-metal", [633, 150.6, 58], [7.3, 3, 6], [0.1, 0, -0.14]);
}

function rearHanger(t) {
  t.shell(
    "n5-black",
    [
      [120, 230, 238, 2],
      [129, 228, 239, 15],
      [152, 226, 239, 17],
      [176, 222, 241, 18],
      [207, 216, 229, 14],
      [228, 215, 222, 1],
    ],
    0.49,
    "tail",
  );
  for (const s of [-1, 1]) {
    // Side reflector and backing sit on the pressed plate bracket.
    t.panel("n5-black",s,[[135,243],[146,242],[160,250],[170,259],[169,268],[161,273],[140,275],[134,269]],()=>21.5,{depth:3,owner:"tail"});
    t.rod("n5-rubber",sidePt([147,268,21.4],s),sidePt([147,268,24.1],s),10.4,10,28,"tail");
    t.tube(
      "n5-under",
      [
        [213, 221, 12],
        [192, 229, 15],
        [163, 233, 20],
        [145, 244, 18],
        [139, 269, 15],
      ].map((p) => sidePt(p, s)),
      2.35,
      "tail",
    );
    t.rod(
      "n5-black",
      sidePt([167, 232, 13], s),
      sidePt([170, 233, 54], s),
      2.6,
      2.9,
      14,
      "tail",
    );
    t.orb(
      "n5-black",
      sidePt([173, 233, 60], s),
      [7.9, 5.0, 5.1],
      [0, 0.3, 0],
      "tail",
    );
    t.orb(
      "n5-clear",
      sidePt([169, 231.6, 61], s),
      [5.9, 3.9, 4.8],
      [0, 0.23, 0],
      "tail",
    );
    t.orb(
      "n5-orange",
      sidePt([169, 231.6, 61], s),
      [2.5, 2.1, 2.4],
      [0, 0.23, 0],
      "tail",
    );
    t.rod(
      "n5-black",
      sidePt([138, 253, 17], s),
      sidePt([147, 268, 20], s),
      2.5,
      2.1,
      10,
      "tail",
    );
    t.orb(
      "n5-red",
      sidePt([147, 268, 24.5], s),
      [10, 9.3, 1.1],
      [0, 0, 0.14],
      "tail",
    );
  }
  t.grid(
    "n5-black",
    (u, v) => [lerp(143, 114, v), lerp(238, 298, v), lerp(-31, 31, u)],
    8,
    8,
    "tail",
  );
}

export function buildNinja500Body(b) {
  addMaterials(b);
  makeLettering(b, "n5-script", "side");
  makeLettering(b, "n5-tank-mark", "tank");
  const t = tools(b);
  seatsTankAndTail(t);
  bodyPanels(b, t);
  headAndWindscreen(t);
  mirrorsAndControls(t);
  buildNinja500Instruments(b, t, world);
  rearHanger(t);
}
