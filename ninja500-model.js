import { studioBuilder } from "./r6-studio-model.js";
import { buildNinja500Body } from "./ninja500-body.js";
import { buildNinja500Chassis } from "./ninja500-chassis.js";

const parts = (id, label) => ({
  label,
  url: `https://www.kawasaki.com/en-us/owner-center/parts/${id}/2025/EX500GSFNL`,
});
const radiator = parts(347296, "Kawasaki · Diagrama del radiador");
const muffler = parts(347274, "Kawasaki · Diagrama del escape");

export function createNinja500StudioBike() {
  const b = studioBuilder();
  const silver = {
    metalness: 0.46,
    roughness: 0.42,
    clearcoat: 0.3,
    clearcoatRoughness: 0.26,
  };
  const pieces = [
    ["tank", "Depósito", 0xd3d6d9],
    ["left-panel", "Pasta lateral izquierda", 0xacb1ba],
    ["right-panel", "Pasta lateral derecha", 0xacb1ba],
    ["nose", "Frontal", 0xd7dadd],
    ["tail", "Colín", 0xbfc3c9],
    ["fender", "Guardabarros delantero", 0xd1d3d5],
    ["belly", "Quilla", 0xb9bdc4],
  ];
  for (const [id, name, color] of pieces) b.paint(id, name, color, silver);
  const rim = { metalness: 0.5, roughness: 0.34, clearcoat: 0.24 };
  b.paint("front-rim", "Rin delantero", 0x292c30, rim);
  b.paint("rear-rim", "Rin trasero", 0x292c30, rim);
  const seat = b.paint("seat", "Tapizado del asiento", 0x24262b, {
    metalness: 0.035,
    roughness: 0.78,
    clearcoat: 0,
  });
  b.grain(seat, 9, 5, 0.00022);
  b.paint("muffler", "Protector del silenciador", 0x8e9398, {
    metalness: 0.76,
    roughness: 0.36,
    clearcoat: 0.08,
  });
  buildNinja500Chassis(b);
  buildNinja500Body(b);
  b.finish();
  b.root.name = "Kawasaki Ninja 500 ABS 2025 · EX500";
  return {
    root: b.root,
    parts: b.parts,
    mechanicalSources: {
      radiator,
      cooling: radiator,
      "cooling-fan": {
        ...radiator,
        label: "Kawasaki · Electroventilador 59502-0646",
      },
      exhaust: muffler,
      headers: { ...muffler, label: "Kawasaki · Colector 39178-0469" },
      muffler,
    },
    dispose: b.dispose,
    description:
      "Reconstrucción exterior de la Ninja 500 ABS 2025 en plata y gris. Los contornos se trazaron sobre los perfiles de Kawasaki y se ajustaron a su distancia entre ejes.",
  };
}
