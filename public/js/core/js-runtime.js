// 브라우저 JavaScript 실행기: 학생 코드를 Web Worker 안에서 실행한다.
// Worker는 앱 화면(DOM)과 저장소에 접근할 수 없고, 네트워크 기능은 실행 전에 막는다.
// 결과는 서버 실행기와 같은 형식(표식이 들어간 stdout/stderr)으로 돌려준다.

function prelude(payload, token, limits) {
  const src = `(() => {
const P = ${JSON.stringify(payload)}, TOKEN = ${JSON.stringify(token)}, MAX = ${limits.maxCommands}, MAXOUT = ${limits.maxOutput};
let out = '', err = '', count = 0, finished = false;
const post = self.postMessage.bind(self);
const finish = (exitCode) => { if (finished) return; finished = true; post({ stdout: out, stderr: err, exitCode }); };
class OutputLimit extends Error {}
class CommandLimit extends Error {}
const write = (s) => { if (out.length + s.length > MAXOUT) { out += s.slice(0, Math.max(0, MAXOUT - out.length)); post({ stdout: out, stderr: err, exitCode: null, outputLimited: true }); finished = true; throw new OutputLimit('출력이 너무 많아요.'); } out += s; };
const emit = (cmd) => write('\\x1eRBT:' + TOKEN + ':' + cmd + '\\n');
const report = (kind, line, msg) => { err += '\\x1eERR:' + TOKEN + ':' + kind + '\\t' + (line || 0) + '\\t' + String(msg).replace(/[\\n\\t]/g, ' ') + '\\n'; };
const fmt = (v, nested) => { if (typeof v === 'string') return nested ? JSON.stringify(v) : v; if (Array.isArray(v)) return '[' + v.map((x) => fmt(x, true)).join(', ') + ']'; if (v instanceof Map) return 'Map(' + v.size + ') {' + [...v].map(([k, x]) => fmt(k, true) + ' => ' + fmt(x, true)).join(', ') + '}'; if (v && typeof v === 'object') { try { return JSON.stringify(v); } catch (e) { return String(v); } } return String(v); };
const log = (...a) => write(a.map((x) => fmt(x, false)).join(' ') + '\\n');
const W = P.world ? { grid: P.world.grid, x: P.world.robot.x, y: P.world.robot.y, dir: P.world.robot.dir } : { grid: ['.'], x: 0, y: 0, dir: 'E' };
const D = 'ESWN', DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
const free = (x, y) => y >= 0 && y < W.grid.length && x >= 0 && x < W.grid[0].length && W.grid[y][x] !== '#';
const front = () => { const d = D.indexOf(W.dir); return [W.x + DX[d], W.y + DY[d]]; };
const tick = () => { count++; if (count > MAX) { emit('limit'); throw new CommandLimit('로봇 명령이 ' + MAX + '번을 넘었어요.'); } };
const robot = Object.freeze({
  move() { tick(); const [nx, ny] = front(); if (free(nx, ny)) { W.x = nx; W.y = ny; emit('move'); } else emit('bump'); },
  turnLeft() { tick(); W.dir = D[(D.indexOf(W.dir) + 3) % 4]; emit('left'); },
  turnRight() { tick(); W.dir = D[(D.indexOf(W.dir) + 1) % 4]; emit('right'); },
  onCharger() { return W.grid[W.y][W.x] === 'C'; },
  frontIsClear() { const [nx, ny] = front(); return free(nx, ny); },
});
const inputs = P.inputs || {};
const get = (name, kind) => { if (!(name in inputs)) throw new Error('미션 데이터에 "' + name + '" 값이 없어요. 사용할 수 있는 이름: ' + Object.keys(inputs).join(', ')); const v = inputs[name]; const k = typeof v === 'number' ? 'number' : typeof v === 'string' ? 'text' : Array.isArray(v) ? (v.length && v.every((x) => Array.isArray(x)) ? 'grid' : v.every((x) => typeof x === 'number') ? 'numbers' : 'texts') : 'table'; if (k !== kind && !(Array.isArray(v) && v.length === 0 && (kind === 'numbers' || kind === 'texts'))) throw new Error('"' + name + '"는 ' + k + ' 값이에요.'); return v; };
const mission = Object.freeze({
  number: (n) => get(n, 'number'), text: (n) => get(n, 'text'),
  numbers: (n) => [...get(n, 'numbers')], texts: (n) => [...get(n, 'texts')],
  table: (n) => new Map(Object.entries(get(n, 'table'))),
  grid: (n) => get(n, 'grid').map((r) => [...r]),
});
const sink = () => {};
const cons = Object.freeze({ log, info: log, warn: log, error: log, debug: sink, table: log });
const STUDENT = P.studentUrl || '';
const lineFromStack = (er) => { const st = String(er && er.stack || ''); const i = STUDENT ? st.indexOf(STUDENT + ':') : -1; if (i < 0) return 0; const m = st.slice(i + STUDENT.length + 1).match(/^(\\d+)/); return m ? Number(m[1]) : 0; };
const locateSyntax = (code) => { const lines = String(code).split('\\n'); try { new Function(code); return 0; } catch (e0) { void e0; } for (let k = 1; k <= lines.length; k++) { try { new Function(lines.slice(0, k).join('\\n') + '\\n\`'); } catch (e) { if (!/end of input|Unterminated template/i.test(e.message)) return k; } } let last = lines.length; while (last > 1 && !lines[last - 1].trim()) last--; return last; };
const fail = (er, lineHint) => {
  if (finished) return;
  if (er instanceof OutputLimit) return;
  if (er instanceof CommandLimit) { report('CommandLimit', 0, er.message); finish(3); return; }
  const kind = er && er.name ? er.name : 'Error';
  let msg = er && er.message !== undefined ? String(er.message) : String(er);
  msg = msg.replace(/^Failed to execute 'importScripts' on 'WorkerGlobalScope':\\s*/, '');
  let line = lineHint || lineFromStack(er);
  if (kind === 'SyntaxError') { const l = locateSyntax(P.code); if (l) line = l; }
  report(kind, line, msg);
  finish(1);
};
self.addEventListener('error', (e) => { e.preventDefault(); fail(e.error || { name: 'Error', message: e.message }, e.filename === STUDENT ? e.lineno : 0); });
self.__robotFail = fail;
const imp = self.importScripts.bind(self);
self.__robotLoad = () => imp(STUDENT);
self.__robotDone = () => finish(0);
self.__robotApi = { robot, mission, console: cons };
for (const k of ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'importScripts', 'indexedDB', 'caches', 'BroadcastChannel', 'Worker', 'SharedWorker', 'navigator']) { try { Object.defineProperty(self, k, { value: undefined, configurable: false, writable: false }); } catch (e) {} }
})(); const { robot, mission, console } = self.__robotApi; delete self.__robotApi;`;
  return src.replace(/\n/g, ' ');
}

/**
 * 워커 스크립트(프렐류드)를 만든다. 학생 코드는 별도 Blob URL(studentUrl)로 importScripts 한다.
 * 프렐류드는 항상 문법상 올바르므로, 학생 코드의 문법 오류도 줄 번호와 함께 보고할 수 있다.
 */
export function buildWorkerSource(code, payload, token, limits, studentUrl) {
  const p = { ...payload, code, studentUrl };
  return `${prelude(p, token, limits)}\ntry { self.__robotLoad(); self.__robotDone(); } catch (e) { self.__robotFail(e); }\n`;
}
