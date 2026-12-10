import { studioBuilder } from "./r6-studio-model.js";
import { buildR62014Body } from "./r6-2014-body.js";
import { buildR62014Chassis } from "./r6-2014-chassis.js";

export function createR62014StudioBike() {
  const b = studioBuilder();
  const blue = 0x1645ad;
  const pearl = 0xebedf1;
  const enamel = {
    metalness: 0.24,
    roughness: 0.29,
    clearcoat: 0.7,
    clearcoatRoughness: 0.16,
  };
  for (const [id, label, color] of [
    ["tank", "Depósito", pearl],
    ["left-panel", "Pasta lateral izquierda", blue],
    ["right-panel", "Pasta lateral derecha", blue],
    ["nose", "Frontal", pearl],
    ["tail", "Colín", pearl],
    ["fender", "Guardabarros delantero", blue],
    ["belly", "Quilla", blue],
  ]) {
    b.paint(id, label, color, enamel);
  }
  const wheel = { metalness: 0.5, roughness: 0.36, clearcoat: 0.28 };
  b.paint("front-rim", "Rin delantero", 0x262932, wheel);
  b.paint("rear-rim", "Rin trasero", 0x262932, wheel);
  const seat = b.paint("seat", "Tapizado del asiento", 0x22252a, {
    metalness: 0.04,
    roughness: 0.82,
    clearcoat: 0,
  });
  b.grain(seat, 9, 5, 0.00023);
  b.paint("muffler", "Acabado del silenciador", 0xb8b9b9, {
    metalness: 0.77,
    roughness: 0.34,
    clearcoat: 0.09,
  });

  buildR62014Chassis(b);
  buildR62014Body(b);
  b.finish();
  b.root.name = "Yamaha YZF-R6 2014 · Team Yamaha Blue / White";
  return {
    root: b.root,
    parts: b.parts,
    dispose: b.dispose,
    turntable: true,
    download: "assets/models/yamaha-yzf-r6-2014-team-blue.glb",
    description:
      "Yamaha YZF-R6 2014 · Team Yamaha Blue / White. Reconstrucción exterior a partir de fotografías de la versión de serie y de la distancia entre ejes de 1.375 mm indicada por Yamaha.",
  };
}
