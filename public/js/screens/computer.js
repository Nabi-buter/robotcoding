// 내 컴퓨터: 과제를 마칠 때마다 부품이 업그레이드되는 작업용 컴퓨터, 성취, 저장한 프로그램(단원 완주 기록)
import { h, append, clear, fmtDate, s as svgEl } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { createMap } from '../ui/mapview.js';
import { LANGS, buildSource } from '../core/languages.js';
import { runProgram } from '../core/runner.js';
import { interpretCase, parseCompileError } from '../core/interpret.js';
import { grade } from '../core/grading.js';
import { simulate } from '../core/world.js';
import { MISSION_BY_ID, resolveMission } from '../content/index.js';
import { load } from '../state/storage.js';
import { listTrophies } from '../state/trophies.js';
import { totalXp, rigFor, PARTS, PART_ORDER, ACHIEVEMENTS, checkAchievements } from '../state/progress.js';

const EXT = { python: 'py', javascript: 'js', java: 'java', cpp: 'cpp' };

/** 부품 단계에 따라 작업용 컴퓨터를 그린다. */
export function drawRig(levels, { xp = 0, callsign = '' } = {}) {
  const W = 320;
  const H = 220;
  const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, class: 'rig-svg', role: 'img', 'shape-rendering': 'crispEdges' });
  const R = (x, y, w, hh, fill, extra = {}) => svgEl('rect', { x, y, width: w, height: hh, fill, ...extra });
  const T = (x, y, text, fill, size = 8, extra = {}) => svgEl('text', { x, y, fill, 'font-size': size, 'font-family': 'D2Coding, Consolas, monospace', ...extra, text });
  const ink = '#17191e';
  const beige = '#d8cfb8';
  const modern = '#2c3038';
  const deskY = 186;

  // 책상과 벽
  const wood = '#8a5d33';
  const woodDark = '#5e3d1f';
  svg.append(R(0, deskY, W, 7, wood), R(0, deskY + 5, W, 2, woodDark), R(8, deskY + 7, 6, 27, woodDark), R(W - 14, deskY + 7, 6, 27, woodDark));

  // 본체 (처리 장치 단계만큼 커지고, 저장 장치에 따라 앞면이 달라진다)
  const cpu = levels.cpu;
  const towerH = 86 + cpu * 8;
  const towerW = 56 + (cpu >= 4 ? 6 : 0);
  const tx = 14;
  const ty = deskY - towerH;
  const caseColor = cpu >= 3 ? modern : beige;
  svg.append(R(tx, ty, towerW, towerH, ink), R(tx + 3, ty + 3, towerW - 6, towerH - 6, caseColor));
  // 저장 장치
  const st = levels.storage;
  const sy = ty + 12;
  if (st === 0) { svg.append(R(tx + 8, sy, towerW - 16, 16, ink), svgEl('circle', { cx: tx + 18, cy: sy + 8, r: 4, fill: '#bbb' }), svgEl('circle', { cx: tx + towerW - 18, cy: sy + 8, r: 4, fill: '#bbb' })); }
  else if (st === 1) { svg.append(R(tx + 8, sy + 4, towerW - 16, 6, ink), R(tx + towerW - 16, sy + 12, 6, 3, '#3ddc84')); }
  else if (st <= 3) { svg.append(R(tx + 8, sy, towerW - 16, 12, cpu >= 3 ? '#454b56' : '#bfb59c'), R(tx + 10, sy + 4, 4, 4, '#ff6a2b'), ...(st === 3 ? [R(tx + 16, sy + 4, 4, 4, '#ff6a2b')] : [])); }
  else { svg.append(R(tx + 8, sy + 3, towerW - 16, 5, '#454b56'), R(tx + 10, sy + 4, towerW - 20, 3, '#4a7dff')); }
  // 처리 장치 표시등
  for (let i = 0; i <= cpu; i++) svg.append(R(tx + 8 + i * 7, ty + towerH - 16, 5, 5, i === cpu ? '#ff6a2b' : '#3ddc84'));
  // 메모리 스티커
  svg.append(R(tx + 8, ty + 36, towerW - 16, 14, '#fffdf6'), T(tx + 11, ty + 46, `RAM ${PARTS.ram.stages[levels.ram]}`, ink, 7));
  // 통신 안테나
  const rd = levels.radio;
  const ax = tx + towerW - 12;
  if (rd < 3) {
    const ah = 14 + rd * 10;
    svg.append(R(ax, ty - ah, 3, ah, ink), R(ax - 2, ty - ah - 3, 7, 4, '#ff6a2b'));
    if (rd >= 2) svg.append(R(ax - 10, ty - ah + 8, 3, ah - 8, ink));
  } else {
    svg.append(R(ax, ty - 14, 3, 14, ink), svgEl('path', { d: `M${ax - 12} ${ty - 30} q14 22 28 0 z`, fill: '#e9e3d3', stroke: ink, 'stroke-width': 2 }), R(ax + 1, ty - 34, 2, 8, ink));
    if (rd >= 4) svg.append(svgEl('path', { d: `M${ax + 18} ${ty - 40} q8 6 0 14 M${ax + 24} ${ty - 44} q12 10 0 22`, fill: 'none', stroke: '#ff6a2b', 'stroke-width': 2 }));
  }

  // 모니터
  const sc = levels.screen;
  const textColor = ['#e8e8e8', '#3ddc84', '#ffd23f', '#9ad0ff', '#9ad0ff', '#9ad0ff'][sc];
  const screenOne = (mx, my, mw, mh, crt) => {
    const g = [];
    if (crt) {
      g.push(R(mx - 6, my - 6, mw + 12, mh + 12, ink), R(mx - 3, my - 3, mw + 6, mh + 6, beige), R(mx, my, mw, mh, '#0d1110'));
      g.push(R(mx + mw / 2 - 18, my + mh + 6, 36, deskY - (my + mh + 6), ink), R(mx + mw / 2 - 16, my + mh + 6, 32, deskY - (my + mh + 6) - 2, beige));
    } else {
      g.push(R(mx - 3, my - 3, mw + 6, mh + 6, ink), R(mx, my, mw, mh, '#0d1110'));
      g.push(R(mx + mw / 2 - 3, my + mh + 3, 6, deskY - (my + mh + 3) - 4, ink), R(mx + mw / 2 - 16, deskY - 4, 32, 4, ink));
    }
    return g;
  };
  const lines = [`> ${callsign ? callsign.slice(0, 10) : 'robot'}`, '> robot.move()', `XP ${xp}`, 'OK_'];
  // 화면 폭에 맞게 줄을 자른다 (8px 고정폭 글꼴 ≈ 글자당 5px, 한글은 2칸)
  const fit = (text, width) => { const max = Math.floor((width - 10) / 5); let out = ''; let n = 0; for (const ch of text) { n += /[ㄱ-힣]/.test(ch) ? 2 : 1; if (n > max) break; out += ch; } return out; };
  const fillText = (mx, my, mw, mh) => lines.map((l, i) => T(mx + 6, my + 14 + i * 11, fit(l, mw), sc >= 2 && i === 2 ? '#ff6a2b' : textColor, 8)).filter((_, i) => my + 14 + i * 11 < my + mh - 2);
  const crt = sc <= 2;
  const mw = [72, 84, 92, 104, 132, 96][sc];
  const mh = [56, 62, 66, 64, 70, 60][sc];
  const mx = sc === 5 ? 92 : 104 + (132 - mw) / 2;
  const my = deskY - mh - (crt ? 34 : 30);
  svg.append(...screenOne(mx, my, mw, mh, crt), ...fillText(mx, my, mw, mh));
  if (sc === 5) {
    const m2 = mx + mw + 14;
    svg.append(...screenOne(m2, my, mw, mh, false));
    for (let i = 0; i < 5; i++) svg.append(R(m2 + 8, my + 10 + i * 9, 20 + ((i * 37) % 50), 4, ['#3ddc84', '#ffd23f', '#9ad0ff', '#ff6a2b', '#3ddc84'][i]));
  }

  // 키보드
  const kb = levels.keyboard;
  const kx = 104;
  const kw = 138;
  const ky = deskY - (kb ? 14 : 9);
  svg.append(R(kx, ky, kw, deskY - ky, ink), R(kx + 2, ky + 2, kw - 4, deskY - ky - 2, kb ? '#454b56' : '#bfb59c'));
  const rainbow = ['#ff6a2b', '#ffd23f', '#3ddc84', '#4a7dff', '#b48cff'];
  const rows = kb ? 2 : 1;
  for (let r0 = 0; r0 < rows; r0++) {
    for (let k = 0; k < 15; k++) svg.append(R(kx + 5 + k * 8.6, ky + 3 + r0 * 5, 6, kb ? 4 : 3, kb === 2 ? rainbow[(k + r0) % 5] : kb ? '#e9e3d3' : '#8f8673'));
  }
  // 마우스
  svg.append(R(256, deskY - 8, 12, 8, ink), R(258, deskY - 6, 8, 6, kb ? '#454b56' : '#bfb59c'));
  svg.setAttribute('aria-label', `작업용 컴퓨터: 처리 장치 ${PARTS.cpu.stages[levels.cpu]}, 메모리 ${PARTS.ram.stages[levels.ram]}, 모니터 ${PARTS.screen.stages[levels.screen]}, 저장 장치 ${PARTS.storage.stages[levels.storage]}, ${PARTS.keyboard.stages[levels.keyboard]}, 로봇 통신 모듈 ${PARTS.radio.stages[levels.radio]}`);
  return svg;
}

