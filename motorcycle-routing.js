const categoryFamilies = {
  deportiva: "sport",
  supersport: "sport",
  naked: "naked",
  urbana: "naked",
  scooter: "scooter",
  aventura: "adventure",
  "doble proposito": "dirt",
  enduro: "enduro",
  rally: "rally",
  supermotard: "motard",
  "sport touring": "tour",
  cruiser: "cruiser",
};

const normalize = (value) =>
  String(value ?? "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "");

export function motorcycleFamily(m) {
  const model = normalize(m.model);
  if (model.includes("hayabusa")) return "hyper";
  if (/^klr/.test(model)) return "adventure";
  if (/\b(nmax|burgman)\b/.test(model)) return "maxi";
  if (/^viva\b/.test(model)) return "underbone";
  if (/^gn\b/.test(model)) return "cruiser";
  if (/^(ax4|nkd)\b/.test(model)) return "standard";
  if (/\b(8tt?|cb650r)\b/.test(model)) return "retro";
  return categoryFamilies[normalize(m.category)] ?? "naked";
}

export function lengthInMillimetres(value) {
  const match = String(value ?? "")
    .trim()
    .match(/^([\d.,\u00a0\u202f ]+)\s*(mm|cm|pulg\.?|in\b|\"|m\b)?/i);
  if (!match) return 0;
  const normalized = match[1]
    .trim()
    .replace(/[\s.,](?=\d{3}(?:\D|$))/g, "")
    .replace(",", ".");
  const unit = match[2]?.toLowerCase();
  const factor =
    { cm: 10, m: 1000, in: 25.4, '"': 25.4, pulg: 25.4, "pulg.": 25.4 }[unit] ??
    1;
  return Number(normalized) * factor || 0;
}
