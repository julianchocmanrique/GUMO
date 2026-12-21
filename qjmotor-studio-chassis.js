import { componentTools } from "./mechanical-tags.js";
import * as T from "./vendor/three.module.js";
import { studioBuilder } from "./r6-studio-model.js";
import { rallyTools } from "./kove-450-rally-geometry.js";

const turn = Math.PI * 2;
const sin = Math.sin,
  cos = Math.cos;
const lerp = (a, b, f) => a + (b - a) * f;
export const flank = (s) => (s > 0 ? "right-panel" : "left-panel");
export const side = (p, s) => [p[0], p[1], s * p[2]];

function tyreDimensions(value) {
  const [width, ratio, rim] = value.match(/\d+/g).map(Number);
  return { width, rim: rim * 12.7, radius: rim * 12.7 + (width * ratio) / 100 };
}

export function buildReferenceStudio(m, edition, body) {
  const b = studioBuilder(),
    base = edition.wheelbase;
  const scale = base / 328000;
  const rear = tyreDimensions(m.specs["Llanta trasera"]),
    front = tyreDimensions(m.specs["Llanta delantera"]);
  const world = ([x, y, z]) =>
    new T.Vector3(
      (x - 280) * scale,
      lerp(rear.radius, front.radius, (x - 116) / 328) / 1000 +
        (288 - y) * scale,
      z * scale,
    );
  const d = rallyTools(b, world, scale);
  // Colombian reference sheets give the full width in millimetres. Use it
  // independently of the right elevation when locating grips and mirror tips.
  d.halfWidth = Number.parseFloat(m.specs.Ancho) / (2000 * scale);
  const paint = {
    metalness: 0.37,
    roughness: 0.34,
    clearcoat: 0.47,
    clearcoatRoughness: 0.22,
  };
  for (const [id, name, defaultColour] of [
    [
      edition.step ? "center" : "tank",
      edition.step ? "Plataforma y túnel" : "Depósito",
      edition.base,
    ],
    ["left-panel", "Pasta lateral izquierda", edition.base],
    ["right-panel", "Pasta lateral derecha", edition.base],
    ["nose", "Máscara del faro", edition.base],
    ["tail", "Colín", edition.base],
    ["fender", "Guardabarros delantero", edition.base],
    ["front-rim", "Rin delantero", 0x333438],
    ["rear-rim", "Rin trasero", 0x333438],
    ["seat", "Tapizado del asiento", 0x28292c],
    ["muffler", "Protector del silenciador", 0x797b7e],
    ...(edition.belly ? [["belly", "Quilla", 0x323337]] : []),
  ])
    b.paint(
      id,
      name,
      edition.colours?.[id] ?? defaultColour,
      id === "seat"
        ? { metalness: 0.02, roughness: 0.82, clearcoat: 0 }
        : id === "muffler"
          ? { metalness: 0.68, roughness: 0.37, clearcoat: 0.1 }
          : paint,
    );
  const defs = {
    rubber: [0x282a2b, 0.04, 0.76],
    black: [0x1b1f22, 0.14, 0.56],
    plastic: [0x34373a, 0.23, 0.53],
    frame: [edition.frameColour ?? 0x303237, 0.5, 0.39],
    iron: [0x55585a, 0.56, 0.42],
    cast: [edition.caseColour ?? 0x626468, 0.49, 0.4],
    case: [edition.caseColour ?? 0x585b5d, 0.48, 0.39],
    polish: [0xbec3c4, 0.83, 0.27],
    steel: [0x969b9d, 0.69, 0.33],
    rotor: [0xa6aaab, 0.61, 0.34],
    gold: [0xb29357, 0.68, 0.33],
    pipe: [edition.pipeColour ?? 0x978263, 0.66, 0.36],
    amber: [0xd27a27, 0.32, 0.31],
    red: [0xab2530, 0.26, 0.3],
    lens: [0x758693, 0.41, 0.28],
    smoke: [0x35404a, 0.39, 0.31],
    led: [0xcfdadf, 0.27, 0.25],
    ink: [edition.ink ?? 0x333439, 0.23, 0.43],
    graphic: [edition.graphic ?? 0xb8242f, 0.24, 0.42],
    bright: [0xd0d1d0, 0.35, 0.4],
    silver: [0xa9adb0, 0.65, 0.36],
    saddle: [0x444448, 0.025, 0.78],
    mirror: [0xa0a8ad, 0.73, 0.23],
    stitch: [0x58585b, 0.05, 0.69],
  };
  for (const [key, [col, met, rough]] of Object.entries(defs))
    b.material(key, col, met, rough);
  b.material("screen", 0x667680, 0.16, 0.28, {
    transparent: true,
    opacity: 0.43,
    depthWrite: false,
  });
  b.grain(b.mats.seat, 9, 6, 0.00019);
  b.mats.led.emissive.setHex(0x9baab7);
  b.mats.led.emissiveIntensity = 0.22;
  if (edition.wire) b.material("wire", 0xa3a7a8, 0.64, 0.33);
  tyreRelief(b, edition.tread);
  const ctx = { b, d, scale, world, m, e: edition, front, rear };
  b.mechanic("rear-wheel", () => wheel(ctx, 116, rear, false));
  b.mechanic("front-wheel", () => wheel(ctx, 444, front, true));
  chassis(ctx);
  body(ctx);
  if (
    m.id.startsWith("qjmotor-") &&
    !/srv-300/.test(m.id) &&
    /liquid/.test(
      String(m.specs?.["Refrigeración"])
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase(),
    )
  )
    radiator(ctx);
  b.finish();
  b.root.name = m.brand + " " + m.model + " " + m.year;
  return {
    root: b.root,
    parts: b.parts,
    dispose: b.dispose,
    description: edition.description,
    mechanicalSources: edition.mechanicalSources,
  };
}
function radiator({ b, d, e }) {
  const [engineX, engineY] = e.engine ?? [278, 260];
  const dimension = e.engineSize ?? 1;
  const width = e.step
    ? 23
    : (e.cyl === 4 ? 42 : e.cyl === 2 ? 31 : 21) * dimension;
  const tall = e.step ? 42 : 51 + e.cyl * 3;
  const x = e.step ? 348 : engineX + 85 - e.cyl * 2;
  const y = e.step ? 184 : engineY - tall - 13;
  const core = (u, v, offset = 0) => [
    x - v * (e.step ? 16 : 13) - 4 * (2 * u - 1) ** 2 + offset,
    y + v * tall,
    width * (2 * u - 1),
  ];
  b.mechanic("radiator", () => {
    d.grid("black", 14, 17, (u, v) => core(u, v));
    d.grid("iron", 14, 17, (u, v) => core(u, v, -5));
    for (let i = 1; i <= 21; i++)
      d.rod(
        "steel",
        core(0.06, i / 22, 0.65),
        core(0.94, i / 22, 0.65),
        0.38,
        0.38,
        6,
      );
    for (const u of [0, 1]) d.rod("iron", core(u, 0), core(u, 1), 2.3, 2.5, 14);
    for (const v of [0, 1])
      d.rod("black", core(0, v), core(1, v), 2.1, 2.3, 13);
    d.tube(
      "black",
      [
        core(0.87, 1),
        [x - 27, y + tall + 11, width * 0.71],
        [engineX + 28, engineY - 17, width * 0.67],
      ],
      2,
      22,
    );
  });
}

