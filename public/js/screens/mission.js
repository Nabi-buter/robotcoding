// 미션 화면: 목표 · 편집기 · 로봇 지도 · 실행/멈춤/처음 상태로/힌트 · 결과
import { h, append, clear, richText, toast, fmtTime } from '../ui/dom.js';
import { createEditor } from '../ui/editor.js';
import { createMap } from '../ui/mapview.js';
import { LANGS, buildSource, wrapperFor } from '../core/languages.js';
import { runProgram, runnerStatus, preloadRunner } from '../core/runner.js';
import { interpretCase, parseCompileError } from '../core/interpret.js';
import { grade } from '../core/grading.js';
import { placeName } from '../core/world.js';
import { LEVEL_NAMES, findContributingLine } from '../core/levels.js';
import { MISSION_BY_ID, resolveMission, TYPE_NAMES, VARIANT_NAMES, UNITS, challengeOfUnit } from '../content/index.js';
import { lang as langState, load, save } from '../state/storage.js';
import {
  levelFor, draftKey, isMissionOpen, recordResult, acceptScaffold, finishScaffold, nextTask,
  noteHint, hintsShown, applyOnboardingResult,
} from '../state/adaptive.js';
import { awardTrophy } from '../state/trophies.js';
import { missionHref, runnerLine } from './common.js';

function fmtValue(v) {
  if (Array.isArray(v)) return `[${v.map((x) => (typeof x === 'string' ? `"${x}"` : x)).join(', ')}]`;
  if (v && typeof v === 'object') return `{${Object.entries(v).map(([k, x]) => `"${k}": ${x}`).join(', ')}}`;
  return typeof v === 'string' ? `"${v}"` : String(v);
}

