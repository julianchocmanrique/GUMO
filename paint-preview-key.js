export const ninja500Us2025 = "kawasaki-ninja-500-abs-2025-estados-unidos";

export const yamahaR62014 = "yamaha-r6-2014";

export function paintPreviewKey(id) {
  const version = id === ninja500Us2025 || id === yamahaR62014 ? 2 : 1;
  return "gumo:paint-thumb:v" + version + ":" + id;
}
