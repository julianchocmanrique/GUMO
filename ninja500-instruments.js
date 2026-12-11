import * as T from "./vendor/three.module.js";

// Layout of the standard EX500G LCD. The SE has a different TFT meter.
// The LCD shows a stationary US-market motorcycle in neutral.
function lcdTexture() {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = 800;
  c.height = 360;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  ctx.scale(2, 2);
  const line = (color, points, width = 1) => {
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  };
  const label = (txt, x, y, size, color = "#dce0dc", weight = "500") => {
    ctx.fillStyle = color;
    ctx.font = weight + " " + size + "px Arial, sans-serif";
    ctx.fillText(txt, x, y);
  };
  const fill = (color, points) => {
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  };
  ctx.fillStyle = "#161c20";
  ctx.fillRect(0, 0, 400, 180);
  fill("#101619", [
    [17, 78],
    [56, 47],
    [243, 43],
    [249, 133],
    [70, 153],
    [23, 140],
  ]);
  fill("#101619", [
    [267, 76],
    [304, 71],
    [310, 125],
    [268, 129],
  ]);
  ctx.fillStyle = "#252d32";
  ctx.fillRect(9, 24, 283, 17);
  label("◀", 43, 37, 12, "#6b745a");
  label("N", 102, 37, 13, "#a8d585", "bold");
  label("●", 156, 35, 9, "#4a687f");
  label("▶", 210, 37, 12, "#6b745a");
  line(
    "#ced5d2",
    [
      [37, 121],
      [37, 85],
      [58, 66],
      [226, 59],
    ],
    1.5,
  );
  for (let i = 0; i <= 14; i++) {
    const x = 56 + i * 11.6;
    line(
      i > 11 ? "#ba454c" : "#cad4d4",
      [
        [x, 65 - i * 0.46],
        [x + 1, 70 - i * 0.46],
      ],
      0.9,
    );
    if (i % 2 === 0)
      label(
        String(i),
        x - 2,
        81 - i * 0.5,
        7.9,
        i > 11 ? "#bb535c" : "#b8c3c3",
      );
  }
  label("×1000 r/min", 181, 55, 6.5, "#afb9bd");
  ctx.save();
  ctx.transform(1, 0, -0.09, 1, 0, 0);
  const segments = [
    [
      [190, 76],
      [210, 76],
      [214, 79],
      [209, 82],
      [191, 82],
      [187, 79],
    ],
    [
      [210, 83],
      [215, 80],
      [214, 96],
      [210, 101],
      [207, 97],
    ],
    [
      [207, 101],
      [211, 104],
      [209, 121],
      [204, 124],
      [202, 121],
    ],
    [
      [185, 122],
      [202, 122],
      [206, 126],
      [200, 128],
      [182, 128],
      [180, 125],
    ],
    [
      [181, 100],
      [184, 104],
      [181, 120],
      [177, 124],
      [175, 120],
    ],
    [
      [184, 82],
      [188, 85],
      [186, 97],
      [182, 101],
      [179, 98],
    ],
  ];
  for (const s of segments) fill("#e2e5de", s);
  ctx.restore();
  label("mph", 215, 122, 8);
  label("N", 277, 111, 24, "#dbe0db", "bold");
  label("GEAR", 276, 121, 5.5);
  line("#a6b4b5", [
    [37, 128],
    [155, 128],
    [240, 128],
  ]);
  label("TRIP A", 42, 139, 6);
  label("0.0 mile", 84, 146, 10);
  label("12:00", 201, 143, 10, "#d8dcd8", "bold");
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = "#c6cfcf";
    ctx.fillRect(144 + i * 5, 135, 3, 6);
  }
  label("E", 138, 142, 6);
  label("F", 175, 142, 6);
  for (const [n, x, y, col] of [
    ["▲", 332, 71, "#795c56"],
    ["ABS", 329, 91, "#817951"],
    ["!", 353, 72, "#806b63"],
    ["☼", 352, 91, "#837658"],
  ]) {
    ctx.fillStyle = "#262c30";
    ctx.fillRect(x - 5, y - 12, 20, 16);
    label(n, x - 2, y, 8, col, "bold");
  }
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function buildNinja500Instruments(b, t, world) {
  const display = lcdTexture();
  b.material("n5-instrument-case", 0x25272b, 0.1, 0.6, { side: T.FrontSide });
  b.material("n5-instrument-bevel", 0x575e64, 0.31, 0.4, { side: T.FrontSide });
  b.material(
    "n5-instrument-screen",
    display ? 0xf6f6f2 : 0x252d31,
    0.09,
    0.37,
    {
      ...(display ? { map: display } : {}),
      side: T.FrontSide,
    },
  );
  // The surround has a machined inner lip and a closed molded back.
  // Pixel coordinates specify the trapezoidal glass in its own rectangular plane.
  const outline = [
    [14, 19],
    [46, 4],
    [293, 3],
    [352, 20],
    [384, 43],
    [398, 69],
    [397, 108],
    [357, 130],
    [281, 155],
    [85, 176],
    [30, 162],
    [7, 146],
    [2, 69],
  ];
  const screen = [
    [46, 40],
    [72, 29],
    [288, 26],
    [341, 40],
    [373, 54],
    [383, 73],
    [380, 104],
    [346, 120],
    [276, 142],
    [86, 160],
    [46, 149],
    [34, 136],
    [30, 80],
  ];
  const center = [200, 88];
  const point = (x, y, depth = 0) => {
    const u = (x - 200) / 400,
      v = y / 180;
    return [686 - 34 * v - 0.58 * depth, 150 + 23 * v - 0.82 * depth, u * 68];
  };
  const contourAt = (p, f) => [
    center[0] + (p[0] - center[0]) * f,
    center[1] + (p[1] - center[1]) * f,
  ];
  function face(key, poly, depth, reverse = false) {
    const vertices = [],
      uv = [],
      indices = [];
    for (const [x, y] of poly) {
      vertices.push(...world(point(x, y, depth)));
      uv.push(x / 400, 1 - y / 180);
    }
    for (const tri of T.ShapeUtils.triangulateShape(
      poly.map((p) => new T.Vector2(...p)),
      [],
    )) {
      // +U points to rider's right, +V approaches the rider. The top is -X,+Y.
      if (reverse) indices.push(...tri);
      else indices.push(tri[0], tri[2], tri[1]);
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    b.add(key, g);
  }
  function edge(key, outer, inner, z0, z1, reverse = false) {
    for (let i = 0; i < outer.length; i++) {
      const a = outer[i],
        c = outer[(i + 1) % outer.length],
        e = inner[i],
        f = inner[(i + 1) % inner.length];
      t.grid(
        key,
        (u, v) =>
          point(
            T.MathUtils.lerp(
              T.MathUtils.lerp(a[0], c[0], u),
              T.MathUtils.lerp(e[0], f[0], u),
              v,
            ),
            T.MathUtils.lerp(
              T.MathUtils.lerp(a[1], c[1], u),
              T.MathUtils.lerp(e[1], f[1], u),
              v,
            ),
            T.MathUtils.lerp(z0, z1, v),
          ),
        1,
        1,
        undefined,
        reverse,
      );
    }
  }
  const back = outline.map((p) => contourAt(p, 0.86));
  face("n5-instrument-case", back, -6.2, true);
  edge("n5-instrument-case", back, outline, -6.2, 0);
  face("n5-instrument-case", outline, 0.02);
  edge("n5-instrument-bevel", outline, screen, 0.1, 1.12, true);
  face("n5-instrument-screen", screen, 1.23);
  for (const y of [64, 103]) {
    const button = [
      [12, y + 5],
      [28, y],
      [31, y + 18],
      [15, y + 25],
    ];
    face("n5-satin", button, 1.3);
  }
  t.rod("n5-black", point(116, 146, -5), [648, 187, -15], 2.1, 2.6);
  t.rod("n5-black", point(284, 146, -5), [648, 187, 15], 2.1, 2.6);
  // Standard keyed ignition is below the meter, distinct from KIPASS on the SE.
  t.rod("n5-graphite", [631, 174, 0], [633, 169, 0], 7.8, 7.5, 24);
  t.rod("n5-satin", [633, 169, 0], [633.4, 167.7, 0], 5.9, 5.3, 24);
  t.tube(
    "n5-black",
    [
      [630, 167.3, -1],
      [633, 167.1, 0],
      [636, 167.3, 0.8],
    ],
    0.72,
  );
}
