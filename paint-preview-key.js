export const ninja500Us2025 = "kawasaki-ninja-500-abs-2025-estados-unidos";

export function paintPreviewKey(id) {
  const version = id === ninja500Us2025 ? 2 : 1;
  return "gumo:paint-thumb:v" + version + ":" + id;
}
