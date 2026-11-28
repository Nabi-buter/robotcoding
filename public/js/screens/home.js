// 언어 선택 + 첫 방문
import { h, toast } from '../ui/dom.js';
import { LANGS, LANG_ORDER } from '../core/languages.js';
import { lang as langState, load, save, storageAvailable } from '../state/storage.js';
import { runnerLine, progressOf, lastInfo, missionHref } from './common.js';
import { HOSTING } from '../core/runner.js';
import { UNITS } from '../content/index.js';
import { ADAPT } from '../config.js';

export function renderHome(main) {
  const s = load();
  main.append(
    h('h1', {}, '어떤 언어로 로봇을 조종할까요?'),
    h('p', { class: 'lead' }, '진짜 프로그래밍 언어로 코드를 쓰면 탐사 로봇이 그대로 움직여요. 언어마다 진도가 따로 저장돼요.'),
  );
  if (!storageAvailable()) {
    main.append(h('div', { class: 'notice warn', role: 'alert' }, '⚠️', h('span', {}, '이 브라우저는 저장소를 쓸 수 없어요(시크릿 창 등). 지금 공부한 내용은 창을 닫으면 사라져요.')));
  }
  if (HOSTING === 'static') {
    main.append(h('div', { class: 'notice' }, 'ℹ️', h('span', {}, '이 사이트는 GitHub Pages(정적 웹)로 배포돼 있어요. 네 언어 모두 ', h('strong', {}, '이 브라우저 안의 진짜 컴파일러·실행기'), '로 실행돼요. Java와 C++는 처음 실행할 때 컴파일러를 한 번 내려받아요(Java 약 8MB, C++ 약 27MB).')));
  }
  const grid = h('div', { class: 'lang-grid' });
  for (const id of LANG_ORDER) {
    const meta = LANGS[id];
    const p = progressOf(id);
    const last = lastInfo(id);
    let status;
    if (!p.started) status = '처음 시작해요';
    else if (p.allDone) status = `8개 단원 모두 완료 · 트로피 ${p.trophies}개`;
    else status = `${p.unit}단원 ${UNITS[p.unit - 1].title} 진행 중 · 미션 ${p.done}/${p.total} 완료${last && last.hasDraft ? ' · 작성 중인 코드 있음' : ''}`;
    const actions = h('div', { class: 'actions' });
    if (!p.started) {
      actions.append(h('a', { class: 'btn primary', href: `#/start/${id}` }, `${meta.name}로 시작`));
    } else {
      if (last) actions.append(h('a', { class: 'btn primary', href: missionHref(id, last.missionId, last.variant) }, '이어서 탐험'));
      actions.append(h('a', { class: `btn${last ? '' : ' primary'}`, href: `#/map/${id}` }, '탐험 지도'));
    }
    grid.append(h('section', { class: 'card lang-card', 'aria-labelledby': `lang-${id}` },
      h('h2', { id: `lang-${id}` }, h('span', { class: `lang-mark ${id}`, 'aria-hidden': 'true' }, meta.name.slice(0, 2)), meta.name),
      h('pre', { class: 'sample', 'aria-label': `${meta.name} 첫 통신 코드` }, meta.sample),
      h('div', { class: 'lang-status' }, h('div', {}, status), runnerLine(id)),
      actions,
    ));
  }
  main.append(grid);
  main.append(h('div', { class: 'notice' }, '💾', h('span', {}, '진도와 작성 중인 코드, 트로피는 ', h('strong', {}, '이 브라우저에 저장돼요'), '. 다른 컴퓨터나 다른 브라우저에서는 보이지 않아요. 공용 컴퓨터라면 같은 자리의 같은 브라우저에서 이어서 하세요.')));
  void s;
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
    h('p', { class: 'muted' }, h('a', { href: '#/' }, '← 언어 선택')),
    h('h1', {}, `${meta.name} 탐험을 시작해요`),
    h('p', { class: 'lead' }, '코딩을 해 본 경험에 맞춰 첫 미션을 준비할게요. 고른 것에 따라 등급이 매겨지지는 않아요. 시작하는 도움의 양만 달라져요.'),
  );
  const begin = (experience) => {
    L.experience = experience;
    L.baseOffset = ADAPT.START_OFFSET[experience];
    L.onboarding = { stage: experience === 'block' ? 'match' : 'mission', result: null, at: Date.now() };
    save(true);
  };
  const choices = h('div', { class: 'choice-grid' },
    h('button', { class: 'card choice', type: 'button', onClick: () => { begin('beginner'); location.hash = missionHref(lang, 'u1m1', 'main'); } },
      h('span', { class: 'emoji', 'aria-hidden': 'true' }, '🌱'),
      h('h2', {}, '코딩이 처음이에요'),
      h('span', { class: 'muted' }, '예제 코드에서 한 부분만 바꿔 보는 출력 미션부터 시작해요.')),
    h('button', { class: 'card choice', type: 'button', onClick: () => { begin('block'); renderMatch(main, lang); } },
      h('span', { class: 'emoji', 'aria-hidden': 'true' }, '🧩'),
      h('h2', {}, '블록 코딩을 해봤어요'),
      h('span', { class: 'muted' }, '말하기 블록과 같은 일을 하는 출력문을 연결해 보고, 한 줄을 직접 써 봐요.')),
    h('button', { class: 'card choice', type: 'button', id: 'choice-text', onClick: () => { begin('text'); location.hash = missionHref(lang, 'u1m1', 'main'); } },
      h('span', { class: 'emoji', 'aria-hidden': 'true' }, '🚀'),
      h('h2', {}, '텍스트 코딩을 조금 해봤어요'),
      h('span', { class: 'muted' }, '빈칸 채우기 대신 여러 줄을 직접 조합하며 시작하고, 계속 잘하면 처음부터 설계하는 단계까지 올라가요. 단원마다 ⭐ 도전 미션도 기다려요.')),
  );
  main.append(choices);
  if (L.experience === 'block' && L.onboarding && L.onboarding.stage === 'match') renderMatch(main, lang);
}

