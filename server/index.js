// 로봇 탐험대 서버: 정적 파일 제공 + 서버 실행기 API
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SERVER, LIMITS } from './config.js';
import { prepare, runJob, status } from './sandbox.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.resolve(here, '..', 'public');
// 정적 웹 배포와 같은 경로로 제공하는 추가 파일
const EXTRA = [
  { prefix: '/vendor/pyodide/', dir: path.resolve(here, '..', 'node_modules', 'pyodide') },
  { prefix: '/runtimes/python/', dir: path.resolve(here, 'runtimes', 'python') },
];
// 다른 주소(예: GitHub Pages)의 앱이 이 실행 서버를 쓰도록 허용할 출처. 예) ALLOWED_ORIGINS=https://nabi-buter.github.io
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || '').split(',').map((x) => x.trim()).filter(Boolean);

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.mjs': 'text/javascript; charset=utf-8',
  '.wasm': 'application/wasm',
  '.zip': 'application/zip',
  '.py': 'text/plain; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
};

function sendJson(res, code, body) {
  const data = JSON.stringify(body);
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(data);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > SERVER.maxBodyBytes) { reject(Object.assign(new Error('요청이 너무 커요.'), { code: 413 })); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function validWorld(w) {
  if (w == null) return true;
  if (!Array.isArray(w.grid) || w.grid.length < 1 || w.grid.length > 20) return false;
  const width = w.grid[0].length;
  if (width < 1 || width > 30) return false;
  if (!w.grid.every((r) => typeof r === 'string' && r.length === width && /^[.#CF]+$/.test(r))) return false;
  const { x, y, dir } = w.robot || {};
  return Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < width && y < w.grid.length && 'ESWN'.includes(dir) && dir.length === 1;
}

async function handleRun(req, res) {
  let body;
  try {
    body = JSON.parse(await readBody(req));
  } catch (e) {
    return sendJson(res, e.code || 400, { error: e.message || '잘못된 요청이에요.', system: true });
  }
  // 실행에는 소스와 미션 입력만 사용한다.
  const { language, source, cases } = body || {};
  if (typeof source !== 'string' || source.length > LIMITS.maxSourceChars) return sendJson(res, 400, { error: '코드가 너무 길어요.', system: true });
  if (!Array.isArray(cases) || cases.length < 1 || cases.length > LIMITS.maxCases) return sendJson(res, 400, { error: '실행 사례가 올바르지 않아요.', system: true });
  if (!cases.every((c) => c && typeof c === 'object' && validWorld(c.world))) return sendJson(res, 400, { error: '지도 정보가 올바르지 않아요.', system: true });
  const clean = cases.map((c) => ({ world: c.world || null, inputs: c.inputs || {} }));

  const controller = new AbortController();
  res.on('close', () => { if (!res.writableFinished) controller.abort(); });
  try {
    const result = await runJob({ language, source, cases: clean }, controller.signal);
    if (!res.destroyed) sendJson(res, 200, result);
  } catch (e) {
    if (!res.destroyed) sendJson(res, e.notReady ? 503 : 500, { error: e.message, system: true });
  }
}

function serveStatic(req, res) {
  let urlPath = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (urlPath === '/') urlPath = '/index.html';
  let root = PUBLIC;
  for (const e of EXTRA) {
    if (urlPath.startsWith(e.prefix)) { root = e.dir; urlPath = '/' + urlPath.slice(e.prefix.length); break; }
  }
  const file = path.resolve(root, '.' + urlPath);
  if (!file.startsWith(root + path.sep)) { res.writeHead(403); res.end(); return; }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('찾을 수 없어요'); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    fs.createReadStream(file).pipe(res);
  });
}

prepare();

function applyCors(req, res) {
  const origin = req.headers.origin;
  if (!origin || !(ALLOWED_ORIGINS.includes('*') || ALLOWED_ORIGINS.includes(origin))) return false;
  res.setHeader('Access-Control-Allow-Origin', ALLOWED_ORIGINS.includes('*') ? '*' : origin);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Max-Age', '600');
  return true;
}

const server = http.createServer((req, res) => {
  if (req.url.startsWith('/api/')) {
    const ok = applyCors(req, res);
    if (req.method === 'OPTIONS') { res.writeHead(ok ? 204 : 403); res.end(); return; }
  }
  if (req.url === '/api/health' && req.method === 'GET') {
    return sendJson(res, 200, { ok: true, runners: { python: status.python, java: status.java, cpp: status.cpp }, sandbox: status.sandbox, limits: { runWallMs: LIMITS.runWallMs, maxOutputBytes: LIMITS.maxOutputBytes, maxRobotCommands: LIMITS.maxRobotCommands } });
  }
  if (req.url === '/api/run' && req.method === 'POST') return handleRun(req, res);
  if (req.method === 'GET' || req.method === 'HEAD') return serveStatic(req, res);
  res.writeHead(405); res.end();
});

server.listen(SERVER.port, SERVER.host, () => {
  console.log(`로봇 탐험대 서버: http://localhost:${SERVER.port}`);
  for (const lang of ['python', 'java', 'cpp']) {
    const s = status[lang];
    console.log(`  ${lang.padEnd(6)} ${s.ready ? '준비됨' : '준비 안 됨'} · ${s.version || ''} ${s.ready ? '' : s.detail}`);
  }
  console.log(`  격리: 권한 낮추기 ${status.sandbox.privilegeDrop ? '사용' : '미사용'}, 네트워크 차단 ${status.sandbox.network ? '사용' : '미사용'}`);
  for (const n of status.sandbox.notes) console.log(`  참고: ${n}`);
  if (ALLOWED_ORIGINS.length) console.log(`  다른 출처 허용(CORS): ${ALLOWED_ORIGINS.join(', ')}`);
  if (!fs.existsSync(EXTRA[0].dir)) console.log('  참고: 브라우저 Python(Pyodide) 파일이 없어요. 서버 Python만 써요. (npm install 로 받을 수 있어요)');
});
