// These rows describe comparable measurements. The original manufacturer text is
// retained in originals, including the source's precision and test conditions.
const groups = [
  {
    id: "overview",
    title: "Datos generales",
    icon: "grid",
    fields: [
      ["brand", "Marca"],
      ["model", "Modelo"],
      ["year", "Año"],
      ["category", "Categoría"],
      ["market", "Mercado"],
      ["generation", "Generación"],
      ["version", "Código de versión"],
      ["use", "Uso"],
    ],
  },
  {
    id: "motor",
    title: "Motor y transmisión",
    icon: "engine",
    fields: [
      ["displacement", "Cilindrada", "Cilindrada nominal"],
      ["power", "Potencia máxima", "Potencia"],
      ["torque", "Par máximo", "Torque"],
      ["engine", "Motor"],
      ["cylinders", "Número de cilindros"],
      ["valves", "Sistema de válvulas"],
      [
        "boreStroke",
        "Diámetro × carrera",
        "Diámetro x carrera",
        "Diámetro por carrera",
      ],
      [
        "compression",
        "Relación de compresión",
        "Compresión",
        "Relación de comprensión",
      ],
      ["fuelSystem", "Alimentación", "Sistema de alimentación de combustible"],
      ["fuelType", "Tipo de combustible"],
      ["cooling", "Refrigeración", "Sistema de refrigeración"],
      ["lubrication", "Lubricación", "Sistema de lubricación"],
      ["starter", "Arranque", "Sistema de arranque"],
      ["ignition", "Encendido", "Sistema de encendido"],
      ["clutch", "Embrague", "Tipo de embrague"],
      ["gearbox", "Transmisión", "Sistema de transmisión"],
      ["drive", "Transmisión final"],
      ["consumption", "Consumo homologado"],
      ["emissions", "Nivel de emisión Euro"],
    ],
  },
  {
    id: "chassis",
    title: "Chasis, suspensión y frenos",
    icon: "bike",
    fields: [
      ["frame", "Chasis"],
      [
        "frontSuspension",
        "Suspensión delantera",
        "Sistema de suspensión delantera",
      ],
      ["rearSuspension", "Suspensión trasera", "Sistema de suspensión trasera"],
      ["frontTravel", "Recorrido delantero"],
      ["rearTravel", "Recorrido trasero"],
      ["travel", "Recorrido de suspensión"],
      ["frontBrake", "Freno delantero"],
      ["rearBrake", "Freno trasero"],
      ["brakes", "Frenos"],
      ["brakeType", "Tipo de frenado"],
      ["frontTire", "Neumático delantero", "Llanta delantera"],
      ["rearTire", "Neumático trasero", "Llanta trasera"],
      ["tires", "Neumáticos"],
      ["rake", "Ángulo de avance del pivote"],
      ["trail", "Avance del pivote"],
    ],
  },
  {
    id: "dimensions",
    title: "Dimensiones y capacidades",
    icon: "weight",
    fields: [
      ["wetWeight", "Peso en orden de marcha"],
      ["dryWeight", "Peso en seco"],
      ["weightWithFuel", "Peso con aceite y combustible"],
      ["weightFullTank", "Peso con depósito lleno"],
      ["weightWithoutFuel", "Peso con líquidos sin combustible"],
      ["equippedWeight", "Peso equipada", "Peso equipado"],
      ["weight", "Peso declarado", "Peso"],
      ["seat", "Altura del asiento"],
      ["wheelbase", "Distancia entre ejes"],
      [
        "clearance",
        "Distancia libre al suelo",
        "Altura libre al suelo",
        "Distancia al piso",
        "Distancia al suelo",
        "Distancia mínima al suelo",
      ],
      ["length", "Longitud", "Largo", "Longitud total"],
      ["width", "Ancho", "Anchura total"],
      ["height", "Altura", "Altura total"],
      ["dimensions", "Dimensiones"],
      [
        "tank",
        "Capacidad del depósito de combustible",
        "Capacidad del depósito",
        "Depósito",
        "Capacidad tanque",
      ],
      ["oil", "Capacidad del depósito de aceite"],
      ["storage", "Almacenamiento bajo el asiento"],
    ],
  },
  {
    id: "equipment",
    title: "Equipamiento",
    icon: "wrench",
    fields: [
      ["abs", "ABS"],
      ["tractionControl", "Control de tracción"],
      ["ridingModes", "Modos de manejo"],
      ["quickShift", "Quick Shift"],
      ["cruise", "Control crucero"],
      ["hillStart", "Sistema de arranque en pendientes"],
      ["lowRpm", "Asistente de bajas revoluciones"],
      ["easyStart", "Easy Start"],
      ["throttle", "Aceleración electrónica"],
      ["dash", "Instrumentación"],
      ["tft", "Tablero digital TFT"],
      ["headlight", "Luz delantera"],
      ["taillight", "Luz trasera"],
      ["indicators", "Luces direccionales"],
      ["hazards", "Luces estacionarias"],
      ["charging", "Puerto de carga"],
      ["battery", "Batería"],
      ["stand", "Soporte central"],
    ],
  },
];
const commonMetrics = {
  power: { unit: "kW", digits: 1, direction: "higher" },
  torque: { unit: "Nm", digits: 1, direction: "higher" },
  displacement: { unit: "cm³", digits: 1 },
  wetWeight: { unit: "kg", digits: 1, direction: "lower" },
  dryWeight: { unit: "kg", digits: 1, direction: "lower" },
  seat: { unit: "mm", digits: 0 },
  tank: { unit: "L", digits: 1 },
};
const weights = new Set([
  "wetWeight",
  "dryWeight",
  "weightWithFuel",
  "weightFullTank",
  "weightWithoutFuel",
  "equippedWeight",
  "weight",
]);
const lengths = new Set([
  "seat",
  "wheelbase",
  "clearance",
  "width",
  "length",
  "height",
  "frontTravel",
  "rearTravel",
  "trail",
]);
const fold = (text) =>
  String(text)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
