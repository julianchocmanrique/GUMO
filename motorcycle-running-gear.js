// The wheel locations and sidewall dimensions come from the active edition.
// All coordinates use the same scale as its chassis (two units per metre).
const tau = Math.PI * 2;

function rearWheelGuard(b, p, tire) {
  const rows = 22,
    cols = 10,
    vertices = [],
    faces = [];
  const radius = tire.r + (p.dirt ? 0.13 : 0.045);
  const extent = p.classic || p.step ? 2.83 : p.dirt ? 1.91 : 1.72;
  for (let i = 0; i <= rows; i++) {
    const along = i / rows;
    const a = 0.3 + (extent - 0.3) * along;
    for (let j = 0; j <= cols; j++) {
      const cross = (j / cols - 0.5) * 2;
      const crown =
        radius +
        0.023 * (1 - cross * cross) -
        0.028 * Math.pow(Math.abs(cross), 5);
      vertices.push(
        p.rearX + Math.cos(a) * crown,
        tire.r + Math.sin(a) * crown,
        tire.w * 1.07 * cross,
      );
      if (i < rows && j < cols) {
        const k = i * (cols + 1) + j;
        faces.push(k, k + cols + 1, k + 1, k + 1, k + cols + 1, k + cols + 2);
      }
    }
  }
  b.surface("undertray", vertices, faces);
}

function chainHardware(b, p, t) {
  const z = -(t.w + 0.067),
    rear = p.rearX;
  const radius = p.dirt ? 0.203 : 0.176;
  b.torus("chain", rear, t.r, z, radius, 0.013);
  for (let j = 0; j < 32; j++) {
    const a = (tau * j) / 32;
    const tooth = b.box(
      "chain",
      [rear + Math.cos(a) * radius, t.r + Math.sin(a) * radius, z],
      [0.021, 0.021, 0.016],
    );
    tooth.rotation.z = a;
  }
  for (let j = 0; j < 6; j++) {
    const a = (tau * j) / 6;
    b.cyl(
      "silver",
      rear + Math.cos(a) * radius * 0.63,
      t.r + Math.sin(a) * radius * 0.63,
      z - 0.019,
      0.013,
      0.015,
      6,
    );
  }
  const front = -0.25;
  for (const side of [-1, 1]) {
    const y0 = t.r + side * 0.176,
      y1 = 0.77 + side * 0.057;
    for (let i = 0; i < 30; i++) {
      const f = (i + 0.5) / 30,
        x = rear + (front - rear) * f,
        y = y0 + (y1 - y0) * f;
      b.cyl("roller", x, y, z - 0.011, 0.008, 0.014, 8);
    }
  }
  b.panel(
    "undertray",
    -1,
    [
      [rear + 0.1, t.r + 0.206],
      [rear + 0.16, t.r + 0.245],
      [-0.42, 0.89],
      [-0.37, 0.836],
      [rear + 0.24, t.r + 0.2],
    ],
    Math.abs(z),
    { bevel: 0.004, thickness: 0.012 },
  );
  const heelZ = t.w + 0.041;
  for (const s of [-1, 1]) {
    b.panel(
      "dark",
      s,
      [
        [rear - 0.077, t.r - 0.044],
        [rear + 0.16, t.r - 0.039],
        [rear + 0.18, t.r + 0.041],
        [rear - 0.058, t.r + 0.066],
      ],
      heelZ,
      { bevel: 0.006, thickness: 0.024 },
    );
    b.cyl("silver", rear, t.r, s * (heelZ + 0.027), 0.036, 0.018, 6);
  }
}

