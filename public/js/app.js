// 로봇 탐험대 앱: 화면 전환과 공통 머리글
import { load, save, onSave, storageAvailable, reloadFromStorage } from './state/storage.js';
import { LANGS } from './core/languages.js';
import { h, fmtTime } from './ui/dom.js';
import { renderHome, renderStart } from './screens/home.js';
import { renderExplore, renderBye } from './screens/explore.js';
import { renderMission } from './screens/mission.js';
import { renderComputer } from './screens/computer.js';

const main = document.getElementById('main');
let cleanup = null;

const ROUTES = [
  { re: /^#?\/?$/, nav: 'home', render: (m) => renderHome(m) },
  { re: /^#\/start\/(\w+)$/, nav: 'home', keys: ['lang'], render: renderStart },
  { re: /^#\/map\/(\w+)$/, nav: 'map', keys: ['lang'], render: renderExplore },
  { re: /^#\/map$/, nav: 'map', render: () => { const l = load().profile.lastLang; location.replace(l ? `#/map/${l}` : '#/'); } },
  { re: /^#\/mission\/(\w+)\/(\w+)\/(\w+)$/, nav: 'map', keys: ['lang', 'id', 'mode'], render: renderMission },
  { re: /^#\/computer$/, nav: 'computer', render: (m) => renderComputer(m) },
  { re: /^#\/desk$/, nav: 'computer', render: () => { location.replace('#/computer'); } },
  { re: /^#\/bye\/(\w+)$/, nav: 'home', keys: ['lang'], render: renderBye },
];

function route() {
  if (cleanup) { try { cleanup(); } catch (e) { console.error(e); } cleanup = null; }
  main.replaceChildren();
  const hash = location.hash || '#/';
  for (const r of ROUTES) {
    const m = hash.match(r.re);
    if (!m) continue;
    const params = {};
    (r.keys || []).forEach((k, i) => { params[k] = m[i + 1]; });
    if (params.lang && !LANGS[params.lang]) { location.replace('#/'); return; }
    document.querySelectorAll('[data-nav]').forEach((a) => {
      if (a.dataset.nav === r.nav) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    const last = load().profile.lastLang;
    document.getElementById('nav-map').href = last ? `#/map/${last}` : '#/';
    try {
      cleanup = r.render(main, params) || null;
    } catch (e) {
      console.error(e);
      main.append(h('div', { class: 'card' }, h('h1', {}, '화면을 여는 중 문제가 생겼어요'), h('p', {}, String(e.message || e)), h('a', { class: 'btn', href: '#/' }, '처음 화면')));
    }
    window.scrollTo(0, 0);
    if (document.activeElement === document.body || !main.contains(document.activeElement)) main.focus({ preventScroll: true });
    return;
  }
  location.replace('#/');
}

function updateBadge() {
  const badge = document.getElementById('savebadge');
  const time = document.getElementById('savebadge-time');
  if (storageAvailable()) {
    badge.classList.remove('warn');
    time.textContent = fmtTime(Date.now());
  } else {
    badge.classList.add('warn');
    time.textContent = '안 됨';
    badge.title = '이 브라우저는 저장소를 쓸 수 없어요(시크릿 창 등).';
  }
}

load();
onSave(updateBadge);
if (!storageAvailable()) updateBadge();
window.addEventListener('hashchange', route);
// 다른 탭에서 진도가 바뀌면 다시 읽어 화면을 새로 그린다 (오래된 내용으로 덮어쓰지 않도록).
window.addEventListener('storage', (e) => {
  if (e.key && e.key.startsWith('robot-explorers')) { reloadFromStorage(); route(); }
});
window.addEventListener('pagehide', () => { if (cleanup) { try { cleanup(); } catch { /* 무시 */ } cleanup = null; } save('if-dirty'); });
route();
