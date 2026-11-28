// GitHub Pages 같은 정적 웹용 사이트를 _site 폴더에 만든다.
//  - public/ 전체
//  - vendor/pyodide/: 브라우저 Python(Pyodide) 코어 파일 (npm install로 받은 node_modules/pyodide)
//  - vendor/java/: 브라우저 Java 컴파일러 (javac + TeaVM → WebAssembly)
//  - vendor/clang/: 브라우저 C++ 컴파일러 (Clang/LLD → WebAssembly), 큰 파일은 .gz
//  - runtimes/: 서버와 같은 Python 런타임, C++ robot.h (브라우저 Java 런타임은 public/runtimes에 있음)
//  - config.js: 정적 호스팅 설정 (RUNNER_API_URL 환경 변수가 있으면 Java/C++ 실행 서버로 사용)
import fs from 'node:fs';
import zlib from 'node:zlib';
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
// 브라우저 Java: OpenJDK javac + TeaVM (WebAssembly)
const javaDist = path.join(root, 'node_modules', '@live-codes', 'java-wasm', 'dist');
const javaPkg = path.dirname(javaDist);
if (!fs.existsSync(path.join(javaDist, 'worker-java.js'))) { console.error('@live-codes/java-wasm 파일이 없어요. 먼저 npm install 을 실행하세요.'); process.exit(1); }
fs.mkdirSync(path.join(out, 'vendor', 'java'), { recursive: true });
fs.copyFileSync(path.join(javaDist, 'worker-java.js'), path.join(out, 'vendor', 'java', 'worker-java.js'));
fs.cpSync(path.join(javaDist, 'teavm'), path.join(out, 'vendor', 'java', 'teavm'), { recursive: true });
for (const f of ['LICENSE', 'THIRD-PARTY-NOTICES.md']) fs.copyFileSync(path.join(javaPkg, f), path.join(out, 'vendor', 'java', f));

// 브라우저 C++: Clang/LLD (WebAssembly). 큰 두 파일은 gzip으로 미리 압축해 두고 브라우저에서 푼다.
const clangGen = path.join(root, 'node_modules', '@yowasp', 'clang', 'gen');
if (!fs.existsSync(path.join(clangGen, 'bundle.js'))) { console.error('@yowasp/clang 파일이 없어요. 먼저 npm install 을 실행하세요.'); process.exit(1); }
fs.mkdirSync(path.join(out, 'vendor', 'clang'), { recursive: true });
for (const f of fs.readdirSync(clangGen)) {
  const src = path.join(clangGen, f);
  if (f === 'llvm.core.wasm' || f === 'llvm-resources.tar') {
    fs.writeFileSync(path.join(out, 'vendor', 'clang', `${f}.gz`), zlib.gzipSync(fs.readFileSync(src), { level: 9 }));
  } else {
    fs.copyFileSync(src, path.join(out, 'vendor', 'clang', f));
  }
}
fs.writeFileSync(path.join(out, 'vendor', 'NOTICE.md'), `# 함께 배포하는 컴파일러와 라이선스

| 폴더 | 구성 요소 | 라이선스 | 원본 |
|---|---|---|---|
| vendor/pyodide | Pyodide 0.26.4 (CPython 3.12) | MPL-2.0, Python(PSF) | https://github.com/pyodide/pyodide |
| vendor/java | @live-codes/java-wasm 0.1.0: OpenJDK javac + TeaVM (teavm-javac 포크) | Apache-2.0, GPL-2.0 with Classpath Exception | https://github.com/live-codes/java , https://github.com/Vsprocessing/teavm-javac , https://github.com/openjdk/jdk |
| vendor/clang | @yowasp/clang 22.0.0-git20695-13: LLVM/Clang/LLD, wasi-libc, libc++ | ISC(패키지), Apache-2.0 WITH LLVM-exception, MIT/BSD(wasi-libc) | https://github.com/YoWASP/clang , https://github.com/llvm/llvm-project |

vendor/java의 LICENSE와 THIRD-PARTY-NOTICES.md에 OpenJDK 소스 위치가 적혀 있습니다.
`);

fs.mkdirSync(path.join(out, 'runtimes', 'python'), { recursive: true });
fs.copyFileSync(path.join(root, 'server', 'runtimes', 'python', 'robot_runtime.py'), path.join(out, 'runtimes', 'python', 'robot_runtime.py'));
fs.mkdirSync(path.join(out, 'runtimes', 'cpp'), { recursive: true });
fs.copyFileSync(path.join(root, 'server', 'runtimes', 'cpp', 'robot.h'), path.join(out, 'runtimes', 'cpp', 'robot.h'));

const apiBase = (process.env.RUNNER_API_URL || '').trim();
fs.writeFileSync(path.join(out, 'config.js'),
  `// 정적 웹 배포 설정 (scripts/build-static.mjs가 만든 파일)\nwindow.ROBOT_CONFIG = ${JSON.stringify({ hosting: 'static', apiBase })};\n`);
fs.writeFileSync(path.join(out, '.nojekyll'), '');

let bytes = 0;
const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else bytes += fs.statSync(p).size; } };
walk(out);
console.log(`정적 사이트 생성: ${path.relative(root, out)} (${(bytes / 1048576).toFixed(1)}MB)${apiBase ? ` · 실행 서버 ${apiBase}` : ' · 실행 서버 없음(4개 언어 모두 브라우저에서 실행)'}`);
