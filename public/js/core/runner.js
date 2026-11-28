// 실행기 클라이언트
//  - JavaScript: 브라우저 Web Worker
//  - Python: 서버 실행기가 있으면 서버, 없으면 브라우저 Pyodide(WebAssembly CPython)
//  - Java, C++: 서버 실행기가 있으면 서버, 없으면 브라우저 컴파일러(javac+TeaVM, Clang → WebAssembly)
import { buildSource } from './languages.js';
import { buildWorkerSource } from './js-runtime.js';
import { encodeInput } from './input-format.js';
import { browserCompilerStatus, runJavaInBrowser, runCppInBrowser, preloadBrowserCompiler } from './browser-compilers.js';

export const BROWSER_LIMITS = { maxCommands: 500, maxOutput: 64_000, wallMs: 4_000 };

// 배포 설정 (config.js가 window.ROBOT_CONFIG를 정한다)
const CFG = Object.assign({ apiBase: '', hosting: 'server' }, (typeof window !== 'undefined' && window.ROBOT_CONFIG) || {});
export const HOSTING = CFG.hosting;
const API_BASE = CFG.apiBase ? String(CFG.apiBase).replace(/\/*$/, '/') : '';
const apiUrl = (path) => (API_BASE ? new URL(path, API_BASE).href : new URL(path, document.baseURI).href);
const PYODIDE_URL = new URL('vendor/pyodide/', document.baseURI).href;
const PY_RUNTIME_URL = new URL('runtimes/python/robot_runtime.py', document.baseURI).href;
const NO_SERVER = CFG.hosting === 'static' && !API_BASE;

let healthCache = null;
let healthAt = 0;

/** 서버 실행기 준비 상태 */
export async function getHealth(force = false) {
  if (!force && healthCache && Date.now() - healthAt < 15_000) return healthCache;
  if (NO_SERVER) { healthCache = { reachable: false, staticOnly: true }; healthAt = Date.now(); return healthCache; }
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 4000);
    const res = await fetch(apiUrl('api/health'), { signal: ctrl.signal, cache: 'no-store' });
    clearTimeout(t);
    if (!res.ok) throw new Error(String(res.status));
    healthCache = { reachable: true, ...(await res.json()) };
  } catch (e) {
    healthCache = { reachable: false, error: String(e && e.message || e) };
  }
  healthAt = Date.now();
  return healthCache;
}

export function browserRunnerStatus() {
  const ok = typeof Worker !== 'undefined' && typeof Blob !== 'undefined' && typeof URL !== 'undefined';
  return ok
    ? { ready: true, version: '브라우저 JavaScript', detail: '이 브라우저의 Web Worker에서 격리해 실행해요' }
    : { ready: false, detail: '이 브라우저는 Web Worker를 지원하지 않아요. 최신 Chrome, Edge, Firefox, Safari를 사용하세요.' };
}

let pyBrowserCheck = null;
/** 브라우저 Python(Pyodide) 파일이 배포돼 있는지 */
function browserPythonAvailable() {
  if (!pyBrowserCheck) {
    pyBrowserCheck = fetch(`${PYODIDE_URL}pyodide.js`, { method: 'HEAD', cache: 'no-store' })
      .then((r) => r.ok && typeof WebAssembly === 'object' && typeof Worker !== 'undefined')
      .catch(() => false);
  }
  return pyBrowserCheck;
}

/** Python·Java·C++을 어디서 실행할지: 서버 실행기가 준비돼 있으면 서버, 아니면 브라우저 컴파일러 */
async function langMode(lang) {
  const h = await getHealth();
  if (h.reachable && h.runners && h.runners[lang] && h.runners[lang].ready) return { mode: 'server' };
  if (lang === 'python') return (await browserPythonAvailable()) ? { mode: 'browser' } : { mode: 'none', detail: '브라우저 Python 파일(vendor/pyodide)을 찾지 못했어요.' };
  const st = await browserCompilerStatus(lang);
  return st.ready ? { mode: 'browser' } : { mode: 'none', detail: st.detail, missing: st.missing };
}

function serverMissingDetail(lang) {
  if (NO_SERVER) return '이 사이트는 정적 웹(GitHub Pages)이라 실행 서버가 없어요.';
  return '서버 실행기에 연결할 수 없어요. 선생님께 `npm start`로 서버를 켰는지 확인해 달라고 하세요.';
}

