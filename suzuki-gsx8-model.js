import { buildSuzukiSurface } from "./suzuki-gsx8-surfaces.js";
const version = {
  "suzuki-gsx-8r-2026-co": [
    "GSX-8R",
    "gsx8-r",
    "e0e3e4 e0e3e4 e0e3e4 e0e3e4 e0e3e4 292a2d d1d4d8 d8dce0 0874ba 0874ba 9b9b99",
  ],
  "suzuki-gsx-8s-2026-co": [
    "GSX-8S",
    "gsx8-s",
    "2694c9 2694c9 2694c9 2694c9 202124 282729 242425 282828 333436 333436 929492",
  ],
  "suzuki-gsx-8t-2026-co": [
    "GSX-8T",
    "gsx8-t",
    "66776c 25292a b0b6b5 b0b6b5 27292b 292b2b 27292c 262627 292929 292929 bdc4c3",
  ],
  "suzuki-gsx-8tt-2026-co": [
    "GSX-8TT",
    "gsx8-tt",
    "292a2c 292b2d 464648 272a2a 27292b 26272a 26272b 242527 ba1e2f ba1e2f afb3b1",
  ],
};
export function buildSuzukiGsx8Model(m) {
  const [name, file, colors] = version[m.id];
  return buildSuzukiSurface({
    name: "Suzuki " + name + " · Colombia 2026",
    file,
    colors: colors.split(" "),
    description:
      "Reconstrucción exterior de la " +
      name +
      " a partir de las vistas de fábrica de Suzuki y las dimensiones colombianas.",
  });
}
