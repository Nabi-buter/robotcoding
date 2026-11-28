// 내 책상: 서랍을 열어 트로피를 고르고, 당시 풀이를 같은 조건에서 다시 실행한다.
import { h, append, clear, fmtDate } from '../ui/dom.js';
import { createMap } from '../ui/mapview.js';
import { LANGS, buildSource } from '../core/languages.js';
import { runProgram } from '../core/runner.js';
import { interpretCase, parseCompileError } from '../core/interpret.js';
import { grade } from '../core/grading.js';
import { MISSION_BY_ID, resolveMission } from '../content/index.js';
import { load } from '../state/storage.js';
import { listTrophies } from '../state/trophies.js';
import { trophySvg } from './common.js';

export function renderDesk(main) {
  const s = load();
  const trophies = listTrophies();
  let selected = null;
  let replayCtl = null;
  let destroyed = false;

  const callsign = s.profile.callsign;
  main.append(
    h('h1', {}, callsign ? `탐험가 ${callsign}의 책상` : '내 책상'),
    h('p', { class: 'lead' }, '단원 종합 탐험을 마칠 때마다 언어와 단원이 새겨진 트로피가, 도전 미션을 마치면 ⭐ 도전 배지가 생겨요. 서랍을 열어 골라 보세요.'),
  );

  const shelf = h('div', { class: 'shelf', 'aria-label': '책상 위 트로피' });
  if (!trophies.length) shelf.append(h('div', { class: 'shelf-empty' }, '아직 트로피가 없어요. 단원의 종합 탐험을 통과하면 여기에 놓여요.'));
  for (const t of trophies.slice(-10)) shelf.append(h('div', { class: 'trophy-mini' }, trophySvg(t.lang, t.kind), `${LANGS[t.lang].name} ${t.unit}${t.kind === 'challenge' ? '⭐' : ''}`));

  const drawer = h('div', { class: 'drawer', id: 'drawer', hidden: true });
  const drawerBtn = h('button', {
    class: 'drawer-btn', type: 'button', 'aria-expanded': 'false', 'aria-controls': 'drawer', id: 'drawer-btn',
    onClick: () => {
      const open = drawer.hidden;
      drawer.hidden = !open;
      drawerBtn.setAttribute('aria-expanded', String(open));
      drawerLabel.textContent = open ? `서랍 닫기 (트로피 ${trophies.length}개)` : `서랍 열기 (트로피 ${trophies.length}개)`;
      if (open) { const first = drawer.querySelector('.trophy-btn'); first && first.focus(); }
    },
  });
  const drawerLabel = h('span', {}, `서랍 열기 (트로피 ${trophies.length}개)`);
  drawerBtn.append(h('span', { class: 'drawer-handle', 'aria-hidden': 'true' }), drawerLabel);

  main.append(h('div', { class: 'desk-scene' }, shelf, h('div', { class: 'desk-top' })), drawerBtn, drawer);

  const detail = h('div', { class: 'trophy-detail', 'aria-live': 'polite' });
  if (!trophies.length) {
    drawer.append(h('p', { class: 'muted' }, '서랍이 비어 있어요.'));
  } else {
    const list = h('ul', { class: 'trophy-grid', 'aria-label': '트로피 목록' });
    for (const t of trophies) {
      const btn = h('button', {
        class: 'trophy-btn', type: 'button', 'aria-pressed': 'false', 'data-key': t.key,
        'aria-label': `${LANGS[t.lang].name} ${t.unit}단원 ${t.unitTitle} ${t.kind === 'challenge' ? '도전 배지' : '트로피'}, ${fmtDate(t.earnedAt)} 획득`,
        onClick: () => select(t, btn),
      }, trophySvg(t.lang, t.kind), h('span', { class: 't-lang' }, LANGS[t.lang].name), h('span', { class: 't-unit' }, `${t.unit}단원 ${t.kind === 'challenge' ? '도전 배지' : t.unitTitle}`));
      list.append(h('li', {}, btn));
    }
    // 화살표 키로 트로피 사이 이동
    list.addEventListener('keydown', (e) => {
      const btns = [...list.querySelectorAll('.trophy-btn')];
      const i = btns.indexOf(document.activeElement);
      if (i < 0) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); btns[(i + 1) % btns.length].focus(); }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); btns[(i - 1 + btns.length) % btns.length].focus(); }
    });
    drawer.append(list, detail);
  }

  function select(t, btn) {
    selected = t;
    if (replayCtl) replayCtl.abort();
    drawer.querySelectorAll('.trophy-btn').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    const m = MISSION_BY_ID[t.missionId];
    const replayBox = h('div', { class: 'replay' });
    clear(detail);
    append(detail, [
      h('h2', {}, t.kind === 'challenge' ? `⭐ ${LANGS[t.lang].name} · ${t.unit}단원 도전 배지` : `🏆 ${LANGS[t.lang].name} · ${t.unit}단원 ${t.unitTitle}`),
      h('div', { class: 'row' }, h('span', { class: 'chip' }, `획득일 ${fmtDate(t.earnedAt)}`), h('span', { class: 'chip' }, `미션: ${t.missionTitle} (버전 ${t.missionVersion})`)),
      h('div', {}, h('strong', {}, '배운 개념: '), t.concepts.map((c) => h('span', { class: 'chip brand', style: { marginRight: '4px' } }, c))),
      h('div', {}, h('strong', {}, '내가 통과한 코드'), h('pre', { 'aria-label': '통과한 코드' }, t.code)),
      h('div', { class: 'row' }, h('button', { class: 'btn primary', type: 'button', id: 'replay-btn', onClick: () => replay(t, replayBox) }, '▶ 탐험 다시 실행'),
        h('span', { class: 'small muted' }, '당시 지도와 입력값으로 이 코드를 다시 실행해요. 지금 작성 중인 코드와 학습 기록은 바뀌지 않아요.')),
      m && m.version !== t.missionVersion ? h('p', { class: 'small muted' }, '미션 내용이 그 뒤로 바뀌었지만, 다시 실행은 당시 조건 그대로 해요.') : null,
      replayBox,
    ]);
  }

  async function replay(t, box) {
    if (replayCtl) replayCtl.abort();
    const ctl = new AbortController();
    replayCtl = ctl;
    clear(box);
    const map = createMap();
    const status = h('p', { role: 'status' }, h('span', { class: 'spinner', style: { display: 'inline-block', verticalAlign: 'middle' } }), ' 당시 풀이를 실행하는 중…');
    const consoleBox = h('div', { class: 'console', 'aria-label': '다시 실행 출력' });
    const stopBtn = h('button', { class: 'btn small', type: 'button', onClick: () => ctl.abort() }, '■ 멈춤');
    box.append(h('div', { class: 'row' }, status, stopBtn), map.el, consoleBox);
    map.draw(t.cases[0].world);
    const out = await runProgram({ lang: t.lang, scope: t.scope, code: t.code, cases: t.cases, signal: ctl.signal });
    if (destroyed || replayCtl !== ctl) return;
    stopBtn.remove();
    if (out.status !== 'ok') {
      status.textContent = out.status === 'stopped' ? '다시 실행을 멈췄어요.' : `실행기 문제로 다시 실행하지 못했어요: ${out.error}`;
      return;
    }
    const { offset, bodyLines } = buildSource(t.lang, t.scope, t.code);
    if (!out.compile.ok) {
      const err = parseCompileError(t.lang, out.compile.stderr, offset, bodyLines);
      status.textContent = `지금 실행기에서 컴파일되지 않아요: ${err.friendly}`;
      return;
    }
    const results = out.cases.map((r) => interpretCase(t.lang, r, out.token, t.lang === 'javascript' ? 0 : out.offset, t.lang === 'javascript' ? t.code.split('\n').length : bodyLines));
    let passedText = '';
    const m = MISSION_BY_ID[t.missionId];
    let sims = null;
    if (m && m.version === t.missionVersion) {
      const rm = resolveMission(t.missionId, t.lang, t.dataVariant, 0);
      const g = grade({ checks: rm.checks, cases: t.cases, results, code: t.code, lang: t.lang, vars: rm.vars });
      sims = g.cases.map((c) => c.sim);
      passedText = g.passed ? `당시와 같은 조건 ${t.cases.length}개 사례를 모두 통과했어요.` : '지금 실행기에서는 일부 사례가 다르게 나왔어요.';
    }
    if (!sims) {
      const { simulate } = await import('../core/world.js');
      sims = t.cases.map((c, i) => simulate(c.world, results[i].timeline));
    }
    status.textContent = '로봇이 당시 풀이대로 움직이는 중…';
    const shown = [];
    await map.play(sims[0], { onSay: (x) => { shown.push(x); consoleBox.replaceChildren(...shown.map((l) => h('div', { class: 'line' }, l))); } });
    if (destroyed || replayCtl !== ctl) return;
    consoleBox.replaceChildren(...results[0].output.map((l) => h('div', { class: 'line' }, l)));
    status.textContent = `다시 실행 완료 · ${t.cases[0].label}. ${passedText}`;
  }

  return () => { destroyed = true; if (replayCtl) replayCtl.abort(); void selected; };
}