function renderMatch(main, lang) {
  main.replaceChildren();
  const meta = LANGS[lang];
  main.append(
    h('p', { class: 'muted' }, h('a', { href: '#/' }, '← 언어 선택')),
    h('h1', {}, '블록과 코드 연결하기'),
    h('p', { class: 'lead' }, `왼쪽 말하기 블록을 고른 다음, 같은 일을 하는 ${meta.name} 출력문을 오른쪽에서 고르세요.`),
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
    status.textContent = `"${b.dataset.say}" 말하기 블록을 골랐어요. 같은 일을 하는 코드를 고르세요.`;
  }));
  lines.forEach((l) => l.addEventListener('click', () => {
    if (l.classList.contains('matched')) return;
    if (!picked) { status.textContent = '먼저 왼쪽에서 말하기 블록을 골라 주세요.'; return; }
    if (picked.dataset.say === l.dataset.say) {
      matched++;
      for (const el of [picked, l]) { el.classList.add('matched'); el.setAttribute('aria-pressed', 'false'); el.setAttribute('aria-disabled', 'true'); el.prepend(h('span', { class: 'pair-badge' }, String(matched))); }
      status.textContent = `맞아요! 따옴표 안의 글자가 그대로 말풍선에 나와요. (${matched}/3)`;
      picked = null;
      if (matched === 3) done.hidden = false;
    } else {
      status.textContent = '따옴표 안의 글자를 다시 비교해 보세요.';
    }
  }));
  const done = h('div', { class: 'card', hidden: true },
    h('h2', {}, '이제 한 줄을 직접 써 볼까요?'),
    h('p', {}, '첫 미션에서는 출력문 한 줄을 직접 써서 로봇이 내 호출명을 말하게 해요.'),
    h('a', { class: 'btn primary big', href: missionHref(lang, 'u1m1', 'main'), onClick: () => { const L = langState(lang); L.onboarding.stage = 'mission'; save(true); } }, '첫 미션 시작'),
  );
  main.append(
    h('div', { class: 'match' }, h('div', { class: 'match-col', 'aria-label': '말하기 블록' }, blocks), h('div', { class: 'match-col', 'aria-label': `${meta.name} 출력문` }, lines)),
    status, done,
  );
  void toast;
}
