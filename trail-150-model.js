import * as T from "./vendor/three.module.js";
import { studioBuilder } from "./r6-studio-model.js";
import { rallyTools } from "./kove-450-rally-geometry.js";
import { buildTrail150Chassis } from "./trail-150-chassis.js";
import { xr150l, xtz150 } from "./trail-150-profiles.js";

const sides = [-1, 1];
const paintForSide = (s) => (s < 0 ? "left-panel" : "right-panel");
const coverForSide = (s) => (s < 0 ? "left-side-cover" : "right-side-cover");

function makeMaterials(b, data) {
  const c = data.colors;
  const opaque = { side: T.FrontSide };
  b.paint("tank", "Depósito", c.tank, {
    metalness: 0.15,
    clearcoat: 0.58,
    roughness: 0.31,
  });
  b.paint("nose", "Máscara del faro", c.panel, {
    metalness: 0.06,
    clearcoat: 0.56,
    roughness: 0.27,
  });
  for (const s of sides)
    b.paint(
      paintForSide(s),
      s < 0 ? "Pasta lateral izquierda" : "Pasta lateral derecha",
      c.panel,
      {
        metalness: 0.07,
        clearcoat: 0.53,
        roughness: 0.305,
      },
    );
  if (data.id === "xtz150")
    for (const s of sides)
      b.paint(
        coverForSide(s),
        s < 0 ? "Tapa trasera izquierda" : "Tapa trasera derecha",
        c.tail,
        {
          metalness: 0.08,
          clearcoat: 0.31,
          roughness: 0.4,
        },
      );
  b.paint("tail", "Colín", c.tail, {
    metalness: 0.08,
    clearcoat: 0.31,
    roughness: 0.4,
  });
  b.paint("fender", "Guardabarros delantero", c.fender, {
    metalness: 0.06,
    clearcoat: 0.51,
    roughness: 0.32,
  });
  b.paint("seat", "Tapizado del asiento", c.seat, {
    metalness: 0.015,
    clearcoat: 0.01,
    roughness: 0.78,
  });
  for (const [key, label] of [
    ["front-rim", "Rin delantero"],
    ["rear-rim", "Rin trasero"],
  ])
    b.paint(key, label, c.rim, {
      metalness: 0.8,
      clearcoat: 0.19,
      roughness: 0.33,
      ...opaque,
    });
  b.paint("muffler", "Cubierta del silenciador", c.muffler, {
    metalness: 0.26,
    clearcoat: 0.08,
    roughness: 0.51,
  });
  for (const [id, color, metal, rough] of [
    ["black", 0x202225, 0.1, 0.62],
    ["charcoal", 0x353839, 0.21, 0.45],
    ["silver", c.lowerFork, 0.56, 0.33],
    ["cast-silver", 0x93989a, 0.61, 0.39],
    ["cast-dark", 0x33363a, 0.42, 0.49],
    ["fin", 0x525558, 0.52, 0.47],
    ["steel", 0xa5a9aa, 0.81, 0.27],
    ["chrome", 0xbac5c7, 0.9, 0.19],
    ["frame", 0x222527, 0.29, 0.49],
    ["rubber", 0x212325, 0.02, 0.85],
    ["header", 0x333334, 0.43, 0.53],
    ["rotor", 0xbfc3c3, 0.74, 0.31],
    ["chain", 0x5a5b57, 0.55, 0.46],
    ["shock", 0x3a3c3d, 0.4, 0.42],
    ["white", 0xefeee5, 0.09, 0.35],
    ["gray", 0x7a7d85, 0.21, 0.42],
    ["red", 0xb5232f, 0.12, 0.35],
    ["blue", 0x254683, 0.09, 0.37],
    ["orange", 0xa95122, 0.19, 0.41],
    ["amber", 0xbc5c24, 0.16, 0.3],
    ["stop", 0xa4232a, 0.21, 0.33],
    ["optic", 0x8f9a9e, 0.57, 0.22],
    ["dash", 0x48534e, 0.22, 0.39],
    ["mirror", 0xa4afb2, 0.86, 0.16],
  ])
    b.material(id, color, metal, rough);
  b.material("glass", 0xb3c8cc, 0.22, 0.13, {
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  });
  b.grain(b.mats.seat, 6, 3, 0.00019);
  b.grain(b.mats.rubber, 3, 6, 0.00025);
}

