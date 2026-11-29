// 채점: 실행 결과와 지도 재생 결과를 미션의 성공 조건과 비교한다.
import { placeName, simulate } from './world.js';

const norm = (lines) => {
  const out = lines.map((l) => l.replace(/\s+$/, ''));
  while (out.length && out[out.length - 1] === '') out.pop();
  return out;
};

// ---- 콘텐츠에서 쓰는 성공 조건 ----
export const check = {
  /** 목표 칸에 도착 */
  reach: () => ({
    kind: 'reach',
    run({ caseDef, sim }) {
      const goal = caseDef.world.goal;
      const ok = sim.final.x === goal.x && sim.final.y === goal.y;
      return { ok, expected: `목표 ${placeName(caseDef.world, goal)}`, actual: `도착 ${placeName(caseDef.world, sim.final)}` };
    },
  }),
  /** 출력이 정확히 일치 */
  output: (fn) => ({
    kind: 'output',
    run({ caseDef, result, lang, vars }) {
      const expected = norm(fn({ ...caseDef.inputs }, lang, vars, caseDef));
      const actual = norm(result.output);
      let diffAt = -1;
      for (let i = 0; i < Math.max(expected.length, actual.length); i++) {
        if (expected[i] !== actual[i]) { diffAt = i; break; }
      }
      const ok = diffAt === -1;
      let note = '';
      if (!ok) {
        if (actual.length === 0) note = '아무것도 출력하지 않았어요.';
        else if (diffAt >= actual.length) note = `${diffAt + 1}번째 줄 "${expected[diffAt]}"이(가) 빠졌어요.`;
        else if (diffAt >= expected.length) note = `${diffAt + 1}번째 줄 "${actual[diffAt]}"은(는) 필요 없는 출력이에요.`;
        else note = `${diffAt + 1}번째 줄: 기대 "${expected[diffAt]}" · 실제 "${actual[diffAt]}"`;
      }
      return { ok, expected: expected.join('\n'), actual: actual.join('\n'), note, lines: { expected, actual } };
    },
  }),
  /** 벽이 아닌 모든 칸을 한 번 이상 지나갔는지 */
  visitAll: () => ({
    kind: 'visit',
    run({ caseDef, sim }) {
      const w = caseDef.world;
      const seen = new Set(sim.trail.map((p) => `${p.x},${p.y}`));
      let total = 0;
      let missing = 0;
      w.grid.forEach((row, y) => [...row].forEach((c, x) => { if (c !== '#') { total++; if (!seen.has(`${x},${y}`)) missing++; } }));
      return { ok: missing === 0, expected: `모든 칸 ${total}개 방문`, actual: `${total - missing}칸 방문${sim.bumps ? ` · 벽에 ${sim.bumps}번 부딪힘` : ''}`, note: missing ? `${missing}칸을 아직 못 지나갔어요.` : '' };
    },
  }),
  /** 말하기와 이동의 순서 */
  sequence: (fn) => ({
    kind: 'sequence',
    run({ caseDef, result, lang, vars }) {
      const expected = fn({ ...caseDef.inputs }, lang, vars, caseDef);
      const actual = result.timeline.map((e) => (e.t === 'say' ? `say:${e.text.replace(/\s+$/, '')}` : e.t));
      const ok = expected.length === actual.length && expected.every((e, i) => e === actual[i]);
      const show = (arr) => arr.map((e) => (e.startsWith('say:') ? `말하기 "${e.slice(4)}"` : e === 'move' ? '전진' : e === 'bump' ? '부딪힘' : e === 'left' ? '왼쪽 돌기' : '오른쪽 돌기')).join(' → ');
      return { ok, expected: show(expected), actual: show(actual) || '(아무 동작 없음)', note: ok ? '' : '말하기와 이동의 순서를 비교해 보세요.' };
    },
  }),
  /** 예제와 다른 한 줄 이상을 출력 (자기 호출명) */
  changedFrom: (fn) => ({
    kind: 'changed',
    run({ result, vars, lang }) {
      const original = fn(vars, lang);
      const out = norm(result.output);
      const ok = out.length === 1 && out[0].trim() !== '' && out[0] !== original;
      let note = '';
      if (out.length === 0) note = '아무것도 출력하지 않았어요.';
      else if (out.length > 1) note = '한 줄만 출력해 주세요.';
      else if (out[0] === original) note = '예제와 똑같아요. 따옴표 안의 이름을 내 호출명으로 바꿔 보세요.';
      return { ok, expected: '내 호출명이 들어간 한 줄', actual: out.join('\n') || '(출력 없음)', note };
    },
  }),
  /** 코드 구조 조건 (예: 함수를 정의해 사용) */
  requires: (patterns, message) => ({
    kind: 'code',
    perCode: true,
    run({ code, lang }) {
      const p = patterns[lang];
      if (!p) return { ok: true };
      const list = Array.isArray(p) ? p : [p];
      const ok = list.every((re) => {
        if (re.re) {
          const n = (code.match(new RegExp(re.re.source, re.re.flags.replace('g', '') + 'g')) || []).length;
          return n >= (re.min || 0) && n <= (re.max ?? Infinity);
        }
        return re.test(code);
      });
      return { ok, expected: message, actual: ok ? '' : '조건을 만족하지 않아요', note: ok ? '' : message };
    },
  }),
};

/**
 * @param {object} mission  해석된 미션 (cases, checks)
 * @param {Array} cases     사례 정의
 * @param {Array} results   interpretCase 결과
 */
export function grade({ checks, cases, results, code, lang, vars }) {
  const caseReports = cases.map((caseDef, i) => {
    const result = results[i];
    const sim = simulate(caseDef.world, result ? result.timeline : []);
    const failures = [];
    const details = [];
    if (!result) return { ok: false, label: caseDef.label, sim, failures: [{ kind: 'missing', note: '실행되지 않았어요.' }], details };
    for (const c of checks) {
      const r = c.run({ caseDef, result, sim, code, lang, vars });
      details.push({ kind: c.kind, ...r });
      if (!r.ok) failures.push({ kind: c.kind, ...r });
    }
    if (result.error) failures.unshift({ kind: 'error', note: result.error.friendly, error: result.error });
    return { ok: failures.length === 0, label: caseDef.label, sim, failures, details, result };
  });
  const passed = caseReports.length > 0 && caseReports.every((r) => r.ok);
  return { passed, cases: caseReports, firstFail: caseReports.findIndex((r) => !r.ok) };
}
