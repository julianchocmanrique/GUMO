import { studioBuilder } from "./r6-studio-model.js";
import { makeR6Wheel } from "./r6-studio-wheels.js";
import { tau } from "./kove-450-rally-geometry.js";
import { studioProfile, studioSideLettering } from "./studio-profile-tools.js";
import { smallSuzukiEditions } from "./suzuki-small-sport-profiles.js";

const sides = [-1, 1];

function declare(b, e) {
  for (const [id, label, color] of [
    ["tank", "Depósito", e.paint],
    ["left-panel", "Carenado izquierdo", e.base],
    ["right-panel", "Carenado derecho", e.base],
    [
      "nose",
      "Máscara del faro",
      e.faired || e.profile === "gsx150" ? e.paint : 0x26292c,
    ],
    ["tail", "Colín", e.paint],
    ["fender", "Guardabarros delantero", 0x25282c],
    ["seat", "Tapizado", 0x25282c],
    ["belly", "Quilla", 0x292b2d],
    ["front-rim", "Rin delantero", e.rim],
    ["rear-rim", "Rin trasero", e.rim],
    ["muffler", "Protector del escape", 0x92989a],
  ])
    b.paint(id, label, color, {
      metalness: id.includes("rim") ? 0.53 : 0.18,
      roughness: id === "seat" ? 0.81 : 0.31,
      clearcoat: id === "seat" ? 0 : 0.46,
    });
  for (const [id, c, m, r] of [
    ["frame", 0x292d31, 0.43, 0.46],
    ["black", 0x202326, 0.12, 0.64],
    ["rubber", 0x252728, 0.03, 0.83],
    ["cast", e.profile === "gixxer250" ? 0x716657 : 0x3b3f42, 0.64, 0.41],
    ["alloy", 0x9ba3a6, 0.67, 0.39],
    ["chrome", 0xbac5cc, 0.83, 0.25],
    ["case", 0x3b4144, 0.58, 0.45],
    ["copper", 0x827762, 0.73, 0.42],
    ["spring", 0x747877, 0.49, 0.49],
    ["optic", 0xa7bbc7, 0.58, 0.28],
    ["led", 0xe0e8e7, 0.22, 0.39],
    ["red", 0xad2025, 0.19, 0.41],
    ["mirror", 0x8b9ba4, 0.74, 0.3],
    ["accent", e.accent, 0.17, 0.53],
    ["shadow", 0x15191c, 0.09, 0.64],
    ["rim-line", 0xad2330, 0.22, 0.47],
  ])
    b.material(id, c, m, r);
  b.material("glass", 0xaec4d1, 0.08, 0.24, {
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });
  b.grain(b.mats.seat, 7, 4, 0.00014);
}

