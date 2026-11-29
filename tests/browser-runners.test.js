// 정적 배포판(브라우저 안 컴파일러) 검증: _site를 GitHub Pages처럼 하위 경로로 띄우고,
// 모든 미션의 참고 풀이(통과해야 함)와 시작 코드(1단계·AI 코드·도전 4단계 — 실패해야 함)를
// 브라우저 Java(javac+TeaVM)·C++(Clang)·Python(Pyodide)·JavaScript 실행기로 돌린다.
// 사용법: npm run build:static && node tests/browser-runners.test.js [java,cpp,python,javascript] [미션 정규식]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch {
  ({ chromium } = require(require('node:child_process').execSync('npm root -g').toString().trim() + '/playwright'));
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '_site');
if (!fs.existsSync(root)) { console.error('_site가 없어요. 먼저 npm run build:static'); process.exit(1); }
const langs = (process.argv[2] || 'java,cpp').split(',');
const only = process.argv[3] || '';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.json': 'application/json', '.gz': 'application/gzip', '.txt': 'text/plain; charset=utf-8', '.h': 'text/plain; charset=utf-8', '.py': 'text/plain; charset=utf-8' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (!p.startsWith('/robotcoding/')) { res.writeHead(404); res.end(); return; }
  p = p.slice('/robotcoding'.length);
  if (p.endsWith('/')) p += 'index.html';
  const file = path.join(root, p);
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
  if (req.method === 'HEAD') { res.end(); return; }
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, r));
const BASE = `http://localhost:${server.address().port}/robotcoding/`;

// 실제 Chrome과 같은 전체 Chromium으로 실행한다 (headless shell은 WasmGC null 트랩에서 탭이 죽는 문제가 있음)
const browser = await chromium.launch({ channel: 'chromium' });
const started = Date.now();
const all = await Promise.all(langs.map(async (lang) => {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(BASE);
  const report = await page.evaluate(async ({ lang, only }) => {
    const { MISSIONS, resolveMission, isForLang } = await import('./js/content/index.js');
    const { runProgram } = await import('./js/core/runner.js');
    const { buildSource } = await import('./js/core/languages.js');
    const { interpretCase, parseCompileError } = await import('./js/core/interpret.js');
    const { grade } = await import('./js/core/grading.js');
    const exec = async (rm, code) => {
      const out = await runProgram({ lang, scope: rm.scope, code, cases: rm.cases });
      if (out.status !== 'ok') return { problem: `${out.status}: ${out.error || ''}` };
      const { offset, bodyLines } = buildSource(lang, rm.scope, code);
      if (!out.compile.ok) return { compile: parseCompileError(lang, out.compile.stderr, offset, bodyLines), raw: out.compile.stderr };
      const js = lang === 'javascript';
      const results = out.cases.map((r) => interpretCase(lang, r, out.token, js ? 0 : out.offset, js ? code.split('\n').length : bodyLines));
      return { g: grade({ checks: rm.checks, cases: rm.cases, results, code, lang, vars: rm.vars }) };
    };
    const why = (x) => {
      if (x.problem) return x.problem;
      if (x.compile) return `컴파일 오류 ${x.compile.line}: ${x.compile.message} | ${String(x.raw).slice(0, 200)}`;
      const c = x.g.cases[x.g.firstFail];
      return c ? `${c.label}: ${c.failures.map((f) => f.note || `${f.expected} / ${f.actual}` || (f.error && f.error.message)).join('; ')} ${c.result && c.result.error ? `[${c.result.error.kind}: ${c.result.error.message}]` : ''}` : '';
    };
    const failures = [];
    let n = 0;
    for (const m of MISSIONS) {
      if (!isForLang(m, lang)) continue;
      if (only && !new RegExp(only).test(m.id)) continue;
      const sol = resolveMission(m.id, lang, 'main', 0);
      const a = await exec(sol, sol.solution);
      n++;
      if (!(a.g && a.g.passed)) failures.push(`${m.id} 참고 풀이 실패 → ${why(a)}`);
      const st = resolveMission(m.id, lang, 'main', m.type === 'challenge' ? 4 : 1);
      const b = await exec(st, st.starter);
      n++;
      if (b.g && b.g.passed) failures.push(`${m.id} 시작 코드가 그대로 통과함`);
      if (b.problem) failures.push(`${m.id} 시작 코드 실행 문제 → ${b.problem}`);
    }
    // 오류·제한 경로 (Java·C++ 브라우저 컴파일러)
    if ((!only || only === 'u4m1') && (lang === 'java' || lang === 'cpp')) {
      const rm = resolveMission('u4m1', lang, 'main', 1);
      const semi = lang === 'java' ? 'for (int i = 0; i < 3; i++) {\n    robot.move()\n}\n' : 'for (int i = 0; i < 3; i++) {\n    robot.move()\n}\n';
      const a = await exec(rm, semi);
      if (!(a.compile && a.compile.line === 2 && /세미콜론/.test(a.compile.friendly))) failures.push(`문법 오류 줄 표시 실패: ${JSON.stringify(a.compile || a.problem)}`);
      const oob = lang === 'java' ? 'int[] a = new int[2];\nrobot.move();\na[5] = 1;\n' : 'std::vector<int> a(2);\nrobot.move();\na[5] = 1;\n';
      const b = await exec(rm, oob);
      const be = b.g && b.g.cases[0].result && b.g.cases[0].result.error;
      if (!(be && /범위|비정상/.test(be.friendly))) failures.push(`범위 밖 실행 오류 안내 실패: ${JSON.stringify(be || b.problem)}`);
      const inf = 'while (true) { }\n';
      const c = await exec(rm, inf);
      const ce = c.g && c.g.cases[0].result && c.g.cases[0].result.error;
      if (!(ce && ce.kind === 'timeout')) failures.push(`무한 반복 시간 제한 실패: ${JSON.stringify(ce || c.problem)}`);
      const d = await exec(rm, rm.solution);
      if (!(d.g && d.g.passed)) failures.push('시간 제한으로 워커를 다시 띄운 뒤 실행 실패');
      n += 4;
    }
    return { n, failures };
  }, { lang, only });
  await page.close();
  return { lang, ...report, errors };
}));
await browser.close();
server.close();

let bad = 0;
for (const r of all) {
  console.log(`[${r.lang}] ${r.n}번 실행, 실패 ${r.failures.length}개`);
  for (const f of r.failures) console.log(`  ✗ ${f}`);
  if (r.errors.length) console.log(`  화면 오류: ${r.errors.join(' | ')}`);
  bad += r.failures.length + r.errors.length;
}
console.log(`(${((Date.now() - started) / 1000).toFixed(0)}초)`);
process.exit(bad ? 1 : 0);
