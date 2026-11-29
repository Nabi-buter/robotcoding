// 브라우저 종단 테스트: 명세의 완료 확인 항목을 실제 화면에서 검증한다.
// 사용법: 서버를 켠 뒤(npm start) `npm run test:e2e` (BASE_URL로 주소 변경 가능)
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch {
  ({ chromium } = require(require('node:child_process').execSync('npm root -g').toString().trim() + '/playwright'));
}

const PORT = process.env.PORT || '8123';
const BASE = process.env.BASE_URL || `http://localhost:${PORT}`;
let server = null;
if (!process.env.BASE_URL) {
  server = spawn(process.execPath, ['server/index.js'], { env: { ...process.env, PORT }, stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 1500));
}

const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok, detail }); console.log(`${ok ? '✓' : '✗'} ${name}${detail ? ` — ${detail}` : ''}`); };

const browser = await chromium.launch();
async function freshPage() {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  return page;
}
const setEditor = (page, code) => page.fill('textarea', code);
async function runAndWait(page, timeout = 20000) {
  await page.click('#run-btn');
  await page.waitForSelector('#result:not([hidden])', { timeout });
  const text = await page.textContent('#result');
  // 통과한 결과 카드는 class "ok" — 문구가 바뀌어도 판정이 흔들리지 않게 표식을 붙인다
  const passed = await page.$eval('#result', (el) => el.classList.contains('ok'));
  return passed ? `[PASS] ${text}` : text;
}
const store = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('robot-explorers:v1')));

const LANG_NAMES = { python: 'Python', javascript: 'JavaScript', java: 'Java', cpp: 'C++' };
const CALL = {
  python: 'print("호출명: 은하수")',
  javascript: 'console.log("호출명: 은하수");',
  java: 'System.out.println("호출명: 은하수");',
  cpp: 'std::cout << "호출명: 은하수" << \'\\n\';',
};

