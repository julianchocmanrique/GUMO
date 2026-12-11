export const ninja500Us2025 = "kawasaki-ninja-500-abs-2025-estados-unidos";

export const yamahaR62006 = "yamaha-r6-2006";
export const yamahaR62014 = "yamaha-r6-2014";

const previewVersions = new Map([
  [ninja500Us2025, 4],
  [yamahaR62006, 3],
  [yamahaR62014, 2],
  ["honda-cbr500r-2025-estados-unidos", 2],
  ["honda-cb650r-e-clutch-2025-estados-unidos", 2],
  ["honda-africa-twin-2025-estados-unidos", 2],
  ["honda-xr150l-2025-estados-unidos", 2],
  ["yamaha-nmax-connected-2026-colombia", 2],
  ["yamaha-xtz-150-abs-2026-colombia", 2],
  ["yamaha-mt-07-2024-reino-unido", 2],
  ["yamaha-mt-07-2025-reino-unido", 2],
  ["suzuki-v-strom-800-de-2026-co", 2],
  ["suzuki-v-strom-800-de-travel-2026-co", 2],
  ["kawasaki-ninja-650-2025-estados-unidos", 2],
  ["kawasaki-z500-abs-2025-estados-unidos", 2],
]);

export function paintPreviewKey(id) {
  const version = previewVersions.get(id) ?? 1;
  return "gumo:paint-thumb:v" + version + ":" + id;
}
