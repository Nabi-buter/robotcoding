import { h } from '../ui/dom.js';
import { runnerStatus } from '../core/runner.js';
import { LANGS } from '../core/languages.js';
import { MISSIONS, UNITS, MISSION_BY_ID, finalOfUnit } from '../content/index.js';
import { lang as langState, load } from '../state/storage.js';
import { levelFor } from '../state/adaptive.js';

export function runnerLine(lang) {
  const line = h('div', { class: 'runner-line', role: 'status' }, h('span', { class: 'runner-dot wait' }), h('span', {}, `${LANGS[lang].name} 실행기 확인 중…`));
  runnerStatus(lang).then((st) => {
    line.replaceChildren(
      h('span', { class: `runner-dot ${st.ready ? 'ok' : 'bad'}` }),
      h('span', {}, st.ready
        ? `${LANGS[lang].name} 실행기 준비됨 · ${st.version || ''}${LANGS[lang].runner === 'browser' || st.browser ? ' (브라우저에서 격리 실행)' : ' (서버 일회성 실행 환경)'}`
        : `${LANGS[lang].name} 실행기 준비 안 됨 · ${st.detail}`),
    );
    line.dataset.ready = st.ready ? '1' : '0';
  });
  return line;
}

export function progressOf(lang) {
  const L = langState(lang);
  const core = MISSIONS.filter((m) => m.type !== 'challenge');
  const done = core.filter((m) => L.completed[m.id]).length;
  const challenges = MISSIONS.filter((m) => m.type === 'challenge');
  const challengeDone = challenges.filter((m) => L.completed[m.id]).length;
  let unit = 1;
  for (const u of UNITS) { unit = u.id; if (!L.completed[finalOfUnit(u.id).id]) break; }
  const allDone = done === core.length;
  const trophies = Object.values(load().trophies).filter((t) => t.lang === lang && t.kind !== 'challenge').length;
  return { done, total: core.length, unit, allDone, trophies, challengeDone, challengeTotal: challenges.length, started: Boolean(L.experience) };
}

export function lastInfo(lang) {
  const L = langState(lang);
  if (!L.last || !MISSION_BY_ID[L.last.missionId]) return null;
  const m = MISSION_BY_ID[L.last.missionId];
  const draft = L.drafts[`${L.last.missionId}:${L.last.variant}`];
  return { ...L.last, mission: m, hasDraft: Boolean(draft), draftAt: draft && draft.at };
}

export function missionHref(lang, id, mode = 'main') {
  return `#/mission/${lang}/${id}/${mode}`;
}

export function levelText(lang, id) {
  return ['관찰하기', '한 부분 바꾸기', '한 줄 쓰기', '여러 줄 조합하기'][levelFor(lang, id)];
}

export function trophySvg(lang, kind = 'final') {
  const colors = { python: '#3572a5', javascript: '#c9a400', java: '#b07219', cpp: '#f34b7d' };
  if (kind === 'challenge') {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 56 64');
    svg.setAttribute('class', 'trophy-svg');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = `<path d="M18 2h8l6 16h-8zM38 2h-8l-6 16h8z" fill="${colors[lang] || '#555'}"/>
  <circle cx="28" cy="38" r="18" fill="#f2b632" stroke="#b07d10" stroke-width="2"/>
  <path d="M28 27l3.4 7 7.6 1-5.5 5.3 1.3 7.6L28 44.3 21.2 48l1.3-7.6L17 35l7.6-1z" fill="#fff6d5"/>`;
    return svg;
  }
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 56 64');
  svg.setAttribute('class', 'trophy-svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `<path d="M14 6h28v12c0 9-6 16-14 16S14 27 14 18z" fill="#f2b632" stroke="#b07d10" stroke-width="2"/>
  <path d="M14 10H6c0 8 4 12 9 12M42 10h8c0 8-4 12-9 12" fill="none" stroke="#b07d10" stroke-width="3"/>
  <rect x="25" y="34" width="6" height="10" fill="#d99e1c"/><rect x="14" y="44" width="28" height="12" rx="3" fill="${colors[lang] || '#555'}"/>`;
  return svg;
}
