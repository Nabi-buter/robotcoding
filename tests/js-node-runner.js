// 테스트용: 브라우저 Worker와 같은 JavaScript 런타임 소스를 Node vm에서 실행한다.
// importScripts는 vm으로 학생 코드를 같은 전역에서 실행하는 가짜 함수로 대신한다.
import vm from 'node:vm';
import { buildWorkerSource } from '../public/js/core/js-runtime.js';

export function runJsCase(code, payload, token, limits = { maxCommands: 500, maxOutput: 64000 }) {
  const studentUrl = 'blob:test/student';
  const src = buildWorkerSource(code, payload, token, limits, studentUrl);
  let message = null;
  const listeners = [];
  const self = {
    postMessage: (m) => { if (!message) message = m; },
    addEventListener: (t, f) => { if (t === 'error') listeners.push(f); },
  };
  const ctx = vm.createContext({ self });
  self.self = self;
  self.importScripts = () => vm.runInContext(code, ctx, { filename: studentUrl, timeout: 3000 });
  try {
    vm.runInContext(src, ctx, { filename: 'prelude.js', timeout: 3000 });
  } catch (error) {
    if (/Script execution timed out/.test(String(error && error.message))) return { stdout: '', stderr: '', exitCode: null, timedOut: true };
    return { stdout: '', stderr: `\x1eERR:${token}:${error.name}\t0\t${error.message}\n`, exitCode: 1 };
  }
  return message ? { timedOut: false, ...message } : { stdout: '', stderr: '', exitCode: 0 };
}