function tyreRelief(b, kind) {
  if (typeof document === "undefined") return;
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 96;
  const c = canvas.getContext("2d");
  c.fillStyle = "#c3c3c3";
  c.fillRect(0, 0, 768, 96);
  c.lineCap = "round";
  c.strokeStyle = "#404040";
  c.lineWidth = kind === "trail" ? 3.0 : 1.8;
  for (let k = -1; k < 25; k++)
    for (const sign of [-1, 1]) {
      const start = k * 34 + (sign > 0 ? 14 : 0);
      c.beginPath();
      c.moveTo(start, 48 + sign * (kind === "trail" ? 1 : 4));
      c.quadraticCurveTo(start + 8, 48 + sign * 18, start + 20, 48 + sign * 33);
      c.lineTo(start + 24, 48 + sign * 47);
      c.stroke();
    }
  const tex = new T.CanvasTexture(canvas);
  tex.wrapS = T.RepeatWrapping;
  tex.wrapT = T.ClampToEdgeWrapping;
  b.mats.rubber.bumpMap = tex;
  b.mats.rubber.bumpScale = 0.00085;
}

function turning(ctx, key, x, profile, owner = key) {
  const obj = ctx.b.add(
    key,
    new T.LatheGeometry(
      profile.map(([z, r]) => new T.Vector2(r * ctx.scale, z * ctx.scale)),
      80,
    ),
    owner,
  );
  obj.position.copy(ctx.world([x, 288, 0]));
  obj.rotation.x = Math.PI / 2;
}
function disk(ctx, x, r, z, s, front) {
  const { b, e, d: drawing } = ctx;
  const end = front ? "front" : "rear";
  const radial = front && e.radialCalipers;
  const occurrence = radial ? (s < 0 ? "-left" : "-right") : "";
  let d = componentTools(b, drawing, end + "-disc" + occurrence);
  const circle = (rad, angle) => [x + rad * cos(angle), 288 - rad * sin(angle)];
  const n = 56;
  const edge = Array.from({ length: n }, (_, i) =>
    circle(r, (i / n) * turn).concat(),
  );
  const holes = [
    Array.from({ length: 48 }, (_, i) => circle(r * 0.72, (i / 48) * turn)),
  ];
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * turn,
      rr = r * (0.81 + 0.065 * (i % 2)),
      [px, py] = circle(rr, a),
      size = r * 0.029;
    holes.push(
      Array.from({ length: 6 }, (_, j) => [
        px + size * cos((j / 6) * turn),
        py + size * sin((j / 6) * turn),
      ]),
    );
  }
  d.skin("rotor", edge, s, () => z, { n: 1, thickness: 1, holes });
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * turn,
      [a1, a2] = circle(r * 0.22, a - 0.23),
      [b1, b2] = circle(r * 0.754, a);
    d.rod("iron", [a1, a2, s * z], [b1, b2, s * z], 2.1, 1.75, 9);
    d.disc("steel", b1, b2, s * (z + 0.65), 1.35, 0.85, 10);
  }
  d = componentTools(b, drawing, end + "-caliper" + occurrence);
  const [cx, cy] = circle(r * 0.88, front ? 2.58 : 0.84);
  if (radial) {
    const shape = [
      [-5, -8],
      [0, -8.8],
      [3, -6.4],
      [4.9, -1.8],
      [4, 6.1],
      [0.8, 8],
      [-3, 7],
      [-5.2, 4.3],
      [-6, -3],
    ].map(([x, y]) => [cx + x + y * 0.45, cy + y]);
    d.skin("iron", shape, s, () => z + 4.3, { n: 3, thickness: 7.3 });
    for (const dy of [-4, 3.5]) {
      const px = cx - 0.8 + dy * 0.45;
      d.disc("steel", px, cy + dy, (z + 4.8) * s, 1.25, 1.1, 9);
      d.rod(
        "iron",
        [px, cy + dy, s * (z + 1)],
        [px + 6.3, cy + dy + 1.4, s * (z + 0.2)],
        1.1,
        1.35,
        9,
      );
    }
    d.rod(
      "black",
      [cx - 0.5, cy - 6, s * (z + 1)],
      [cx - 2.5, cy - 9, s * (z + 2.2)],
      1.25,
      0.9,
    );
    return;
  }
  d.oval(
    "iron",
    [cx, cy, z * s],
    [4.65, 8.8, 3.9],
    [0, 0, front ? -0.49 : 0.42],
  );
  d.disc("black", cx, cy, (z + 3.65) * s, 2.25, 1.1, 16);
}
function wheel(ctx, x, tyre, front) {
  const { b, d, e, scale } = ctx,
    r = tyre.radius / (scale * 1000),
    rim = tyre.rim / (scale * 1000),
    w = tyre.width / (2000 * scale);
  const axleWidth = w * 0.78,
    key = front ? "front-rim" : "rear-rim";
  const half = [
    [0, r],
    [w * 0.38, r - 0.6],
    [w * 0.67, r - 2.3],
    [w * 0.9, r - 5.2],
    [w, r - 9.5],
    [w * 0.96, rim + 3],
    [w * 0.83, rim - 0.6],
  ];
  const tireId = front ? "front-tire" : "rear-tire";
  b.mechanic(tireId, () =>
    turning(ctx, "rubber", x, [
      ...half
        .slice(1)
        .reverse()
        .map(([z, r]) => [-z, r]),
      ...half,
      [w * 0.8, rim - 2.6],
      [-w * 0.8, rim - 2.6],
      [-w * 0.83, rim - 0.6],
    ]),
  );
  const face = [
    [0, rim - 4.6],
    [axleWidth * 0.57, rim - 3.9],
    [axleWidth * 0.91, rim - 2.3],
    [axleWidth, rim + 0.2],
    [axleWidth * 1.04, rim + 1.5],
    [axleWidth * 0.94, rim + 1.45],
    [axleWidth * 0.86, rim - 0.25],
  ];
  turning(ctx, key, x, [
    ...face
      .slice(1)
      .reverse()
      .map(([z, r]) => [-z, r]),
    ...face,
  ]);
  if (e.rimStripe)
    b.mechanic(key, () => {
      for (const s of [-1, 1])
        turning(ctx, e.rimStripe === "metal" ? "polish" : "graphic", x, [
          [s * axleWidth * 0.995, rim - 0.5],
          [s * axleWidth, rim + 0.15],
          [s * axleWidth * 1.01, rim + 0.2],
        ]);
    });
  const spokes = e.wire ? 36 : (e.spokes ?? 5);
  for (let j = 0; j < spokes; j++) {
    const a = (turn * j) / spokes + 0.16;
    if (e.wire) {
      const s = j % 2 ? 1 : -1,
        off = (Math.floor(j / 2) % 2 ? 1 : -1) * 0.29;
      d.rod(
        "wire",
        [x + 9 * cos(a + off), 288 - 9 * sin(a + off), s * axleWidth * 0.77],
        [
          x + (rim - 2) * cos(a),
          288 - (rim - 2) * sin(a),
          s * axleWidth * 0.28,
        ],
        0.46,
        0.43,
        7,
      );
    } else {
      const arms = e.splitSpokes ? [-1, 1] : [1];
      for (const fork of arms) {
        const shape = [
          [7, -3.2],
          [rim * 0.44, -3.15],
          [rim * 0.72, -2.1],
          [rim - 0.8, -2.8],
          [rim - 0.7, 2.5],
          [rim * 0.65, 1.9],
          [rim * 0.4, 2.75],
          [8, 4.0],
        ];
        const poly = shape.map(([rad, t]) => {
          const angle =
            a +
            0.14 * (rad / rim) +
            (arms.length > 1
              ? (fork * 0.17 * Math.max(0, rad / rim - 0.4)) / 0.6
              : 0);
          return [
            x + cos(angle) * rad - sin(angle) * t,
            288 - sin(angle) * rad - cos(angle) * t,
          ];
        });
        for (const s of [-1, 1])
          d.skin(key, poly, s, () => 2.05, { n: 2, thickness: 2.1 });
      }
    }
  }
  d.disc(key, x, 288, 0, e.wire ? 8.5 : 7.5, w * 1.65, 32);
  for (const s of [-1, 1]) {
    d.disc("iron", x, 288, s * (w + 0.9), 4.1, 2.6, 20);
    d.disc("steel", x, 288, s * (w + 2.2), 2.7, 1.6, 6);
  }
  const diameter = front ? e.discs[0] : e.discs[1],
    zr = axleWidth * 0.91 + 2.7;
  for (const s of front && e.dual ? [-1, 1] : [front ? (e.brakeSide ?? 1) : 1])
    disk(ctx, x, diameter / (scale * 2000), zr, s, front);
  if (e.tread === "knob") {
    const segments = 47;
    for (let j = 0; j < segments; j++)
      for (const col of [-1, 0, 1]) {
        const a = ((j + (col === 0 ? 0.4 : 0)) / segments) * turn,
          rr = r - (col === 0 ? 0.8 : 2.2);
        const block = ctx.b.add(
          "rubber",
          new T.BoxGeometry(5.4 * scale, 2.45 * scale, w * 0.63 * scale),
        );
        block.userData.mechanicalId = tireId;
        block.position.copy(
          ctx.world([x + sin(a) * rr, 288 - cos(a) * rr, col * w * 0.62]),
        );
        block.rotation.z = -a;
        block.rotateY(col * 0.15);
      }
  }
}