const alias = new Map();
for (const { fields } of groups) {
  for (const [id, ...names] of fields)
    for (const name of names) alias.set(fold(name), id);
}
const token = String.raw`\d+(?:[.,]\d+|[ \u00a0\u202f]\d{3}(?!\d))*`;
const numberAtUnit = (units) =>
  new RegExp(`(${token})\\s*(${units})(?![a-z0-9])`, "iu");
const powerPattern = numberAtUnit("kW|HP|bhp|CV|PS");
const torquePattern = numberAtUnit(
  "N\\s*[·.]?\\s*m|lb\\s*[·. -]?\\s*(?:pie|ft)|ft\\s*[-· ]?\\s*lb",
);
const massPattern = numberAtUnit("kg|lb[s]?");
const dimensionPattern = numberAtUnit("mm|cm|pulg(?:adas?)?|in");
const volumePattern = numberAtUnit("litros?|ltrs?|lts?|l|gal(?:ones?)?");
const displacementPattern = numberAtUnit("cm[³3]|cc");
const rpmPattern = numberAtUnit("rpm|r/min");
const formatters = new Map(
  [0, 1, 2].map((digits) => [
    digits,
    new Intl.NumberFormat("es-CO", { maximumFractionDigits: digits }),
  ]),
);
const usable = (value) =>
  typeof value === "string" &&
  value.trim() &&
  !/^(?:n\/?d|n\/?a|no disponible|sin datos?|no informado|pr[oó]ximamente|[-–—]+)\.?$/i.test(
    value.trim(),
  );

function numberOf(raw, grouped = false) {
  const compact = raw.replace(/\s/g, "");
  if (grouped && /^[1-9]\d{0,2}(?:[.,]\d{3})+$/.test(compact))
    return Number(compact.replace(/[.,]/g, ""));
  if (compact.includes(".") && compact.includes(",")) {
    const decimal =
      compact.lastIndexOf(".") > compact.lastIndexOf(",") ? "." : ",";
    return Number(
      compact
        .split(decimal === "." ? "," : ".")
        .join("")
        .replace(",", "."),
    );
  }
  return Number(compact.replace(",", "."));
}
const uncertain =
  /aprox|estimad|seg[uú]n|provisional|hasta|alrededor|monoplaza|biplaza|ram[ -]?air|con presurizaci[oó]n/i;
const seatOptions =
  /^(\d+(?:[.,]\d+)?)\s*(o|\/|[-–—])\s*(\d+(?:[.,]\d+)?)\s*(pulg(?:adas?)?|mm|cm|in)\.?$/i;
const alternative =
  /\d\s*(?:[–—-]|\/|\bo\b)\s*\d|\d\s*(?:mm|cm|kg|lb|pulg|kW|hp|CV|L)\s*(?:[–—-]|\/|\bo\b)\s*\d/i;

