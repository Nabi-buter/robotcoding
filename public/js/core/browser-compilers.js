// 브라우저 안의 Java·C++ 실행기 (서버가 없는 정적 배포용)
//  - Java: OpenJDK javac + TeaVM을 WebAssembly로 만든 컴파일러 (@live-codes/java-wasm, teavm-javac 포크)
//  - C++ : Clang/LLD를 WebAssembly로 만든 컴파일러 (@yowasp/clang) + 최소 WASI
// 둘 다 Web Worker 안에서 돌고, 멈춤·시간 초과 때는 워커를 통째로 종료한다.
import { encodeInput } from './input-format.js';

const base = (path) => new URL(path, document.baseURI).href;
export const VENDOR = {
  javaWorker: base('vendor/java/worker-java.js'),
  javaTeavm: base('vendor/java/teavm/'),
  javaRuntime: base('runtimes/java/BrowserRuntime.java.txt'),
  clangBundle: base('vendor/clang/bundle.js'),
  robotH: base('runtimes/cpp/robot.h'),
};
export const CPP_GZ_FILES = ['llvm.core.wasm', 'llvm-resources.tar'];

// ---- 기능 확인 ----
function wasmGcSupported() {
  // (module (type (struct)))  — WasmGC 구조체 타입을 검증할 수 있으면 지원
  try { return WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 3, 1, 95, 0])); } catch { return false; }
}

const checks = {};
async function headOk(url) {
  try { return (await fetch(url, { method: 'HEAD', cache: 'no-store' })).ok; } catch { return false; }
}

/** @returns {Promise<{ready:boolean, detail?:string}>} */
export function browserCompilerStatus(lang) {
  if (!checks[lang]) {
    checks[lang] = (async () => {
      if (typeof Worker === 'undefined' || typeof WebAssembly !== 'object') return { ready: false, detail: '이 브라우저는 WebAssembly 실행을 지원하지 않아요.' };
      if (lang === 'java') {
        if (!(await headOk(VENDOR.javaWorker))) return { ready: false, missing: true, detail: '브라우저 Java 컴파일러 파일(vendor/java)을 찾지 못했어요.' };
        if (!wasmGcSupported()) return { ready: false, detail: '이 브라우저는 Java 실행에 필요한 WebAssembly GC를 지원하지 않아요. 최신 Chrome·Edge(119 이상), Firefox(120 이상), Safari(18.2 이상)를 사용하세요.' };
        return { ready: true };
      }
      if (lang === 'cpp') {
        if (!(await headOk(VENDOR.clangBundle))) return { ready: false, missing: true, detail: '브라우저 C++ 컴파일러 파일(vendor/clang)을 찾지 못했어요.' };
        if (typeof DecompressionStream === 'undefined') return { ready: false, detail: '이 브라우저는 압축 해제 기능(DecompressionStream)이 없어 C++ 컴파일러를 불러올 수 없어요. 최신 브라우저를 사용하세요.' };
        return { ready: true };
      }
      return { ready: false };
    })();
  }
  return checks[lang];
}

// ---- 공통: 오래 사는 워커 ----
function makeHost(create, initMessage, isReady) {
  let worker = null;
  let ready = null;
  return {
    get worker() { return worker; },
    reset() { if (worker) worker.terminate(); worker = null; ready = null; },
    ensure(onStatus, loadingText) {
      if (ready) return ready;
      ready = (async () => {
        onStatus && onStatus(loadingText);
        const w = await create();
        worker = w;
        const reply = await new Promise((resolve) => {
          w.onmessage = (e) => { if (isReady(e.data) !== null) resolve(e.data); };
          w.onerror = (e) => { e.preventDefault(); resolve({ type: 'init-error', error: e.message || '워커를 시작하지 못했어요.' }); };
          initMessage().then((m) => w.postMessage(m));
        });
        if (!isReady(reply)) throw new Error(reply.error || '컴파일러를 준비하지 못했어요.');
        return w;
      })();
      ready.catch(() => this.reset());
      return ready;
    },
  };
}

// ---- Java ----
let javaRuntimeText = null;
const javaHost = makeHost(
  async () => new Worker(VENDOR.javaWorker),
  async () => ({ cmd: 'init', baseUrl: VENDOR.javaTeavm }),
  (m) => (m.type === 'initialized' ? true : m.type === 'init-error' ? false : null),
);