export function renderMission(main, { lang, id, mode = 'main' }) {
  const s = load();
  const L = langState(lang);
  const meta = LANGS[lang];
  const m = MISSION_BY_ID[id];
  if (!m || !['main', 'review', 'apply', 'scaffold'].includes(mode)) { location.hash = `#/map/${lang}`; return null; }
  if (!L.experience) { location.hash = `#/start/${lang}`; return null; }
  if (mode === 'main' && !isMissionOpen(lang, id, s.settings.teacher)) {
    main.append(h('div', { class: 'card' }, h('h1', {}, '아직 열리지 않은 미션이에요'), h('p', {}, '앞의 미션을 먼저 마치면 열려요.'), h('a', { class: 'btn primary', href: `#/map/${lang}` }, '탐험 지도로')));
    return null;
  }
  if (mode === 'scaffold' && (!L.scaffold || L.scaffold.missionId !== id)) { location.hash = missionHref(lang, id, 'main'); return null; }

  const key = draftKey(id, mode);
  const draft = L.drafts[key];
  const level = draft ? draft.level : mode === 'scaffold' ? L.scaffold.level : levelFor(lang, id);
  const rm = resolveMission(id, lang, mode === 'scaffold' ? 'main' : mode, level);
  s.profile.lastLang = lang;
  L.last = { missionId: id, variant: mode, at: Date.now() };
  save();

  // ---- 상태 ----
  let runSeq = 0;
  let controller = null;
  let running = false;
  let selectedCase = 0;
  let lastGrade = null;
  let destroyed = false;
  let errorShown = false;

  // ---- 상단: 목표 ----
  const unit = UNITS[m.unit - 1];
  const badges = h('div', { class: 'mission-meta' },
    h('a', { href: `#/map/${lang}` }, '← 탐험 지도'),
    h('span', {}, `· ${meta.name} · ${unit.id}단원 ${unit.title}`),
    h('span', { class: `chip ${m.type === 'fix' ? 'accent' : m.type === 'final' ? 'warn' : m.type === 'challenge' ? 'star' : 'brand'}` }, m.type === 'challenge' ? `⭐ ${TYPE_NAMES[m.type]} · 선택` : TYPE_NAMES[m.type]),
    VARIANT_NAMES[mode] ? h('span', { class: 'chip accent' }, VARIANT_NAMES[mode]) : null,
    h('span', { class: 'chip', title: '작성 도움 단계' }, `작성 도움: ${LEVEL_NAMES[level]}`),
    L.completed[id] && mode === 'main' ? h('span', { class: 'chip ok' }, '완료한 미션') : null,
  );
  const top = h('header', { class: 'mission-top' },
    badges,
    h('h1', { class: 'sr-title', style: { fontSize: '16px', margin: 0, color: 'var(--muted)' } }, rm.title),
    h('p', { class: 'goal', id: 'goal' }, rm.goal),
    rm.gameNote ? h('p', { class: 'gamenote' }, '🎮 ', rm.gameNote) : null,
    mode === 'scaffold' ? h('div', { class: 'notice' }, '🪜', h('span', {}, '발판 연습이에요. 일부가 채워진 예제로 같은 개념을 연습한 뒤, 원래 과제로 돌아가요. 원래 과제에서 쓰던 코드는 그대로 남아 있어요.')) : null,
    mode === 'review' ? h('div', { class: 'notice' }, '🔁', h('span', {}, '같은 단계에서 입력이나 지도가 다른 짧은 복습이에요.')) : null,
    mode === 'apply' ? h('div', { class: 'notice' }, '🚀', h('span', {}, '새 입력으로 도전하는 응용 과제예요.')) : null,
    level === 0 ? h('div', { class: 'notice' }, '👀', h('span', {}, '관찰하기: 완성된 예제를 실행해서 로봇이 어떻게 움직이는지 살펴보세요. 한 부분을 바꿔 다시 실행해 봐도 좋아요.')) : null,
  );

  // 새 개념은 설명부터
  let learn = null;
  if (rm.learn) {
    const isNew = !L.completed[id];
    learn = h('details', { class: 'card learn', open: isNew ? true : null },
      h('summary', {}, rm.learn.title ? `🧗 ${rm.learn.title}` : `💡 새 개념: ${rm.newConcept}`),
      h('p', {}, rm.learn.text),
      h('pre', { class: 'sample' }, rm.learn.code),
      rm.learn.note ? h('p', { class: 'small muted' }, rm.learn.note) : null,
      h('p', { class: 'small muted' }, `로봇 조종 명령(게임 기능): ${meta.api}`),
    );
  }

  // ---- 편집기 ----
  const indent = meta.indent;
  let saveTimer = null;
  const savedAt = h('span', { class: 'small muted', 'aria-live': 'polite' }, draft ? `초안 ${fmtTime(draft.at)} 저장됨` : '');
  const editor = createEditor({
    value: draft ? draft.code : rm.starter,
    indent,
    label: `${meta.name} 코드 편집기`,
    onChange: () => {
      if (errorShown) { editor.setError(0); errorShown = false; }
      clearTimeout(saveTimer);
      saveTimer = setTimeout(saveDraft, 400);
    },
  });
  function saveDraft() {
    clearTimeout(saveTimer);
    if (destroyed && !editor) return;
    L.drafts[key] = { code: editor.value, level, at: Date.now() };
    save();
    savedAt.textContent = `초안 ${fmtTime(Date.now())} 저장됨`;
  }

  const wrap = wrapperFor(lang, rm.scope);
  const hasWrapper = wrap.head.length > 0;
  const headPre = h('pre', { class: 'wrapper-code', hidden: true, 'aria-label': '실행에 필요한 바깥 코드(앞부분)' }, wrap.head.join('\n'));
  const tailPre = h('pre', { class: 'wrapper-code tail', hidden: true, 'aria-label': '실행에 필요한 바깥 코드(뒷부분)' }, wrap.tail.join('\n') || ' ');
  const fullBtn = hasWrapper ? h('button', { class: 'btn small', type: 'button', 'aria-pressed': 'false', onClick: () => {
    const on = headPre.hidden;
    headPre.hidden = !on; tailPre.hidden = !on;
    fullBtn.setAttribute('aria-pressed', String(on));
    fullBtn.textContent = on ? '전체 코드 접기' : '전체 코드 보기';
  } }, '전체 코드 보기') : null;
  const resetCodeBtn = h('button', { class: 'btn small ghost', type: 'button', onClick: () => {
    if (!confirm('작성한 코드를 지우고 이 미션의 처음 코드로 되돌릴까요?')) return;
    editor.value = rm.starter;
    saveDraft();
    editor.textarea.focus();
  } }, '코드 처음으로');
  const editorMsg = h('div', { class: 'editor-msg', hidden: true, role: 'alert' });
  const editorPanel = h('section', { class: 'panel', 'aria-label': '코드 편집기' },
    h('div', { class: 'panel-head' }, h('span', {}, `📝 ${meta.file}`), h('span', { class: 'spacer' }), savedAt, fullBtn, resetCodeBtn),
    h('div', { class: 'editor-wrap' }, headPre, editor.el, tailPre),
    editorMsg,
  );

  // ---- 지도 ----
  const map = createMap();
  const caseTabs = h('div', { class: 'cases', role: 'tablist', 'aria-label': '실행 사례' });
  const dataBox = h('div', { class: 'data-box', hidden: true });
  const consoleBox = h('div', { class: 'console', 'aria-label': '로봇 통신 기록', 'aria-live': 'polite' }, h('span', { class: 'placeholder' }, '실행하면 로봇이 출력한 말이 여기에 기록돼요.'));
  const mapPanel = h('section', { class: 'panel', 'aria-label': '로봇 지도' },
    h('div', { class: 'panel-head' }, h('span', {}, '🗺️ 탐사 지도'), h('span', { class: 'spacer' }), h('span', { class: 'small muted', id: 'map-caption' })),
    h('div', { class: 'panel-body' }, caseTabs, map.el, dataBox, consoleBox),
  );

  function renderTabs(report) {
    clear(caseTabs);
    if (rm.cases.length < 2 && !report) { caseTabs.hidden = true; return; }
    caseTabs.hidden = false;
    rm.cases.forEach((c, i) => {
      const r = report && report.cases[i];
      const tab = h('button', {
        class: `case-tab${r ? (r.ok ? ' ok' : ' bad') : ''}`, type: 'button', role: 'tab',
        'aria-selected': String(i === selectedCase), 'aria-label': `${c.label}${r ? (r.ok ? ', 통과' : ', 실패') : ''}`,
        onClick: () => selectCase(i, { animate: Boolean(report) }),
      }, c.label);
      caseTabs.append(tab);
    });
  }

  function showData(c) {
    const entries = Object.entries(c.inputs || {});
    if (!entries.length) { dataBox.hidden = true; return; }
    dataBox.hidden = false;
    dataBox.replaceChildren(h('strong', {}, '🎮 게임이 알려 주는 값: '), ...entries.flatMap(([k, v], i) => [i ? ' · ' : '', h('code', {}, `${k} = ${fmtValue(v)}`)]));
  }

  function writeConsole(lines, placeholder) {
    clear(consoleBox);
    if (!lines.length) { consoleBox.append(h('span', { class: 'placeholder' }, placeholder || '(출력 없음)')); return; }
    const MAX = 200;
    if (lines.length > MAX) consoleBox.append(h('div', { class: 'placeholder' }, `… 앞의 ${lines.length - MAX}줄 생략`));
    for (const l of lines.slice(-MAX)) consoleBox.append(h('div', { class: 'line' }, l));
  }

  function captionFor(c) {
    const w = c.world;
    const start = `출발 ${placeName(w, w.robot)}`;
    return w.goal ? `${start} · 목표 ${placeName(w, w.goal)}` : start;
  }

  async function selectCase(i, { animate = false } = {}) {
    selectedCase = i;
    renderTabs(lastGrade);
    const c = rm.cases[i];
    map.draw(c.world);
    showData(c);
    document.getElementById('map-caption').textContent = captionFor(c);
    if (lastGrade && lastGrade.cases[i] && lastGrade.cases[i].result) {
      const r = lastGrade.cases[i];
      const lines = r.result.output;
      if (animate) {
        writeConsole([]);
        const shown = [];
        const ok = await map.play(r.sim, { onSay: (t) => { shown.push(t); writeConsole(shown); } });
        if (!ok) return false;
        writeConsole(lines);
      } else {
        map.showFinal(r.sim, lines.length ? lines[lines.length - 1] : null);
        writeConsole(lines);
      }
      renderResultDetail();
      return true;
    }
    writeConsole([], '실행하면 로봇이 출력한 말이 여기에 기록돼요.');
    return true;
  }

  // ---- 조작 막대 ----
  const runBtn = h('button', { class: 'btn primary big', type: 'button', id: 'run-btn', onClick: () => run() }, '▶ 실행');
  const stopBtn = h('button', { class: 'btn big', type: 'button', id: 'stop-btn', disabled: true, onClick: () => stop() }, '■ 멈춤');
  const resetBtn = h('button', { class: 'btn big', type: 'button', id: 'reset-btn', onClick: () => resetWorld() }, '↺ 처음 상태로');
  const hintBtn = h('button', { class: 'btn big', type: 'button', id: 'hint-btn', onClick: () => showNextHint() }, '💡 힌트');
  const runStatus = h('div', { class: 'run-status', role: 'status', 'aria-live': 'polite' });
  const controls = h('div', { class: 'controls', role: 'toolbar', 'aria-label': '실행 조작' }, runBtn, stopBtn, resetBtn, hintBtn, runStatus);

  // ---- 힌트 ----
  const hintsBox = h('div', { class: 'hints', 'aria-live': 'polite' });
  const HINT_LABELS = ['관찰할 지점', '살펴볼 곳', '관련 개념'];
  function renderHints() {
    const n = hintsShown(lang, id, mode);
    clear(hintsBox);
    for (let i = 0; i < Math.min(n, rm.hints.length); i++) {
      hintsBox.append(h('div', { class: 'hint' }, h('b', {}, `힌트 ${i + 1}/${rm.hints.length} · ${HINT_LABELS[i] || ''}: `), richText(rm.hints[i])));
    }
    hintBtn.textContent = n >= rm.hints.length ? '💡 힌트 모두 열림' : `💡 힌트 (${n}/${rm.hints.length})`;
    hintBtn.disabled = n >= rm.hints.length;
  }
  function showNextHint() {
    noteHint(lang, id, mode);
    renderHints();
    hintsBox.lastElementChild && hintsBox.lastElementChild.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  // ---- 결과 ----
  const resultBox = h('section', { class: 'card result', hidden: true, 'aria-live': 'polite', tabindex: '-1', id: 'result' });
  let resultState = null; // { kind, report, rec, trophy, error }
  const put = (...c) => append(resultBox, c);

  function setRunning(on) {
    running = on;
    runBtn.disabled = on;
    stopBtn.disabled = !on;
    if (on) {
      const slow = lang === 'java' || lang === 'cpp' ? ' (컴파일 포함 1~3초 걸려요)' : '';
      runStatus.replaceChildren(h('span', { class: 'spinner', 'aria-hidden': 'true' }), `실행 중…${slow}`);
    } else {
      runStatus.textContent = '';
    }
  }

  function resetWorld() {
    if (running) stop();
    map.stop();
    selectedCase = lastGrade && lastGrade.firstFail >= 0 ? lastGrade.firstFail : 0;
    const c = rm.cases[selectedCase];
    map.draw(c.world);
    showData(c);
    writeConsole([], '처음 상태예요. 실행하면 같은 초기 상태에서 다시 시작해요.');
    runStatus.textContent = '로봇이 처음 위치로 돌아왔어요.';
  }

  function stop() {
    if (controller) controller.abort();
    map.stop();
  }

  async function run() {
    if (running) return;
    const myRun = ++runSeq;
    controller = new AbortController();
    saveDraft();
    setRunning(true);
    resultBox.hidden = true;
    editorMsg.hidden = true;
    editor.setError(0);
    lastGrade = null;
    selectedCase = 0;
    map.stop();
    map.draw(rm.cases[0].world);
    showData(rm.cases[0]);
    renderTabs(null);
    writeConsole([], '실행 중…');
    const code = editor.value;
    const hintsUsed = hintsShown(lang, id, mode);
    let out;
    try {
      out = await runProgram({ lang, scope: rm.scope, code, cases: rm.cases, signal: controller.signal, onStatus: (t) => { if (myRun === runSeq) runStatus.replaceChildren(h('span', { class: 'spinner', 'aria-hidden': 'true' }), t); } });
    } catch (e) {
      out = { status: 'system', error: String(e && e.message || e) };
    }
    // 이전 실행 결과가 뒤늦게 도착하면 버린다
    if (myRun !== runSeq || destroyed) return;
    controller = null;
    setRunning(false);

    if (out.status === 'system') {
      recordResult({ lang, missionId: id, mode, code, outcome: 'system', hintsUsed, level });
      resultState = { kind: 'system', error: out.error };
      writeConsole([], '(결과 없음)');
      renderResult();
      return;
    }
    if (out.status === 'stopped') {
      resultState = { kind: 'stopped' };
      writeConsole([], '(실행을 멈췄어요)');
      renderResult();
      return;
    }
    const { offset, bodyLines } = buildSource(lang, rm.scope, code);
    if (!out.compile.ok) {
      const err = parseCompileError(lang, out.compile.stderr, offset, bodyLines);
      const rec = recordResult({ lang, missionId: id, mode, code, outcome: 'fail', hintsUsed, level });
      showEditorError(err);
      resultState = { kind: 'compile', error: err, rec };
      writeConsole([], '(컴파일 오류로 실행하지 못했어요)');
      renderResult();
      return;
    }
    const results = out.cases.map((r) => interpretCase(lang, r, out.token, lang === 'javascript' ? 0 : out.offset, lang === 'javascript' ? code.split('\n').length : bodyLines));
    const report = grade({ checks: rm.checks, cases: rm.cases, results, code, lang, vars: rm.vars });
    lastGrade = report;
    const outcome = report.passed ? 'pass' : 'fail';
    const rec = recordResult({ lang, missionId: id, mode, code, outcome, hintsUsed, level });
    let trophy = null;
    if (report.passed && (rm.type === 'final' || rm.type === 'challenge') && mode !== 'scaffold') trophy = awardTrophy({ lang, rm, code });
    if (report.passed && id === 'u1m1' && mode === 'main' && L.onboarding && !L.onboarding.result) {
      applyOnboardingResult(lang, { clean: hintsUsed === 0 });
      const callsign = (results[0].output[0] || '').replace(/^호출명\s*[:：]\s*/, '').trim();
      if (callsign) { s.profile.callsign = callsign.slice(0, 20); save(); }
    }
    const firstErr = results.find((r) => r.error && r.error.line);
    if (firstErr) showEditorError(firstErr.error);
    resultState = { kind: report.passed ? 'pass' : 'fail', report, rec, trophy };
    const show = report.passed ? 0 : report.firstFail;
    selectedCase = show;
    renderTabs(report);
    const c = rm.cases[show];
    map.draw(c.world);
    showData(c);
    document.getElementById('map-caption').textContent = captionFor(c);
    const r = report.cases[show];
    const shown = [];
    writeConsole([]);
    runStatus.textContent = '로봇이 움직이는 중… (멈춤을 누르면 결과로 건너뛰어요)';
    stopBtn.disabled = false;
    const played = await map.play(r.sim, { onSay: (t) => { shown.push(t); if (shown.length <= 200) writeConsole(shown); } });
    if (myRun !== runSeq || destroyed) return;
    stopBtn.disabled = true;
    if (!played) map.showFinal(r.sim, null);
    runStatus.textContent = '';
    writeConsole(r.result ? r.result.output : [], '(출력 없음)');
    if (r.result && r.result.output.length) map.say(r.result.output[r.result.output.length - 1], r.sim.final.x, r.sim.final.y);
    renderResult();
  }

  function showEditorError(err) {
    const outside = err.outside || (!err.line && err.kind === 'compile');
    editorMsg.hidden = false;
    editorMsg.replaceChildren(
      h('strong', {}, err.line && !outside ? `${err.line}번째 줄: ` : outside && err.line ? '바깥 코드 근처: ' : '오류: '),
      err.friendly,
      err.message ? h('div', { class: 'small muted' }, `원래 메시지: ${err.message}`) : null,
      h('div', { class: 'small' }, '작성 중인 코드는 그대로 있어요. 고쳐서 다시 실행해 보세요.'),
    );
    if (err.line && !outside) { editor.setError(err.line); errorShown = true; }
  }

  function renderResultDetail() {
    if (resultState && (resultState.kind === 'pass' || resultState.kind === 'fail')) renderResult();
  }

  function caseCompare(rep, c) {
    const box = h('div', { class: 'compare' });
    for (const d of rep.details) {
      if (d.kind === 'reach') {
        box.append(h('div', {}, h('span', { class: 'label' }, '목표와 실제 위치'), h('div', { style: { fontWeight: 800, fontSize: '18px' } }, `${d.expected} · ${d.actual}`),
          h('div', { class: 'small muted' }, `지나간 칸: ${rep.sim.trail.map((p) => placeName(c.world, p).replace(/ 충전소| 탐사 지점/, '')).join(' → ')}${rep.sim.bumps ? ` · 벽에 ${rep.sim.bumps}번 부딪힘` : ''}`)));
      } else if (d.kind === 'output' || d.kind === 'changed') {
        if (d.ok) continue;
        box.append(
          h('div', {}, h('span', { class: 'label' }, '기대한 출력'), h('pre', {}, d.expected || '(없음)')),
          h('div', {}, h('span', { class: 'label' }, '실제 출력'), h('pre', {}, d.actual || '(없음)'), d.note ? h('div', { class: 'small' }, d.note) : null),
        );
      } else if (d.kind === 'sequence') {
        box.append(h('div', {}, h('span', { class: 'label' }, '기대한 순서'), h('div', { class: 'small' }, d.expected)), h('div', {}, h('span', { class: 'label' }, '실제 순서'), h('div', { class: 'small' }, d.actual)));
      } else if (d.kind === 'code' && !d.ok) {
        box.append(h('div', {}, h('span', { class: 'label' }, '코드 조건'), h('div', {}, d.note)));
      }
    }
    if (rep.result && rep.result.error) box.prepend(h('div', { style: { gridColumn: '1 / -1' } }, h('span', { class: 'label' }, '실행 중 오류'), h('div', {}, rep.result.error.line ? `${rep.result.error.line}번째 줄: ` : '', rep.result.error.friendly)));
    return box;
  }

  function renderResult() {
    const st = resultState;
    resultBox.hidden = false;
    clear(resultBox);
    resultBox.className = 'card result';
    if (st.kind === 'system') {
      resultBox.classList.add('sys');
      put(h('h2', {}, '⚠️ 실행기 문제로 결과를 받지 못했어요'), h('p', {}, st.error || ''), h('p', { class: 'small muted' }, '이번 실행은 학습 기록과 난이도에 반영되지 않아요. 작성 중인 코드는 그대로 있어요.'), runnerLine(lang));
      return;
    }
    if (st.kind === 'stopped') {
      put(h('h2', {}, '■ 실행을 멈췄어요'), h('p', {}, '로봇이 처음 상태로 돌아갈 준비가 됐어요. 코드를 고쳐 다시 실행해 보세요. 멈춘 실행은 평가에 반영되지 않아요.'));
      return;
    }
    if (st.kind === 'compile') {
      resultBox.classList.add('bad');
      put(h('h2', {}, '🛠️ 코드를 실행할 수 없어요'), h('p', {}, st.error.line ? `${st.error.line}번째 줄 근처: ` : '', st.error.friendly), h('p', { class: 'small muted' }, `원래 메시지: ${st.error.message}`));
      appendFailExtras(st);
      return;
    }
    const report = st.report;
    const rep = report.cases[selectedCase];
    const c = rm.cases[selectedCase];
    if (st.kind === 'pass') {
      resultBox.classList.add('ok');
      const candidates = rm.keyLines;
      const line = findContributingLine(editor.value, candidates);
      const why = (rm.why || '').replace('{{key}}', line || '핵심 코드');
      put(
        h('h2', {}, '🎉 목표 달성!'),
        report.cases.length > 1 ? h('p', {}, `사례 ${report.cases.length}개를 모두 통과했어요.`) : null,
        caseCompare(rep, c),
        h('p', { class: 'why' }, richText(why)),
      );
      if (st.trophy) put(h('div', { class: 'trophy-pop' }, st.trophy.kind === 'challenge' ? '⭐' : '🏆', h('span', {}, st.trophy.kind === 'challenge' ? `${meta.name} · ${unit.id}단원 도전 배지를 얻었어요! ` : `${meta.name} · ${unit.id}단원 ${unit.title} 트로피를 얻었어요! `, h('a', { href: '#/desk' }, '내 책상에서 보기'))));
      const challenge = rm.type === 'final' && mode === 'main' ? challengeOfUnit(rm.unit) : null;
      if (challenge && !L.completed[challenge.id]) put(h('div', { class: 'notice' }, '⭐', h('span', {}, `도전 미션이 열렸어요: `, h('a', { href: missionHref(lang, challenge.id, 'main'), id: 'challenge-link' }, challenge.title), ' — 코딩을 조금 해 봤다면 도전해 보세요. 선택 과제라 건너뛰어도 진도는 그대로예요.')));
      if (st.rec && st.rec.levelUp) put(h('div', { class: 'notice' }, '⬆️', h('span', {}, '힌트 없이 연속으로 통과했어요. 다음 과제부터 한 단계 더 직접 써 볼 거예요.')));
      if (st.rec && st.rec.queued) put(h('div', { class: 'notice' }, st.rec.queued.reason === 'review' ? '🔁' : '🚀', h('span', {}, st.rec.queued.reason === 'review' ? '진도는 인정됐어요. 다음은 같은 단계에서 지도나 입력이 다른 짧은 복습이에요.' : '가장 높은 단계예요! 다음은 새 입력의 응용 과제예요.')));
      const actions = h('div', { class: 'result-actions' });
      if (mode === 'scaffold') {
        actions.append(h('button', { class: 'btn primary big', type: 'button', onClick: () => {
          const sc = finishScaffold(lang);
          toast('원래 과제로 돌아왔어요. 작성하던 코드가 그대로 있어요.');
          location.hash = missionHref(lang, sc.missionId, sc.returnMode);
        } }, '원래 과제로 돌아가기 →'));
      } else {
        const next = nextTask(lang);
        if (next) actions.append(h('a', { class: 'btn primary big', href: missionHref(lang, next.missionId, next.variant), id: 'next-btn' }, `다음 미션 → ${MISSION_BY_ID[next.missionId].title}${VARIANT_NAMES[next.variant] ? ` (${VARIANT_NAMES[next.variant]})` : ''}`));
        else actions.append(h('a', { class: 'btn primary big', href: '#/desk' }, '모든 미션 완료! 내 책상 보기'));
      }
      actions.append(h('a', { class: 'btn big', href: `#/bye/${lang}` }, '오늘 탐험 마치기'));
      put(actions);
      return;
    }
    // 실패
    resultBox.classList.add('bad');
    const failedCount = report.cases.filter((x) => !x.ok).length;
    put(
      h('h2', {}, '🔍 아직 목표에 닿지 못했어요'),
      report.cases.length > 1 ? h('p', {}, `사례 ${report.cases.length}개 중 ${failedCount}개가 실패했어요. 지금 보이는 사례: `, h('strong', {}, c.label), rep.ok ? ' (이 사례는 통과)' : '') : null,
      caseCompare(rep, c),
      h('p', { class: 'small muted' }, '작성 중인 코드는 그대로 있어요. 예상과 실제가 왜 다른지 찾아 고친 뒤 다시 실행해 보세요.'),
    );
    appendFailExtras(st);
  }

  function appendFailExtras(st) {
    const actions = h('div', { class: 'result-actions' });
    if (hintsShown(lang, id, mode) < rm.hints.length) actions.append(h('button', { class: 'btn', type: 'button', onClick: showNextHint }, '💡 힌트 보기'));
    actions.append(h('button', { class: 'btn', type: 'button', onClick: () => { editor.textarea.focus(); } }, '코드 고치러 가기'));
    put(actions);
    if (st.rec && st.rec.suggestScaffold) {
      const easier = Math.max(0, level - 1);
      const offer = h('div', { class: 'offer', role: 'group', 'aria-label': '쉬운 발판 제안' },
        h('strong', {}, '🪜 조금 쉬운 발판으로 연습해 볼까요?'),
        h('p', { class: 'small' }, easier === 0
          ? '완성된 짧은 예제를 실행해 한 동작을 관찰한 뒤 원래 과제로 돌아와요. 지금 쓴 코드는 그대로 남겨 둘게요. 완료한 단원과 트로피는 그대로예요.'
          : `“${LEVEL_NAMES[easier]}” 단계의 예제로 같은 개념을 연습한 뒤 원래 과제로 돌아와요. 지금 쓴 코드는 그대로 남겨 둘게요.`),
        h('div', { class: 'row' },
          h('button', { class: 'btn primary', type: 'button', onClick: () => {
            saveDraft();
            acceptScaffold(lang, id, mode, level);
            if (L.onboarding && !L.onboarding.result && id === 'u1m1') applyOnboardingResult(lang, { clean: false });
            location.hash = missionHref(lang, id, 'scaffold');
          } }, '발판으로 연습하기'),
          h('button', { class: 'btn', type: 'button', onClick: () => offer.remove() }, '혼자 더 해 볼게요')),
      );
      put(offer);
    }
  }

  // ---- 조립 ----
  append(main, [
    top,
    learn,
    h('div', { class: 'workspace' }, editorPanel, mapPanel),
    controls,
    hintsBox,
    resultBox,
  ]);
  renderHints();
  selectCase(0);
  renderTabs(null);
  // 브라우저 컴파일러(Java·C++)는 미션을 여는 순간 미리 준비한다
  preloadRunner(lang, (t) => { if (!running && !destroyed) runStatus.textContent = t; }).then((ok) => {
    if (ok && !running && !destroyed) runStatus.textContent = `${meta.name} 컴파일러 준비 완료`;
  });
  runnerStatus(lang).then((st) => {
    if (destroyed) return;
    if (!st.ready) {
      runBtn.disabled = true;
      runStatus.replaceChildren(h('span', { class: 'runner-dot bad' }), `실행기 준비 안 됨: ${st.detail}`);
    }
  });
  const onKey = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); run(); }
  };
  document.addEventListener('keydown', onKey);

  return () => {
    destroyed = true;
    saveDraft();
    if (controller) controller.abort();
    map.stop();
    document.removeEventListener('keydown', onKey);
  };
}
