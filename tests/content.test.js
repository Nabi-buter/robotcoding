// 콘텐츠 검증: 모든 미션 × 4개 언어 × 변형(main/review/apply)을 실제 실행기로 돌린다.
//  - 참고 풀이는 모든 사례를 통과해야 한다.
//  - AI 고치기 미션의 시작 코드(실수 포함)는 하나 이상의 사례에서 실패해야 한다.
//  - 작성 미션의 1단계(부분 바꾸기) 시작 코드는 그대로 실행하면 실패해야 한다.
//  - 0단계(관찰) 시작 코드는 통과해야 한다.
import { prepare, runJob, status } from '../server/sandbox.js';
import { MISSIONS, resolveMission, isForLang } from '../public/js/content/index.js';
import { buildSource, LANG_ORDER } from '../public/js/core/languages.js';
import { interpretCase } from '../public/js/core/interpret.js';
import { grade } from '../public/js/core/grading.js';
import { runJsCase } from './js-node-runner.js';

prepare();
const only = process.argv[2] ? new RegExp(process.argv[2]) : null;
const langs = (process.env.LANGS ? process.env.LANGS.split(',') : LANG_ORDER).filter((l) => l === 'javascript' || status[l].ready);
for (const l of LANG_ORDER) if (!langs.includes(l)) console.log(`! ${l} 건너뜀 (${process.env.LANGS ? 'LANGS로 제외' : '실행기 준비 안 됨'})`);

async function execute(lang, rm, code) {
  const { source, offset, bodyLines } = buildSource(lang, rm.scope, code);
  if (lang === 'javascript') {
    const token = 'testtoken';
    const raws = rm.cases.map((c) => runJsCase(code, { world: c.world, inputs: c.inputs }, token));
    const results = raws.map((r) => interpretCase(lang, r, token, 0, code.split('\n').length));
    return { results };
  }
  const out = await runJob({ language: lang, source, cases: rm.cases.map((c) => ({ world: c.world, inputs: c.inputs })) });
  if (!out.compile.ok) return { compileError: out.compile.stderr, results: [] };
  return { results: out.cases.map((r) => interpretCase(lang, r, out.token, offset, bodyLines)) };
}

function summarize(g, ex) {
  if (ex.compileError) return `컴파일 오류: ${ex.compileError.split('\n').slice(0, 3).join(' | ')}`;
  const c = g.cases[g.firstFail];
  if (!c) return '';
  return `${c.label}: ${c.failures.map((f) => f.note || `${f.expected} / ${f.actual}`).join('; ')}`;
}

const jobs = [];
for (const m of MISSIONS) {
  if (only && !only.test(m.id)) continue;
  for (const lang of langs) {
    if (!isForLang(m, lang)) continue; // 13단원은 언어마다 다른 미션
    for (const variant of Object.keys(m.vars)) {
      jobs.push({ m, lang, variant });
    }
  }
}

let failures = 0;
let done = 0;
async function work({ m, lang, variant }) {
  const tag = `${m.id} ${lang.padEnd(10)} ${variant.padEnd(6)}`;
  const problems = [];
  const sol = resolveMission(m.id, lang, variant, 0);
  // 참고 풀이
  const exSol = await execute(lang, sol, sol.solution);
  const gSol = grade({ checks: sol.checks, cases: sol.cases, results: exSol.results, code: sol.solution, lang, vars: sol.vars });
  if (!gSol.passed) problems.push(`참고 풀이 실패 → ${summarize(gSol, exSol)}`);
  // 0단계 시작 코드(관찰) — 작성 미션만
  if (m.type !== 'fix') {
    const ex0 = await execute(lang, sol, sol.starter);
    const g0 = grade({ checks: sol.checks, cases: sol.cases, results: ex0.results, code: sol.starter, lang, vars: sol.vars });
    if (!g0.passed) problems.push(`0단계 시작 코드 실패 → ${summarize(g0, ex0)}`);
  }
  // 1단계 / 고치기 시작 코드는 실패해야 한다
  // 도전 미션은 늘 4단계(처음부터 설계)로 시작하므로 그 시작 코드가 실패해야 한다
  const l1 = resolveMission(m.id, lang, variant, m.type === 'challenge' ? 4 : 1);
  const ex1 = await execute(lang, l1, l1.starter);
  const g1 = grade({ checks: l1.checks, cases: l1.cases, results: ex1.results, code: l1.starter, lang, vars: l1.vars });
  if (g1.passed) problems.push(`${m.type === 'fix' ? 'AI 코드' : m.type === 'challenge' ? '4단계 시작 코드' : '1단계 시작 코드'}가 그대로 통과함\n${l1.starter}`);
  // 2·3단계 시작 코드가 만들어지는지
  for (const lv of [2, 3, 4]) {
    const s = resolveMission(m.id, lang, variant, lv).starter;
    if (/\[\[[\s\S]*~~/.test(s) || /\{\{[a-zA-Z_]\w*\}\}/.test(s) || /^[!=?]/m.test(s)) problems.push(`${lv}단계 시작 코드에 표기법이 남음`);
  }
  done++;
  if (problems.length) {
    failures++;
    console.log(`✗ ${tag}\n   - ${problems.join('\n   - ')}`);
  } else if (process.env.VERBOSE) {
    console.log(`✓ ${tag}`);
  }
}

const started = Date.now();
const queue = [...jobs];
await Promise.all(Array.from({ length: 4 }, async () => {
  while (queue.length) await work(queue.shift());
}));
console.log(`\n${done}개 조합 검증, 실패 ${failures}개 (${((Date.now() - started) / 1000).toFixed(1)}초)`);
process.exit(failures ? 1 : 0);