function curveSpace(data) {
  const scale = data.wheelbase / (data.front[0] - data.rear[0]);
  const center = (data.rear[0] + data.front[0]) / 2;
  const projection = ([x, y, z = 0]) =>
    new T.Vector3((x - center) * scale, (data.ground - y) * scale, z * scale);
  return { scale, projection };
}

function brandMark(
  b,
  d,
  surfaceOwner,
  words,
  point,
  width,
  height,
  side,
  color = "#ebe9e5",
) {
  if (typeof document === "undefined") return;
  const [cx, cy, z] = point;
  const source = document.createElement("canvas");
  source.width = 512;
  source.height = 128;
  const ctx = source.getContext("2d");
  if (!ctx) return;
  ctx.fillStyle = color;
  ctx.font = "italic 800 92px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(words, 256, 65, 481);
  const map = new T.CanvasTexture(source);
  map.colorSpace = T.SRGBColorSpace;
  map.flipY = false;
  map.anisotropy = 4;
  const key = words + side;
  b.material(key, 0xffffff, 0.1, 0.36, {
    map,
    transparent: true,
    alphaTest: 0.28,
    depthWrite: false,
  });
  d.grid(
    key,
    9,
    3,
    (u, v) => [
      cx + (side > 0 ? u : 1 - u) * width - width / 2,
      cy - height / 2 + height * v + width * 0.1 * (u - 0.5),
      z * side,
    ],
    surfaceOwner,
  );
}

const sideProfile =
  ([base, cx, cy, shoulder, narrow]) =>
  (x, y) => {
    const along = (x - cx) / 135;
    const level = (y - cy) / 61;
    return (
      base +
      shoulder * Math.exp(-along * along * 2.2) -
      narrow * Math.min(1, Math.abs(level)) ** 1.6
    );
  };

function addPanels(b, d, data) {
  const xr = data.id === "xr150l";
  d.loft("tank", data.tank, 0.59);
  d.loft("tail", data.tail, 0.59);
  d.loft("seat", data.seat, 0.78);
  d.loft("fender", data.fender, 0.59);
  const mid = data.seat
    .slice(1, 6)
    .map(([x, hi, lo, w]) => [x, lo - 7, lo + 16, w * 0.82]);
  d.loft("charcoal", mid, 0.62);
  const shell = sideProfile(data.sideZ),
    body = sideProfile(data.shroudZ);
  for (const s of sides) {
    const own = paintForSide(s);
    const cover = xr ? own : coverForSide(s);
    d.skin(cover, data.side, s, shell, { thickness: 4.3, n: 6 });
    d.skin("charcoal", data.lowerSide, s, (x, y) => shell(x, y) - 5, {
      thickness: 6,
      n: 4,
    });
    d.skin(own, data.shroud, s, body, { thickness: 5.6, n: 6 });
    for (const { color, poly } of data.stripes)
      d.skin(color, poly, s, body, { offset: 0.45, owner: own, n: 5 });
    if (xr) {
      const cap = [
        [418, 196],
        [451, 188],
        [491, 194],
        [526, 216],
        [487, 225],
        [453, 208],
        [412, 222],
      ];
      d.skin(
        "white",
        cap,
        s,
        (x, y) =>
          49 +
          5 * Math.sin(((x - 418) / 108) * Math.PI) -
          Math.min(9, Math.max(0, 216 - y) * 0.31),
        { offset: 0.7, owner: "tank", n: 5 },
      );
      brandMark(b, d, "seat", "HONDA", [165, 220, 59], 88, 20, s);
      brandMark(b, d, "tank", "XR", [473, 209, 55], 49, 18, s, "#191d21");
    } else {
      const band = [
        [260, 241],
        [276, 246],
        [293, 254],
        [316, 261],
        [334, 268],
        [319, 274],
        [292, 265],
        [276, 258],
      ];
      d.skin("white", band, s, shell, { offset: 1, owner: cover, n: 5 });
      brandMark(b, d, cover, "YAMAHA", [293, 260, 39], 32, 7, s, "#25272a");
      brandMark(b, d, own, "XTZ 150", [420, 216, 47], 37, 8, s, "#353639");
    }
    for (const [x, y] of [data.shroud[1], data.shroud[6]]) {
      d.disc(
        "steel",
        x,
        y,
        s * (body(x, y) + 0.65),
        xr ? 3.4 : 2.0,
        xr ? 1.8 : 1.15,
        10,
      );
    }
  }
}

