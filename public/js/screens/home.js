// 언어 선택 + 첫 방문
import { h } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { LANGS, LANG_ORDER } from '../core/languages.js';
import { lang as langState, load, save, storageAvailable } from '../state/storage.js';
import { runnerLine, progressOf, lastInfo, missionHref } from './common.js';
import { HOSTING } from '../core/runner.js';
import { UNITS, unitInfo } from '../content/index.js';
import { ADAPT } from '../config.js';
import { totalXp, rigFor } from '../state/progress.js';

export function renderHome(main) {
  const xp = totalXp(load());
  const rig = rigFor(xp);
  main.append(
    h('h1', {}, '어떤 언어로 로봇을 움직일까요?'),
    h('p', { class: 'lead' }, '여기서 쓰는 코드는 진짜 Python, JavaScript, Java, C++ 코드예요. 실행하면 탐사 로봇이 코드대로 움직여요. 진도는 언어마다 따로 쌓여요.'),
  );
  if (!storageAvailable()) {
    main.append(h('div', { class: 'notice warn', role: 'alert' }, icon('warn'), h('span', {}, '이 브라우저는 저장소를 쓸 수 없어요(시크릿 창 등). 창을 닫으면 오늘 한 내용이 사라져요.')));
  }
  if (HOSTING === 'static') {
    main.append(h('div', { class: 'notice' }, icon('info'), h('span', {}, '네 언어 모두 이 브라우저 안에서 컴파일하고 실행해요. Java와 C++는 처음 한 번 컴파일러를 내려받아요(Java 약 8MB, C++ 약 27MB).')));
  }
  if (xp > 0) {
    main.append(h('a', { class: 'notice ok', href: '#/computer', style: { textDecoration: 'none', color: 'inherit' } }, icon('cpu'),
      h('span', {}, `내 컴퓨터 XP ${xp} · 업그레이드 ${rig.done}/${rig.total}. `, h('span', { style: { textDecoration: 'underline' } }, '사양 보기'))));
  }
  const grid = h('div', { class: 'lang-grid' });
  for (const id of LANG_ORDER) {
    const meta = LANGS[id];
    const p = progressOf(id);
    const last = lastInfo(id);
    let status;
    if (!p.started) status = '아직 시작 전';
    else if (p.allDone) status = `${UNITS.length}개 단원 완주 · 트로피 ${p.trophies}개`;
    else status = `${p.unit}단원 ${unitInfo(p.unit, id).title} · 미션 ${p.done}/${p.total}${last && last.hasDraft ? ' · 쓰던 코드 있음' : ''}`;
    const actions = h('div', { class: 'actions' });
    if (!p.started) {
      actions.append(h('a', { class: 'btn primary', href: `#/start/${id}` }, `${meta.name}로 시작`));
    } else {
      if (last) actions.append(h('a', { class: 'btn primary', href: missionHref(id, last.missionId, last.variant) }, icon('play'), '이어서 탐험'));
      actions.append(h('a', { class: `btn${last ? '' : ' primary'}`, href: `#/map/${id}` }, icon('map'), '탐험 지도'));
    }
    grid.append(h('section', { class: 'card lang-card', 'aria-labelledby': `lang-${id}` },
      h('h2', { id: `lang-${id}` }, h('span', { class: `lang-mark ${id}`, 'aria-hidden': 'true' }, { python: 'Py', javascript: 'JS', java: 'Jv', cpp: 'C+' }[id]), meta.name),
      h('pre', { class: 'sample', 'aria-label': `${meta.name} 첫 통신 코드` }, meta.sample),
      h('div', { class: 'lang-status' }, h('div', {}, status), runnerLine(id)),
      actions,
    ));
  }
  main.append(grid);
  main.append(h('div', { class: 'notice' }, icon('save'), h('span', {}, '진도, 쓰던 코드, 컴퓨터 사양은 ', h('strong', {}, '이 브라우저에만'), ' 저장돼요. 다른 컴퓨터나 브라우저에서는 보이지 않으니, 공용 컴퓨터라면 늘 같은 자리의 같은 브라우저를 쓰세요.')));
}

const MATCH_SAYINGS = ['안녕', '출발', '도착'];
function sayLine(lang, text) {
  return { python: `print("${text}")`, javascript: `console.log("${text}");`, java: `System.out.println("${text}");`, cpp: `std::cout << "${text}" << '\\n';` }[lang];
}

