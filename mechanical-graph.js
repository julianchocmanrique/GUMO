import { Box3, Group, Matrix4, Vector3 } from "./vendor/three.module.js";
import { componentForPaint } from "./mechanical-tags.js";

// Logical parents collect separately movable, explicitly tagged geometry.
const definitions = {
  body: ["Carrocería", null, "carenado pastas plásticos"],
  "left-panel": [
    "Carenado izquierdo",
    "body",
    "pasta izquierda lateral izquierdo",
  ],
  "right-panel": ["Carenado derecho", "body", "pasta derecha lateral derecho"],
  nose: ["Frontal", "body", "máscara careta pico"],
  windscreen: ["Cúpula", "nose", "parabrisas pantalla"],
  headlights: ["Ópticas delanteras", "nose", "faros focos luces reflectores"],
  tail: ["Colín", "body", "cola carenado trasero"],
  belly: ["Quilla", "body", "faldón inferior protector inferior"],
  seat: ["Asiento", "body", "sillín tapizado"],
  fender: ["Guardabarros delantero", "body", "guardafango salpicadera"],
  "rear-fender": [
    "Guardabarros trasero",
    "body",
    "guardafango trasero portaplaca",
  ],
  floor: ["Plataforma", "body", "piso cubierta central"],
  "case-left": ["Maleta izquierda", "body", "equipaje izquierdo"],
  "case-right": ["Maleta derecha", "body", "equipaje derecho"],
  "top-case": ["Baúl", "body", "maleta superior baúl equipaje"],
  tank: ["Depósito", null, "tanque combustible gasolina"],
  "fuel-cap": ["Tapa de combustible", "tail", "tapón de combustible gasolina"],
  frame: ["Chasis", null, "bastidor estructura"],
  controls: ["Mandos", null, "manillar manubrio tablero espejos"],
  handlebar: ["Manillar", "controls", "manubrio dirección"],
  footpegs: ["Reposapiés", null, "estribera posapiés"],
  engine: ["Motor", null, "propulsor motor completo bloque"],
  "engine-head": ["Culata", "engine", "cabeza tapa de cilindros"],
  "engine-cover": [
    "Tapa del motor",
    "engine",
    "carcasa cárter carter tapa lateral",
  ],
  intake: ["Admisión", "engine", "caja de aire airbox toma de aire"],
  cooling: ["Refrigeración", null, "enfriamiento radiador"],
  radiator: [
    "Radiador",
    "cooling",
    "radiador de agua radiador de refrigerante",
  ],
  "left-radiator": ["Radiador izquierdo", "cooling", "radiador izquierdo"],
  "right-radiator": ["Radiador derecho", "cooling", "radiador derecho"],
  "oil-cooler": ["Enfriador de aceite", "cooling", "radiador de aceite"],
  "cooling-fan": [
    "Electroventilador",
    "cooling",
    "ventilador ventiladores soplador",
  ],
  "left-cooling-fan": [
    "Electroventilador izquierdo",
    "cooling-fan",
    "ventilador izquierdo",
  ],
  "right-cooling-fan": [
    "Electroventilador derecho",
    "cooling-fan",
    "ventilador derecho",
  ],
  "mechanical-fan": [
    "Ventilador de refrigeración",
    "cooling",
    "ventilador rotor aspas",
  ],
  "radiator-cover": [
    "Cubierta del radiador",
    "cooling",
    "rejilla protector radiador",
  ],
  "coolant-hoses": [
    "Mangueras del radiador",
    "cooling",
    "manguera manguitos conductos refrigerante",
  ],
  exhaust: ["Escape", null, "sistema de escape tubo de escape colector"],
  headers: ["Colectores de escape", "exhaust", "colector tubos cabeceras"],
  muffler: ["Silenciador", "exhaust", "mofle protector de escape exosto"],
  "front-suspension": [
    "Suspensión delantera",
    null,
    "horquilla botellas barras telescópicas",
  ],
  "rear-suspension": [
    "Suspensión trasera",
    null,
    "amortiguador amortiguador trasero resorte",
  ],
  swingarm: ["Basculante", null, "brazo oscilante monobrazo"],
  drivetrain: [
    "Transmisión final",
    null,
    "transmisión cadena correa cardán corona",
  ],
  cvt: ["Conjunto CVT", "drivetrain", "variador transmisión automática"],
  "front-wheel": ["Rueda delantera", null, "llanta delantera rueda frontal"],
  "rear-wheel": ["Rueda trasera", null, "llanta trasera rueda posterior"],
  "front-tire": ["Neumático delantero", "front-wheel", "goma caucho cubierta"],
  "rear-tire": ["Neumático trasero", "rear-wheel", "goma caucho cubierta"],
  "front-rim": ["Rin delantero", "front-wheel", "aro rueda delantera"],
  "rear-rim": ["Rin trasero", "rear-wheel", "aro rueda trasera"],
  "front-brake": ["Freno delantero", "front-wheel", "frenos delanteros"],
  "rear-brake": ["Freno trasero", "rear-wheel", "frenos traseros"],
  "front-disc": [
    "Disco delantero",
    "front-brake",
    "disco de freno delantero rotor delantero",
  ],
  "front-disc-left": [
    "Disco delantero izquierdo",
    "front-disc",
    "disco izquierdo",
  ],
  "front-disc-right": [
    "Disco delantero derecho",
    "front-disc",
    "disco derecho",
  ],
  "rear-disc": [
    "Disco trasero",
    "rear-brake",
    "disco de freno trasero rotor trasero",
  ],
  "front-caliper": [
    "Pinza delantera",
    "front-brake",
    "cáliper delantero mordaza delantera",
  ],
  "front-caliper-left": [
    "Pinza delantera izquierda",
    "front-caliper",
    "cáliper izquierdo",
  ],
  "front-caliper-right": [
    "Pinza delantera derecha",
    "front-caliper",
    "cáliper derecho",
  ],
  "rear-caliper": [
    "Pinza trasera",
    "rear-brake",
    "cáliper trasero mordaza trasera",
  ],
  "rear-drum": [
    "Tambor trasero",
    "rear-brake",
    "freno de tambor trasero campana trasera",
  ],
};
const internal = [
  ["piston", "Pistón", "pistones émbolo"],
  ["crankshaft", "Cigüeñal", "cigueñal ciguenal eje de manivela"],
  ["connecting-rod", "Biela", "bielas"],
  ["camshaft", "Árbol de levas", "eje de levas árboles de levas"],
  ["valves", "Válvulas", "válvula valvula válvulas de admisión"],
];
const graphByRoot = new WeakMap();
const componentSpecs = {
  "front-tire": /(?:llanta|neumático).*delanter/i,
  "rear-tire": /(?:llanta|neumático).*traser/i,
  "front-brake": /freno.*delanter/i,
  "rear-brake": /freno.*traser/i,
};
const fans = ["cooling-fan", "left-cooling-fan", "right-cooling-fan"];

