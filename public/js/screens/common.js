import { h } from '../ui/dom.js';
import { runnerStatus } from '../core/runner.js';
import { LANGS } from '../core/languages.js';
import { UNITS, MISSION_BY_ID, finalOfUnit, missionsFor } from '../content/index.js';
import { lang as langState, load } from '../state/storage.js';
import { levelFor } from '../state/adaptive.js';
import { LEVEL_NAMES } from '../core/levels.js';

export function runnerLine(lang) {
  const line = h('div', { class: 'runner-line', role: 'status' }, h('span', { class: 'runner-dot wait' }), h('span', {}, `${LANGS[lang].name} 실행기 확인 중`));
  runnerStatus(lang).then((st) => {
    line.replaceChildren(
      h('span', { class: `runner-dot ${st.ready ? 'ok' : 'bad'}` }),
      h('span', {}, st.ready
        ? `준비됨 · ${st.version || ''}${LANGS[lang].runner === 'browser' || st.browser ? ' · 브라우저' : ' · 서버'}`
        : `준비 안 됨 · ${st.detail}`),
    );
    line.dataset.ready = st.ready ? '1' : '0';
  });
  return line;
}

export function progressOf(lang) {
  const L = langState(lang);
  const mine = missionsFor(lang);
  const core = mine.filter((m) => m.type !== 'challenge');
  const done = core.filter((m) => L.completed[m.id]).length;
  const challenges = mine.filter((m) => m.type === 'challenge');
  const challengeDone = challenges.filter((m) => L.completed[m.id]).length;
  let unit = 1;
  for (const u of UNITS) { unit = u.id; if (!L.completed[finalOfUnit(u.id, lang).id]) break; }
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
  return LEVEL_NAMES[levelFor(lang, id)];
}
