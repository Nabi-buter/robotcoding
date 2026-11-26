// GitHub Pages 같은 정적 웹용 사이트를 _site 폴더에 만든다.
//  - public/ 전체
//  - vendor/pyodide/: 브라우저 Python(Pyodide) 코어 파일 (npm install로 받은 node_modules/pyodide)
//  - runtimes/python/robot_runtime.py: 서버와 같은 Python 게임 런타임
//  - config.js: 정적 호스팅 설정 (RUNNER_API_URL 환경 변수가 있으면 Java/C++ 실행 서버로 사용)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.resolve(root, process.argv[2] || '_site');
const pyodideDir = path.join(root, 'node_modules', 'pyodide');
const PYODIDE_FILES = ['pyodide.js', 'pyodide.asm.js', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json'];

fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(path.join(root, 'public'), out, { recursive: true });

const missing = PYODIDE_FILES.filter((f) => !fs.existsSync(path.join(pyodideDir, f)));
if (missing.length) {
  console.error(`Pyodide 파일이 없어요 (${missing.join(', ')}). 먼저 npm install 을 실행하세요.`);
  process.exit(1);
}
fs.mkdirSync(path.join(out, 'vendor', 'pyodide'), { recursive: true });
for (const f of PYODIDE_FILES) fs.copyFileSync(path.join(pyodideDir, f), path.join(out, 'vendor', 'pyodide', f));
fs.mkdirSync(path.join(out, 'runtimes', 'python'), { recursive: true });
fs.copyFileSync(path.join(root, 'server', 'runtimes', 'python', 'robot_runtime.py'), path.join(out, 'runtimes', 'python', 'robot_runtime.py'));

const apiBase = (process.env.RUNNER_API_URL || '').trim();
fs.writeFileSync(path.join(out, 'config.js'),
  `// 정적 웹 배포 설정 (scripts/build-static.mjs가 만든 파일)\nwindow.ROBOT_CONFIG = ${JSON.stringify({ hosting: 'static', apiBase })};\n`);
fs.writeFileSync(path.join(out, '.nojekyll'), '');

let bytes = 0;
const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else bytes += fs.statSync(p).size; } };
walk(out);
console.log(`정적 사이트 생성: ${path.relative(root, out)} (${(bytes / 1048576).toFixed(1)}MB)${apiBase ? ` · 실행 서버 ${apiBase}` : ' · 실행 서버 없음(Python·JavaScript는 브라우저에서 실행)'}`);