function surfaces(b, d, e) {
  d.loft("tank", e.tank, 0.55);
  d.loft("tail", e.tail, 0.49);
  d.loft("seat", e.seats.slice(0, 4), 0.48);
  d.loft("seat", e.seats.slice(4), 0.44);
  d.loft("fender", e.fender, 0.47);
  const [x, y] = e.motor,
    [px, py] = e.pivot,
    [tx, ty] = e.tail[0];
  const depth = (a, v) =>
    36 +
    17 * Math.exp(-((a - 309) ** 2 + (v - (y - 55)) ** 2) / 10200) -
    Math.max(0, v - y + 26) * 0.19;
  d.loft(
    "belly",
    [
      [x - 57, y + 23, y + 33, 24],
      [x - 29, y + 19, y + 36, 35],
      [x + 10, y + 16, y + 39, 43],
      [x + 43, y + 13, y + 38, 45],
      [x + 63, y + 17, y + 31, 29],
    ],
    0.49,
  );
  for (const s of sides) {
    const id = s === 1 ? "right-panel" : "left-panel",
      middle = e.panel[4],
      u = e.faired ? middle[0] - 14 : middle[0] - 26,
      v = middle[1] + 16;
    const intake = e.faired
      ? [
          [u - 19, v - 8],
          [u + 3, v - 12],
          [u + 29, v - 11],
          [u + 17, v],
          [u - 12, v + 3],
        ]
      : null;
    d.skin(id, e.panel, s, depth, {
      thickness: 6,
      n: 8,
      holes: intake ? [intake] : [],
    });
    if (intake)
      d.skin("shadow", intake, s, depth, {
        offset: -4.8,
        thickness: 2.5,
        n: 5,
        owner: id,
      });
    d.skin(
      "accent",
      [
        [u - 39, v + 2],
        [u - 22, v - 3],
        [u + 15, v + 1],
        [u + 46, v + 13],
        [u + 27, v + 14],
        [u + 14, v + 8],
        [u - 21, v + 7],
      ],
      s,
      depth,
      { offset: 0.8, n: 6, owner: id },
    );
    d.skin(
      "black",
      [
        [u - 28, v - 8],
        [u - 14, v - 10],
        [u + 16, v - 6],
        [u + 31, v + 1],
        [u + 13, v],
        [u - 21, v - 4],
      ],
      s,
      depth,
      { offset: 0.97, n: 5, owner: id },
    );
    const light = e.base === 0xe9ebec || e.base === 0xe7eaf0;
    studioSideLettering(b, d, {
      id: "suzuki-card",
      text: "SUZUKI",
      side: s,
      owner: id,
      x: u - 2,
      y: v + 13,
      width: e.faired ? 55 : 44,
      height: e.faired ? 14 : 10,
      slant: 12,
      shell: depth,
      color: light ? "#171b21" : "#dbdce0",
      lift: 1.8,
    });
    const tag =
      e.profile === "gsx150"
        ? e.faired
          ? "GSX-R"
          : "GSX-S"
        : e.faired
          ? "GIXXER SF"
          : "GIXXER";
    studioSideLettering(b, d, {
      id: "suzuki-designation",
      text: tag,
      side: s,
      owner: id,
      x: u + 32,
      y: v + 7,
      width: 35,
      height: 7.5,
      slant: 6,
      shell: depth,
      color: light ? "#18232e" : "#d2d4d8",
      lift: 1.9,
    });
    d.skin(
      "frame",
      [
        [tx + 58, ty + 18],
        [tx + 109, ty + 40],
        [px + 8, py - 61],
        [px + 28, py - 54],
        [px + 32, py - 28],
        [px + 8, py - 20],
        [px - 10, py - 36],
        [tx + 91, ty + 47],
      ],
      s,
      () => 39,
      { thickness: 6, n: 5 },
    );
    d.oval(
      "red",
      [tx + 9, ty + 13, 14 * s],
      [6.8, 3, 17],
      [0, 0, 0.26],
      "tail",
    );
    d.rod("black", [tx - 4, ty + 34, s * 13], [tx - 10, ty + 36, s * 38], 2.4);
    d.oval("optic", [tx - 11, ty + 36, 42 * s], [6.1, 2.8, 9]);
    d.disc(
      "alloy",
      u + 17,
      v + 14,
      s * (depth(u + 17, v + 14) + 1.2),
      1.25,
      1.05,
      8,
    );
  }
  d.loft(
    "black",
    [
      [tx - 50, ty + 88, ty + 95, 12],
      [tx - 38, ty + 61, ty + 83, 22],
      [tx - 16, ty + 39, ty + 60, 23],
      [tx + 18, ty + 33, ty + 39, 25],
    ],
    0.46,
  );
}