function formGroups(root) {
  const groups = new Map(),
    assignments = [],
    records = new Map();
  root.updateWorldMatrix(true, true);
  const inverse = new Matrix4().copy(root.matrixWorld).invert();
  function index(node, inherited) {
    const explicit =
      node.userData.mechanicalId || componentForPaint(node.userData.paintId);
    const id = Object.hasOwn(definitions, explicit) ? explicit : inherited;
    let uniform = true;
    for (const child of node.children) {
      const branch = index(child, id);
      uniform = uniform && branch.id === id && branch.uniform;
    }
    const record = { id, uniform };
    records.set(node, record);
    return record;
  }
  function collect(node) {
    const { id, uniform } = records.get(node);
    if ((uniform || node.isMesh) && !node.isLight) {
      assignments.push({
        id,
        node,
        parentPose:
          node.parent === root
            ? null
            : new Matrix4().multiplyMatrices(inverse, node.parent.matrixWorld),
      });
      if (uniform) return;
    }
    for (const child of node.children) collect(child);
  }
  for (const child of root.children) {
    index(child, "context");
    collect(child);
  }
  for (const { id, node, parentPose } of assignments) {
    if (!groups.has(id)) {
      const group = new Group();
      group.name = id;
      group.userData.mechanicalId = id;
      groups.set(id, group);
      root.add(group);
    }
    const group = groups.get(id);
    if (parentPose) {
      // Preserve the original parent matrix even with unequal axis scales.
      const holder = new Group();
      holder.matrix.copy(parentPose);
      holder.matrixAutoUpdate = false;
      holder.add(node);
      group.add(holder);
    } else group.add(node);
  }
  root.updateWorldMatrix(true, true);
  return groups;
}