export function renderStart(main, { lang }) {
  const meta = LANGS[lang];
  const L = langState(lang);
  load().profile.lastLang = lang;
  main.append(
    h('a', { class: 'backlink', href: '#/' }, icon('back'), '언어 선택'),
    h('h1', {}, `${meta.name}로 시작하기`),
    h('p', { class: 'lead' }, '코딩 경험을 골라 주세요. 점수를 매기려는 게 아니라, 첫 미션에서 코드를 얼마나 채워 둘지 정하려는 거예요.'),
  );
  const begin = (experience) => {
    L.experience = experience;
    L.baseOffset = ADAPT.START_OFFSET[experience];
    L.onboarding = { stage: experience === 'block' ? 'match' : 'mission', result: null, at: Date.now() };
    save(true);
  };
  const choice = (id, tag, title, desc, onClick) => h('button', { class: 'card choice', type: 'button', id, onClick },
    h('span', { class: 'choice-tag' }, tag), h('h2', {}, title), h('span', { class: 'muted' }, desc));
  main.append(h('div', { class: 'choice-grid' },
    choice('choice-new', '[ 01 ]', '코딩이 처음이에요', '예제 코드에서 한 군데만 바꿔 보는 출력 미션부터 해요.', () => { begin('beginner'); location.hash = missionHref(lang, 'u1m1', 'main'); }),
    choice('choice-block', '[ 02 ]', '블록 코딩을 해봤어요', '말하기 블록과 같은 일을 하는 출력문을 짝지어 본 다음, 한 줄을 직접 써요.', () => { begin('block'); renderMatch(main, lang); }),
    choice('choice-text', '[ 03 ]', '텍스트 코딩을 조금 해봤어요', '빈칸 채우기 없이 여러 줄을 직접 짜면서 시작해요. 잘 풀면 처음부터 설계하는 단계까지 올라가고, 단원마다 도전 미션도 열려요.', () => { begin('text'); location.hash = missionHref(lang, 'u1m1', 'main'); }),
  ));
  if (L.experience === 'block' && L.onboarding && L.onboarding.stage === 'match') renderMatch(main, lang);
}

function renderMatch(main, lang) {
  main.replaceChildren();
  const meta = LANGS[lang];
  main.append(
    h('a', { class: 'backlink', href: '#/' }, icon('back'), '언어 선택'),
    h('h1', {}, '블록과 코드 짝짓기'),
    h('p', { class: 'lead' }, `왼쪽에서 말하기 블록을 고르고, 오른쪽에서 같은 일을 하는 ${meta.name} 출력문을 고르세요.`),
  );
  const order = [...MATCH_SAYINGS].sort(() => Math.random() - 0.5);
  let picked = null;
  let matched = 0;
  const status = h('p', { role: 'status', 'aria-live': 'polite', class: 'muted' }, '블록을 하나 골라 보세요.');
  const blocks = MATCH_SAYINGS.map((t) => h('button', { class: 'block', type: 'button', 'aria-pressed': 'false', 'data-say': t }, '말하기', h('span', { class: 'say-slot' }, t)));
  const lines = order.map((t) => h('button', { class: 'codeline', type: 'button', 'data-say': t, 'aria-label': `코드 ${sayLine(lang, t)}` }, sayLine(lang, t)));
  blocks.forEach((b) => b.addEventListener('click', () => {
    if (b.classList.contains('matched')) return;
    blocks.forEach((x) => x.setAttribute('aria-pressed', 'false'));
    b.setAttribute('aria-pressed', 'true');
    picked = b;
    status.textContent = `"${b.dataset.say}" 블록을 골랐어요. 이제 같은 일을 하는 코드를 고르세요.`;
  }));
  lines.forEach((l) => l.addEventListener('click', () => {
    if (l.classList.contains('matched')) return;
    if (!picked) { status.textContent = '왼쪽에서 블록을 먼저 골라 주세요.'; return; }
    if (picked.dataset.say === l.dataset.say) {
      matched++;
      for (const el of [picked, l]) { el.classList.add('matched'); el.setAttribute('aria-pressed', 'false'); el.setAttribute('aria-disabled', 'true'); el.prepend(h('span', { class: 'pair-badge' }, String(matched))); }
      status.textContent = `맞아요. 따옴표 안 글자가 그대로 말풍선에 나와요. (${matched}/3)`;
      picked = null;
      if (matched === 3) done.hidden = false;
    } else {
      status.textContent = '따옴표 안 글자를 다시 비교해 보세요.';
    }
  }));
  const done = h('div', { class: 'card', hidden: true },
    h('h2', {}, '이번엔 직접 한 줄'),
    h('p', {}, '첫 미션에서 출력문 한 줄을 직접 써서 로봇이 내 호출명을 말하게 해 봐요.'),
    h('a', { class: 'btn primary big', href: missionHref(lang, 'u1m1', 'main'), onClick: () => { const L = langState(lang); L.onboarding.stage = 'mission'; save(true); } }, '첫 미션 시작', icon('arrow')),
  );
  main.append(
    h('div', { class: 'match' }, h('div', { class: 'match-col', 'aria-label': '말하기 블록' }, blocks), h('div', { class: 'match-col', 'aria-label': `${meta.name} 출력문` }, lines)),
    status, done,
  );
}