function mechanism(b, d, e) {
  for (const f of [false, true]) {
    const w = e.tires[f ? 0 : 1],
      r = 0.2159 + w * e.tires[f ? 2 : 3],
      id = f ? "front-rim" : "rear-rim";
    const wheel = makeR6Wheel({
      front: f,
      radius: r,
      width: w,
      paint: b.mats[id],
      spokes: e.profile === "gsx150" ? 10 : 5,
      spokeWidth: e.profile === "gsx150" ? 0.56 : 0.89,
      spokeLayout: e.profile === "gsx150" ? "single" : "split",
      frontRotor: e.profile === "gixxer250" ? 0.148 : 0.134,
      rearRotor: 0.11,
      frontRotorSides: [1],
    });
    wheel.position.copy(d.point(f ? e.front : e.rear));
    wheel.position.y = r;
    wheel.name = f ? "Llanta delantera" : "Llanta trasera";
    b.root.add(wheel);
    if (e.profile !== "gsx150")
      for (const s of sides) {
        const [x, y] = f ? e.front : e.rear;
        const t = 0.2165 / d.scale,
          actual = e.ground - r / d.scale;
        b.mechanic(f ? "front-wheel" : "rear-wheel", () => {
          d.tube(
            "rim-line",
            Array.from({ length: 65 }, (_, i) => {
              const a = (i * tau) / 64;
              return [
                x + t * Math.cos(a),
                actual + t * Math.sin(a),
                s * ((w * 0.35) / d.scale),
              ];
            }),
            0.42,
            65,
          );
        });
      }
  }
  const [x, y] = e.motor,
    [rx, ry] = e.rear,
    [px, py] = e.pivot,
    [nx, ny] = e.neck;
  const body =
    e.profile === "gsx150" ? 27 : e.profile === "gixxer250" ? 37 : 33;
  b.mechanic("engine", () => {
    d.loft(
      "cast",
      [
        [x - 39, y - 2, y + 22, 18],
        [x - 23, y - 17, y + 32, 32],
        [x + 7, y - 19, y + 33, 37],
        [x + 34, y - 15, y + 26, 31],
        [x + 52, y - 6, y + 11, 22],
      ],
      0.59,
    );
    d.loft(
      "case",
      [
        [x - 17, y - 45, y + 4, 22],
        [x + 2, y - 55, y + 12, 29],
        [x + 22, y - 56, y + 9, body],
        [x + 39, y - 44, y - 9, 25],
      ],
      0.57,
    );
  });
  b.mechanic("engine-head", () => {
    d.loft(
      "cast",
      [
        [x - 15, y - 48, y - 42, 25],
        [x + 1, y - 59, y - 48, 29],
        [x + 25, y - 59, y - 47, 31],
        [x + 39, y - 46, y - 39, 27],
      ],
      0.47,
    );
  });
  const cooling = e.profile === "gixxer150" ? 8 : 4;
  for (const s of sides) {
    b.mechanic("engine-cover", () => {
      d.oval("cast", [x + 5, y + 10, s * 33], [23, 22, 8], [0, 0, 0.11]);
      d.oval("case", [x + 7, y + 11, s * 40], [16, 15, 5], [0, 0, 0.11]);
      for (let i = 0; i < 7; i++) {
        const a = (i * tau) / 7;
        d.disc(
          "alloy",
          x + 5 + 21 * Math.cos(a),
          y + 10 + 20 * Math.sin(a),
          s * 40,
          1.65,
          1.7,
          10,
        );
      }
    });
    b.mechanic("engine-head", () => {
      for (let i = 0; i < cooling; i++) {
        const z = s * (e.profile === "gixxer150" ? 30 : 28);
        d.tube(
          "case",
          [
            [x + 3, y - 44 + i * 3, z * 0.81],
            [x + 8, y - 45 + i * 3, z],
            [x + 24, y - 42 + i * 3, z],
            [x + 32, y - 39 + i * 3, z * 0.85],
          ],
          1.05,
          13,
        );
      }
    });
    b.mechanic("frame", () => {
      d.tube(
        "frame",
        [
          [px - 11, py + 7, s * 41],
          [px + 14, py - 40, s * 37],
          [x + 59, y - 39, s * 32],
          [nx, ny + 24, s * 24],
        ],
        4.6,
        26,
      );
      d.tube(
        "frame",
        [
          [e.tail[1][0], e.tail[1][2], s * 25],
          [px - 40, py - 60, s * 30],
          [px, py, s * 39],
        ],
        4.4,
        24,
      );
    });
    b.mechanic("swingarm", () => {
      d.skin(
        "case",
        [
          [rx - 9, ry - 9],
          [rx + 17, ry - 16],
          [px - 5, py - 10],
          [px + 14, py - 3],
          [px + 10, py + 10],
          [rx + 10, ry + 13],
          [rx - 8, ry + 10],
        ],
        s,
        (u) => 41 + (px - u) * 0.12,
        { thickness: 8, n: 5 },
      );
      d.disc("alloy", rx, ry, s * 52, 5.2, 4, 17);
      d.disc("alloy", px, py, s * 46, 6, 3.3, 17);
    });
    b.mechanic("footpegs", () => {
      d.rod(
        "alloy",
        [px + 5, py + 3, s * 39],
        [px + 1, py + 12, s * 63],
        3.1,
        2.7,
        14,
      );
    });
  }
  b.mechanic("rear-suspension", () => {
    d.rod("chrome", [px - 10, py - 67, 0], [px - 19, py - 3, 0], 4, 4, 16);
    d.tube(
      "spring",
      Array.from({ length: 61 }, (_, i) => {
        const t = i / 60,
          a = t * 8 * tau;
        return [
          px - 10 - t * 9 + 5.6 * Math.cos(a),
          py - 65 + t * 55,
          5.6 * Math.sin(a),
        ];
      }),
      1.2,
      66,
    );
  });
  const gsx = e.profile === "gsx150",
    end = [rx - 37, ry - (gsx ? 63 : 34), 41],
    head = [rx + 78, ry - (gsx ? 12 : 3), 45];
  b.mechanic("exhaust", () => {
    d.tube(
      "copper",
      [
        [x + 37, y - 28, 13],
        [x + 54, y - 13, 16],
        [x + 65, y + 23, 23],
        [x + 42, y + 34, 38],
        [x - 12, y + 33, 41],
        head,
      ],
      4.2,
      30,
    );
    d.rod("frame", end, head, gsx ? 13 : 15, gsx ? 8 : 12, 20);
    d.rod(
      "muffler",
      [end[0] - 5, end[1] - 2, 41],
      [end[0] + 20, end[1] + 12, 43],
      gsx ? 13.6 : 15.5,
      gsx ? 13 : 14,
      20,
    );
    for (let j = 0; j < 2; j++) {
      const shift = j * 8 - 4;
      d.rod(
        "shadow",
        [end[0] - 6, end[1] + shift, 41],
        [end[0] - 4, end[1] + shift, 41],
        4.2,
        4.2,
        17,
      );
    }
  });
  b.mechanic("drivetrain", () => {
    for (const line of [-1, 1])
      d.tube(
        "case",
        [
          [rx - 9, ry + line * 19, -48],
          [(px + rx) / 2, (py + ry) / 2 + line * 12, -45],
          [px + 10, py + line * 9, -42],
        ],
        1.5,
        18,
      );
  });
}