function sideEquipment(b, p) {
  const deck = p.seat,
    open = p.classic || p.dirt;
  const w = open ? 0.168 : 0.221;
  // The airbox lives between the rails. The rear tapers to leave clearance for the tyre.
  b.shell(
    "undertray",
    [
      [-1.3, deck + 0.018, 0.018, 0.066],
      [-1.04, deck - 0.012, 0.062, w * 0.75],
      [-0.84, deck - 0.034, 0.095, w * 0.97],
      [-0.64, deck - 0.1, 0.156, w],
      [-0.45, deck - 0.13, 0.161, w],
      [-0.25, deck - 0.12, 0.147, w * 0.88],
      [-0.13, deck - 0.077, 0.076, w * 0.66],
    ],
    0.61,
  );
  for (const s of [-1, 1]) {
    const sideZ = s * (w + 0.02);
    b.panel(
      "undertray",
      s,
      [
        [-0.85, deck - 0.018],
        [-0.66, deck + 0.003],
        [-0.34, deck - 0.035],
        [-0.23, deck - 0.23],
        [-0.42, deck - 0.327],
        [-0.62, deck - 0.178],
      ],
      w + 0.009,
      { thickness: 0.011, bevel: 0.009 },
    );
    b.rod(
      "dark",
      [-0.75, deck - 0.063, sideZ],
      [-0.29, deck - 0.205, sideZ],
      0.012,
      0.014,
      8,
    );
    b.tube(
      "rubber",
      [
        [-0.51, deck - 0.15, sideZ],
        [-0.35, 1.3, sideZ],
        [-0.22, 1.34, sideZ * 0.88],
        [-0.11, 1.29, sideZ * 0.86],
      ],
      0.014,
      14,
    );
    if (!open) {
      // Cast rearsets with a through-hole, folding footrest and heel plate.
      const peg = [-0.39, 0.78, s * 0.389];
      b.panel(
        "alloy",
        s,
        [
          [-0.51, 0.98],
          [-0.37, 1.045],
          [-0.28, 0.976],
          [-0.363, 0.75],
          [-0.454, 0.734],
          [-0.493, 0.793],
        ],
        0.292,
        {
          vents: [
            [
              [-0.453, 0.937],
              [-0.361, 0.955],
              [-0.416, 0.831],
            ],
          ],
          bevel: 0.007,
          thickness: 0.018,
          round: 0.12,
        },
      );
      b.panel(
        "steel",
        s,
        [
          [-0.502, 0.96],
          [-0.6, 1.118],
          [-0.507, 1.133],
          [-0.394, 1.01],
        ],
        0.31,
        { bevel: 0.006, thickness: 0.009 },
      );
      b.rod("alloy", [-0.405, 0.791, s * 0.312], peg, 0.026, 0.023, 12);
      for (let i = 0; i < 6; i++)
        b.cyl(
          "steel",
          peg[0],
          peg[1],
          s * (0.394 + 0.013 * i),
          0.028,
          0.009,
          12,
        );
      b.cyl("silver", -0.344, 0.978, s * 0.324, 0.018, 0.015, 6);
      b.cyl("dark", -0.463, 0.92, s * 0.323, 0.012, 0.014, 6);
    }
  }
  // Retracted sidestand on the chain side.
  b.rod("dark", [-0.37, 0.68, -0.255], [-0.89, 0.61, -0.286], 0.023, 0.017, 12);
  b.box("dark", [-0.9, 0.608, -0.286], [0.074, 0.021, 0.072], -0.1);
  b.tube(
    "steel",
    [
      [-0.89, 0.615, -0.28],
      [-0.85, 0.62, -0.34],
      [-0.82, 0.618, -0.352],
    ],
    0.009,
    9,
  );
}

function crankcaseDetails(b, p) {
  const scale =
    p.cc <= 170 ? 0.74 : p.cc <= 400 ? 0.84 : p.cc > 1100 ? 1.07 : 1;
  const w = 0.31 * scale;
  b.shell(
    "dark",
    [
      [-0.27, 0.74, 0.04, w * 0.82],
      [-0.2, 0.695, 0.085, w * 0.85],
      [-0.11, 0.658, 0.115, w * 0.83],
      [0.16, 0.673, 0.11, w * 0.83],
      [0.25, 0.732, 0.072, w * 0.77],
      [0.29, 0.78, 0.037, w * 0.67],
    ],
    0.52,
  );
  for (let i = 0; i < 7; i++) {
    const x = -0.16 + 0.051 * i;
    b.box("engine", [x, 0.607, 0], [0.014, 0.11, w * 1.54], 0.1);
  }
  for (const s of [-1, 1]) {
    const pos = s * (w + 0.04),
      rr = (s === 1 ? 0.183 : 0.148) * scale;
    b.ball("engine", [-0.106, 0.87, pos], [rr * 0.76, rr * 0.71, 0.022]);
    b.ball(
      "engine",
      [0.174, 0.9, s * w],
      [0.092 * scale, 0.083 * scale, 0.039],
    );
    for (let i = 0; i < 4; i++)
      b.rod(
        "engine",
        [-0.205 + 0.034 * i, 0.865 + 0.025 * i, pos],
        [-0.095 + 0.028 * i, 0.771 + 0.021 * i, pos + s * 0.007],
        0.008,
        0.009,
        8,
      );
    b.cyl("dark", 0.141, 0.99, s * (w + 0.009), 0.028, 0.026, 12);
    b.cyl("alloy", 0.14, 0.989, s * (w + 0.028), 0.019, 0.015, 8);
    b.cyl("steel", -0.263, 0.952, s * (w + 0.006), 0.017, 0.015, 6);
    b.cyl("silver", 0.184, 0.868, s * (w + 0.025), 0.011, 0.012, 6);
  }
  b.tube(
    "rubber",
    [
      [-0.09, 1.32, -w * 0.82],
      [-0.205, 1.35, -w],
      [-0.3, 1.24, -w * 0.96],
      [-0.235, 1.11, -w * 0.95],
      [-0.2, 1.04, -w * 0.93],
    ],
    0.015,
    16,
  );
}

export function addRunningGear(b, p, wheels) {
  b.mat("undertray", 0x22272b, 0.2, 0.54, { side: 2 });
  b.mat("alloy", 0x9b9d99, 0.78, 0.32, { side: 2 });
  b.mat("roller", 0xa7a195, 0.73, 0.41);
  rearWheelGuard(b, p, wheels.rt);
  if (!p.step) {
    sideEquipment(b, p);
    crankcaseDetails(b, p);
  }
  if (
    (!p.step || p.f === "underbone") &&
    p.brand !== "BMW" &&
    p.finalDrive !== "belt"
  )
    chainHardware(b, p, wheels.rt);
}