export function xpBar(rig) {
  const span = rig.next ? rig.next.xp - rig.prevXp : 1;
  const done = rig.next ? rig.xp - rig.prevXp : 1;
  const pct = Math.max(0, Math.min(100, Math.round((done / span) * 100)));
  const bar = h('div', { class: 'xpbar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(span), 'aria-valuenow': String(done), 'aria-label': '다음 업그레이드까지' }, h('span', { style: { width: `${pct}%` } }));
  return bar;
}

export function renderComputer(main) {
  const s = load();
  checkAchievements();
  const xp = totalXp(s);
  const rig = rigFor(xp);
  const trophies = listTrophies();
  let replayCtl = null;
  let destroyed = false;
  const callsign = s.profile.callsign;

  main.append(
    h('h1', {}, callsign ? `${callsign}의 컴퓨터` : '내 컴퓨터'),
    h('p', { class: 'lead' }, '과제를 마칠 때마다 경험치가 쌓이고 부품이 하나씩 좋아져요. 단원을 끝까지 해낸 프로그램은 폴더에 저장돼요.'),
  );

  const nextText = rig.next
    ? h('span', {}, '다음 업그레이드: ', h('strong', {}, `${PARTS[rig.next.part].name} → ${PARTS[rig.next.part].stages[Math.min(rig.levels[rig.next.part] + 1, PARTS[rig.next.part].stages.length - 1)]}`), h('span', { class: 'muted mono' }, ` (${rig.xp}/${rig.next.xp} XP)`))
    : h('strong', {}, '모든 부품을 최고 단계로 올렸어요.');
  const stage = h('section', { class: 'rig-stage', 'aria-labelledby': 'rig-title' },
    h('h2', { id: 'rig-title', class: 'row', style: { margin: '0 0 8px' } }, icon('cpu'), '작업용 컴퓨터', h('span', { class: 'chip star', style: { marginLeft: 'auto' } }, `XP ${xp}`)),
    drawRig(rig.levels, { xp, callsign }),
    h('div', { class: 'rig-next' }, xpBar(rig), nextText),
  );
  const spec = h('section', { class: 'card', 'aria-labelledby': 'spec-title' },
    h('h2', { id: 'spec-title', class: 'row' }, icon('terminal'), '사양'),
    h('div', { class: 'spec' }, PART_ORDER.map((part) => {
      const p = PARTS[part];
      const lv = rig.levels[part];
      return h('div', { class: 'spec-row' },
        h('span', { class: 'k' }, p.name),
        h('span', { class: 'v' }, p.stages[lv]),
        h('span', { class: 'pips', 'aria-label': `${lv + 1}/${p.stages.length}단계` }, p.stages.map((_, i) => h('i', { class: i <= lv ? 'on' : '' }))));
    })),
    h('p', { class: 'small muted', style: { margin: '10px 0 0' } }, `업그레이드 ${rig.done}/${rig.total} · 미션 완료 10~40 XP, 힌트 없이 통과하면 +5, 복습·응용 과제 +6`),
  );
  main.append(h('div', { class: 'rig' }, stage, spec));

  // 성취
  const got = load().achievements || {};
  const gotCount = ACHIEVEMENTS.filter((a) => got[a.id]).length;
  main.append(
    h('h2', { class: 'section-title' }, icon('medal'), `성취 ${gotCount}/${ACHIEVEMENTS.length}`),
    h('ul', { class: 'ach-grid', 'aria-label': '성취 목록' }, ACHIEVEMENTS.map((a) => {
      const at = got[a.id];
      return h('li', { class: `ach${at ? '' : ' locked'}`, 'aria-label': `${a.name}: ${a.desc}${at ? `, ${fmtDate(at)} 달성` : ', 아직 못 함'}` },
        h('span', { class: 'ach-ic' }, icon(at ? 'medal' : 'lock')),
        h('strong', {}, a.name),
        h('span', {}, a.desc),
        at ? h('span', { class: 'mono' }, fmtDate(at)) : null);
    })),
  );

  // 저장한 프로그램 폴더
  const folder = h('div', { class: 'folder', id: 'folder', hidden: true });
  const folderLabel = h('span', {}, `폴더 열기 · ${trophies.length}개`);
  const folderBtn = h('button', {
    class: 'btn folder-btn', type: 'button', 'aria-expanded': 'false', 'aria-controls': 'folder', id: 'folder-btn',
    onClick: () => {
      const open = folder.hidden;
      folder.hidden = !open;
      folderBtn.setAttribute('aria-expanded', String(open));
      folderLabel.textContent = open ? `폴더 닫기 · ${trophies.length}개` : `폴더 열기 · ${trophies.length}개`;
      if (open) { const first = folder.querySelector('.file-btn'); first && first.focus(); }
    },
  }, icon('folder'), folderLabel);
  main.append(
    h('h2', { class: 'section-title' }, icon('save'), '저장한 프로그램'),
    h('p', { class: 'small muted', style: { marginTop: 0 } }, '단원 종합 탐험(트로피)과 도전 미션(도전 배지)을 처음 통과한 코드가 언어·단원마다 하나씩 저장돼요.'),
    folderBtn, folder,
  );
  const detail = h('div', { class: 'file-detail', 'aria-live': 'polite' });
  if (!trophies.length) {
    folder.append(h('p', { class: 'muted' }, '아직 저장된 프로그램이 없어요. 단원의 종합 탐험을 통과하면 여기에 생겨요.'));
  } else {
    const list = h('ul', { class: 'file-list', 'aria-label': '저장한 프로그램' });
    for (const t of trophies) {
      const name = `${LANGS[t.lang].name.toLowerCase().replace('++', 'pp')}/${t.unit}단원_${t.kind === 'challenge' ? '도전' : t.unitTitle.replace(/\s+/g, '_')}.${EXT[t.lang]}`;
      const btn = h('button', {
        class: 'file-btn', type: 'button', 'aria-pressed': 'false', 'data-key': t.key,
        'aria-label': `${LANGS[t.lang].name} ${t.unit}단원 ${t.kind === 'challenge' ? '도전 배지' : `${t.unitTitle} 트로피`}, ${fmtDate(t.earnedAt)} 저장`,
        onClick: () => select(t, btn, name),
      }, icon(t.kind === 'challenge' ? 'star' : 'file'), h('span', {}, name), h('span', { class: 'when' }, fmtDate(t.earnedAt).replace(/^\d+년 /, '')));
      list.append(h('li', {}, btn));
    }
    list.addEventListener('keydown', (e) => {
      const btns = [...list.querySelectorAll('.file-btn')];
      const i = btns.indexOf(document.activeElement);
      if (i < 0) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); btns[(i + 1) % btns.length].focus(); }
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); btns[(i - 1 + btns.length) % btns.length].focus(); }
    });
    folder.append(list, detail);
  }

  function select(t, btn, name) {
    if (replayCtl) replayCtl.abort();
    folder.querySelectorAll('.file-btn').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    const m = MISSION_BY_ID[t.missionId];
    const replayBox = h('div', { class: 'replay' });
    clear(detail);
    append(detail, [
      h('h3', { class: 'row', style: { margin: 0 } }, icon(t.kind === 'challenge' ? 'star' : 'file'), name),
      h('div', { class: 'row' },
        h('span', { class: 'chip' }, `저장 ${fmtDate(t.earnedAt)}`),
        h('span', { class: 'chip' }, t.kind === 'challenge' ? '도전 배지' : '트로피'),
        h('span', { class: 'chip' }, `${t.missionTitle} · v${t.missionVersion}`)),
      h('div', { class: 'row small' }, h('strong', {}, '배운 개념'), t.concepts.map((c) => h('span', { class: 'chip brand' }, c))),
      h('pre', { 'aria-label': '통과한 코드' }, t.code),
      h('div', { class: 'row' },
        h('button', { class: 'btn primary', type: 'button', id: 'replay-btn', onClick: () => replay(t, replayBox) }, icon('play'), '탐험 다시 실행'),
        h('span', { class: 'small muted' }, '그때의 지도와 입력값으로 이 코드를 다시 돌려요. 지금 쓰는 코드와 학습 기록은 그대로예요.')),
      m && m.version !== t.missionVersion ? h('p', { class: 'small muted' }, '미션 내용은 그 뒤에 바뀌었지만, 다시 실행은 저장할 때 조건 그대로 해요.') : null,
      replayBox,
    ]);
  }

  async function replay(t, box) {
    if (replayCtl) replayCtl.abort();
    const ctl = new AbortController();
    replayCtl = ctl;
    clear(box);
    const map = createMap();
    const status = h('p', { role: 'status', class: 'run-status', style: { margin: 0 } }, h('span', { class: 'spinner', 'aria-hidden': 'true' }), '그때 코드를 실행하는 중');
    const consoleBox = h('div', { class: 'console', 'aria-label': '다시 실행 출력' });
    const stopBtn = h('button', { class: 'btn small', type: 'button', onClick: () => ctl.abort() }, icon('stop'), '멈춤');
    box.append(h('div', { class: 'row' }, status, stopBtn), map.el, consoleBox);
    map.draw(t.cases[0].world);
    const out = await runProgram({ lang: t.lang, scope: t.scope, code: t.code, cases: t.cases, signal: ctl.signal, onStatus: (x) => { status.textContent = x; } });
    if (destroyed || replayCtl !== ctl) return;
    stopBtn.remove();
    if (out.status !== 'ok') {
      status.textContent = out.status === 'stopped' ? '다시 실행을 멈췄어요.' : `실행기 문제로 다시 실행하지 못했어요: ${out.error}`;
      return;
    }
    const { offset, bodyLines } = buildSource(t.lang, t.scope, t.code);
    if (!out.compile.ok) {
      status.textContent = `지금 실행기에서는 컴파일되지 않아요: ${parseCompileError(t.lang, out.compile.stderr, offset, bodyLines).friendly}`;
      return;
    }
    const js = t.lang === 'javascript';
    const results = out.cases.map((r) => interpretCase(t.lang, r, out.token, js ? 0 : out.offset, js ? t.code.split('\n').length : bodyLines));
    let note = '';
    let sims = null;
    const m = MISSION_BY_ID[t.missionId];
    if (m && m.version === t.missionVersion) {
      const rm = resolveMission(t.missionId, t.lang, t.dataVariant, 0);
      const g = grade({ checks: rm.checks, cases: t.cases, results, code: t.code, lang: t.lang, vars: rm.vars });
      sims = g.cases.map((c) => c.sim);
      note = g.passed ? `그때와 같은 조건 ${t.cases.length}개 사례를 모두 통과했어요.` : '지금 실행기에서는 일부 사례 결과가 달라요.';
    }
    if (!sims) sims = t.cases.map((c, i) => simulate(c.world, results[i].timeline));
    status.textContent = '그때 코드대로 로봇이 움직이는 중';
    const shown = [];
    await map.play(sims[0], { onSay: (x) => { shown.push(x); consoleBox.replaceChildren(...shown.map((l) => h('div', { class: 'line' }, l))); } });
    if (destroyed || replayCtl !== ctl) return;
    consoleBox.replaceChildren(...results[0].output.map((l) => h('div', { class: 'line' }, l)));
    status.textContent = `다시 실행 완료 · ${t.cases[0].label}. ${note}`;
  }

  return () => { destroyed = true; if (replayCtl) replayCtl.abort(); };
}
