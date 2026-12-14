export const ninja500Us2025 = "kawasaki-ninja-500-abs-2025-estados-unidos";

export const yamahaR62006 = "yamaha-r6-2006";
export const yamahaR62014 = "yamaha-r6-2014";

const previewVersions = new Map([
  [ninja500Us2025, 4],
  [yamahaR62006, 3],
  [yamahaR62014, 2],
  ...Array.from({ length: 23 }, (_, i) => 1999 + i)
    .filter((year) => year !== 2006 && year !== 2014)
    .map((year) => ["yamaha-r6-" + year, 2]),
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
  ["suzuki-dr-z4s-2026-co", 2],
  ["suzuki-dr-z4sm-2026-co", 2],
  ...["ax4-abs", "gn-125-abs", "gn-160", "dr-150-abs", "dr-160x"].map(
    (edition) => [`suzuki-${edition}-2027-co`, 2],
  ),
  ["akt-nkd-125-2027-colombia", 2],
  ["bmw-r-1300-gs-2024-estados-unidos", 2],
  ...["v-strom-1050-de", "v-strom-250-sx", "v-strom-160", "sv-7gx"].map(
    (edition) => [`suzuki-${edition}-2027-co`, 2],
  ),
  ...[
    "gixxer-fi-150-abs",
    "gixxer-sf-fi-150-abs",
    "gixxer-250",
    "gixxer-sf-250",
    "gsx-r150-abs",
    "gsx-s150-abs",
    "gsx-r-1000r",
    "gsx-s1000gx",
  ].map((edition) => [`suzuki-${edition}-2027-co`, 2]),
  ...["gsx-8r", "gsx-8s", "gsx-8t", "gsx-8tt", "gsx-s1000", "hayabusa"].map(
    (edition) => [`suzuki-${edition}-2026-co`, 2],
  ),
  ["ktm-390-duke-2025-australia", 2],
  ["kawasaki-klr650-2025-estados-unidos", 2],
  ["qjmotor-cov-125-2027-co", 2],
  ["qjmotor-cov-125-x-2027-co", 2],
  ["qjmotor-srk-450-rr-2027-co", 2],
  ["qjmotor-srt500rx-2027-co", 2],
  ["qjmotor-srv-300-2027-co", 2],
  ["qjmotor-srv-300-a-2027-co", 2],
  ["qjmotor-srk-500s-2027-co", 2],
  ["qjmotor-atr-200-2027-co", 2],
  ["qjmotor-srt-600-sx-2027-co", 2],
  ["qjmotor-srt-800-rx-2027-co", 2],
  ...[
    "address-nm",
    "avenis",
    "burgman-15",
    "burgman-street-125",
    "viva-fi-abs",
  ].map((edition) => [`suzuki-${edition}-2027-co`, 2]),
  ["kove-350r-2027-co", 2],
  ["kove-350rr-2027-co", 2],
  ["kove-450rr-2027-co", 2],
  ["ducati-panigale-v4-2025-europa", 2],
  ["ducati-panigale-v4-s-2025-europa", 2],
]);

export function paintPreviewKey(id) {
  const version = previewVersions.get(id) ?? 1;
  return "gumo:paint-thumb:v" + version + ":" + id;
}