function controls(b, d, e) {
  const [fx, fy] = e.front,
    [nx, ny, w] = e.neck,
    [bx, by, span] = e.bar;
  const shell = (u, v, lift = 0) => {
    const a = v * (e.nose.length - 1),
      i = Math.min(e.nose.length - 2, Math.floor(a)),
      f = a - i;
    const [w, y, x] = e.nose[i].map((q, k) => q + (e.nose[i + 1][k] - q) * f);
    return [x + (1 - u * u) * 7 + lift, y + (u * u - 1) * 2, u * w];
  };
  d.grid("nose", 26, 30, (u, v) => shell(2 * u - 1, v));
  d.grid("black", 20, 21, (u, v) => shell(2 * u - 1, v, -11), "nose");
  for (const s of sides) {
    d.grid("nose", 4, 27, (u, v) => shell(s, v, -u * 11));
    d.grid(
      "shadow",
      14,
      14,
      (u, v) => shell(s * (0.07 + u * 0.79), 0.41 + 0.35 * v + u * 0.07, 1.65),
      "nose",
    );
    d.grid(
      "optic",
      13,
      13,
      (u, v) => shell(s * (0.1 + u * 0.73), 0.43 + 0.29 * v + u * 0.07, 3.2),
      "nose",
    );
    d.tube(
      "led",
      [
        [0.1, 0.51],
        [0.33, 0.52],
        [0.61, 0.57],
        [0.8, 0.62],
      ].map(([u, v]) => shell(s * u, v, 4.2)),
      0.9,
      16,
      "nose",
    );
    const fork = (t) => [fx + (nx - fx) * t, fy + (ny - fy) * t, s * w];
    b.mechanic("front-suspension", () => {
      d.rod("frame", fork(0.02), fork(0.46), 6.8, 6.7, 19);
      d.rod("chrome", fork(0.35), fork(0.93), 4.3, 4.3, 22);
      d.rod("case", fork(0.81), fork(1.01), 5.5, 5.6, 18);
      d.tube(
        "rubber",
        [
          [fx - 4, fy - 17, s * (w + 6)],
          [fx - 16, fy - 31, s * (w + 6)],
          fork(0.7),
          [nx - 11, ny - 1, s * 22],
        ],
        1.12,
        18,
      );
    });
    b.mechanic("handlebar", () => {
      d.tube(
        "black",
        [
          [nx - 12, ny - 4, 0],
          [bx + 2, by + 3, s * 31],
          [bx - 7, by + 5, s * span],
        ],
        3.2,
        19,
      );
      d.rod(
        "rubber",
        [bx - 2, by + 6, s * (span - 17)],
        [bx - 8, by + 5, s * (span + 5)],
        4.65,
        4.5,
        15,
      );
      d.rod(
        "alloy",
        [bx + 8, by + 9, s * (span - 16)],
        [bx + 3, by + 7, s * (span + 5)],
        1.7,
        1.3,
        12,
      );
    });
    const start = e.faired
      ? [nx + 29, ny - 16, s * 19]
      : [bx - 2, by + 3, s * (span - 7)];
    const end = e.faired
      ? [nx + 7, ny - 60, s * 60]
      : [bx - 3, by - 42, s * (span + 7)];
    b.mechanic(e.faired ? "nose" : "handlebar", () => {
      d.tube(
        "black",
        [
          start,
          [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2, end[2] - s * 5],
          end,
        ],
        1.8,
        17,
      );
      d.oval("black", end, [4.5, 8.4, 12.8], [0, s * 0.47, -0.25]);
      d.oval(
        "mirror",
        [end[0] - 2.5, end[1], end[2]],
        [2.5, 6.7, 11],
        [0, s * 0.47, -0.25],
      );
    });
  }
  b.mechanic("front-suspension", () => {
    d.rod("case", [nx, ny, -w], [nx, ny, w], 5.7, 5.6, 17);
  });
  b.mechanic("controls", () => {
    d.loft(
      "frame",
      [
        [bx + 4, by - 6, by + 14, 17],
        [bx + 17, by - 9, by + 14, 22],
        [bx + 29, by + 1, by + 17, 15],
      ],
      0.46,
    );
    d.grid("shadow", 5, 5, (u, v) => [
      bx + 8 + v * 20,
      by - 5 + v * 3,
      (2 * u - 1) * 16,
    ]);
  });
  if (e.screen)
    b.mechanic("windscreen", () => {
      d.grid(
        "glass",
        20,
        22,
        (u, v) => {
          const a = v * (e.screen.length - 1),
            i = Math.min(e.screen.length - 2, Math.floor(a)),
            f = a - i;
          const [w, y, x] = e.screen[i].map(
            (q, k) => q + (e.screen[i + 1][k] - q) * f,
          );
          return [
            x + (1 - (2 * u - 1) ** 2) * 4,
            y + 3 * (2 * u - 1) ** 2,
            (2 * u - 1) * w,
          ];
        },
        "nose",
      );
    });
}

