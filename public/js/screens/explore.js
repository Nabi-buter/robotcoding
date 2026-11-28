// 탐험 지도 + 오늘 탐험 마치기
import { h, fmtTime } from '../ui/dom.js';
import { LANGS } from '../core/languages.js';
import { UNITS, missionsOfUnit, finalOfUnit, MISSION_BY_ID, TYPE_NAMES, VARIANT_NAMES, CONCEPT_NAMES } from '../content/index.js';
import { lang as langState, load, save } from '../state/storage.js';
import { isMissionOpen, isUnitUnlocked, nextTask, conceptOffset, levelFor } from '../state/adaptive.js';
import { LEVEL_NAMES } from '../core/levels.js';
import { runnerLine, progressOf, lastInfo, missionHref } from './common.js';

export function renderExplore(main, { lang }) {
  const s = load();
  const L = langState(lang);
  s.profile.lastLang = lang; // 다음 저장 때 함께 기록된다 (보기만 해서는 저장하지 않음)
  if (!L.experience) { location.hash = `#/start/${lang}`; return; }
  const teacher = s.settings.teacher;
  const p = progressOf(lang);
  const last = lastInfo(lang);
  const next = nextTask(lang);

  const resume = h('div', { class: 'resume' });
  if (last) {
    resume.append(
      h('a', { class: 'btn primary big', href: missionHref(lang, last.missionId, last.variant), id: 'resume-btn' }, '▶ 이어서 탐험'),
      h('span', { class: 'muted small' }, `${last.mission.unit}단원 · ${last.mission.title}${VARIANT_NAMES[last.variant] ? ` (${VARIANT_NAMES[last.variant]})` : ''}${last.hasDraft ? ` · 작성 중인 코드 ${fmtTime(last.draftAt)} 저장` : ''}`),
    );
  } else if (next) {
    resume.append(h('a', { class: 'btn primary big', href: missionHref(lang, next.missionId, next.variant) }, '▶ 탐험 시작'));
  }
  if (next) {
    const nm = MISSION_BY_ID[next.missionId];
    const why = next.reason === 'review' ? ' · 힌트를 보고 통과해서, 지도가 다른 짧은 복습이에요'
      : next.reason === 'apply' ? ' · 새 입력의 응용 과제예요'
        : next.reason === 'scaffold' ? ' · 발판 연습 중이에요' : '';
    resume.append(h('span', { class: 'small' }, '다음 미션: ', h('a', { href: missionHref(lang, next.missionId, next.variant) }, `${nm.unit}단원 ${nm.title}${VARIANT_NAMES[next.variant] ? ` (${VARIANT_NAMES[next.variant]})` : ''}`), why));
  } else {
    resume.append(h('span', { class: 'chip ok' }, '🏆 모든 미션을 완료했어요! 완료한 미션은 언제든 다시 열 수 있어요.'));
  }

  main.append(
    h('p', { class: 'muted' }, h('a', { href: '#/' }, '← 언어 선택')),
    h('div', { class: 'explore-head' },
      h('div', {},
        h('h1', {}, `${LANGS[lang].name} 탐험 지도`),
        h('p', { class: 'lead' }, `현재 ${p.unit}단원 · 미션 ${p.done}/${p.total} 완료 · 트로피 ${p.trophies}개 · 도전 ${p.challengeDone}/${p.challengeTotal}`),
        runnerLine(lang)),
      resume),
  );

  const units = h('div', { class: 'units' });
  for (const u of UNITS) {
    const unlocked = isUnitUnlocked(lang, u.id, teacher);
    const fin = finalOfUnit(u.id);
    const done = Boolean(L.completed[fin.id]);
    const current = !done && unlocked && u.id === p.unit;
    const list = h('ol', { class: 'mission-list' });
    for (const m of missionsOfUnit(u.id)) {
      const isDone = Boolean(L.completed[m.id]);
      const open = isMissionOpen(lang, m.id, teacher);
      const isNext = next && next.missionId === m.id && next.variant === 'main';
      const isChallenge = m.type === 'challenge';
      const cls = `mnode${isDone ? ' done' : ''}${isNext ? ' next' : ''}${open ? '' : ' locked'}${isChallenge ? ' challenge' : ''}`;
      const icon = h('span', { class: 'icon', 'aria-hidden': 'true' }, isDone ? '✓' : isNext ? '▶' : isChallenge ? '⭐' : open ? '•' : '🔒');
      const lockedText = isChallenge ? ' · 종합 탐험 뒤 열림' : ' · 잠김';
      const label = h('span', {}, m.title, h('br'), h('span', { class: 'tag' }, `${TYPE_NAMES[m.type]}${isChallenge ? ' · 선택' : ''}${isDone ? ' · 완료' : isNext ? ' · 다음 미션' : open ? '' : lockedText}`));
      list.append(h('li', {}, open
        ? h('a', { class: cls, href: missionHref(lang, m.id, 'main'), 'aria-label': `${m.title}, ${TYPE_NAMES[m.type]}${isDone ? ', 완료, 다시 열기' : isNext ? ', 다음 미션' : ''}` }, icon, label)
        : h('span', { class: cls, 'aria-disabled': 'true', 'aria-label': `${m.title}, 잠김` }, icon, label)));
    }
    const trophy = s.trophies[`${lang}:${u.id}`];
    units.append(h('section', { class: `card unit${done ? ' done' : ''}${current ? ' current' : ''}${unlocked ? '' : ' locked'}`, 'aria-labelledby': `unit-${u.id}` },
      h('div', { class: 'unit-num', 'aria-hidden': 'true' }, String(u.id)),
      h('div', {},
        h('div', { class: 'unit-title' },
          h('h2', { id: `unit-${u.id}`, style: { margin: 0 } }, `${u.id}. ${u.title}`),
          done ? h('span', { class: 'chip ok' }, '완료') : current ? h('span', { class: 'chip brand' }, '현재 단원') : unlocked ? null : h('span', { class: 'chip' }, '🔒 이전 단원 종합 탐험을 마치면 열려요'),
          trophy ? h('a', { class: 'chip warn', href: '#/desk' }, '🏆 트로피') : null,
          s.trophies[`${lang}:${u.id}:challenge`] ? h('a', { class: 'chip star', href: '#/desk' }, '⭐ 도전 배지') : null),
        h('p', { class: 'unit-learn' }, `배울 것: ${u.learn.join(' · ')}  —  마지막 탐험: ${u.finale}`),
        list)));
  }
  main.append(units);

  // 선생님 도구
  const helpRows = Object.keys(CONCEPT_NAMES).map((c) => {
    const sample = UNITS.find((u) => u.concept === c);
    const first = missionsOfUnit(sample.id)[0];
    return h('tr', {}, h('td', {}, CONCEPT_NAMES[c]), h('td', {}, String(conceptOffset(lang, c))), h('td', {}, LEVEL_NAMES[levelFor(lang, first.id)]));
  });
  main.append(h('details', { class: 'teacher card' },
    h('summary', {}, '선생님 도구'),
    h('p', { class: 'small muted' }, '작성 도움 단계는 학생의 등급이 아니라, 이 언어·개념에서 제공하는 작성 도움의 양이에요.'),
    h('table', { class: 'help-table' }, h('thead', {}, h('tr', {}, h('th', {}, '개념'), h('th', {}, '조정값'), h('th', {}, '단원 첫 미션 단계'))), h('tbody', {}, helpRows)),
    h('div', { class: 'row', style: { marginTop: '12px' } },
      h('label', { class: 'row' }, h('input', { type: 'checkbox', checked: teacher ? true : null, onChange: (e) => { s.settings.teacher = e.target.checked; save(true); location.reload(); } }), '모든 미션 열기(시범 수업·점검용)'),
      h('button', { class: 'btn small', type: 'button', onClick: () => {
        if (confirm(`${LANGS[lang].name}의 진도, 작성 중인 코드, 도움 단계를 이 브라우저에서 지울까요? (트로피는 남아요)`)) { delete s.langs[lang]; save(true); location.hash = '#/'; }
      } }, `${LANGS[lang].name} 진도 초기화`)),
  ));
}

