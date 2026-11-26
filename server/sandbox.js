// 제한된 일회성 실행 환경
// - 실행마다 새 임시 폴더를 만들고 끝나면 지운다.
// - 서버가 root면 실행 전용 사용자 번호로 권한을 낮추고, 가능하면 네트워크를 끊는다(unshare -n).
// - CPU 시간·가상 메모리·파일 크기·프로세스 수를 ulimit으로, 벽시계 시간과 출력량은 서버에서 제한한다.
// - 멈춤(요청 취소) 시 프로세스 그룹 전체를 종료한다.
import { spawn, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LIMITS } from './config.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const RUNTIMES = path.join(here, 'runtimes');
const CACHE = path.join(here, '.cache');

const isRoot = typeof process.getuid === 'function' && process.getuid() === 0;

function which(cmd) {
  const r = spawnSync('sh', ['-c', `command -v ${cmd}`], { encoding: 'utf8' });
  return r.status === 0 ? r.stdout.trim() : null;
}

function versionOf(cmd, args, pick = (s) => s.split('\n')[0]) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', env: { PATH: process.env.PATH } });
  if (r.error) return null;
  return pick(`${r.stdout || ''}${r.stderr || ''}`.trim());
}

// ---- 실행기 준비 상태 점검 ----
export const status = {
  sandbox: { privilegeDrop: false, network: false, notes: [] },
  python: { ready: false, version: null, detail: '' },
  java: { ready: false, version: null, detail: '' },
  cpp: { ready: false, version: null, detail: '' },
};

const tools = {};

export function prepare() {
  tools.prlimit = which('prlimit');
  tools.setpriv = isRoot ? which('setpriv') : null;
  tools.unshare = isRoot ? which('unshare') : null;
  status.sandbox.privilegeDrop = Boolean(tools.setpriv);
  if (tools.unshare) {
    const r = spawnSync(tools.unshare, ['-n', 'true']);
    status.sandbox.network = r.status === 0;
  }
  if (!isRoot) status.sandbox.notes.push('서버가 일반 사용자로 실행 중이라 실행 전용 사용자 전환과 네트워크 차단을 하지 않아요. 전용 사용자나 컨테이너에서 실행하기를 권장해요.');
  else if (!status.sandbox.network) status.sandbox.notes.push('네트워크 차단(unshare -n)을 사용할 수 없어요.');

  // Python
  tools.python = which('python3');
  if (tools.python) {
    status.python = { ready: true, version: versionOf(tools.python, ['--version']), detail: '서버 python3 실행기' };
  } else {
    status.python.detail = '서버에 python3가 없어요. python3(3.8 이상)를 설치하세요.';
  }

  // C++
  tools.gpp = which('g++');
  if (tools.gpp) {
    status.cpp = { ready: true, version: versionOf(tools.gpp, ['--version']), detail: '서버 g++ (C++17) 실행기' };
  } else {
    status.cpp.detail = '서버에 g++가 없어요. g++(C++17 지원)를 설치하세요. 예: apt install g++';
  }

  // Java: 런타임 라이브러리를 한 번 컴파일해 둔다.
  tools.javac = which('javac');
  tools.java = which('java');
  if (tools.javac && tools.java) {
    const libDir = path.join(CACHE, 'java-lib');
    fs.mkdirSync(libDir, { recursive: true });
    const r = spawnSync(tools.javac, ['-encoding', 'UTF-8', '-d', libDir,
      path.join(RUNTIMES, 'java', 'Robot.java'), path.join(RUNTIMES, 'java', 'Mission.java')],
    { encoding: 'utf8', env: { PATH: process.env.PATH } });
    if (r.status === 0) {
      fs.chmodSync(CACHE, 0o755);
      fs.chmodSync(libDir, 0o755);
      for (const f of fs.readdirSync(libDir)) fs.chmodSync(path.join(libDir, f), 0o644);
      tools.javaLib = libDir;
      status.java = { ready: true, version: versionOf(tools.java, ['-version']), detail: '서버 JDK 실행기' };
    } else {
      status.java.detail = `Java 런타임 라이브러리 컴파일 실패: ${r.stderr}`;
    }
  } else {
    status.java.detail = '서버에 JDK(javac, java 17 이상)가 없어요. 예: apt install openjdk-21-jdk-headless';
  }
  return status;
}

// ---- 동시 실행 대기열 ----
let active = 0;
const queue = [];
let uidCursor = 0;

