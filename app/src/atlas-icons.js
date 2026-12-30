// Motion Atlas line icons, shared with the standalone gallery.
const icons = {
  menu: 'M3 6h18M3 12h18M3 18h18',
  close: 'M5 5l14 14M19 5 5 19',
  wave: 'M2 9q5-7 10 0t10 0M2 14q5-7 10 0t10 0M2 19q5-7 10 0t10 0',
  cloud: 'M6 18a4 4 0 1 1 0-8 6 6 0 0 1 12 0 4 4 0 0 1 0 8ZM4 21h11',
  circles: 'M13 9a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM21 15a6 6 0 1 1-12 0 6 6 0 1 1 12 0Z',
  spring: 'M2 12h3l2-8 4 16 3-16 3 16 2-8h3',
  edge: 'M3 4v16M21 4v16M8 8h8v8H8z',
  dock: 'M2 12h4v6H2zM9 6h6v12H9zM18 12h4v6h-4z',
  list: 'M4 6h16M4 12h10M4 18h13',
  tabs: 'M6 5h12q4 0 4 4v6q0 4-4 4H6q-4 0-4-4V9q0-4 4-4ZM6 9h5v6H6z',
  globe: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM3 12h18M12 3q8 9 0 18-8-9 0-18Z',
  type: 'M4 8V5h16v3M12 5v14M8 19h8',
  number: 'M5 9h15M4 15h15M11 4 8 20M17 4l-3 16',
  decode: 'M8 5H4v14h4M16 5h4v14h-4M10 9l4 6M14 9l-4 6',
  search: 'M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0ZM15 15l6 6',
  moon: 'M20.8 14A9 9 0 0 1 10 3.2 9 9 0 1 0 20.8 14Z',
  sun: 'M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
  star: 'M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-2.9-5.6 2.9 1.1-6.2L3 9.6l6.2-.9Z',
  link: 'M9 15l6-6M7 11l-2 2a4.3 4.3 0 0 0 6 6l2-2M11 7l2-2a4.3 4.3 0 0 1 6 6l-2 2',
  code: 'M7 6l-6 6 6 6M17 6l6 6-6 6M14 4l-4 16',
  book: 'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
  bot: 'M5 7h14q2 0 2 2v9q0 2-2 2H5q-2 0-2-2V9q0-2 2-2ZM9 12v3m6-3v3M12 7V3H9M1 12v3m22-3v3',
  copy: 'M10 9h9q2 0 2 2v8q0 2-2 2h-9q-2 0-2-2v-8q0-2 2-2ZM15 6V5q0-2-2-2H5Q3 3 3 5v8q0 2 2 2',
  reset: 'M4 5v6h6M4 11a8 8 0 1 1 2 7',
  replay: 'M4 5v6h6M4 11a8 8 0 1 1 2 7',
  play: 'M6 4l13 8-13 8Z',
  pause: 'M8 5v14M16 5v14',
  expand: 'M4 10V4h6M14 4h6v6M20 14v6h-6M10 20H4v-6',
  shrink: 'M10 4v6H4M14 4v6h6M14 20v-6h6M10 20v-6H4',
  save: 'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
  pointer: 'M4 3l6 17 3-7 7-3Z',
};
export const icon = (k) =>
  '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' +
  (k === 'pause' ? 2.6 : 1.75) +
  '" stroke-linecap="round" stroke-linejoin="round"><path d="' +
  (icons[k] || icons.wave) +
  '"/></svg>';