const BROWSER_INFO = {
  python: () => ({ version: `Python ${pyVersion || '3.12'} (Pyodide)`, detail: '브라우저에서 WebAssembly Python으로 실행해요. 처음 실행할 때 한 번 약 14MB를 내려받아요.' }),
  java: () => ({ version: 'Java (OpenJDK javac + TeaVM, WebAssembly)', detail: '브라우저에서 javac로 컴파일해 WebAssembly로 실행해요. 처음 실행할 때 한 번 약 8MB를 내려받아요.' }),
  cpp: () => ({ version: 'C++17 (Clang, WebAssembly)', detail: '브라우저에서 Clang으로 컴파일해 WebAssembly로 실행해요. 처음 실행할 때 한 번 약 27MB를 내려받아요.' }),
};

/** 언어별 실행기 상태를 한 형식으로 */
export async function runnerStatus(lang) {
  if (lang === 'javascript') return browserRunnerStatus();
  const m = await langMode(lang);
  if (m.mode === 'browser') return { ready: true, browser: true, ...BROWSER_INFO[lang]() };
  if (m.mode === 'none') {
    const h = await getHealth();
    const s = h.reachable && h.runners && h.runners[lang];
    if (s && !s.ready && !m.missing) return { ready: false, detail: `${s.detail} / ${m.detail}` };
    return { ready: false, detail: m.missing ? `${serverMissingDetail(lang)} ${m.detail}` : m.detail };
  }
  const h = await getHealth();
  return h.runners[lang];
}

// ---- 브라우저 Python (Pyodide 워커) ----
let pyWorker = null;
let pyReady = null;
let pyVersion = null;

function resetPyWorker() {
  if (pyWorker) pyWorker.terminate();
  pyWorker = null;
  pyReady = null;
}

function ensurePyWorker(onStatus) {
  if (pyReady) return pyReady;
  pyReady = (async () => {
    onStatus && onStatus('Python 실행기를 준비하는 중… (처음 한 번 약 14MB를 내려받아요)');
    const runtimeSource = await (await fetch(PY_RUNTIME_URL, { cache: 'no-store' })).text();
    const w = new Worker(new URL('./py-worker.js', import.meta.url));
    pyWorker = w;
    const ready = await new Promise((resolve) => {
      w.onmessage = (e) => resolve(e.data);
      w.onerror = (e) => { e.preventDefault(); resolve({ type: 'init-error', error: e.message }); };
      w.postMessage({ type: 'init', indexURL: PYODIDE_URL, runtimeSource });
    });
    if (ready.type !== 'ready') throw new Error(ready.error || 'Python 실행기를 준비하지 못했어요.');
    pyVersion = ready.version;
    return w;
  })();
  pyReady.catch(() => resetPyWorker());
  return pyReady;
}

async function runPyBrowserCase(code, c, tok, signal) {
  const w = await ensurePyWorker();
  return new Promise((resolve) => {
    const started = performance.now();
    let settled = false;
    const done = (r, kill) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      signal && signal.removeEventListener('abort', onAbort);
      if (kill) resetPyWorker(); // 끝나지 않는 코드는 워커째 종료하고 다음 실행 때 다시 준비한다
      resolve({ stdout: '', stderr: '', exitCode: null, timedOut: false, outputLimited: false, stopped: false, ...r, ms: Math.round(performance.now() - started) });
    };
    const timer = setTimeout(() => done({ timedOut: true }, true), BROWSER_LIMITS.wallMs);
    const onAbort = () => done({ stopped: true }, true);
    if (signal) { if (signal.aborted) { onAbort(); return; } signal.addEventListener('abort', onAbort); }
    w.onmessage = (e) => { if (e.data.type === 'result') done(e.data, Boolean(e.data.outputLimited)); };
    w.onerror = (e) => { e.preventDefault(); done({ stderr: `\x1eERR:${tok}:Error\t0\t${e.message}\n`, exitCode: 1 }, true); };
    w.postMessage({ type: 'run', code, input: encodeInput(c), token: tok, maxCommands: BROWSER_LIMITS.maxCommands, maxOutput: BROWSER_LIMITS.maxOutput });
  });
}

