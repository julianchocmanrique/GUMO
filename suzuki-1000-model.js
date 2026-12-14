import { buildSuzukiSurface } from "./suzuki-gsx8-surfaces.js";
const versions = {
  "suzuki-gsx-r-1000r-2027-co": [
    "GSX‑R1000R",
    "1000-r",
    "2253a3 1e4f99 d2dade d2dade 174499 26282a 1b4293 2c2e32 334d91 334d91 acb1b2",
  ],
  "suzuki-gsx-s1000-2026-co": [
    "GSX‑S1000",
    "1000-s",
    "227eb6 2085c1 2888ba 2888ba 218aad 292a2d 2f363a 333538 293e84 293e84 a2a3a4",
  ],
  "suzuki-gsx-s1000gx-2027-co": [
    "GSX‑S1000GX",
    "1000-gx",
    "257eaf 287aac d0d7d9 d0d7d9 297fb4 292a2d 34373b 303739 2a5099 2a5099 acb0ae",
  ],
};
export function buildSuzuki1000Model(m) {
  const [name, file, colors] = versions[m.id];
  return buildSuzukiSurface({
    name: "Suzuki " + name + " · Colombia " + m.year,
    file,
    colors: colors.split(" "),
    description:
      "Reconstrucción exterior de la " +
      name +
      " con sus superficies y equipamiento observables en las vistas oficiales de Suzuki.",
  });
}