try {
  // 1. 처음 방문 → 네 언어 각각에서 호출명이 실제 실행 결과로 말풍선에 나타난다
  {
    const page = await freshPage();
    await page.goto(BASE);
    for (const lang of Object.keys(CALL)) {
      await page.goto(`${BASE}/#/`);
      await page.click(`text=${LANG_NAMES[lang]}로 시작`);
      await page.click('text=코딩이 처음이에요');
      await page.waitForSelector('textarea');
      const starter = await page.inputValue('textarea');
      await setEditor(page, CALL[lang]);
      const text = await runAndWait(page, 30000);
      const bubble = await page.textContent('.bubble');
      check(`[${lang}] 첫 통신: 호출명이 말풍선에 나타남`, text.includes('[PASS]') && bubble.includes('호출명: 은하수'), `시작 코드 ${JSON.stringify(starter.trim())} · 말풍선 "${bubble}"`);
    }
    check('첫 방문 흐름에서 화면 오류 없음', page.errors.length === 0, page.errors.join(' | '));
    await page.context().close();
  }

  // 2. 입문자와 블록 경험자의 다른 도움 + 같은 개념에서 양방향 변화
  {
    const page = await freshPage();
    await page.goto(`${BASE}/#/start/javascript`);
    await page.click('text=블록 코딩을 해봤어요');
    for (const say of ['안녕', '출발', '도착']) {
      await page.click(`.block[data-say="${say}"]`);
      await page.click(`.codeline[data-say="${say}"]`);
    }
    await page.click('text=첫 미션 시작');
    await page.waitForSelector('textarea');
    const blockStarter = await page.inputValue('textarea');
    const blockLevel = await page.textContent('.mission-meta');
    await page.goto(`${BASE}/#/start/python`);
    await page.click('text=코딩이 처음이에요');
    await page.waitForSelector('textarea');
    const beginnerStarter = await page.inputValue('textarea');
    const beginnerLevel = await page.textContent('.mission-meta');
    check('입문자: 예제 한 부분 바꾸기로 시작', beginnerLevel.includes('한 부분 바꾸기') && beginnerStarter.includes('print("호출명: 탐험가")'), beginnerStarter.trim());
    check('블록 경험자: 출력문 연결 후 한 줄 쓰기로 시작', blockLevel.includes('한 줄 쓰기') && blockStarter.includes('TODO'), blockStarter.trim());

    // Python 입문자: 출력 개념의 서로 다른 과제 2개를 힌트 없이 통과 → 한 단계 더 직접 작성
    await setEditor(page, 'print("호출명: 별")');
    await runAndWait(page);
    await page.goto(`${BASE}/#/mission/python/u1m2/main`);
    await page.waitForSelector('textarea');
    await setEditor(page, 'print("SOS")');
    const r2 = await runAndWait(page);
    await page.goto(`${BASE}/#/mission/python/u1m3/main`);
    await page.waitForSelector('textarea');
    const lvUp = await page.textContent('.mission-meta');
    const upStarter = await page.inputValue('textarea');
    check('성공 2회 연속(힌트 없음) → 다음 과제 작성 범위 확대', r2.includes('직접 쓰는 부분이 늘어나요') && lvUp.includes('한 줄 쓰기') && upStarter.includes('TODO'), lvUp.replace(/\s+/g, ' '));

    // 같은 과제에서 코드를 수정한 뒤 두 번 연속 미도달 → 쉬운 발판 제안 → 수락 시 코드 보존, 원래 과제로 복귀
    await setEditor(page, 'print("출발")\nrobot.move()\n');
    await runAndWait(page);
    await setEditor(page, 'print("출발")\nrobot.move()\nrobot.move()\n');
    const failText = await runAndWait(page);
    const offered = failText.includes('쉬운 발판');
    await page.click('text=발판으로 연습하기');
    await page.waitForSelector('.chip.accent');
    const scMeta = await page.textContent('.mission-meta');
    const scStarter = await page.inputValue('textarea');
    check('두 번 연속 미도달 → 한 단계 쉬운 발판 제안·수락', offered && scMeta.includes('발판 연습') && scMeta.includes('한 부분 바꾸기'), scStarter.trim().split('\n').join(' / '));
    // 발판 연습: 일부가 채워진 예제를 고쳐 통과
    await setEditor(page, 'print("출발")\nrobot.move()\nrobot.move()\nprint("도착")\n');
    await runAndWait(page);
    await page.click('button:has-text("원래 과제로")');
    await page.waitForFunction(() => location.hash.endsWith('/u1m3/main') && !document.querySelector('.mission-meta')?.textContent.includes('발판'));
    await page.waitForSelector('textarea');
    const back = await page.inputValue('textarea');
    check('발판 연습 후 원래 과제로 돌아오고 작성한 코드는 남아 있음', back.includes('robot.move()\nrobot.move()') && !back.includes('도착'), back.trim().split('\n').join(' / '));
    const st = await store(page);
    check('어려움 → 출력 개념 작성 도움 한 단계 낮아짐(양방향 변화)', st.langs.python.help.output === 0, `조정값 ${st.langs.python.help.output}`);
    check('개념별 도움 단계 화면 오류 없음', page.errors.length === 0, page.errors.join(' | '));
    await page.context().close();
  }

  // 3. 모든 언어에서 모든 단원의 미션을 열 수 있다 (목록·함수 단원의 작성/AI 고치기 포함)
  {
    const page = await freshPage();
    await page.goto(BASE);
    await page.evaluate(() => {
      const s = { v: 1, langs: {}, trophies: {}, settings: { teacher: true }, profile: {} };
      for (const l of ['python', 'javascript', 'java', 'cpp']) s.langs[l] = { experience: 'beginner', onboarding: { stage: 'mission', result: 'clean' } };
      localStorage.setItem('robot-explorers:v1', JSON.stringify(s));
    });
    await page.reload();
    const { MISSIONS, isForLang } = await import('../public/js/content/index.js');
    let opened = 0;
    let bad = [];
    for (const lang of Object.keys(CALL)) {
      for (const m of MISSIONS) {
        if (!isForLang(m, lang)) continue;
        await page.goto(`${BASE}/#/mission/${lang}/${m.id}/main`);
        await page.waitForSelector('textarea', { timeout: 5000 });
        const v = await page.inputValue('textarea');
        const goal = await page.textContent('#goal');
        if (v.trim() && goal.trim()) opened++; else bad.push(`${lang}/${m.id}`);
      }
    }
    check(`4개 언어 × 언어별 미션 열기 (${opened}개)`, bad.length === 0 && page.errors.length === 0, `${opened}개 열림 ${bad.join(',')} ${page.errors.join('|')}`);
    const units56 = MISSIONS.filter((m) => m.unit === 5 || m.unit === 6);
    check('목록·함수 단원에 직접 작성과 AI 고치기 문제가 각각 있음', [5, 6].every((u) => units56.some((m) => m.unit === u && m.type === 'write') && units56.some((m) => m.unit === u && m.type === 'fix')));

    // 실제로 Java 목록 미션과 C++ 함수 미션을 풀어 본다
    await page.goto(`${BASE}/#/mission/java/u5m3/main`);
    await page.waitForSelector('textarea');
    await setEditor(page, 'ArrayList<String> supplies = mission.texts("supplies");\nfor (int i = 0; i < supplies.size(); i++) {\n    System.out.println(supplies.get(i));\n}\n');
    let t = await runAndWait(page, 30000);
    check('[java] 목록 순회(ArrayList get/size) 직접 작성 통과', t.includes('[PASS]'), t.slice(0, 80));
    await page.goto(`${BASE}/#/mission/cpp/u6m4/main`);
    await page.waitForSelector('textarea');
    t = await runAndWait(page, 30000);
    const errMsg = await page.textContent('.editor-msg');
    check('[cpp] AI 함수 코드(return 누락) 실행 시 문제 줄과 쉬운 설명', t.includes('return') && /\d+번째 줄/.test(errMsg), errMsg.slice(0, 120));
    const fixed = (await page.inputValue('textarea')).replace('int result = battery - cost;', 'return battery - cost;');
    await setEditor(page, fixed);
    t = await runAndWait(page, 30000);
    check('[cpp] AI 코드 고친 뒤 통과', t.includes('[PASS]'), t.slice(0, 80));
    await page.context().close();
  }

  // 4. 세 칸 이동 문제
  {
    const page = await freshPage();
    await page.goto(BASE);
    await page.evaluate(() => localStorage.setItem('robot-explorers:v1', JSON.stringify({ v: 1, langs: { python: { experience: 'beginner', onboarding: { stage: 'mission', result: 'clean' } } }, trophies: {}, settings: { teacher: true }, profile: {} })));
    await page.reload();
    await page.goto(`${BASE}/#/mission/python/u4m1/main`);
    await page.waitForSelector('textarea');
    const starter = await page.inputValue('textarea');
    const caption = await page.textContent('#map-caption');
    const hintsBefore = await page.locator('.hint').count();
    const t = await runAndWait(page);
    const trail = await page.locator('.map-wrap .cell.trail').count();
    const hintsAfterRun = await page.locator('.hint').count();
    check('세 칸 문제 시작 코드: for _ in range(2): robot.move()', starter.includes('for _ in range(2):') && starter.includes('robot.move()'));
    check('실행 전 시작 위치와 목표 위치 표시', caption.includes('출발 0번 칸') && caption.includes('목표 3번 칸'), caption);
    check('두 칸만 이동 → "목표 3번 칸 · 도착 2번 칸"과 지나간 두 칸 표시', t.includes('목표 3번 칸') && t.includes('도착 2번 칸') && trail === 2, `지나간 칸 ${trail}개`);
    check('목표 표시(점선)와 실제 로봇(채워진 모양)이 모양으로 구별됨', (await page.locator('.goal-mark').count()) >= 1 && (await page.locator('.robot-body').count()) >= 1);
    check('힌트는 요청 전에는 열리지 않음', hintsBefore === 0 && hintsAfterRun === 0);
    await page.click('#hint-btn');
    const h1 = await page.textContent('.hint');
    await page.click('#hint-btn');
    const h2 = await page.locator('.hint').nth(1).textContent();
    check('첫 힌트 "한 번에 몇 칸 움직였나요?", 두 번째 "반복 횟수를 정하는 부분을 찾아보세요."', h1.includes('한 번에 몇 칸 움직였나요?') && h2.includes('반복 횟수를 정하는 부분을 찾아보세요.'));
    await setEditor(page, starter.replace('range(2)', 'range(3)'));
    const t2 = await runAndWait(page);
    const st = await store(page);
    check('수정 후 재실행: 출발점에서 세 칸 이동해 통과', t2.includes('목표 3번 칸') && t2.includes('도착 3번 칸') && t2.includes('[PASS]') && (await page.locator('.map-wrap .cell.trail').count()) === 3);
    check('힌트를 보고 통과 → 진도 인정 + 같은 단계의 복습 과제 대기', Boolean(st.langs.python.completed.u4m1) && st.langs.python.queue[0] && st.langs.python.queue[0].variant === 'review');
    await page.context().close();
  }

  // 5. 새로고침 / 다른 언어 공부 후 복귀 시 초안과 진도 복원
  {
    const page = await freshPage();
    await page.goto(`${BASE}/#/start/cpp`);
    await page.click('text=코딩이 처음이에요');
    await page.waitForSelector('textarea');
    await setEditor(page, 'std::cout << "호출명: 작성중" << \'\\n\';\n// 아직 쓰는 중');
    await page.waitForTimeout(900);
    await page.reload();
    await page.waitForSelector('textarea');
    const afterReload = await page.inputValue('textarea');
    check('편집 중 새로고침해도 초안 복원', afterReload.includes('아직 쓰는 중'));
    await page.goto(`${BASE}/#/start/javascript`);
    await page.click('text=코딩이 처음이에요');
    await page.waitForSelector('textarea');
    await setEditor(page, 'console.log("호출명: 자바스크립트");');
    await runAndWait(page);
    await page.goto(`${BASE}/#/`);
    const cppCard = await page.textContent('section[aria-labelledby="lang-cpp"]');
    await page.click('section[aria-labelledby="lang-cpp"] >> text=이어서 탐험');
    await page.waitForSelector('textarea');
    const resumed = await page.inputValue('textarea');
    const st = await store(page);
    check('다른 언어 공부 후 돌아와도 원래 언어 초안·진도 복원', resumed.includes('아직 쓰는 중') && cppCard.includes('쓰던 코드 있음') && Boolean(st.langs.javascript.completed.u1m1) && !st.langs.cpp.completed.u1m1);
    await page.context().close();
  }

  // 6. 종합 미션 두 번 통과해도 트로피 하나 + 트로피 다시 실행 시 현재 코드 보존
  {
    const page = await freshPage();
    await page.goto(BASE);
    await page.evaluate(() => localStorage.setItem('robot-explorers:v1', JSON.stringify({ v: 1, langs: { java: { experience: 'beginner', onboarding: { stage: 'mission', result: 'clean' } } }, trophies: {}, settings: { teacher: true }, profile: {} })));
    await page.reload();
    const solution = 'int steps = 0;\nwhile (!robot.onCharger()) {\n    robot.move();\n    steps = steps + 1;\n}\nSystem.out.println("이동한 칸: " + steps);\n';
    await page.goto(`${BASE}/#/mission/java/u4m5/main`);
    await page.waitForSelector('textarea');
    await setEditor(page, solution);
    const a = await runAndWait(page, 30000);
    await setEditor(page, solution + '// 두 번째 통과\n');
    const b = await runAndWait(page, 30000);
    let st = await store(page);
    check('종합 미션 두 번 통과해도 트로피는 하나', a.includes('트로피 · 코드를 내 컴퓨터 폴더에 저장') && b.includes('[PASS]') && !b.includes('트로피 · 코드를') && Object.keys(st.trophies).length === 1);
    // 다른 미션에서 작성 중인 코드
    await page.goto(`${BASE}/#/mission/java/u5m1/main`);
    await page.waitForSelector('textarea');
    await setEditor(page, '// 지금 작성 중인 코드\nString[] supplies = {"물"};\n');
    await page.waitForTimeout(800);
    await page.goto(`${BASE}/#/desk`);
    await page.waitForFunction(() => location.hash === '#/computer');
    await page.click('#folder-btn');
    await page.focus('.file-btn');
    await page.keyboard.press('Enter');
    await page.click('#replay-btn');
    await page.waitForFunction(() => /다시 실행 완료/.test(document.querySelector('.replay')?.textContent || ''), null, { timeout: 30000 });
    const replay = await page.textContent('.replay');
    const detail = await page.textContent('.file-detail');
    st = await store(page);
    check('옛 주소(#/desk)는 내 컴퓨터로 이동, 저장한 프로그램 키보드 선택: 저장일·배운 개념·통과 코드 표시', detail.includes('저장 20') && detail.includes('조건 반복') && detail.includes('robot.onCharger()'));
    check('트로피 다시 실행: 당시 풀이가 같은 지도에서 실행됨', replay.includes('모두 통과') && replay.includes('이동한 칸: 4'), replay.slice(0, 160));
    check('다시 실행 후에도 현재 작성 중인 코드와 학습 기록 보존', st.langs.java.drafts['u5m1:main'].code.includes('지금 작성 중인 코드') && Object.keys(st.trophies).length === 1);
    // 모바일: 서랍 탭
    const mobile = await browser.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true });
    const mp = await mobile.newPage();
    await mp.goto(BASE);
    await mp.evaluate((s) => localStorage.setItem('robot-explorers:v1', JSON.stringify(s)), st);
    await mp.reload();
    await mp.goto(`${BASE}/#/computer`);
    await mp.tap('#folder-btn');
    await mp.tap('.file-btn');
    check('모바일에서 폴더를 탭해 열고 저장한 프로그램 선택', (await mp.textContent('.file-detail')).includes('저장 20'));
    await mobile.close();
    await page.context().close();
  }

  // 7. 무한 반복 멈춤 · 오류 뒤 재실행 · 실행기 장애는 난이도에 영향 없음
  {
    const page = await freshPage();
    await page.goto(BASE);
    await page.evaluate(() => localStorage.setItem('robot-explorers:v1', JSON.stringify({ v: 1, langs: { python: { experience: 'beginner', onboarding: { stage: 'mission', result: 'clean' } }, javascript: { experience: 'beginner', onboarding: { stage: 'mission', result: 'clean' } } }, trophies: {}, settings: { teacher: true }, profile: {} })));
    await page.reload();
    for (const lang of ['javascript', 'python']) {
      await page.goto(`${BASE}/#/mission/${lang}/u4m3/main`);
      await page.waitForSelector('textarea');
      await setEditor(page, lang === 'python' ? 'while True:\n    pass\n' : 'while (true) {}\n');
      await page.click('#run-btn');
      await page.waitForTimeout(700);
      await page.click('#stop-btn');
      await page.waitForSelector('#result:not([hidden])');
      const stopped = await page.textContent('#result');
      await setEditor(page, lang === 'python' ? 'while not robot.on_charger()\n    robot.move()\n' : 'while (!robot.onCharger()) {\n  robot.move();\n');
      const err = await runAndWait(page);
      const errBox = await page.textContent('.editor-msg');
      if (process.env.DEBUG) console.log(lang, JSON.stringify(err.slice(0, 200)), JSON.stringify(errBox));
      await setEditor(page, lang === 'python' ? 'while not robot.on_charger():\n    robot.move()\n' : 'while (!robot.onCharger()) {\n  robot.move();\n}\n');
      const ok = await runAndWait(page);
      check(`[${lang}] 무한 반복 멈춤 → 문법 오류 표시 → 고쳐서 재실행 통과`, stopped.includes('멈췄어요') && !err.includes('[PASS]') && /1번째 줄|2번째 줄|3번째 줄/.test(errBox) && ok.includes('[PASS]'), errBox.slice(0, 90));
    }
    // 멈추지 않아도 시간 제한으로 끝난다
    await page.goto(`${BASE}/#/mission/python/u4m3/main`);
    await page.waitForSelector('textarea');
    await setEditor(page, 'while True:\n    pass\n');
    const tl = await runAndWait(page, 20000);
    check('[python] 멈추지 않은 무한 반복도 시간 제한으로 종료되고 안내', tl.includes('실행 시간이 너무 길어'), tl.slice(0, 100));
    // Python AI 무한 반복(출력 폭주)도 멈춤 없이 제한에 걸려 끝남
    await page.goto(`${BASE}/#/mission/python/u4m4/main`);
    await page.waitForSelector('textarea');
    const t = await runAndWait(page, 20000);
    check('[python] 끝나지 않는 AI 코드: 출력 제한으로 안전하게 멈춤', t.includes('출력이 너무 많아') || t.includes('시간'), t.slice(0, 120));

    // 실행기 장애
    const before = (await store(page)).langs.python;
    await page.route('**/api/run', (route) => route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ error: '시험용 서버 장애', system: true }) }));
    await page.goto(`${BASE}/#/mission/python/u4m1/main`);
    await page.waitForSelector('textarea');
    for (let i = 0; i < 3; i++) {
      await setEditor(page, `for _ in range(${i}):\n    robot.move()\n`);
      const s = await runAndWait(page);
      if (i === 0) check('실행기 장애 시 준비 상태와 원인 표시', s.includes('실행기에서 답이 오지 않았어요') && s.includes('기록과 난이도에 넣지 않아요'), s.slice(0, 100));
    }
    const after = (await store(page)).langs.python;
    const offered = await page.locator('text=쉬운 발판').count();
    check('실행기 장애 3회 → 난이도·실패 기록 변화 없음', JSON.stringify(before.help) === JSON.stringify(after.help) && !(after.attempts['u4m1:main'] && after.attempts['u4m1:main'].fails) && offered === 0);
    await page.unroute('**/api/run');
    check('멈춤/장애 흐름 화면 오류 없음', page.errors.length === 0, page.errors.join(' | '));
    await page.context().close();
  }
  // 8. 조금 해 본 학생: 더 많이 직접 쓰는 시작 + 처음부터 설계 단계 + 도전 미션
  {
    const page = await freshPage();
    await page.goto(`${BASE}/#/start/python`);
    await page.click('#choice-text');
    await page.waitForSelector('textarea');
    const meta = await page.textContent('.mission-meta');
    const starter = await page.inputValue('textarea');
    check('텍스트 코딩 경험자: 여러 줄 조합 단계로 시작(빈칸 채우기 없음)', meta.includes('여러 줄 조합') && !starter.includes('탐험가'), starter.trim());
    await setEditor(page, 'print("호출명: 해커")');
    await runAndWait(page);
    await page.goto(`${BASE}/#/mission/python/u1m2/main`);
    await page.waitForSelector('textarea');
    const meta2 = await page.textContent('.mission-meta');
    const starter2 = await page.inputValue('textarea');
    check('경험자는 일반 미션에서 "처음부터 설계하기" 단계까지 받음', meta2.includes('처음부터 설계') && starter2.includes('처음부터 설계하기'), starter2.trim());
    await page.goto(`${BASE}/#/map/python`);
    const lockedChallenge = await page.locator('.mnode.challenge.locked').count();
    check('도전 미션은 종합 탐험 전에는 잠겨 있고 진도를 막지 않음', lockedChallenge === 12 && (await page.textContent('#unit-1')).includes('통신 켜기'));
    // 1단원 종합 탐험을 통과하면 도전 미션이 열린다
    for (const [id, code] of [['u1m2', 'print("SOS")'], ['u1m3', 'print("출발")\nrobot.move()\nrobot.move()\nprint("도착")'], ['u1m4', 'print("구조 요청")\nprint("위치 0번 칸")'], ['u1m5', 'print("SOS")\nprint("탐사 로봇 7호 응답 바람")']]) {
      await page.goto(`${BASE}/#/mission/python/${id}/main`);
      await page.waitForSelector('textarea');
      await setEditor(page, code);
      await runAndWait(page);
    }
    const finalResult = await page.textContent('#result');
    check('종합 탐험 통과 → 도전 미션이 열렸다는 안내', finalResult.includes('도전 미션 열림'));
    const before = (await store(page)).langs.python;
    await page.click('#challenge-link');
    await page.waitForFunction(() => location.hash.includes('/u1c/'));
    await page.waitForSelector('textarea');
    await setEditor(page, 'print("SOS")\nprint("기지 응답 바람")');
    const twoPrints = await runAndWait(page);
    await setEditor(page, 'print("SOS\\n기지 응답 바람")');
    const onePrint = await runAndWait(page);
    const st = await store(page);
    check('도전 미션: 조건(출력문 하나)을 어기면 실패, 지키면 통과', !twoPrints.includes('[PASS]') && twoPrints.includes('출력문은 하나만') && onePrint.includes('[PASS]'), onePrint.slice(0, 60));
    check('도전 미션 통과 → ⭐ 도전 배지, 작성 도움 단계는 그대로', onePrint.includes('도전 배지 · 코드를') && Boolean(st.trophies['python:1:challenge']) && JSON.stringify(st.langs.python.help) === JSON.stringify(before.help));
    check('경험자 흐름 화면 오류 없음', page.errors.length === 0, page.errors.join(' | '));
    await page.context().close();
  }
  // 9. 내 컴퓨터: 과제마다 XP·업그레이드·성취
  {
    const page = await freshPage();
    await page.goto(`${BASE}/#/start/python`);
    await page.click('#choice-new');
    await page.waitForSelector('textarea');
    await setEditor(page, 'print("호출명: 업글")');
    const first = await runAndWait(page);
    check('첫 통과 → +XP, 첫 업그레이드(메모리 4KB → 64KB), 성취 "첫 신호"', first.includes('+15 XP') && first.includes('메모리 4KB → 64KB') && first.includes('성취 · 첫 신호'), first.slice(0, 200));
    await setEditor(page, 'print("호출명: 다시")');
    const again = await runAndWait(page);
    check('이미 끝낸 미션을 다시 풀면 XP를 또 주지 않음', again.includes('[PASS]') && !again.includes('XP'), again.slice(0, 120));
    await page.goto(`${BASE}/#/computer`);
    const comp = await page.textContent('main');
    check('내 컴퓨터: XP·사양·성취 반영', comp.includes('XP 15') && comp.includes('64KB') && comp.includes('성취 1/18') && (await page.locator('.rig-svg').count()) === 1);
    // 끝나지 않는 반복에 걸렸다가 고쳐서 통과 → "탈출 성공"
    // 저장 대기 중인 화면이 없을 때(빈 페이지 → 처음 화면) 설정을 바꾼다
    await page.goto('about:blank');
    await page.goto(`${BASE}/#/`);
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('robot-explorers:v1')); s.settings.teacher = true; localStorage.setItem('robot-explorers:v1', JSON.stringify(s)); });
    await page.goto('about:blank');
    await page.goto(`${BASE}/#/mission/python/u4m3/main`);
    await page.waitForSelector('textarea');
    await setEditor(page, 'while True:\n    pass\n');
    await runAndWait(page);
    await setEditor(page, 'while not robot.on_charger():\n    robot.move()\n');
    const esc = await runAndWait(page);
    check('무한 반복 뒤 고쳐서 통과 → 성취 "탈출 성공"', esc.includes('성취 · 탈출 성공'), esc.slice(0, 200));
    check('업그레이드 흐름 화면 오류 없음', page.errors.length === 0, page.errors.join(' | '));
    await page.context().close();
  }

  // 10. 휴대폰 세로 화면·어두운 화면: 가로로 넘치거나 깨지지 않는지
  {
    const seed = { v: 1, langs: { python: { experience: 'beginner', onboarding: { stage: 'mission', result: 'clean' }, completed: { u1m1: { at: Date.now(), hintsUsed: 0, level: 1 }, u1m5: { at: Date.now(), hintsUsed: 1, level: 3 } }, last: { missionId: 'u4m1', variant: 'main', at: Date.now() } } }, trophies: {}, settings: { teacher: true }, profile: { callsign: '세로모드', lastLang: 'python' } };
    const routes = ['#/', '#/start/java', '#/map/python', '#/mission/python/u4m1/main', '#/mission/python/u6m5/main', '#/computer', '#/bye/python'];
    for (const [name, opts] of [['360x740', { viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true }], ['390x844', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }], ['다크 1280', { viewport: { width: 1280, height: 900 }, colorScheme: 'dark' }]]) {
      const ctx = await browser.newContext(opts);
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(BASE);
      await page.evaluate((st) => localStorage.setItem('robot-explorers:v1', JSON.stringify(st)), seed);
      await page.reload();
      const problems = [];
      for (const r of routes) {
        await page.goto(`${BASE}/${r}`);
        await page.waitForTimeout(400);
        if (r.includes('u4m1')) { await page.click('#run-btn'); await page.waitForSelector('#result:not([hidden])', { timeout: 20000 }); }
        const m = await page.evaluate(() => {
          const over = document.documentElement.scrollWidth > window.innerWidth + 1;
          const wide = [...document.querySelectorAll('main *')].filter((el) => { const b = el.getBoundingClientRect(); return b.width > 0 && (b.right > window.innerWidth + 1 || b.left < -1); }).map((el) => el.className || el.tagName).slice(0, 3);
          const wrapped = [...document.querySelectorAll('.controls .btn')].filter((b) => b.getBoundingClientRect().height > 60).map((b) => b.textContent);
          return { over, wide, wrapped };
        });
        if (m.over || m.wide.length) problems.push(`${r} 넘침 ${m.wide.join(',')}`);
        if (m.wrapped.length) problems.push(`${r} 버튼 글자 줄바꿈 ${m.wrapped.join(',')}`);
      }
      check(`[${name}] 모든 화면이 가로로 넘치지 않고 깨지지 않음`, problems.length === 0 && errors.length === 0, [...problems, ...errors].join(' | '));
      await ctx.close();
    }
  }
} catch (e) {
  check('테스트 실행 중 예외', false, String(e && e.stack || e));
} finally {
  await browser.close();
  if (server) server.kill();
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length}개 항목 중 ${results.length - failed.length}개 통과`);
process.exit(failed.length ? 1 : 0);