function scalar(id, raw, nominal) {
  let match,
    value,
    unit,
    digits = 1;
  if (id === "power") {
    if (alternative.test(raw)) return null;
    match = raw.match(numberAtUnit("kW")) || raw.match(powerPattern);
    if (!match) return null;
    value =
      numberOf(match[1]) *
      {
        kw: 1,
        hp: 0.7456998716,
        bhp: 0.7456998716,
        cv: 0.73549875,
        ps: 0.73549875,
      }[fold(match[2])];
    unit = "kW";
  } else if (id === "torque") {
    match = raw.match(torquePattern);
    if (!match || alternative.test(raw)) return null;
    value = numberOf(match[1]) * (/lb/i.test(match[2]) ? 1.3558179483 : 1);
    unit = "Nm";
  } else if (id === "displacement") {
    match = raw.match(displacementPattern);
    if (!match || alternative.test(raw)) return null;
    value = numberOf(match[1], true);
    unit = "cm³";
  } else if (weights.has(id)) {
    match = raw.match(massPattern);
    if (!match || alternative.test(raw) || /\/.*(?:mono|bi)plaza/i.test(raw))
      return null;
    value = numberOf(match[1]) * (/lb/i.test(match[2]) ? 0.45359237 : 1);
    unit = "kg";
  } else if (lengths.has(id)) {
    // Adjustable seats describe two positions or an interval. Both can be
    // displayed in millimetres, but neither is a unique chart measurement.
    const options = id === "seat" && raw.match(seatOptions);
    if (options) {
      const [, first, connector, second, lengthUnit] = options;
      const factor = /^mm$/i.test(lengthUnit)
        ? 1
        : /^cm$/i.test(lengthUnit)
          ? 10
          : 25.4;
      const values = [first, second].map((n) =>
        formatters.get(0).format(numberOf(n) * factor),
      );
      const separator = /^[-–—]$/.test(connector) ? "–" : " o ";
      return {
        text: values.join(separator) + " mm",
        quantity: null,
        eligible: false,
      };
    }
    match = raw.match(dimensionPattern);
    if (!match || alternative.test(raw)) return null;
    const u = fold(match[2]);
    value =
      numberOf(match[1], u === "mm") *
      (u === "mm" ? 1 : u === "cm" ? 10 : 25.4);
    unit = "mm";
    digits = 0;
  } else if (id === "tank") {
    // Prefer the declared litres in a dual-unit entry. Other numbers can belong
    // to the reserve or even to a compression ratio in older QJMOTOR records.
    match = raw.match(volumePattern);
    if (!match || /\d\s*[–—-]\s*\d/.test(raw)) return null;
    const gallons = /^gal/i.test(match[2]);
    if (gallons && !/EE\.?\s*UU|U\.?S\b/i.test(raw)) return null;
    if (/\d\s*L\s*(?:\/|\bo\b)\s*\d+[.,\d]*\s*L\b/i.test(raw)) return null;
    value = numberOf(match[1]) * (gallons ? 3.785411784 : 1);
    unit = "L";
  } else return null;
  if (!Number.isFinite(value) || value <= 0) return null;
  const rounded = Number(value.toFixed(digits));
  let text = formatters.get(digits).format(rounded) + " " + unit;
  const rpm = (id === "power" || id === "torque") && raw.match(rpmPattern);
  if (rpm)
    text += " a " + formatters.get(0).format(numberOf(rpm[1], true)) + " rpm";
  if (nominal) text += " (nominal)";
  if (uncertain.test(raw)) {
    // Keep the qualifier and condition exactly as the source gives them.
    return { text: raw, quantity: null, eligible: false };
  }
  return { text, quantity: nominal ? null : rounded, eligible: !nominal };
}