export function renderBye(main, { lang }) {
  const L = langState(lang);
  const s = load();
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const done = Object.entries(L.completed).filter(([, v]) => v.at >= today.getTime()).map(([id]) => MISSION_BY_ID[id]).filter(Boolean);
  const trophies = Object.values(s.trophies).filter((t) => t.lang === lang && t.earnedAt >= today.getTime());
  main.append(h('section', { class: 'card bye' },
    h('div', { class: 'big-emoji', 'aria-hidden': 'true' }, '🛰️'),
    h('h1', {}, '오늘 탐험 끝!'),
    h('p', { class: 'lead' }, `${LANGS[lang].name}로 오늘 미션 ${done.length}개를 완료했어요${trophies.length ? `, 트로피 ${trophies.length}개를 얻었어요` : ''}.`),
    done.length ? h('ul', { class: 'today-list' }, done.map((m) => h('li', {}, `${m.unit}단원 · ${m.title}`))) : null,
    h('div', { class: 'notice' }, '💾', h('span', {}, '작성 중인 코드와 진도는 이 브라우저에 저장돼요. 다음에 같은 브라우저에서 ', h('strong', {}, '이어서 탐험'), '을 누르면 그대로 돌아와요.')),
    h('div', { class: 'row', style: { justifyContent: 'center' } },
      h('a', { class: 'btn primary', href: '#/' }, '처음 화면으로'),
      h('a', { class: 'btn', href: '#/desk' }, '내 책상 보기')),
  ));
}