function cockpit(b, d, data) {
  const xr = data.id === "xr150l";
  const { corners, bezel, lens } = data.mask;
  const shape = corners.map(([w, y, x]) => new T.Vector3(Math.max(2, w), y, x));
  const profile = new T.CatmullRomCurve3(shape, false, "centripetal");
  function front(u, v, depth = 0) {
    const a = profile.getPoint(v);
    const abs = Math.abs(u);
    return [
      a.z + a.x * 0.18 * (1 - abs * abs) + depth,
      a.y + abs * abs * a.x * 0.095,
      u * a.x,
    ];
  }
  d.grid("nose", 24, 24, (u, v) => front(u * 2 - 1, v));
  d.grid("charcoal", 18, 20, (u, v) => front(u * 2 - 1, v, -(xr ? 21 : 10)));
  for (const s of sides) {
    d.grid("nose", 2, 24, (u, v) => front(s, v, -u * (xr ? 21 : 10)));
  }
  const roof = (corners[0][1] + corners.at(-1)[1]) / 2;
  const [bx, by, halfWidth] = data.bar;
  const [sx, sy, forkWidth] = data.steering;
  const unit = data.wheelbase / (data.front[0] - data.rear[0]);
  const mount = front(0, 0.73, -(xr ? 22 : 12));
  d.loft(
    "black",
    [
      [sx - 3, sy - 16, sy + 17, forkWidth * 0.77],
      [sx + 10, sy - 14, sy + 23, forkWidth * 0.85],
      [mount[0], mount[1] - 11, mount[1] + 8, forkWidth * 0.52],
    ],
    0.67,
  );
  for (const s of sides)
    d.tube(
      "frame",
      [
        [sx + 3, sy + 10, s * forkWidth * 0.84],
        [sx + 14, sy + 33, s * forkWidth * 0.72],
        [data.fender[1][0] - 6, data.fender[1][1] + 9, s * forkWidth * 0.44],
      ],
      0.007 / unit,
      13,
    );
  function outline(key, points, offset) {
    const coords = points.map((p) => new T.Vector2(...p));
    const faces = T.ShapeUtils.triangulateShape(coords, []);
    const pos = points.flatMap(([u, v]) =>
      d.world(front(u, v, offset)).toArray(),
    );
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setIndex(faces.flat());
    g.computeVertexNormals();
    b.add(key, g, "nose");
  }
  outline("black", bezel, xr ? 13 : 7);
  outline("optic", lens, xr ? 15 : 8.6);
  for (const v of [0.41, 0.49, 0.58, 0.66])
    d.tube(
      "steel",
      [
        front(-0.44, v, 9 + (xr ? 8 : 0)),
        front(0, v + 0.015, 9 + (xr ? 8 : 0)),
        front(0.44, v, 9 + (xr ? 8 : 0)),
      ],
      0.0015 / unit,
      12,
      "nose",
    );
  outline("glass", lens, xr ? 19 : 11);
  // The black backing of the instrument joins the headstock instead of floating above it.
  d.loft(
    "black",
    [
      [bx - 12, by + 1, by + 27, halfWidth * 0.2],
      [bx + 10, by - 4, by + 34, halfWidth * 0.24],
      [sx + 4, roof - 5, roof + 19, halfWidth * 0.2],
    ],
    0.58,
  );
  d.oval(
    "dash",
    [bx + 13, by - 6, 0],
    [halfWidth * 0.2, 3.3, halfWidth * 0.21],
    [0, 0, -0.19],
  );
  for (const s of sides) {
    d.tube(
      "frame",
      [
        [sx - 9, sy - 23, 0],
        [sx - 14, sy - 24, s * halfWidth * 0.35],
        [bx + 4, by + 7, s * halfWidth * 0.64],
        [bx, by, s * halfWidth * 0.89],
      ],
      0.011 / unit,
      21,
    );
    d.rod(
      "rubber",
      [bx + 2, by + 1, s * halfWidth * 0.72],
      [bx - 9, by - 3, s * halfWidth],
      0.016 / unit,
      0.015 / unit,
      14,
    );
    d.rod(
      "steel",
      [bx + 9, by + 7, s * halfWidth * 0.72],
      [bx + 7, by + 10, s * halfWidth * 0.98],
      0.0046 / unit,
      0.004 / unit,
      12,
    );
    const path = data.mirrors.map(([x, y, z]) => [x, y, s * z]);
    d.tube("frame", path, 0.0042 / unit, 15);
    const end = path.at(-1);
    d.oval(
      "black",
      end,
      [0.009 / unit, 0.037 / unit, 0.059 / unit],
      [0, s * 0.36, -0.16],
    );
    d.oval(
      "mirror",
      [end[0] - 0.009 / unit, end[1], end[2]],
      [0.004 / unit, 0.029 / unit, 0.05 / unit],
      [0, s * 0.36, -0.16],
    );
    const inner = front(s * 0.72, 0.85, -6);
    d.rod(
      "black",
      inner,
      [inner[0] - 4, inner[1] + 6, s * (xr ? 68 : 37)],
      0.004 / unit,
      0.004 / unit,
    );
    d.oval(
      "amber",
      [inner[0] - 3, inner[1] + 6, s * (xr ? 72 : 41)],
      [0.014 / unit, 0.009 / unit, 0.017 / unit],
    );
  }
}