function makeRecipes(groups, moto, width) {
  const lower = [moto.category, moto.family, moto.model]
    .join(" ")
    .toLowerCase();
  const scooter = /scoot|nmax|burgman|avenis|address|atr 200/.test(lower);
  const fairing =
    /yzf|ninja|cbr|panigale|gixxer sf|gsx-r|gsx-8r|(?:350|450|550)rr/.test(
      lower,
    );
  const adventureCoolers = /bmw-r-1300-gs|v-strom|sv-7gx|dr-z4/.test(moto.id);
  const away = width * 1.2,
    up = width * 0.55;
  const sides = {
    "right-panel": [-width * 0.65, width * 0.9, away],
    "left-panel": [-width * 0.22, up, -away],
  };
  const engine = scooter
    ? {
        "right-panel": [-width * 0.95, width * 0.95, width * 0.65],
        "left-panel": [-width * 0.5, width * 0.78, -width * 0.65],
        floor: [width * 0.37, width * 1.02, -width * 0.18],
        seat: [-width * 0.55, width * 1.2, -width * 0.4],
      }
    : { ...(fairing ? sides : {}), belly: [width * 0.38, -width * 0.1, -away] };
  if (moto.id === "yamaha-r6-2006") {
    engine["right-panel"] = [-width * 0.85, width * 0.95, away];
    engine["left-panel"] = [width * 0.1, up, -away * 1.2];
  }
  const nmax = moto.id === "yamaha-nmax-connected-2026-colombia";
  const radiator = adventureCoolers
    ? {
        "right-panel": [-width * 0.7, width * 0.9, width * 0.62],
        "left-panel": [-width * 0.7, width * 0.9, -width * 0.62],
      }
    : fairing
      ? { ...sides, nose: [width * 0.32, up * 1.5, -away] }
      : { ...(scooter ? engine : {}) };
  return {
    exposure(id) {
      let recipe = {};
      if (
        ["engine", "engine-cover", "intake", "engine-head"].includes(id) ||
        (scooter && ["drivetrain", "cvt"].includes(id))
      ) {
        recipe = { ...engine };
        if (nmax && ["engine", "engine-cover"].includes(id))
          Object.assign(recipe, {
            radiator: [width * 0.24, width * 0.4, away],
            "radiator-cover": [width * 0.26, up, away * 1.15],
            "mechanical-fan": [width * 0.18, up, away * 0.86],
          });
        if (id === "engine-head" || id === "intake")
          recipe.tank = [0, up * 1.75, -away];
      } else if (
        [
          "cooling",
          "radiator",
          "left-radiator",
          "right-radiator",
          "oil-cooler",
        ].includes(id)
      ) {
        recipe = { ...radiator };
        if (nmax && id === "radiator") recipe["radiator-cover"] = [0, up, away];
      } else if (fans.includes(id))
        recipe = { ...sides, radiator: [width * 0.7, up * 1.1, -away * 0.5] };
      else if (id === "mechanical-fan" && nmax)
        recipe = {
          ...engine,
          radiator: [0, up, away],
          "radiator-cover": [width * 0.32, up * 1.25, away * 1.28],
        };
      else if (id === "coolant-hoses" || id === "headers")
        recipe = { ...sides, belly: [0, -up, -away] };
      else if (id === "headlights")
        recipe = {
          nose: [width * 0.36, up * 1.6, -away * 0.8],
          windscreen: [0, up * 2.5, -away],
        };
      else if (id === "fuel-cap")
        recipe = { tail: [-width * 0.32, up * 1.4, 0] };
      else if (id === "frame")
        recipe = {
          ...sides,
          tank: [-width * 0.2, up * 2, -away],
          seat: [-width * 0.55, up, -away],
        };
      return new Map(
        Object.entries(recipe)
          .filter(([name]) => groups.has(name))
          .map(([name, xyz]) => [name, new Vector3(...xyz)]),
      );
    },
    view(id) {
      if (id === "left-radiator" || id === "right-radiator")
        return new Vector3(0.55, 0.28, id === "left-radiator" ? -1 : 1);
      if (fans.includes(id))
        return new Vector3(0.65, 0.42, id === "left-cooling-fan" ? -1 : 1);
      if (id === "headlights") return new Vector3(1, 0.21, 0.38);
      if (/^front-(?:disc|caliper)-(?:left|right)$/.test(id))
        return new Vector3(0.3, 0.24, id.endsWith("left") ? -1 : 1);
      if (
        nmax &&
        [
          "engine",
          "radiator",
          "cooling",
          "mechanical-fan",
          "radiator-cover",
        ].includes(id)
      )
        return new Vector3(0.32, 0.29, 1);
      if (
        scooter &&
        ["engine", "engine-cover", "engine-head", "intake"].includes(id)
      )
        return new Vector3(0.5, 0.24, 1);
      if (id === "fuel-cap") return new Vector3(-1, 0.14, 0.23);
      if (
        adventureCoolers &&
        ["radiator", "cooling", "oil-cooler"].includes(id)
      )
        return new Vector3(1, 0.2, 0.94);
      if (["radiator", "cooling", "oil-cooler", "nose"].includes(id))
        return new Vector3(1, 0.24, 0.46);
      if (["left-panel", "drivetrain", "cvt"].includes(id))
        return new Vector3(0.34, 0.26, -1);
      if (id === "tail" || id === "rear-fender")
        return new Vector3(-1, 0.32, 0.7);
      return new Vector3(
        0.42,
        id === "engine-head" || id === "intake" ? 0.56 : 0.27,
        1,
      );
    },
  };
}