const JAVA_TIMEOUT_MS = 12_000; // 컴파일(javac) + WebAssembly 생성(TeaVM) + 모든 사례 실행

/**
 * @param {string} source  바깥 코드가 붙은 전체 Main.java
 * @returns {Promise<{status, compile?, cases?, error?}>}
 */
export async function runJavaInBrowser({ source, cases, token, maxCommands, signal, onStatus }) {
  try {
    if (!javaRuntimeText) javaRuntimeText = await (await fetch(VENDOR.javaRuntime, { cache: 'no-store' })).text();
    await javaHost.ensure(onStatus, 'Java 컴파일러를 준비하는 중… (처음 한 번 약 8MB를 내려받아요)');
  } catch (e) {
    return { status: 'system', error: `브라우저 Java 컴파일러를 준비하지 못했어요: ${e.message}` };
  }
  if (signal && signal.aborted) return { status: 'stopped' };
  onStatus && onStatus('Java 컴파일 → WebAssembly 변환 → 실행 중… (2~4초 걸려요)');
  const input = [`${token} ${maxCommands}`, ...cases.flatMap((c) => ['\x1eCASE', ...encodeInput(c).split('\n')])].join('\n');
  const w = javaHost.worker;
  const result = await new Promise((resolve) => {
    let settled = false;
    const done = (r, kill) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      signal && signal.removeEventListener('abort', onAbort);
      if (kill) javaHost.reset();
      resolve(r);
    };
    const timer = setTimeout(() => done({ timedOut: true }, true), JAVA_TIMEOUT_MS);
    const onAbort = () => done({ stopped: true }, true);
    if (signal) signal.addEventListener('abort', onAbort);
    w.onmessage = (e) => { if (e.data && e.data.type === 'result') done(e.data, false); };
    w.onerror = (e) => { e.preventDefault(); done({ crashed: String(e.message || '') }, true); };
    w.postMessage({ cmd: 'run', source: source + javaRuntimeText, mainClass: 'RobotHarness', input });
  });
  if (result.stopped) return { status: 'stopped' };
  if (result.crashed !== undefined) return { status: 'system', error: `브라우저 Java 실행기가 멈췄어요: ${result.crashed}` };
  if (result.timedOut) return { status: 'ok', compile: { ok: true, stderr: '' }, cases: cases.map(() => ({ stdout: '', stderr: '', exitCode: null, timedOut: true })) };

  const stdout = result.stdout || '';
  const stderr = result.stderr || '';
  const marker = new RegExp(`\\x1eCASE:${token}:(\\d+)\\n`);
  if (!marker.test(stdout)) {
    // 컴파일·변환 단계에서 멈춤 → javac처럼 "Main.java:줄: error: 메시지"로 만든다
    const diags = (result.diagnostics || []).filter((d) => /error/i.test(String(d.severity || d.type || '')));
    const lines = diags.map((d) => `${d.fileName && /Main/.test(d.fileName) ? 'Main.java' : d.fileName || 'Main.java'}:${d.lineNumber || 0}: error: ${d.message}`);
    const extra = (result.error || stderr || '').trim();
    if (!lines.length && /did not finish/.test(extra)) return { status: 'ok', compile: { ok: true, stderr: '' }, cases: cases.map(() => ({ stdout: '', stderr: '', exitCode: null, timedOut: true })) };
    return { status: 'ok', compile: { ok: false, stderr: lines.join('\n') || extra || '컴파일하지 못했어요.' }, cases: [] };
  }
  const split = (text) => {
    const parts = text.split(new RegExp(`\\x1eCASE:${token}:\\d+\\n`));
    parts.shift();
    return parts;
  };
  const outs = split(stdout);
  const errs = split(stderr);
  // WebAssembly 트랩(배열 범위 밖, null 참조 등)이나 System.exit로 프로그램이 도중에 끝난 경우
  const died = result.ok === false;
  const trapKind = (text) => (/null pointer/i.test(text) ? 'NullPointerException' : /out of bounds/i.test(text) ? 'ArrayIndexOutOfBoundsException' : /divide by zero/i.test(text) ? 'ArithmeticException' : 'RuntimeError');
  return {
    status: 'ok',
    compile: { ok: true, stderr: '' },
    cases: cases.map((_, i) => {
      const out = outs[i];
      if (out === undefined) {
        return { stdout: '', stderr: `\x1eERR:${token}:Error\t0\t앞 사례에서 프로그램이 멈춰 이 사례는 실행되지 않았어요.\n`, exitCode: 1, signal: null };
      }
      let err = errs[i] || '';
      if (died && i === outs.length - 1 && !err.includes('\x1eERR:')) {
        const msg = err.split('\n').map((l) => l.trim()).filter(Boolean).pop() || '프로그램이 비정상 종료했어요.';
        err += `\x1eERR:${token}:${trapKind(msg)}\t0\t${msg}\n`;
      }
      return { stdout: out, stderr: err, exitCode: err.includes('\x1eERR:') ? 1 : 0, signal: null };
    }),
  };
}