function rackAndTail(d, data, scale) {
  const xr = data.id === "xr150l";
  const rack = data.rack;
  for (const s of sides)
    d.tube(
      "frame",
      rack.map(([x, y, z]) => [x, y, z * s]),
      0.0085 / scale,
      22,
    );
  for (let i = 0; i < rack.length - 1; i++) {
    const [x, y, z] = rack[i];
    d.rod("frame", [x, y, -z], [x, y, z], 0.0065 / scale, 0.0065 / scale, 16);
  }
  const [x, y] = rack[0];
  d.oval(
    "stop",
    [x + 8, y + 20, 0],
    [0.03 / scale, 0.014 / scale, 0.067 / scale],
    [0, 0, -0.2],
  );
  d.tube(
    "black",
    [
      [x + 14, y + 25, 0],
      [x + 6, y + 48, 0],
      [x - 14, y + 83, 0],
    ],
    0.024 / scale,
    16,
  );
  for (const s of sides)
    d.oval(
      "amber",
      [x, y + 42, s * (xr ? 61 : 38)],
      [0.011 / scale, 0.01 / scale, 0.015 / scale],
    );
}

export function buildTrail150Model(m) {
  const data = m.brand === "Honda" ? xr150l : xtz150;
  const { projection, scale } = curveSpace(data);
  const b = studioBuilder();
  const base = rallyTools(b, projection, scale);
  const d = { ...base, world: projection };
  makeMaterials(b, data);
  buildTrail150Chassis(b, d, data);
  addPanels(b, d, data);
  cockpit(b, d, data);
  rackAndTail(d, data, scale);
  b.finish();
  b.root.name = data.title;
  const frontBrake =
    data.id === "xr150l"
      ? m.sources?.[0]
      : {
          label: "Yamaha BBL3 · Disco y pinza delanteros",
          url: "https://www.incolmotos-yamaha.com.co/wp-content/uploads/2019/09/XTZ150-BBL3_2026.pdf#page=36",
        };
  const rearBrake =
    data.id === "xr150l"
      ? m.sources?.[0]
      : {
          label: "Yamaha BBL3 · Disco y pinza traseros",
          url: "https://www.incolmotos-yamaha.com.co/wp-content/uploads/2026/10/XTZ150-BBL3_2026.pdf#page=38",
        };
  return {
    root: b.root,
    parts: b.parts,
    dispose: b.dispose,
    studioLighting: "neutral",
    mechanicalSources: {
      "front-brake": frontBrake,
      "front-disc": frontBrake,
      "front-caliper": frontBrake,
      "rear-brake": rearBrake,
      "rear-disc": rearBrake,
      "rear-caliper": rearBrake,
      "rear-drum": rearBrake,
    },
    description:
      data.id === "xr150l"
        ? "Honda XR150L 2025 White. Geometría reconstruida sobre el perfil de American Honda. Conserva el conjunto de tapas blancas con gráficos azules y rojos, la horquilla negra, el silenciador lateral y el tambor trasero mostrados en la edición estadounidense."
        : "Yamaha XTZ150 ABS BBL3 2026 blanca. Geometría reconstruida a partir de los perfiles del manual colombiano y la foto en tres cuartos de Yamaha UMB. La rueda trasera lleva disco, el guardabarros delantero es negro y el depósito visual combina tapas blancas con laterales grafito.",
  };
}