function compactSportCooling(b, d, e) {
  if (e.profile === "gixxer150") return;
  const [x, y] = e.motor;
  const oil = e.profile === "gixxer250",
    width = oil ? 55 : 71,
    height = oil ? 27 : 51,
    cx = x + (oil ? 60 : 64),
    top = y - (oil ? 73 : 83);
  b.mechanic(oil ? "oil-cooler" : "radiator", () => {
    const face = (u, v, offset = 0) => [
      cx - 10 * v - 3.4 * (2 * u - 1) ** 2 + offset,
      top + height * v,
      (u - 0.5) * width,
    ];
    d.grid("case", 16, 16, face);
    d.grid("black", 16, 16, (u, v) => face(u, v, -4));
    for (let i = 1; i < (oil ? 8 : 15); i++) {
      const row = i / (oil ? 8 : 15);
      d.tube(
        "black",
        [0.02, 0.25, 0.5, 0.75, 0.98].map((u) => face(u, row, 0.7)),
        0.55,
        12,
      );
    }
    for (const u of [0, 1]) {
      const side = u * 2 - 1;
      d.rod("case", face(u, 0), face(u, 1), 3.45, 3.85, 13);
      d.tube(
        "rubber",
        [
          face(u, 0.8, -3),
          [cx - 20, top + height, side * width * 0.41],
          [x + 32, y - 47, side * 21],
          [x + 19, y - 41, side * 21],
        ],
        oil ? 1.7 : 2.7,
        22,
      );
    }
  });
}

export function buildSuzukiSmallSportModel(model) {
  const e = smallSuzukiEditions[model.id],
    b = studioBuilder(),
    d = studioProfile(b, e);
  declare(b, e);
  mechanism(b, d, e);
  compactSportCooling(b, d, e);
  surfaces(b, d, e);
  controls(b, d, e);
  b.finish();
  b.root.name = `Suzuki ${model.model} 2027 · Colombia`;
  return {
    root: b.root,
    parts: b.parts,
    dispose: b.dispose,
    studioLighting: "neutral",
    description: `${b.root.name}. Perfil, carenado, asiento, escape y ópticas cotejados con la foto colombiana. Batalla de ${Math.round(e.wheelbase * 1000)} mm. Grosor de las cavidades y componentes ocultos estimado.`,
  };
}