export function buildMechanicalGraph(bike, moto) {
  if (graphByRoot.has(bike.root)) return graphByRoot.get(bike.root);
  const size = new Box3().setFromObject(bike.root).getSize(new Vector3());
  const groups = formGroups(bike.root);
  const source = moto.sources?.find((item) => item.url);
  const manual = moto.parts?.find((item) => item.url) || source;
  const components = new Map();
  for (const [id, [label, parent, aliases]] of Object.entries(definitions))
    components.set(id, {
      id,
      label,
      parent,
      aliases: aliases.split(" "),
      nodes: groups.has(id) ? [groups.get(id)] : [],
      source: bike.mechanicalSources?.[id] || source,
    });
  for (const component of [...components.values()].reverse())
    if (component.parent)
      components.get(component.parent).nodes.push(...component.nodes);
  if (groups.has("cooling") && components.get("cooling").nodes.length === 1)
    components.get("cooling").label = "Radiador";
  for (const [id, component] of components) {
    if (!component.nodes.length) {
      components.delete(id);
      continue;
    }
    const paintIds = new Set();
    for (const node of component.nodes)
      node.traverse((child) => {
        if (child.userData.paintId) paintIds.add(child.userData.paintId);
      });
    component.paintIds = bike.parts
      .filter(({ id }) => paintIds.has(id))
      .map(({ id }) => id);
    component.status = [
      "engine",
      "engine-head",
      "engine-cover",
      "intake",
      "cvt",
    ].includes(id)
      ? "exterior"
      : "modeled";
    const edition = moto.model + " " + moto.year;
    const pattern = componentSpecs[id];
    const spec =
      pattern &&
      Object.entries(moto.specs || {}).find(([name]) => pattern.test(name));
    component.description =
      id === "engine"
        ? "Conjunto exterior del motor de la " +
          edition +
          ". Incluye las carcasas y superficies construidas para esta edición."
        : "Geometría exterior de " +
          component.label.toLowerCase() +
          " en la " +
          edition +
          ".";
    if (spec)
      component.description = spec[1] + " según la ficha de la edición.";
  }
  if (components.has("engine")) {
    for (const [id, label, aliases] of internal)
      components.set(id, {
        id,
        label,
        aliases: aliases.split(" "),
        parent: "engine",
        status: "documented",
        nodes: [],
        paintIds: [],
        source: bike.mechanicalSources?.[id] || manual,
        description:
          "El interior del motor sigue pendiente de modelado. Puedes explorar el conjunto exterior y consultar la documentación de la edición.",
      });
  }
  const fuel = Object.keys(moto.specs || {}).some((key) =>
    /combustible|capacidad.*(tanque|dep[oó]sito)/i.test(key),
  );
  if (!components.has("tank") && fuel)
    components.set("tank", {
      id: "tank",
      label: "Depósito",
      aliases: ["tanque", "gasolina", "combustible"],
      parent: null,
      status: "documented",
      nodes: [],
      paintIds: [],
      source: manual,
      description:
        "El depósito interno de esta edición figura en la ficha técnica. Su geometría queda pendiente.",
    });
  const liquid = Object.entries(moto.specs || {}).some(
    ([name, value]) =>
      /refrig|motor/i.test(name) &&
      /l[ií]quid|por agua|por aceite/i.test(String(value)),
  );
  if (!components.has("cooling") && liquid)
    components.set("cooling", {
      id: "cooling",
      label: "Refrigeración",
      aliases: ["radiador", "enfriamiento"],
      parent: null,
      status: "documented",
      nodes: [],
      paintIds: [],
      source: manual,
      description:
        "El sistema figura en la ficha de la edición. Su geometría queda pendiente.",
    });
  for (const component of components.values())
    component.children = [...components.values()]
      .filter(({ parent }) => parent === component.id)
      .map(({ id }) => id);
  const graph = {
    components,
    groups,
    ...makeRecipes(groups, moto, size.z || size.x * 0.3),
    primaryId(mesh) {
      for (let node = mesh; node && node !== bike.root; node = node.parent) {
        const id =
          node.userData.mechanicalId ||
          componentForPaint(node.userData.paintId);
        if (components.has(id)) return id;
      }
      return null;
    },
  };
  graphByRoot.set(bike.root, graph);
  return graph;
}
