// 브라우저 Python 실행기 (Pyodide: WebAssembly로 컴파일된 CPython)
// 서버와 같은 robot_runtime.py를 그대로 실행하고, 같은 형식(표식이 들어간 stdout/stderr)으로 돌려준다.
// 이 워커는 앱 화면과 분리되어 있고, 멈춤·시간 초과 시 앱이 워커를 통째로 종료한다.
/* global loadPyodide */
let pyodide = null;
let out = '';
let err = '';
let limited = false;
let maxOutput = 64000;
const decoder = () => new TextDecoder('utf-8');
let outDec = decoder();
let errDec = decoder();

function sink(which) {
  return {
    write(buf) {
      const dec = which === 'out' ? outDec : errDec;
      const text = dec.decode(buf, { stream: true });
      if (which === 'err') { err += text; return buf.length; }
      if (limited) return buf.length;
      if (out.length + text.length > maxOutput) {
        out += text.slice(0, Math.max(0, maxOutput - out.length));
        limited = true;
        // 출력 상한: 결과를 바로 보내고, 앱이 이 워커를 종료한다.
        self.postMessage({ type: 'result', stdout: out, stderr: '', exitCode: null, outputLimited: true });
        return buf.length;
      }
      out += text;
      return buf.length;
    },
  };
}

self.onmessage = async (e) => {
  const msg = e.data;
  if (msg.type === 'init') {
    try {
      importScripts(`${msg.indexURL}pyodide.js`);
      pyodide = await loadPyodide({ indexURL: msg.indexURL, stdout: () => {}, stderr: () => {} });
      pyodide.FS.mkdirTree('/robot');
      pyodide.FS.writeFile('/robot/robot_runtime.py', msg.runtimeSource);
      pyodide.runPython('import sys\nsys.path.insert(0, "/robot")');
      const version = pyodide.runPython('import sys; sys.version.split()[0]');
      // 준비가 끝나면 학생 코드가 js 모듈로 네트워크·저장소에 닿지 못하게 막는다.
      for (const k of ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'importScripts', 'indexedDB', 'caches', 'BroadcastChannel', 'Worker', 'SharedWorker']) {
        try { Object.defineProperty(self, k, { value: undefined, configurable: false, writable: false }); } catch { /* 무시 */ }
      }
      self.postMessage({ type: 'ready', version });
    } catch (error) {
      self.postMessage({ type: 'init-error', error: String(error && error.message || error) });
    }
    return;
  }
  if (msg.type === 'run') {
    out = ''; err = ''; limited = false; maxOutput = msg.maxOutput;
    outDec = decoder(); errDec = decoder();
    pyodide.setStdout(sink('out'));
    pyodide.setStderr(sink('err'));
    pyodide.FS.writeFile('/robot/main.py', msg.code);
    pyodide.FS.writeFile('/robot/input.txt', msg.input);
    pyodide.globals.set('__robot_env', pyodide.toPy({ ROBOT_TOKEN: msg.token, ROBOT_INPUT: '/robot/input.txt', ROBOT_MAX_COMMANDS: String(msg.maxCommands) }));
    let exitCode = 0;
    try {
      exitCode = pyodide.runPython(`
import os, sys, importlib
os.environ.update(__robot_env)
sys.argv = ["robot_runtime.py", "/robot/main.py"]
import robot_runtime
importlib.reload(robot_runtime)
__code = 0
try:
    robot_runtime.main()
except SystemExit as __e:
    __code = __e.code if isinstance(__e.code, int) else (0 if __e.code is None else 1)
try:
    sys.stdout.flush()
except Exception:
    pass
__code
`);
    } catch (error) {
      exitCode = 1;
      if (!limited) err += `\x1eERR:${msg.token}:Error\t0\t${String(error && error.message || error).split('\n').pop()}\n`;
    }
    if (limited) return; // 이미 결과를 보냈다
    self.postMessage({ type: 'result', stdout: out, stderr: err, exitCode, outputLimited: limited });
  }
};