function acquire() {
  if (active < LIMITS.maxConcurrentJobs) { active++; return Promise.resolve(); }
  if (queue.length >= LIMITS.maxQueuedJobs) return Promise.reject(Object.assign(new Error('실행 대기열이 가득 찼어요.'), { system: true }));
  return new Promise((resolve) => queue.push(resolve));
}
function release() {
  const next = queue.shift();
  if (next) next(); else active--;
}

// ---- 미션 입력 파일 ----
function encodeInput(c) {
  const out = [];
  const w = c.world;
  if (w) {
    out.push(`WORLD ${w.grid[0].length} ${w.grid.length} ${w.robot.x} ${w.robot.y} ${w.robot.dir}`);
    for (const row of w.grid) out.push(row);
  }
  const clean = (s) => String(s).replace(/[\r\n]/g, ' ');
  for (const [name, value] of Object.entries(c.inputs || {})) {
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) continue;
    if (typeof value === 'number') out.push(`N ${name} ${Math.trunc(value)}`);
    else if (typeof value === 'string') out.push(`S ${name} ${clean(value)}`);
    else if (Array.isArray(value) && value.every((v) => typeof v === 'number')) {
      out.push(`NL ${name} ${value.length}`, ...value.map((v) => String(Math.trunc(v))));
    } else if (Array.isArray(value)) {
      out.push(`SL ${name} ${value.length}`, ...value.map(clean));
    } else if (value && typeof value === 'object') {
      const entries = Object.entries(value);
      out.push(`T ${name} ${entries.length}`);
      for (const [k, v] of entries) out.push(clean(k), String(Math.trunc(Number(v))));
    }
  }
  out.push('END');
  return out.join('\n') + '\n';
}