// ---- C++ ----
const cppHost = makeHost(
  async () => new Worker(new URL('./cpp-worker.js', import.meta.url), { type: 'module' }),
  async () => ({ type: 'init', bundleUrl: VENDOR.clangBundle, robotH: await (await fetch(VENDOR.robotH, { cache: 'no-store' })).text(), gzFiles: CPP_GZ_FILES }),
  (m) => (m.type === 'ready' ? true : m.type === 'init-error' ? false : null),
);

/** 미션 화면을 열면 미리 컴파일러를 준비해 둔다 (학생이 코드를 읽고 쓰는 동안 내려받기·준비) */
export function preloadBrowserCompiler(lang, onStatus) {
  const host = lang === 'java' ? javaHost : lang === 'cpp' ? cppHost : null;
  if (!host) return;
  const text = lang === 'java' ? 'Java 컴파일러를 미리 준비하는 중…' : 'C++ 컴파일러를 미리 준비하는 중… (처음 한 번 약 27MB)';
  if (lang === 'java' && !javaRuntimeText) fetch(VENDOR.javaRuntime, { cache: 'no-store' }).then((r) => r.text()).then((t) => { javaRuntimeText = t; }).catch(() => {});
  return host.ensure(onStatus, text).then(() => true, () => false);
}

const CPP_COMPILE_TIMEOUT_MS = 60_000;
const CPP_RUN_TIMEOUT_MS = 4_000;

export async function runCppInBrowser({ source, cases, token, maxCommands, maxOutput, signal, onStatus }) {
  try {
    await cppHost.ensure(onStatus, 'C++ 컴파일러(Clang)를 준비하는 중… (처음 한 번 약 27MB를 내려받고 10초쯤 준비해요)');
  } catch (e) {
    return { status: 'system', error: `브라우저 C++ 컴파일러를 준비하지 못했어요: ${e.message}` };
  }
  if (signal && signal.aborted) return { status: 'stopped' };
  onStatus && onStatus('C++ 컴파일 중… (Clang, 3~5초)');
  const w = cppHost.worker;
  const result = await new Promise((resolve) => {
    let settled = false;
    let timer = null;
    const done = (r, kill) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      signal && signal.removeEventListener('abort', onAbort);
      if (kill) cppHost.reset();
      resolve(r);
    };
    timer = setTimeout(() => done({ compileTimeout: true }, true), CPP_COMPILE_TIMEOUT_MS);
    const onAbort = () => done({ stopped: true }, true);
    if (signal) signal.addEventListener('abort', onAbort);
    w.onmessage = (e) => {
      const m = e.data;
      if (m.type === 'phase') {
        // 컴파일이 끝나면 실행 시간 제한을 따로 잰다
        onStatus && onStatus('실행 중…');
        clearTimeout(timer);
        timer = setTimeout(() => done({ runTimeout: true }, true), CPP_RUN_TIMEOUT_MS * Math.max(1, cases.length));
      } else if (m.type === 'result') done(m, false);
    };
    w.onerror = (e) => { e.preventDefault(); done({ crashed: String(e.message || '') }, true); };
    w.postMessage({ type: 'run', source, inputs: cases.map((c) => encodeInput(c)), token, maxCommands, maxOutput });
  });
  if (result.stopped) return { status: 'stopped' };
  if (result.crashed !== undefined) return { status: 'system', error: `브라우저 C++ 실행기가 멈췄어요: ${result.crashed}` };
  if (result.compileTimeout) return { status: 'system', error: 'C++ 컴파일이 너무 오래 걸려 멈췄어요. 다시 실행해 보세요.' };
  if (result.runTimeout) return { status: 'ok', compile: { ok: true, stderr: '' }, cases: cases.map(() => ({ stdout: '', stderr: '', exitCode: null, timedOut: true })) };
  return { status: 'ok', compile: result.compile, cases: result.cases };
}
