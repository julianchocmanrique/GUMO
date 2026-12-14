import { buildSuzukiSurface } from "./suzuki-gsx8-surfaces.js";
export function buildSuzukiHayabusaModel() {
  return buildSuzukiSurface({
    name: "Suzuki Hayabusa · Colombia 2026",
    file: "hayabusa-2026",
    colors:
      "28272b 26272a 29292c 29292c 29292b 303033 29292d 28282a 29292b 29292b a5a7a9".split(
        " ",
      ),
    description:
      "Reconstrucción de la carrocería de la Hayabusa de tercera generación, con los dos escapes, el carenado y el colín de esta referencia.",
  });
}