function token() {
  const a = new Uint8Array(8);
  crypto.getRandomValues(a);
  return [...a].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function runWorkerCase(code, payload, tok, signal) {
  return new Promise((resolve) => {
    const studentUrl = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
    const src = buildWorkerSource(code, payload, tok, BROWSER_LIMITS, studentUrl);
    const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
    const worker = new Worker(url);
    const started = performance.now();
    let settled = false;
    const done = (r) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(url);
      URL.revokeObjectURL(studentUrl);
      signal && signal.removeEventListener('abort', onAbort);
      resolve({ stdout: '', stderr: '', exitCode: null, timedOut: false, outputLimited: false, stopped: false, ...r, ms: Math.round(performance.now() - started) });
    };
    const timer = setTimeout(() => done({ timedOut: true }), BROWSER_LIMITS.wallMs);
    const onAbort = () => done({ stopped: true });
    if (signal) { if (signal.aborted) onAbort(); else signal.addEventListener('abort', onAbort); }
    worker.onmessage = (e) => done(e.data);
    // 워커가 예상치 못하게 실패한 경우 (프렐류드는 항상 올바르므로 드묾)
    worker.onerror = (e) => {
      e.preventDefault();
      const msg = String(e.message || '').replace(/^Uncaught\s+/, '');
      const kind = (msg.match(/^(\w*Error)/) || [])[1] || 'Error';
      done({ stderr: `\x1eERR:${tok}:${kind}\t0\t${msg.replace(/^\w*Error:\s*/, '')}\n`, exitCode: 1 });
    };
  });
}

/**
 * 학생 코드를 실행한다.
 * @returns {Promise<{status:'ok'|'system'|'stopped', token, offset, compile, cases, error?}>}
 */
export async function runProgram({ lang, scope, code, cases, signal, onStatus }) {
  const { source, offset } = buildSource(lang, scope, code);
  const where = lang === 'javascript' ? null : await langMode(lang);
  if (where && where.mode === 'browser' && (lang === 'java' || lang === 'cpp')) {
    const tok = token();
    const run = lang === 'java' ? runJavaInBrowser : runCppInBrowser;
    const out = await run({ source, cases, token: tok, maxCommands: BROWSER_LIMITS.maxCommands, maxOutput: BROWSER_LIMITS.maxOutput, signal, onStatus });
    return { ...out, token: tok, offset };
  }
  if (where && where.mode === 'none') return { status: 'system', error: where.detail, offset, notReady: true };
  if (lang === 'python' && where.mode === 'browser') {
    const tok = token();
    try {
      await ensurePyWorker(onStatus);
    } catch (e) {
      return { status: 'system', error: `브라우저 Python 실행기를 준비하지 못했어요: ${e.message}`, offset };
    }
    if (signal && signal.aborted) return { status: 'stopped', offset };
    onStatus && onStatus('실행 중…');
    const results = [];
    for (const c of cases) {
      const r = await runPyBrowserCase(code, { world: c.world, inputs: c.inputs }, tok, signal);
      results.push(r);
      if (r.stopped) return { status: 'stopped', offset };
    }
    return { status: 'ok', token: tok, offset: 0, compile: { ok: true, stderr: '' }, cases: results };
  }
  if (lang === 'javascript') {
    const st = browserRunnerStatus();
    if (!st.ready) return { status: 'system', error: st.detail, offset };
    const tok = token();
    const results = [];
    for (const c of cases) {
      const r = await runWorkerCase(code, { world: c.world, inputs: c.inputs }, tok, signal);
      results.push(r);
      if (r.stopped) return { status: 'stopped', token: tok, offset: 0, compile: { ok: true }, cases: results };
    }
    return { status: 'ok', token: tok, offset: 0, compile: { ok: true, stderr: '' }, cases: results };
  }
  try {
    const res = await fetch(apiUrl('api/run'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      // 실행 요청에는 소스와 미션 입력(지도, 데이터)만 담는다.
      body: JSON.stringify({ language: lang, source, cases: cases.map((c) => ({ world: c.world ? { grid: c.world.grid, robot: c.world.robot } : null, inputs: c.inputs || {} })) }),
      signal,
    });
    let body = null;
    try { body = await res.json(); } catch { body = null; }
    if (!res.ok || !body) return { status: 'system', error: (body && body.error) || `서버 실행기 응답 오류 (${res.status})`, offset };
    if (body.stopped) return { status: 'stopped', offset };
    return { status: 'ok', token: body.token, offset, compile: body.compile, cases: body.cases };
  } catch (e) {
    if (signal && signal.aborted) return { status: 'stopped', offset };
    return { status: 'system', error: '서버 실행기에 연결할 수 없어요. 네트워크나 서버 상태를 확인해 주세요.', offset };
  }
}

/** 브라우저 컴파일러를 쓰는 언어라면 미리 준비한다. 준비했으면 true, 실패하면 false, 해당 없으면 null. */
export async function preloadRunner(lang, onStatus) {
  if (lang !== 'java' && lang !== 'cpp') return null;
  const where = await langMode(lang);
  if (where.mode !== 'browser') return null;
  return preloadBrowserCompiler(lang, onStatus);
}
