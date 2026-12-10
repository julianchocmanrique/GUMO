const paths = {
  compare:
    '<rect x="3" y="4" width="7" height="16" rx="1"/><rect x="14" y="4" width="7" height="16" rx="1"/><path d="M5.5 8h2m9 0h2M5.5 12h2m9 0h2M5.5 16h2m9 0h2"/>',
  share: '<path d="M12 16V3m-4 4 4-4 4 4M5 13v7h14v-7"/>',
  search: '<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/>',
  bookmark:
    '<path d="M6 4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5V21l-6-4-6 4z"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5"/>',
  cube: '<path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5"/>',
  book: '<path d="M12 5c-2-2-6-2-10-1v15c4-1 8-1 10 1 2-2 6-2 10-1V4c-4-1-8-1-10 1zm0 0v15"/>',
  warning:
    '<path d="M10.3 4.2a2 2 0 0 1 3.4 0l8 14a2 2 0 0 1-1.7 3H4a2 2 0 0 1-1.7-3zM12 9v4m0 4h.01"/>',
  timeline:
    '<path d="M6 4v16m0-14h12M6 12h9m-9 6h12"/><circle cx="6" cy="6" r="1.5"/><circle cx="6" cy="12" r="1.5"/><circle cx="6" cy="18" r="1.5"/>',
  engine:
    '<path d="M6 8h3l2-3h5v3h2l2 3h2v7h-3l-2 2H9l-3-4H4V9h2Zm3-5h7M2 10v6"/>',
  power: '<path d="M14 2 4 14h7l-1 8 10-13h-7z"/>',
  torque:
    '<path d="M4 16a8 8 0 1 1 15 1M5 16h3m0-9 2 3m7-4-4 7"/><circle cx="12" cy="14" r="2"/>',
  weight: '<path d="M6 8h12l3 13H3z"/><circle cx="12" cy="6" r="3"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  expand: '<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
  folder: '<path d="M3 7V5h6l3 3h9v12H3z"/>',
  chev: '<path d="m9 5 7 7-7 7"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  camera: '<path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="4"/>',
  globe:
    '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
  calendar:
    '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v5m10-5v5M3 10h18"/>',
  sliders:
    '<path d="M4 7h5m5 0h6M4 17h10m5 0h1"/><circle cx="11" cy="7" r="2"/><circle cx="16" cy="17" r="2"/>',
  file: '<path d="M5 3h10l4 4v14H5zm9 0v6h5M8 13h8m-8 4h6"/>',
  history: '<path d="M3 10a9 9 0 1 1 1.2 7M3 5v5h5m4-3v5l3 2"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10h.01"/>',
  gauge: '<path d="M3 18a10 10 0 1 1 18 0zM12 14l5-5"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  wrench:
    '<path d="M21 3a6 6 0 0 1-7 8l-8 8a2 2 0 0 1-3-3l8-8a6 6 0 0 1 8-7l-4 4 3 2z"/>',
  rotate: '<path d="M3 11a9 9 0 1 1 2 7M3 5v6h6"/>',
  minus: '<path d="M5 12h14"/>',
  plus: '<path d="M5 12h14m-7-7v14"/>',
  bike: '<circle cx="5" cy="16" r="4"/><circle cx="19" cy="16" r="4"/><path d="m5 16 5-7 4 7H5m9 0 3-9h-4M7 9h4"/>',
};
export function icon(name, size = 19) {
  return (
    '<svg class="ico" style="--icon:' +
    size +
    'px" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">' +
    (paths[name] || paths.file) +
    "</svg>"
  );
}
