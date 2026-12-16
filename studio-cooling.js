import * as THREE from "./vendor/three.module.js";

// Local cooling coordinates are depth, vertical distance down, and rider-right.
function surface(b, material, point, columns, rows) {
  const positions = [];
  const indices = [];
  for (let row = 0; row <= rows; row++)
    for (let col = 0; col <= columns; col++) {
      positions.push(...point(col / columns, row / rows).toArray());
      if (col < columns && row < rows) {
        const i = row * (columns + 1) + col;
        const next = i + columns + 1;
        indices.push(i, i + 1, next, i + 1, next + 1, next);
      }
    }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  b.add(material, geometry);
}

export function radiatorCore(b, { at, width, height, depth, rows }) {
  const sheet = (material, x, y, thickness) =>
    surface(
      b,
      material,
      (u, v) => at(x, y + thickness * v, (u - 0.5) * width),
      16,
      1,
    );
  for (const side of [-1, 1]) {
    const x = (depth / 2) * side;
    sheet("cool-core", x, -height / 2, height);
    for (let row = 0; row < rows; row++) {
      const y = ((row + 0.5) / rows - 0.5) * height;
      sheet("cool-fin", x + side * 0.35, y, (height / rows) * 0.27);
    }
  }
  for (const y of [-height / 2, height / 2])
    surface(
      b,
      "cool-rail",
      (u, v) => at((v - 0.5) * depth, y, (u - 0.5) * width),
      16,
      1,
    );
}

export function coolingMaterials(b) {
  b.material("cool-core", 0x20262b, 0.69, 0.62);
  b.material("cool-fin", 0x677279, 0.73, 0.51);
  b.material("cool-rail", 0x424b50, 0.66, 0.46);
  b.material("cool-blade", 0x252b2d, 0.08, 0.45);
  b.material("cool-shroud", 0x14181a, 0.13, 0.68);
}

export function coolingFan(b, { at, rod, radius, blades, motor = true }) {
  const polar = (r, angle, depth = 0) =>
    at(depth, r * Math.sin(angle), r * Math.cos(angle));
  const turn = 2 * Math.PI;
  surface(
    b,
    "cool-shroud",
    (u, v) => polar(radius * (0.91 + 0.09 * v), u * turn, -1.4),
    48,
    1,
  );
  surface(
    b,
    "cool-shroud",
    (u, v) => polar(radius, u * turn, -4.2 + 4.2 * v),
    48,
    1,
  );
  for (let blade = 0; blade < blades; blade++) {
    const start = (blade / blades) * turn;
    surface(
      b,
      "cool-blade",
      (u, v) => {
        const radiusAt = radius * (0.26 + 0.62 * u);
        const angle = start + 0.64 * u ** 1.3 + (v - 0.5) * (0.65 - 0.19 * u);
        return polar(
          radiusAt,
          angle,
          0.6 * (v - 0.5) + 1.47 * Math.sin(Math.PI * u),
        );
      },
      10,
      4,
    );
  }
  rod("cool-rail", [0, 0, 0], [-6, 0, 0], radius * 0.28);
  if (!motor) return;
  rod("cool-shroud", [-6, 0, 0], [-8, 0, 0], radius * 0.24);
  for (const a of [0.56, 2.65, 4.75]) {
    const dy = radius * Math.sin(a);
    const dz = radius * Math.cos(a);
    rod("cool-rail", [-7, 0, 0], [-4, dy, dz], radius * 0.049);
    rod("cool-rail", [-5, dy, dz], [0, dy, dz], radius * 0.1);
  }
}