function inferredGroup(key) {
  if (
    /motor|potencia|par max|alimentaci|inyecci|encendido|cilind|emisi|combusti|caja|embrague|transmi|lubrica|refrig|consumo/.test(
      key,
    )
  )
    return "motor";
  if (
    /suspensi|freno|llanta|neumatic|chasis|horquilla|recorrido|basculante/.test(
      key,
    )
  )
    return "chassis";
  if (
    /altura|longitud|anchura|peso|capacidad|deposito|distancia|volumen|dimension/.test(
      key,
    )
  )
    return "dimensions";
  return "equipment";
}
function weightType(raw) {
  const text = fold(raw);
  if (/sin (?:combustible|gasolina)/.test(text)) return "weightWithoutFuel";
  if (/en orden de marcha/.test(text)) return "wetWeight";
  if (/\bseco\b/.test(text)) return "dryWeight";
  if (/deposito lleno/.test(text)) return "weightFullTank";
  if (/con aceite y combustible/.test(text)) return "weightWithFuel";
  return "weight";
}
function textCell(raw) {
  const plain = fold(raw);
  if (plain === "si" || plain === "no")
    return { text: plain === "si" ? "Sí" : "No" };
  return { text: raw };
}
function readBike(bike, extras) {
  const cells = new Map();
  const specs = bike?.specs || {};
  function put(id, raw, nominal = false, original = raw) {
    if (!usable(raw) || cells.has(id)) return;
    raw = raw.trim();
    cells.set(id, {
      ...(scalar(id, raw, nominal) || textCell(raw)),
      original: String(original),
    });
  }
  for (const id of ["brand", "model", "year", "category", "market"]) {
    if (bike?.[id] != null) put(id, String(bike[id]));
  }
  if (typeof bike?.generation === "string") put("generation", bike.generation);
  else if (bike?.generation?.title)
    put(
      "generation",
      [bike.generation.title, bike.generation.years]
        .filter(Boolean)
        .join(" · "),
    );

  for (const [key, val] of Object.entries(specs)) {
    if (val == null || typeof val === "object") continue;
    const raw = String(val);
    const name = fold(key);
    let id = alias.get(name);
    if (!id && name === "diametro" && /mm.*mm/i.test(raw)) id = "boreStroke";
    if (!id) {
      id = "extra-" + name;
      if (!extras.has(id))
        extras.set(id, { label: key, group: inferredGroup(name) });
    }
    if (id === "weight") id = weightType(raw);
    const nominal =
      id === "displacement" &&
      (name === "cilindrada nominal" || val === specs["Cilindrada nominal"]);
    if (
      name === "cilindrada nominal" &&
      specs.Cilindrada &&
      specs.Cilindrada !== val
    ) {
      put("extra-cilindrada nominal", raw, true);
      extras.set("extra-cilindrada nominal", {
        label: "Cilindrada nominal",
        group: "motor",
      });
      continue;
    }
    if (id === "tires") {
      const separate = raw.match(/^(.+?)\s+delante\s+y\s+(.+?)\s+detr[aá]s$/i);
      if (separate) {
        put("frontTire", separate[1], false, raw);
        put("rearTire", separate[2], false, raw);
        continue;
      }
    }
    if (
      id === "tank" &&
      !specs["Compresión"] &&
      !specs["Relación de compresión"]
    ) {
      const ratio = raw.match(
        /relaci[oó]n\s+(?:de\s+)?compresi[oó]n\s*(\d+[.,]?\d*\s*:\s*1)/i,
      );
      if (ratio) put("compression", ratio[1], false, raw);
    }
    put(id, raw, nominal);
  }
  if (!cells.has("abs")) {
    const hasAbs = (val) =>
      val && /\bABS\b/i.test(val) && !/\bsin\s+ABS\b/i.test(val);
    const front = hasAbs(cells.get("frontBrake")?.text),
      rear = hasAbs(cells.get("rearBrake")?.text);
    const combined = cells.get("brakes")?.text;
    if (
      (front && rear) ||
      (hasAbs(combined) && /ambos|dos ejes/i.test(combined))
    )
      put("abs", "Indicado en ambos ejes");
    else if (front || rear)
      put(
        "abs",
        front
          ? "Indicado en el freno delantero"
          : "Indicado en el freno trasero",
      );
  }
  return cells;
}
function comparableText(value) {
  return value === null
    ? null
    : fold(value)
        .replace(/(\d)[.,](?=\d)/g, "$1.")
        .replace(/\s*([:×/])\s*/g, "$1")
        .replace(/(\d)\s+(mm|kg|nm|cm³)\b/g, "$1$2");
}
function buildRow(id, label, columns) {
  const cells = columns.map((c) => c.get(id));
  if (!cells.some(Boolean)) return null;
  const values = cells.map((c) => c?.text ?? null);
  const row = {
    id,
    label,
    values,
    originals: cells.map((c) => c?.original ?? null),
    differs:
      new Set(values.filter((value) => value !== null).map(comparableText))
        .size > 1,
    best: [],
  };
  const def = commonMetrics[id];
  if (!def) return row;
  const quantities = cells.map((c) => c?.quantity ?? null);
  if (!quantities.some((v) => v !== null)) return row;
  row.metric = { ...def, values: quantities };
  if (
    def.direction &&
    cells.length > 1 &&
    cells.every((c) => c?.eligible) &&
    new Set(quantities).size > 1
  ) {
    const target =
      def.direction === "higher"
        ? Math.max(...quantities)
        : Math.min(...quantities);
    row.best = quantities.flatMap((v, index) => (v === target ? [index] : []));
  }
  return row;
}
export function comparisonGroups(bikes) {
  const extras = new Map();
  const columns = bikes.map((bike) => readBike(bike, extras));
  return groups
    .map(({ id, title, icon, fields }) => {
      const items = fields.map(([key, label]) => [key, label]);
      for (const [key, spec] of extras)
        if (spec.group === id) items.push([key, spec.label]);
      return {
        id,
        title,
        icon,
        rows: items
          .map(([key, label]) => buildRow(key, label, columns))
          .filter(Boolean),
      };
    })
    .filter((group) => group.rows.length);
}
