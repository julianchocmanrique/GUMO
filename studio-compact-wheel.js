import * as THREE from "./vendor/three.module.js";
import { tau } from "./kove-450-rally-geometry.js";

// Small-wheel alloy assemblies share tire construction, while each edition
// sets its own bead, section, arms and brake type.
export function studioCompactWheel(
  b,
  d,
  {
    front,
    x,
    y,
    width,
    aspect,
    inches,
    spokes = 5,
    disc = 0,
    drum = 0,
    split = false,
    rotorSide = 1,
  },
) {
  const rim = front ? "front-rim" : "rear-rim";
  const wheel = front ? "front-wheel" : "rear-wheel";
  const brake = front ? "front" : "rear";
  const bead = (0.0127 * inches) / d.scale,
    half = width / 2 / d.scale,
    h = (width * aspect) / d.scale;
  const radius = bead + h,
    bed = half * 0.73,
    hub = bead * 0.22;
  const circle = (r, a, z = 0) => [x + r * Math.cos(a), y - r * Math.sin(a), z];
  const ring = (key, profile) => {
    const g = new THREE.LatheGeometry(
      profile.map(([r, z]) => new THREE.Vector2(r * d.scale, z * d.scale)),
      76,
    );
    g.rotateX(Math.PI / 2);
    const mesh = b.add(key, g);
    mesh.position.copy(d.point([x, y]));
  };
  b.mechanic(wheel, () => {
    const tireId = brake + "-tire";
    b.mechanic(tireId, () =>
      ring("tire", [
        [bead, -half * 0.73],
        [bead + h * 0.18, -half * 0.92],
        [bead + h * 0.42, -half],
        [bead + h * 0.74, -half * 0.84],
        [bead + h * 0.95, -half * 0.49],
        [radius, 0],
        [bead + h * 0.95, half * 0.49],
        [bead + h * 0.74, half * 0.84],
        [bead + h * 0.42, half],
        [bead + h * 0.18, half * 0.92],
        [bead, half * 0.73],
        [bead, -half * 0.73],
      ]),
    );
    ring(rim, [
      [bead, -bed],
      [bead + 1.2, -bed],
      [bead + 1.4, -bed + 2],
      [bead - 2, -bed + 3],
      [bead - 4, -bed * 0.46],
      [bead - 4, bed * 0.46],
      [bead - 2, bed - 3],
      [bead + 1.2, bed - 2],
      [bead, bed],
      [bead - 3, bed],
      [bead - 6, 0],
      [bead - 3, -bed],
      [bead, -bed],
    ]);
    d.disc(rim, x, y, 0, hub, bed * 1.85, 30);
    for (let i = 0; i < spokes; i++) {
      const a = (i * tau) / spokes;
      const join = circle(bead * 0.56, a + 0.07);
      d.rod(rim, circle(hub * 0.83, a), join, 2.15, 1.8, 9);
      for (const dir of split ? [-1, 1] : [0])
        d.rod(rim, join, circle(bead - 3, a + 0.18 + dir * 0.15), 1.7, 2, 9);
    }
    for (const s of [-1, 1]) {
      d.disc("hardware", x, y, s * (bed + 1.1), hub * 0.5, 2.6, 18);
      for (let i = 0; i < 30; i++) {
        const a = (tau * (i + (s === 1 ? 0.36 : 0))) / 30;
        b.mechanic(tireId, () =>
          d.tube(
            "tread",
            [
              circle(radius - 0.06, a, s * half * 0.15),
              circle(radius - h * 0.057, a + 0.065, s * half * 0.39),
              circle(radius - h * 0.159, a + 0.112, s * half * 0.62),
            ],
            0.21,
            5,
          ),
        );
      }
    }
  });
  if (!disc) {
    b.mechanic(`${brake}-drum`, () => {
      const side = bed * 0.95;
      const radius = drum ? drum / 2 / d.scale : bead * 0.35;
      d.disc("carrier", x, y, bed * 0.49, radius, bed * 1.73, 28);
      d.disc("carrier", x, y, side + 0.6, radius * 0.87, 1.7, 28);
      d.rod(
        "hardware",
        [x - radius * 0.81, y + radius * 0.14, side + 1.1],
        [x - radius * 1.07, y - radius * 0.36, side + 2.3],
        0.85,
        1.1,
        9,
      );
    });
    return;
  }
  const outer = disc / 2 / d.scale,
    inner = outer * 0.76,
    z = rotorSide * (bed + 2.2);
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outer * d.scale, 0, tau, false);
  const bore = new THREE.Path();
  bore.absarc(0, 0, inner * d.scale, 0, tau, true);
  shape.holes.push(bore);
  for (let i = 0; i < 30; i++) {
    const a = (i * tau) / 30,
      r = (outer - inner) * (i % 2 ? 0.62 : 0.39) + inner;
    const hole = new THREE.Path();
    hole.absarc(
      r * d.scale * Math.cos(a),
      r * d.scale * Math.sin(a),
      Math.min(0.0029, (outer - inner) * 0.16 * d.scale),
      0,
      tau,
      true,
    );
    shape.holes.push(hole);
  }
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.0015,
    curveSegments: 5,
    bevelEnabled: false,
  });
  b.mechanic(`${brake}-disc`, () => {
    b.add("rotor", geometry).position.copy(d.point([x, y, z]));
    for (let i = 0; i < 5; i++) {
      const a = (i * tau) / 5;
      d.rod(
        "carrier",
        circle(hub * 0.7, a, z),
        circle(inner + 1, a + 0.22, z),
        1.65,
        1.8,
        9,
      );
      const [px, py] = circle(inner + 1, a + 0.22, z);
      d.disc("hardware", px, py, z + rotorSide * 0.4, 1.3, 1.5, 10);
    }
  });
  const [px, py] = circle(outer * 0.91, front ? -0.64 : 0.92, z);
  b.mechanic(`${brake}-caliper`, () => {
    d.oval(
      "carrier",
      [px, py, z + rotorSide * 2],
      [4.2, 6.9, 3.2],
      [0, 0, 0.25],
    );
    for (const offset of [-3.2, 3.2])
      d.disc("hardware", px, py + offset, z + rotorSide * 4.8, 0.88, 1.3, 9);
  });
}
