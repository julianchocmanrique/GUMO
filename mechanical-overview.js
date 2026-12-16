import { Vector3 } from "./vendor/three.module.js";

// Directions use the model's mounted axes. Brake discs and pinzas follow
// their own wheel in this view, and remain individually selectable in Despiece.
const frontWheel = [0.45, -0.2, 0];
const rearWheel = [-0.44, -0.2, 0];
const offsets = {
  nose: [0.61, 0.35, 0],
  windscreen: [0.5, 0.68, 0],
  headlights: [0.66, 0.02, 0],
  "left-panel": [-0.11, 0.21, -0.61],
  "right-panel": [-0.11, 0.21, 0.61],
  floor: [0, 0.3, 0.5],
  belly: [0.07, -0.34, -0.53],
  tank: [0.08, 0.7, -0.02],
  seat: [-0.21, 0.59, 0],
  tail: [-0.44, 0.36, 0],
  "fuel-cap": [-0.44, 0.36, 0],
  "case-left": [-0.3, 0.27, -0.6],
  "case-right": [-0.3, 0.27, 0.6],
  "top-case": [-0.5, 0.56, 0],
  fender: [0.44, 0.19, 0.26],
  "rear-fender": [-0.56, 0.17, 0],
  controls: [0.1, 0.59, 0.2],
  handlebar: [0.1, 0.59, 0.2],
  footpegs: [-0.06, -0.12, 0.25],
  engine: [0.01, -0.26, 0.24],
  "engine-head": [0.01, -0.26, 0.24],
  "engine-cover": [0.01, -0.26, 0.24],
  intake: [0, 0.3, -0.25],
  cooling: [0.35, 0.15, -0.39],
  radiator: [0.35, 0.15, -0.39],
  "left-radiator": [0.3, 0.13, -0.46],
  "right-radiator": [0.33, 0.04, 0.39],
  "oil-cooler": [0.34, -0.13, -0.37],
  "cooling-fan": [0.19, 0.04, -0.41],
  "left-cooling-fan": [0.18, 0.13, -0.46],
  "right-cooling-fan": [0.19, 0.04, 0.32],
  "mechanical-fan": [-0.03, -0.04, 0.44],
  "radiator-cover": [-0.04, 0.12, 0.65],
  "coolant-hoses": [0.05, -0.07, -0.37],
  exhaust: [-0.26, -0.31, 0.52],
  muffler: [-0.26, -0.31, 0.52],
  headers: [0.17, -0.31, 0.42],
  "front-suspension": [0.29, 0.04, 0.12],
  "rear-suspension": [-0.1, 0.22, 0.32],
  swingarm: [-0.27, -0.05, 0.21],
  drivetrain: [-0.26, -0.12, -0.23],
  cvt: [-0.26, -0.12, -0.23],
  "front-wheel": frontWheel,
  "front-brake": frontWheel,
  "front-disc": frontWheel,
  "front-disc-left": frontWheel,
  "front-disc-right": frontWheel,
  "front-caliper": frontWheel,
  "front-caliper-left": frontWheel,
  "front-caliper-right": frontWheel,
  "rear-wheel": rearWheel,
  "rear-brake": rearWheel,
  "rear-disc": rearWheel,
  "rear-caliper": rearWheel,
  "rear-drum": rearWheel,
};

export function assemblyOffsets(groups, size, category) {
  const scale = new Vector3(
    size.x * 0.47,
    size.y * 0.91,
    Math.max(size.z, size.x * 0.31),
  );
  const directions = { ...offsets };
  if (/scooter/i.test(category)) {
    for (const id of [
      "cvt",
      "drivetrain",
      "engine",
      "engine-head",
      "engine-cover",
    ])
      directions[id] = [-0.14, -0.25, 0.31];
    directions.floor = [0.14, 0.46, 0.37];
    directions["mechanical-fan"] = [-0.03, -0.04, 0.52];
    if (groups.has("radiator-cover")) directions.radiator = [-0.06, 0.03, 0.64];
  }
  return new Map(
    Object.entries(directions)
      .filter(([id]) => groups.has(id))
      .map(([id, direction]) => [
        id,
        new Vector3(...direction).multiply(scale),
      ]),
  );
}
