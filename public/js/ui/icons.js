// 직접 그린 작은 픽셀풍 아이콘 (이모지 대신). 16x16 격자, currentColor로 칠한다.
const P = {
  play: 'M4 2h2v1h2v1h2v1h2v1h1v2h-1v1h-2v1h-2v1H6v1H4z',
  stop: 'M3 3h10v10H3z',
  reset: 'M7 1h4v1h1v1h1v1h1v4h-2V5h-1V4H7v2L4 4l3-2zM2 8h2v3h1v1h4v-2l3 2-3 2v-1H5v-1H4v-1H3v-1H2z',
  hint: 'M6 1h4v1h1v1h1v4h-1v2h-1v2H6V9H5V7H4V3h1V2h1zM6 12h4v1H6zM7 14h2v1H7z',
  map: 'M1 3h4v1h2V3h2v1h2V3h4v11h-4v-1H9v1H7v-1H5v1H1zM3 5v7h2V5zm4 0v7h2V5zm4 0v7h2V5z',
  code: 'M5 3h2v2H5v2H3v2h2v2h2v2H5v-2H3V9H1V7h2V5h2zM9 3h2v2h2v2h2v2h-2v2h-2v2H9v-2h2V9h2V7h-2V5H9z',
  terminal: 'M1 2h14v12H1zm2 2v8h10V4zm1 1h1v1h1v1h1v1H6v1H5v1H4V9h1V8h1V7H5V6H4zm4 4h4v1H8z',
  check: 'M12 3h2v2h-1v1h-1v1h-1v1h-1v1H9v1H8v1H7v1H5v-1H4V9H3V7h2v1h1v1h1V8h1V7h1V6h1V5h1V4h1z',
  cross: 'M3 3h2v1h1v1h1v1h2V5h1V4h1V3h2v2h-1v1h-1v1H9v2h1v1h1v1h1v2h-2v-1H9v-1H8v-1H7v1H6v1H5v1H3v-2h1v-1h1v-1h1V9h1V7H6V6H5V5H4z',
  lock: 'M5 2h6v1h1v4h1v7H3V7h1V3h1zm1 2v3h4V4zm1 5v3h2V9z',
  star: 'M7 1h2v3h1v1h5v2h-1v1h-2v1h1v3h1v2h-2v-1h-2v-1H7v1H5v1H3v-2h1v-3h1V8H3V7H1V5h5V4h1z',
  save: 'M2 2h10l2 2v10H2zm2 2v3h7V4zm2 6v3h4v-3z',
  folder: 'M1 3h5l1 1h8v9H1zm2 3v5h10V6z',
  file: 'M3 1h7l3 3v11H3zm2 2v10h6V5H8V3z',
  cpu: 'M5 1h1v2h1V1h2v2h1V1h1v2h2v2h2v1h-2v1h2v2h-2v1h2v1h-2v2h-2v2h-1v-2H9v2H7v-2H6v2H5v-2H3v-2H1v-1h2V9H1V7h2V6H1V5h2V3h2zm0 4v6h6V5z',
  bolt: 'M8 1h4l-2 5h3l-6 9 1-6H5z',
  flag: 'M3 1h2v14H3zm3 1h7l-2 3 2 3H6z',
  robot: 'M7 0h2v2h3v2h1v6h-1v1H4v-1H3V4h1V2h3zm-1 5v2h1V5zm3 0v2h1V5zM6 8h4v1H6zM4 12h8v3H9v-2H7v2H4z',
  info: 'M7 2h2v2H7zM6 6h3v6h1v2H6v-2h1V8H6z',
  warn: 'M7 1h2v2h1v2h1v2h1v2h1v2h1v3H1v-3h1V9h1V7h1V5h1V3h1zm0 4v5h2V5zm0 6v2h2v-2z',
  arrow: 'M9 3h2v2h2v2h2v2h-2v2h-2v2H9v-2h2V9H1V7h10V5H9z',
  back: 'M5 3h2v2H5v2h10v2H5v2h2v2H5v-2H3V9H1V7h2V5h2z',
  upgrade: 'M7 1h2v2h2v2h2v2H9v8H7V7H3V5h2V3h2z',
  medal: 'M3 1h3l2 4 2-4h3l-3 6h1v1h1v5h-1v1h-1v1H5v-1H4v-1H3V8h1V7h1zm3 8v3h4V9z',
  eye: 'M5 4h6v1h2v1h1v1h1v2h-1v1h-1v1h-2v1H5v-1H3v-1H2V9H1V7h1V6h1V5h2zm2 2v4h2V6z',
  link: 'M2 7h1V6h1V5h4v2H5v2h3v2H4v-1H3V9H2zM8 5h4v1h1v1h1v2h-1v1h-1v1H8V9h3V7H8zM6 7h4v2H6z',
};

/** @param {string} name  아이콘 이름  @param {string} [label]  보조기기용 이름(없으면 장식) */
export function icon(name, label) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('class', `ic ic-${name}`);
  svg.setAttribute('shape-rendering', 'crispEdges');
  if (label) { svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', label); } else svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', P[name] || P.info);
  path.setAttribute('fill', 'currentColor');
  path.setAttribute('fill-rule', 'evenodd');
  svg.append(path);
  return svg;
}
