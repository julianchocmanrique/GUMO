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
  "front-tire": frontWheel,
  "front-rim": frontWheel,
  "front-brake": frontWheel,
  "front-disc": frontWheel,
  "front-disc-left": frontWheel,
  "front-disc-right": frontWheel,
  "front-caliper": frontWheel,
  "front-caliper-left": frontWheel,
  "front-caliper-right": frontWheel,
  "rear-wheel": rearWheel,
  "rear-tire": rearWheel,
  "rear-rim": rearWheel,
  "rear-brake": rearWheel,
  "rear-disc": rearWheel,
  "rear-caliper": rearWheel,
  "rear-drum": rearWheel,
};

const body = [
  "nose",
  "windscreen",
  "headlights",
  "left-panel",
  "right-panel",
  "floor",
  "belly",
  "tank",
  "seat",
  "tail",
  "fuel-cap",
  "case-left",
  "case-right",
  "top-case",
  "fender",
  "rear-fender",
];
const engine = [
  "engine",
  "engine-head",
  "engine-cover",
  "intake",
  "cooling",
  "radiator",
  "left-radiator",
  "right-radiator",
  "oil-cooler",
  "cooling-fan",
  "left-cooling-fan",
  "right-cooling-fan",
  "mechanical-fan",
  "radiator-cover",
  "coolant-hoses",
  "exhaust",
  "muffler",
  "headers",
  "drivetrain",
  "cvt",
  "left-panel",
  "right-panel",
  "belly",
  "floor",
  "seat",
  "tank",
];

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

function wheelOffsets(groups, size, end) {
  const lateral = Math.max(size.z, size.x * 0.3);
  const forward = end === "front" ? 1 : -1;
  const vectors = {
    tire: [0.13 * forward, 0.13, -0.7],
    rim: [0.05 * forward, -0.08, 0.42],
    wheel: [0, 0, 0.15],
    brake: [0.09 * forward, 0.07, 0.67],
    disc: [0.08 * forward, 0.13, 0.84],
    "disc-left": [0.1 * forward, 0.04, -0.32],
    "disc-right": [0.08 * forward, 0.13, 0.84],
    caliper: [0.21 * forward, 0.23, 0.71],
    "caliper-left": [0.18 * forward, 0.25, -0.43],
    "caliper-right": [0.21 * forward, 0.26, 0.71],
    drum: [0.08 * forward, 0.15, 0.81],
  };
  return new Map(
    Object.entries(vectors).flatMap(([part, [x, y, z]]) => {
      const id = end + "-" + part;
      return groups.has(id)
        ? [[id, new Vector3(x * size.x, y * size.y, z * lateral)]]
        : [];
    }),
  );
}

export function assemblyViews(groups, size, category) {
  const all = assemblyOffsets(groups, size, category);
  const subset = (ids) =>
    new Map(ids.filter((id) => all.has(id)).map((id) => [id, all.get(id)]));
  const wheels = (end) => {
    const offsets = wheelOffsets(groups, size, end);
    return [...offsets.keys()].some(
      (id) =>
        id === end + "-tire" || id.includes("-disc") || id.endsWith("-drum"),
    )
      ? offsets
      : new Map();
  };
  return new Map(
    [
      [
        "all",
        {
          label: "Moto completa",
          offsets: all,
          direction: new Vector3(0.25, 0.32, 1),
        },
      ],
      [
        "body",
        {
          label: "Carrocería",
          offsets: subset(body),
          direction: new Vector3(0.46, 0.49, 1),
        },
      ],
      [
        "engine",
        {
          label: "Motor y sistemas",
          offsets: subset(engine),
          direction: new Vector3(0.42, 0.34, 1),
        },
      ],
      [
        "front",
        {
          label: "Rueda y freno delanteros",
          offsets: wheels("front"),
          direction: new Vector3(1, 0.31, 0.9),
        },
      ],
      [
        "rear",
        {
          label: "Rueda y freno traseros",
          offsets: wheels("rear"),
          direction: new Vector3(-1, 0.31, 0.9),
        },
      ],
    ].filter(([, view]) => view.offsets.size),
  );
}
