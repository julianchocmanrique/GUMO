import {
  cockpit,
  frontMudguard,
  mechanics,
} from "./bikes-international-hardware.js";
import { prepare } from "./bikes-international-shapes.js";
import { sportyBody, sportExhaust } from "./bikes-international-sport.js";
import {
  commuter,
  lightTrail,
  nakedBody,
} from "./bikes-international-street.js";
import { adventureBody, maxiBody } from "./bikes-international-adventure.js";

// Dimensions are wheelbase and rider seat height in mm. Colours are visual approximations
// of a documented market finish, not OEM paint formulae. Each key is a catalogue edition.
const profiles = {
  "kawasaki-ninja-500-abs-2025-estados-unidos": {
    intlId: "ninja500",
    body: "sport",
    mm: [1374, 785],
    primary: 0xc2c7ca,
    panels: 0x929a9f,
    trim: 0x535c63,
    rimColor: 0x25282d,
    belly: 0x989fa3,
    muffler: 0xa5aeb1,
    tail: 0xb7bdc3,
    intlOwnExhaust: true,
    description:
      "Ninja 500 ABS 2025 de EE. UU. con carrocería plata y gris, doble óptica compacta, disco delantero único y silenciador lateral ascendente.",
  },
  "kawasaki-ninja-650-2025-estados-unidos": {
    intlId: "ninja650",
    body: "sport",
    mm: [1410, 790],
    primary: 0xde641b,
    trim: 0x493451,
    rimColor: 0x292b30,
    belly: 0x302833,
    tail: 0x53365c,
    muffler: 0x949b9d,
    intlOwnExhaust: true,
    description:
      "Ninja 650 2025 con el acabado naranja y púrpura, carenado lateral gráfico, doble disco delantero y escape bajo el motor.",
  },
  "kawasaki-z500-abs-2025-estados-unidos": {
    intlId: "z500",
    body: "naked",
    mm: [1374, 785],
    primary: 0x373e41,
    trim: 0x80b44a,
    rimColor: 0x282c2d,
    intlOwnExhaust: true,
    muffler: 0xa0a8ab,
    description:
      "Z500 ABS 2025 con los tres elementos de su frontal Sugomi, apliques verdes sobre negro, motor expuesto y escape lateral.",
  },
  "kawasaki-klr650-2025-estados-unidos": {
    intlId: "klr",
    body: "adventure",
    mm: [1539, 871],
    primary: 0x78816d,
    trim: 0x9ca48d,
    rimColor: 0x697078,
    description:
      "KLR650 2025 en verde mate con cúpula alta, faro ancho, depósito de gran volumen, protector inferior y parrilla trasera.",
  },
  "honda-cbr500r-2025-estados-unidos": {
    intlId: "cbr500",
    body: "sport",
    mm: [1410, 790],
    primary: 0xc92736,
    trim: 0x2d406c,
    rimColor: 0x22282c,
    belly: 0x30363d,
    intlOwnExhaust: true,
    description:
      "CBR500R 2025 en rojo Grand Prix, con ópticas estrechas, aletas integradas en el carenado y gráficos claros sobre los laterales.",
  },
  "honda-cb650r-e-clutch-2025-estados-unidos": {
    intlId: "cb650",
    body: "naked",
    mm: [1448, 810],
    primary: 0x949b9f,
    trim: 0x605951,
    rimColor: 0x726356,
    panels: 0x9ca6ab,
    intlOwnExhaust: true,
    description:
      "CB650R E-Clutch 2025 en gris perla con faro redondo, cuatro colectores de escape, tapas laterales de radiador y actuador de embrague.",
  },
  "honda-africa-twin-2025-estados-unidos": {
    intlId: "africa",
    body: "adventure",
    mm: [1575, 870],
    primary: 0x3b4043,
    trim: 0xad423f,
    rimColor: 0x393d40,
    description:
      "Africa Twin 2025 de EE. UU. en negro mate con torre de navegación, óptica doble, depósito alto y rueda delantera de 21 pulgadas.",
  },
  "honda-xr150l-2025-estados-unidos": {
    intlId: "xr",
    body: "trail",
    mm: [1359, 833],
    primary: 0xe1e1db,
    trim: 0x414753,
    rimColor: 0x989fa0,
    tail: 0xd6d8d5,
    description:
      "XR150L 2025 con faro trapezoidal, guardabarros alto, guardapolvos de horquilla, portaobjetos y paneles claros sobre la mecánica.",
  },
  "yamaha-mt-07-2024-reino-unido": {
    intlId: "mt24",
    body: "naked",
    mm: [1400, 805],
    primary: 0x687075,
    trim: 0x23abb7,
    rimColor: 0x2ab2bc,
    intlOwnExhaust: true,
    description:
      "MT-07 2024 con proyector central redondo, luces de posición elevadas, horquilla convencional y rines turquesa.",
  },
  "yamaha-mt-07-2025-reino-unido": {
    intlId: "mt25",
    body: "naked",
    mm: [1395, 805],
    primary: 0x304e9a,
    trim: 0x687cb5,
    rimColor: 0x3c59ac,
    intlOwnExhaust: true,
    description:
      "MT-07 2025 con frontal compacto de dos ojos, tomas del depósito rediseñadas, horquilla invertida y pintura Icon Blue.",
  },
  "yamaha-xtz-150-abs-2026-colombia": {
    intlId: "xtz",
    body: "trail",
    mm: [1350, 830],
    primary: 0x31549b,
    trim: 0x9fb4ca,
    rimColor: 0x858a8b,
    description:
      "XTZ 150 ABS colombiana con máscara de faro en cuña, llantas de radios de 19 y 17 pulgadas, depósito estrecho y guardabarros elevado.",
  },
  "yamaha-nmax-connected-2026-colombia": {
    intlId: "nmax",
    body: "maxi",
    mm: [1340, 770],
    primary: 0x617380,
    trim: 0x4a555c,
    rimColor: 0x34383d,
    description:
      "NMAX Connected 155 colombiana con túnel central, estriberas longitudinales, doble óptica, parabrisas y cubiertas traseras con el emblema NMAX.",
  },
  "ducati-panigale-v4-2025-europa": {
    intlId: "panigale",
    body: "sport",
    mm: [1485, 850],
    primary: 0xd32529,
    trim: 0x51262c,
    rimColor: 0x272c30,
    belly: 0xb42527,
    intlOwnExhaust: true,
    description:
      "Panigale V4 2025 de séptima generación, con carenado rojo estrecho, aletas integradas, ópticas horizontales y doble salida inferior.",
  },
  "ducati-panigale-v4-s-2025-europa": {
    intlId: "panigaleS",
    body: "sport",
    mm: [1485, 850],
    primary: 0xd92a2a,
    trim: 0x51262c,
    rimColor: 0x282c2e,
    belly: 0xbc2327,
    intlOwnExhaust: true,
    description:
      "Panigale V4 S 2025 con aletas integradas, suspensión Öhlins, acabado específico del tren delantero y detalles de la versión S.",
  },
  "ktm-390-duke-2025-australia": {
    intlId: "duke",
    body: "naked",
    mm: [1357, 820],
    primary: 0xe97125,
    trim: 0x242c36,
    rimColor: 0xe77127,
    intlOwnExhaust: true,
    description:
      "390 Duke 2025 con extensiones del depósito naranjas, chasis tubular a la vista, guías LED verticales y escape bajo el motor.",
  },
  "bmw-r-1300-gs-2024-estados-unidos": {
    intlId: "gs",
    body: "adventure",
    mm: [1518, 850],
    primary: 0xdce2df,
    trim: 0x525e64,
    rimColor: 0x41474a,
    description:
      "R 1300 GS 2024 con bóxer transversal, luz en X, pico delantero, brazo Telelever y transmisión por cardán.",
  },
  "akt-nkd-125-2027-colombia": {
    intlId: "nkd",
    body: "commuter",
    mm: [1270, 780],
    primary: 0x43494c,
    trim: 0xc5a659,
    rimColor: 0xa7aaab,
    description:
      "NKD 125 colombiana modelo 2027 con farola LED, depósito convencional, asiento corrido, radios cruzados y parrilla tubular.",
  },
};
export function getInternationalProfile(m) {
  const v =
    profiles[m.id] ??
    profiles[
      Object.keys(profiles).find((id) =>
        id.startsWith(
          (m.brand + "-" + m.model + "-" + m.year)
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-") + "-",
        ),
      )
    ];
  if (!v) return null;
  return {
    ...v,
    description: "Reconstrucción 3D de la " + v.description,
    intlOwnCockpit: true,
    intlOwnFender: v.body === "sport",
    frontX: v.mm[0] / 1000,
    rearX: -v.mm[0] / 1000,
    seat: v.mm[1] / 500,
  };
}
export function buildInternationalBody(b, p, steer, helpers) {
  prepare(b, p);
  mechanics(b, p);
  if (p.intlOwnFender) frontMudguard(b, p);
  cockpit(b, p, steer);
  const family = {
    sport: sportyBody,
    naked: nakedBody,
    adventure: adventureBody,
    trail: lightTrail,
    maxi: maxiBody,
    commuter,
  };
  family[p.body](b, p, steer, helpers);
  if (p.body === "sport" || p.intlId === "z500") sportExhaust(b, p);
  if (p.intlId === "panigaleS") {
    for (const side of [-1, 1]) {
      b.rod(
        "intl-pin",
        [steer.forkX, steer.steerTop, side * 0.175],
        [steer.forkX - 0.012, steer.steerTop + 0.016, side * 0.175],
        0.052,
        0.05,
        16,
      );
      b.tube(
        "intl-inlet",
        [
          [steer.forkX - 0.008, steer.steerTop + 0.018, side * 0.175],
          [steer.forkX - 0.064, steer.steerTop + 0.006, side * 0.19],
          [steer.forkX - 0.078, steer.steerTop - 0.09, side * 0.166],
        ],
        0.007,
        9,
      );
    }
    b.rod("gold", [-0.74, 1.07, 0.095], [-0.57, 1.3, 0.105], 0.041, 0.042, 16);
  }
}
export function finishInternationalBody(b, p) {
  const parts = Object.fromEntries(b.parts.map((t) => [t.id, t.material]));
  for (const [id, value] of Object.entries({
    belly: p.belly,
    tail: p.tail,
    muffler: p.muffler,
    "left-panel": p.panels,
    "right-panel": p.panels,
  }))
    if (parts[id] && value !== undefined) parts[id].color.setHex(value);
  if (parts.seat) {
    parts.seat.roughness = 0.86;
    parts.seat.metalness = 0.02;
  }
  b.root.userData.studioProfile = p.intlId;
  for (const item of b.root.children) {
    if (item.name.startsWith("mark:"))
      item.userData.paintId = item.name.split(":")[1];
    else if (
      ["intl-lens", "intl-diode", "intl-clear", "intl-reflector"].includes(
        item.name,
      )
    )
      item.userData.paintId = "nose";
  }
}