function chassis(ctx) {
  const { b, e } = ctx,
    drawing = ctx.d;
  const d = componentTools(b, drawing, "frame");
  const leg = componentTools(b, drawing, "front-suspension");
  const rear = componentTools(b, drawing, "swingarm");
  const drive = componentTools(b, drawing, "drivetrain");
  const shock = componentTools(b, drawing, "rear-suspension");
  if (e.step) {
    const [fx, fy] = e.fork;
    for (const s of [-1, 1]) {
      const stroke = (t) => [lerp(444, fx, t), lerp(288, fy, t), s * 18];
      leg.rod("iron", stroke(0), stroke(0.51), 4.4, 5.1, 19);
      leg.rod("black", stroke(0.48), stroke(0.53), 5.5, 5.5, 16);
      leg.rod("polish", stroke(0.53), stroke(1), 3.9, 3.9, 19);
      d.tube(
        "frame",
        [
          [fx, fy + 8, 13],
          [348, 185, 18],
          [327, 244, 21],
          [312, 280, 24],
          [260, 283, 24],
          [228, 272, 23],
          [188, 251, 18],
        ].map((p) => side(p, s)),
        3.3,
        24,
      );
      d.rod("iron", [116, 288, s * 19], [206, 263, s * 20], 4.1, 4.6, 15);
      d.disc("steel", 444, 288, s * 20, 3.9, 2.2, 6);
    }
    d.rod("iron", [fx, fy, -18], [fx, fy, 18], 3.4, 3.4, 15);
    return;
  }
  const [fx, fy] = e.fork,
    [px, py] = e.pivot ?? [240, 266],
    forkW = e.forkWidth ?? 22;
  const shoulder = e.head ?? [fx + 9, fy + 23],
    fork = (t, s) => [lerp(444, fx, t), lerp(288, fy, t), forkW * s];
  for (const s of [-1, 1]) {
    leg.rod(e.lowerFork ?? "iron", fork(0, s), fork(0.46, s), 4.5, 5.2, 20);
    leg.rod("black", fork(0.435, s), fork(0.465, s), 5.6, 5.6, 20);
    leg.rod(
      e.upperFork ?? "polish",
      fork(0.465, s),
      fork(0.998, s),
      4.15,
      4.45,
      20,
    );
    leg.rod("steel", fork(0.998, s), fork(1.018, s), 4.5, 4.1, 12);
    d.rod(
      "frame",
      [shoulder[0], shoulder[1], s * 11],
      [px + 32, py - 36, s * 24],
      4.35,
      4.2,
      16,
    );
    d.rod("frame", [px + 32, py - 36, s * 24], [px, py, s * 24], 3.8, 4.3, 15);
    const [tx, ty] = e.subframe ?? [160, 198];
    d.tube(
      "frame",
      [
        [tx, ty, 13],
        [tx + 32, ty + 11, 20],
        [px + 12, py - 16, 24],
      ].map((p) => side(p, s)),
      2.9,
      15,
    );
    d.rod("frame", [tx + 24, ty + 12, s * 16], [px, py, s * 24], 2.3, 2.3, 13);
    const rearW = ctx.rear.width / (2000 * ctx.scale) + 2;
    const shaft = (xx, yy) => rearW - ((xx - 116) / (px - 116)) * (rearW - 25);
    rear.skin(
      "frame",
      [
        [109, 284],
        [129, 279],
        [px - 27, py - 6],
        [px, py - 9],
        [px + 5, py + 3],
        [px - 18, py + 9],
        [130, 293],
        [110, 294],
      ],
      s,
      shaft,
      { n: 4, thickness: 4 },
    );
    d.disc("iron", px, py, s * 25, 7, 3, 22);
    d.disc("steel", px, py, s * 27, 3.9, 1.6, 6);
    d.rod(
      "iron",
      [px + 1, py - 1, s * 23],
      [px - 7, py + 13, s * 35],
      1.8,
      1.7,
      10,
    );
    d.rod(
      "rubber",
      [px - 7, py + 13, s * 32],
      [px - 9, py + 13, s * 43],
      2.0,
      2.1,
      10,
    );
  }
  for (const t of [0.8, 0.98])
    leg.rod("iron", fork(t, -1), fork(t, 1), 3.8, 3.8, 14);
  const [sx, sy] = e.shock ?? [205, 217],
    ex = px - 24,
    ey = py + 7;
  shock.rod("steel", [sx, sy, 0], [ex, ey, 0], 3.15, 3.15, 15);
  const spring = [];
  for (let j = 0; j <= 70; j++) {
    const f = j / 70,
      a = f * turn * 7;
    spring.push([
      lerp(sx, ex, f) + 4.7 * cos(a),
      lerp(sy, ey, f),
      4.7 * sin(a),
    ]);
  }
  shock.tube("black", spring, 1.0, 70);
  const rearW = ctx.rear.width / (2000 * ctx.scale) + 0.2;
  const chainR = e.belt ? 21 : 19;
  drive.disc("iron", 116, 288, -rearW, chainR, 1.9, 35);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * turn;
    d.disc(
      "frame",
      116 + chainR * 0.65 * cos(a),
      288 + chainR * 0.65 * sin(a),
      -rearW - 1,
      2.9,
      1,
      12,
    );
  }
  for (const s of [-1, 1])
    drive.rod(
      e.belt ? "rubber" : "iron",
      [116, 288 + s * chainR, -rearW],
      [px + 18, py + 4 + s * 9, -rearW],
      e.belt ? 2.2 : 1.45,
      e.belt ? 2.2 : 1.45,
      10,
    );
  // Sprocket, rider controls and brake lines sit outside the swingarm.
  for (const s of [-1, 1]) {
    d.skin(
      "iron",
      [
        [px - 7, py + 2],
        [px + 1, py - 12],
        [px + 11, py - 15],
        [px + 16, py - 6],
        [px + 11, py + 1],
        [px + 6, py + 14],
        [px - 1, py + 17],
        [px - 6, py + 11],
      ],
      s,
      () => 29,
      { n: 3, thickness: 3 },
    );
    for (const [a, c] of [
      [0, -9],
      [7, -7],
      [1, 9],
    ])
      d.disc("steel", px + a, py + c, s * 30.8, 1.1, 1.4, 6);
    d.rod(
      "rubber",
      [px - 1, py + 14, s * 30],
      [px - 2, py + 14, s * 43],
      2.1,
      2.1,
      14,
    );
    d.tube(
      "steel",
      [
        [px, py + 14, 33],
        [px + 9, py + 16, 34],
        [px + 19, py + 16, 34],
        [px + 24, py + 11, 35],
      ].map((p) => side(p, s)),
      1.15,
      12,
    );
  }
  d.tube(
    "black",
    [
      fork(0.9, 1),
      fork(0.54, 1),
      [429, 242, forkW + 3],
      [420, 265, forkW + 4],
      [418, 276, forkW + 3],
    ],
    0.83,
    16,
  );
  if (!e.step) engine(ctx);
}
function engine(ctx) {
  const { b, e } = ctx,
    drawing = ctx.d;
  let d = componentTools(b, drawing, "engine");
  const [x, y] = e.engine ?? [278, 260],
    size = e.engineSize ?? 1,
    owner = "case";
  const xyz = (a, c, z) => [x + a * size, y + c * size, z * size];
  const engineSide = e.cyl === 1 ? 19 : e.cyl === 4 ? 28 : 25;
  d.loft(
    "iron",
    [
      [x - 33 * size, y - 8 * size, y + 12 * size, engineSide * 0.72],
      [x - 23 * size, y - 20 * size, y + 22 * size, engineSide],
      [x, y - 22 * size, y + 28 * size, engineSide + 1],
      [x + 27 * size, y - 16 * size, y + 20 * size, engineSide - 2],
      [x + 33 * size, y - 7 * size, y + 9 * size, engineSide - 8],
    ],
    0.63,
  );
  for (const s of [-1, 1]) {
    const ox = s > 0 ? -3 : 7,
      oy = 3,
      wide = (engineSide + 1.2) * size;
    d.disc(
      owner,
      x + ox * size,
      y + oy * size,
      s * wide,
      17 * size,
      6 * size,
      38,
    );
    d.oval(owner, xyz(ox, oy, s * (engineSide + 3)), [
      16 * size,
      16 * size,
      4 * size,
    ]);
    d.disc(
      "iron",
      x + 16 * size,
      y + 2 * size,
      s * (wide + 1),
      10 * size,
      5 * size,
      27,
    );
    for (let j = 0; j < 9; j++) {
      const a = (j / 9) * turn + 0.17;
      d.disc(
        "steel",
        x + ox * size + 18.5 * size * cos(a),
        y + oy * size + 18.5 * size * sin(a),
        s * (wide + 3),
        1.18 * size,
        1.15 * size,
        6,
      );
    }
  }
  for (const s of [-1, 1]) {
    const w = engineSide * size,
      cs = (u, v, depth = w + 1.2) => [x + u * size, y + v * size, depth * s];
    d.skin(
      owner,
      [
        [x - 31 * size, y - 8 * size],
        [x - 25 * size, y - 18 * size],
        [x - 6 * size, y - 21 * size],
        [x + 9 * size, y - 15 * size],
        [x + 19 * size, y + 2 * size],
        [x + 17 * size, y + 15 * size],
        [x + 1 * size, y + 23 * size],
        [x - 23 * size, y + 20 * size],
        [x - 33 * size, y + 7 * size],
      ],
      s,
      () => w + 0.6,
      { n: 5, thickness: 2 },
    );
    d.tube(
      "iron",
      [
        cs(-26, -12),
        cs(-15, -19),
        cs(0, -17),
        cs(12, -3),
        cs(11, 10),
        cs(0, 18),
        cs(-20, 15),
      ],
      1.0,
      22,
    );
    const coverW = w + 5.1 * size;
    d.tube(
      owner,
      [
        cs(-16, -7, coverW),
        cs(-18, -1, coverW + 1),
        cs(-16, 8, coverW + 1),
        cs(-7, 12, coverW),
        cs(2, 11, coverW),
      ],
      1.4,
      16,
    );
    for (let i = 0; i < 4; i++)
      d.rod("iron", cs(-27, 11 + i * 2), cs(-16, 13 + i * 2), 0.49, 0.49, 8);
    d.tube(
      "black",
      [
        cs(16, -36),
        cs(26, -31, w + 2),
        cs(31, -21, w + 3),
        cs(29, -12, w + 4),
        cs(25, -7, w + 2),
      ],
      2.3,
      17,
    );
  }
  d = componentTools(b, drawing, "engine-head");
  for (const bank of e.vee ? [-1, 1] : [1]) {
    const cx = x + (e.vee ? bank * 12 : 8) * size,
      dx = e.vee ? bank * 10 : 7;
    d.loft(
      "iron",
      [
        [cx - 15 * size, y - 45 * size, y - 11 * size, engineSide * 0.75],
        [cx - 6 * size, y - 50 * size, y - 12 * size, engineSide * 0.91],
        [cx + 11 * size, y - 47 * size, y - 9 * size, engineSide * 0.89],
        [cx + 17 * size, y - 43 * size, y - 13 * size, engineSide * 0.57],
      ],
      0.5,
    );
    for (let j = 0; j < 6; j++)
      for (const s of [-1, 1]) {
        const t = j / 5,
          xx = cx + dx * size * t,
          yy = y - (23 + 21 * t) * size;
        d.tube(
          "case",
          [
            [xx - 13 * size, yy + 1.0 * size, s * engineSide * 0.65],
            [xx - 10 * size, yy, s * engineSide * 0.94],
            [xx + 9 * size, yy + 0.9 * size, s * engineSide * 0.95],
            [xx + 15 * size, yy + 2 * size, s * engineSide * 0.64],
          ],
          1.05 * size,
          11,
        );
      }
    d.loft(
      "black",
      [
        [
          cx + (dx - 17) * size,
          y - 46 * size,
          y - 42 * size,
          engineSide * 0.58,
        ],
        [
          cx + (dx - 11) * size,
          y - 53 * size,
          y - 46 * size,
          engineSide * 0.93,
        ],
        [cx + (dx + 12) * size, y - 51 * size, y - 44 * size, engineSide * 0.9],
        [
          cx + (dx + 17) * size,
          y - 46 * size,
          y - 42 * size,
          engineSide * 0.66,
        ],
      ],
      0.48,
    );
  }
  d = componentTools(b, drawing, "headers");
  if (e.forwardHeader !== false)
    for (let j = 0; j < e.cyl; j++) {
      const width = e.cyl > 1 ? Math.min(17, engineSide * 0.7) : 0,
        z = e.cyl > 1 ? lerp(-width, width, j / (e.cyl - 1)) : 0;
      d.tube(
        "pipe",
        [
          xyz(28, -31, z),
          xyz(42, -25, z),
          xyz(46, -7, z),
          xyz(44, 19, z),
          xyz(36, 28, z),
          xyz(10, 30, z * 0.7),
          xyz(-14, 27, z * 0.68),
        ],
        e.cyl === 1 ? 3.6 : 2.65,
        25,
      );
    }
}