// ---- 프로세스 실행 ----
function runProcess({ cmd, args, cwd, uid, env, wallMs, cpuSec, memKb, signal, stdinFile }) {
  return new Promise((resolve) => {
    let argv;
    if (tools.prlimit) {
      const lim = [`--cpu=${cpuSec}`, `--fsize=${LIMITS.fileSizeKb * 1024}`];
      if (memKb) lim.push(`--as=${memKb * 1024}`);
      if (uid) lim.push(`--nproc=${LIMITS.maxProcs}`);
      argv = [tools.prlimit, ...lim, '--', cmd, ...args];
    } else {
      const lim = [`ulimit -t ${cpuSec}`, `ulimit -f ${LIMITS.fileSizeKb}`];
      if (memKb) lim.push(`ulimit -v ${memKb}`);
      argv = ['sh', '-c', `${lim.join(' && ')} && exec "$@"`, 'sandbox', cmd, ...args];
    }
    if (uid && tools.setpriv) {
      argv = [tools.setpriv, `--reuid=${uid}`, `--regid=${uid}`, '--clear-groups', '--', ...argv];
      if (status.sandbox.network) argv = [tools.unshare, '-n', '--', ...argv];
    }
    const started = Date.now();
    const child = spawn(argv[0], argv.slice(1), {
      cwd, env, detached: true,
      stdio: [stdinFile ? fs.openSync(stdinFile, 'r') : 'ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    let bytes = 0;
    let timedOut = false;
    let outputLimited = false;
    let stopped = false;
    let done = false;
    const kill = () => { try { process.kill(-child.pid, 'SIGKILL'); } catch { /* 이미 종료 */ } };
    const timer = setTimeout(() => { timedOut = true; kill(); }, wallMs);
    const onAbort = () => { stopped = true; kill(); };
    if (signal) {
      if (signal.aborted) onAbort(); else signal.addEventListener('abort', onAbort, { once: true });
    }
    const take = (which) => (chunk) => {
      if (outputLimited) return;
      bytes += chunk.length;
      let s = chunk.toString('utf8');
      if (bytes > LIMITS.maxOutputBytes) { outputLimited = true; s = s.slice(0, Math.max(0, s.length - (bytes - LIMITS.maxOutputBytes))); kill(); }
      if (which === 'out') stdout += s; else stderr += s;
    };
    child.stdout.on('data', take('out'));
    child.stderr.on('data', take('err'));
    const finish = (code, sig) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      if (signal) signal.removeEventListener('abort', onAbort);
      kill();
      resolve({ stdout, stderr, exitCode: code, signal: sig, timedOut, outputLimited, stopped, ms: Date.now() - started });
    };
    child.on('error', (e) => { stderr += String(e.message); finish(-1, null); });
    child.on('close', finish);
  });
}

function baseEnv(extra = {}) {
  return { PATH: '/usr/local/bin:/usr/bin:/bin', LANG: 'C.UTF-8', LC_ALL: 'C.UTF-8', HOME: '/tmp', ...extra };
}

// ---- 언어별 실행 ----
const LANG = {
  python: {
    file: 'main.py',
    compile: null,
    run: (dir) => ({ cmd: tools.python, args: ['-I', '-S', '-B', path.join(RUNTIMES, 'python', 'robot_runtime.py'), path.join(dir, 'main.py')], env: { PYTHONIOENCODING: 'utf-8', PYTHONUTF8: '1' } }),
  },
  cpp: {
    file: 'main.cpp',
    compile: (dir) => ({ cmd: tools.gpp, args: ['-std=c++17', '-O0', '-pipe', '-D_GLIBCXX_ASSERTIONS', '-Werror=return-type', '-fdiagnostics-color=never', '-fno-diagnostics-show-caret', '-I', path.join(RUNTIMES, 'cpp'), '-o', path.join(dir, 'prog'), path.join(dir, 'main.cpp')], env: {} }),
    run: (dir) => ({ cmd: path.join(dir, 'prog'), args: [], env: {} }),
  },
  java: {
    file: 'Main.java',
    compile: (dir) => ({ cmd: tools.javac, args: ['-J-Xmx256m', '-J-XX:+UseSerialGC', '-J-XX:TieredStopAtLevel=1', '-encoding', 'UTF-8', '-nowarn', '-Xlint:none', '-cp', tools.javaLib, '-d', dir, path.join(dir, 'Main.java')], env: {} }),
    run: (dir) => ({ cmd: tools.java, args: ['-Xmx128m', '-Xss8m', '-XX:+UseSerialGC', '-XX:TieredStopAtLevel=1', '-XX:ReservedCodeCacheSize=32m', '-XX:CompressedClassSpaceSize=64m', '-XX:MaxMetaspaceSize=96m', '-Xshare:auto', '-Dstdout.encoding=UTF-8', '-Dstderr.encoding=UTF-8', '-Dfile.encoding=UTF-8', '-cp', `${tools.javaLib}:${dir}`, 'Main'], env: {} }),
  },
};

/**
 * 학생 코드를 한 번 컴파일하고 사례마다 같은 초기 상태에서 실행한다.
 * @returns {{token, compile, cases}}
 */
export async function runJob({ language, source, cases }, signal) {
  const spec = LANG[language];
  if (!spec) throw Object.assign(new Error('지원하지 않는 언어예요.'), { system: true });
  if (!status[language].ready) throw Object.assign(new Error(status[language].detail), { system: true, notReady: true });

  await acquire();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'robot-run-'));
  const uid = isRoot && tools.setpriv ? LIMITS.sandboxUidBase + (uidCursor++ % LIMITS.sandboxUidCount) : 0;
  const token = randomBytes(8).toString('hex');
  try {
    fs.writeFileSync(path.join(dir, spec.file), source, 'utf8');
    if (uid) fs.chownSync(dir, uid, uid);
    fs.chmodSync(dir, 0o700);

    let compile = { ok: true, stderr: '' };
    if (spec.compile) {
      const c = spec.compile(dir);
      const r = await runProcess({ ...c, cwd: dir, uid, env: baseEnv(c.env), wallMs: LIMITS.compileWallMs, cpuSec: LIMITS.compileCpuSec, memKb: LIMITS.compileMemKb[language], signal });
      if (r.stopped) return { token, stopped: true, compile: { ok: false, stderr: '' }, cases: [] };
      compile = { ok: r.exitCode === 0, stderr: r.stderr + r.stdout, timedOut: r.timedOut, ms: r.ms };
      if (!compile.ok) return { token, compile, cases: [] };
    }

    const results = [];
    for (let i = 0; i < cases.length; i++) {
      const inputPath = path.join(dir, `input${i}.txt`);
      fs.writeFileSync(inputPath, encodeInput(cases[i]), 'utf8');
      if (uid) fs.chownSync(inputPath, uid, uid);
      const r0 = spec.run(dir);
      const r = await runProcess({
        ...r0, cwd: dir, uid,
        env: baseEnv({ ...r0.env, ROBOT_INPUT: inputPath, ROBOT_TOKEN: token, ROBOT_MAX_COMMANDS: String(LIMITS.maxRobotCommands) }),
        wallMs: LIMITS.runWallMs, cpuSec: LIMITS.runCpuSec, memKb: LIMITS.runMemKb[language], signal,
      });
      results.push(r);
      if (r.stopped) return { token, stopped: true, compile, cases: results };
    }
    return { token, compile, cases: results };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
    release();
  }
}
