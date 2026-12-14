import { studioBuilder, createR6StudioBike } from "./r6-studio-model.js";
import { buildR62014Body } from "./r6-2014-body.js";
import { buildR62014Chassis } from "./r6-2014-chassis.js";
import { periodStudy } from "./r6-period-body.js";
import { editions13S } from "./r6-13s-finish.js";

function make13S(year, e) {
  const b = studioBuilder();
  for (const [id, label, color] of [
    ["tank", "Depósito", e.tank],
    ["left-panel", "Pasta lateral izquierda", e.side],
    ["right-panel", "Pasta lateral derecha", e.side],
    ["nose", "Frontal", e.nose],
    ["tail", "Colín", e.tail],
    ["fender", "Guardabarros delantero", e.fender],
    ["belly", "Quilla", e.belly],
    ["front-rim", "Rin delantero", e.rim],
    ["rear-rim", "Rin trasero", e.rim],
    ["seat", "Tapizado del asiento", 0x26282b],
    ["muffler", "Silenciador", 0xb3b3b0],
  ]) {
    const wheel = id.endsWith("rim"),
      seat = id === "seat",
      metal = id === "muffler";
    b.paint(id, label, color, {
      metalness: seat ? 0.03 : metal ? 0.75 : wheel ? 0.55 : 0.29,
      roughness: seat ? 0.81 : e.matte ? 0.44 : 0.3,
      clearcoat: seat ? 0 : e.matte ? 0.14 : wheel ? 0.27 : 0.63,
      clearcoatRoughness: 0.21,
    });
  }
  b.grain(b.mats.seat, 9, 5, 0.00023);
  buildR62014Chassis(b, e);
  b.mats.r14Fork.color.setHex(e.fork);
  buildR62014Body(b, e);
  b.finish();
  // The EU specification changes from 1,380 mm to 1,375 mm; wheel diameter is preserved.
  const wb = year < 2012 ? 1380 : 1375,
    ratio = wb / 1375;
  if (ratio !== 1) {
    b.root.scale.x = ratio;
    for (const child of b.root.children)
      if (child.isGroup) child.scale.x /= ratio;
  }
  b.root.name = "Yamaha YZF-R6 " + year + " · " + e.name;
  b.root.userData.edition = year;
  return {
    root: b.root,
    parts: b.parts,
    dispose: b.dispose,
    turntable: true,
    studioLighting: "neutral",
    description:
      "Yamaha YZF-R6 " +
      year +
      " · " +
      e.name +
      ". Reconstrucción de la carrocería estrenada en 2008, con aletas laterales superpuestas, doble óptica y " +
      (e.shortCan
        ? "salida de escape corta."
        : "silenciador alargado de la actualización de 2010."),
  };
}

export async function createR6AnnualStudioBike(m) {
  const y = Number(m.year),
    e = editions13S[y];
  if (e) return make13S(y, e);
  if (y === 2007) {
    const model = createR6StudioBike(m, {
      stock2C0: true,
      wheelbase: 1380,
      color: 0x253b9c,
      lower: 0x27292d,
      rim: 0x29292c,
      configure(b) {
        b.mats.silverInk.color.setHex(0xd6d9d9);
      },
    });
    model.root.userData.edition = y;
    model.turntable = true;
    model.studioLighting = "neutral";
    model.description =
      "Yamaha YZF-R6 2007 · Azul y grafito. Reconstrucción de la 2C0 con salida corta derecha, doble óptica, horquilla dorada y filete plateado del acabado azul.";
    return model;
  }
  const study = periodStudy(y);
  if (study) {
    const model = createR6StudioBike(m, study);
    model.root.userData.edition = y;
    model.turntable = true;
    model.studioLighting = "neutral";
    const detail =
      study.shape === "first"
        ? y < 2001
          ? "cola de primera serie, faros dobles y llantas de tres radios"
          : "piloto trasero de LED, carenado de doble óptica y llantas de tres radios"
        : study.shape === "second"
          ? y === 2005
            ? "frontal de doble óptica, horquilla invertida y discos de 310 mm"
            : "frontal 5SL, escape largo lateral y horquilla convencional"
          : study.race
            ? "ópticas y asiento de la RACE 2021 y entrega para circuito sin retrovisores ni portamatrículas"
            : "toma de aire central, luces de posición estrechas y proyectores inferiores";
    model.description =
      "Yamaha YZF-R6 " +
      y +
      " · " +
      study.name +
      ". Reconstrucción exterior con " +
      detail +
      ".";
    return model;
  }
  return createR6StudioBike(m);
}
