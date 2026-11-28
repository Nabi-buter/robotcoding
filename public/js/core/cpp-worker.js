// 브라우저 C++ 실행기: Clang/LLD(WebAssembly, YoWASP)로 학생 코드를 컴파일하고,
// 만들어진 WebAssembly 프로그램을 최소 WASI 위에서 사례마다 같은 초기 상태로 실행한다.
// 이 워커는 앱 화면과 분리되어 있고, 멈춤·시간 초과 시 앱이 워커를 통째로 종료한다.
import { createWasi, ProcExit } from './wasi-lite.js';

let runClang = null;
let robotH = '';
let robotObj = null; // 로봇·미션 구현은 처음 한 번만 컴파일해 둔다 (학생 코드 컴파일 시간을 줄임)
const FLAGS = ['-std=c++17', '-O0', '-fno-exceptions', '-D_LIBCPP_HARDENING_MODE=_LIBCPP_HARDENING_MODE_FAST', '-fno-color-diagnostics', '-fno-caret-diagnostics'];
const dec = () => new TextDecoder('utf-8');

/** 미리 gzip으로 압축해 올린 컴파일러 파일을 받아 브라우저에서 푼다 (서버 압축 설정과 무관하게 내려받기 양을 줄임). */
function installGzipFetch(gzFiles) {
  const original = self.fetch.bind(self);
  self.fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    const name = url.split('?')[0].split('/').pop();
    if (gzFiles.includes(name)) {
      const res = await original(`${url}.gz`, init);
      if (!res.ok) return res;
      const type = name.endsWith('.wasm') ? 'application/wasm' : 'application/octet-stream';
      const buf = new Uint8Array(await res.arrayBuffer());
      // 호스팅이 이미 압축을 풀어 보냈다면(gzip 표식 1f 8b가 없으면) 그대로 쓴다
      const body = buf[0] === 0x1f && buf[1] === 0x8b ? new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip')) : buf;
      return new Response(body, { headers: { 'Content-Type': type } });
    }
    return original(input, init);
  };
}

self.onmessage = async (e) => {
  const msg = e.data;
  if (msg.type === 'init') {
    try {
      installGzipFetch(msg.gzFiles || []);
      ({ runClang } = await import(msg.bundleUrl));
      robotH = msg.robotH;
      let err = '';
      const out = await runClang(['clang++', ...FLAGS, '-DROBOT_IMPL_TU', '-c', 'robot_impl.cpp', '-o', 'robot.o'],
        { 'robot_impl.cpp': '#include "robot.h"\n', 'robot.h': robotH },
        { stderr: (b) => { if (b) err += new TextDecoder().decode(b); } });
      robotObj = out['robot.o'];
      if (!robotObj) throw new Error(`로봇 런타임을 컴파일하지 못했어요: ${err}`);
      self.postMessage({ type: 'ready' });
    } catch (error) {
      self.postMessage({ type: 'init-error', error: String(error && error.message || error) });
    }
    return;
  }
  if (msg.type !== 'run') return;

  // 1) 컴파일
  let stderr = '';
  let program = null;
  const decoder = dec();
  try {
    const out = await runClang(
      ['clang++', ...FLAGS, '-Werror=return-type', '-DROBOT_DECL_ONLY', '-I.', 'main.cpp', 'robot.o', '-o', 'prog'],
      { 'main.cpp': msg.source, 'robot.h': robotH, 'robot.o': robotObj },
      { stderr: (b) => { if (b) stderr += decoder.decode(b, { stream: true }); }, stdout: (b) => { if (b) stderr += decoder.decode(b, { stream: true }); } },
    );
    program = out.prog;
  } catch (error) {
    if (!stderr) stderr = String(error && error.message || error);
  }
  if (!program) {
    self.postMessage({ type: 'result', compile: { ok: false, stderr }, cases: [] });
    return;
  }
  self.postMessage({ type: 'phase', phase: 'run' });

  // 2) 사례마다 실행
  const module = await WebAssembly.compile(program);
  const cases = [];
  for (const input of msg.inputs) {
    let stdout = '';
    let errOut = '';
    let outputLimited = false;
    const outDec = dec();
    const errDec = dec();
    class OutputLimit extends Error {}
    const wasi = createWasi({
      env: { ROBOT_TOKEN: msg.token, ROBOT_MAX_COMMANDS: String(msg.maxCommands) },
      stdin: new TextEncoder().encode(input),
      onStdout: (chunk) => {
        stdout += outDec.decode(chunk, { stream: true });
        if (stdout.length > msg.maxOutput) { stdout = stdout.slice(0, msg.maxOutput); outputLimited = true; throw new OutputLimit(); }
      },
      onStderr: (chunk) => { errOut += errDec.decode(chunk, { stream: true }); },
    });
    let exitCode = 0;
    let signal = null;
    try {
      const instance = await WebAssembly.instantiate(module, wasi.importsFor(module));
      exitCode = wasi.start(instance);
    } catch (error) {
      if (error instanceof OutputLimit) exitCode = null;
      else if (error instanceof ProcExit) exitCode = error.code;
      else {
        // abort(), 범위 밖 인덱스 검사 실패 등은 WebAssembly 'unreachable' 트랩으로 끝난다
        exitCode = null;
        signal = 'SIGABRT';
        if (!errOut) errOut = String(error && error.message || error);
      }
    }
    cases.push({ stdout, stderr: errOut, exitCode, signal, outputLimited, timedOut: false, stopped: false });
  }
  self.postMessage({ type: 'result', compile: { ok: true, stderr }, cases });
};
