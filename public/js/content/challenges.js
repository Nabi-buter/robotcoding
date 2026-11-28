// 도전 미션: 코딩을 조금 해 본 학생을 위한 선택 과제 (단원마다 하나, 종합 탐험을 마치면 열림)
// 늘 '처음부터 설계하기' 단계로 시작하고, 진도와 작성 도움 단계에는 영향을 주지 않는다.
// 코드 표기법은 core/levels.js 참고. 도전 미션은 '=' 줄(게임 데이터)만 시작 코드에 남는다.
import { check } from '../core/grading.js';
import { pad, shaft } from '../core/world.js';

const r = String.raw;

const FUNC = {
  python: /def\s+\w+\s*\(/,
  javascript: /function\s+\w+\s*\(|\w+\s*=\s*(\([^)]*\)|\w+)\s*=>/,
  java: { re: /static\s+[\w<>[\]]+\s+\w+\s*\(/, min: 2 },
  cpp: { re: /^[\w:<>]+\s+\w+\s*\([^;{]*\)\s*\{/m, min: 2 },
};

/** ㄱ자 복도: 오른쪽으로 a칸 간 뒤 아래로 b칸, 끝에 충전소 */
function lCorridor(a, b) {
  const grid = ['.'.repeat(a + 1)];
  for (let i = 1; i <= b; i++) grid.push('#'.repeat(a) + (i === b ? 'C' : '.'));
  return { grid, robot: { x: 0, y: 0, dir: 'E' }, goal: { x: a, y: b } };
}

/** 충전소가 섞인 갱도: 충전소 구역에 들어가면 전력이 처음 값으로 다시 찬다. */
function chargeRun(battery, costs, chargers) {
  const full = battery;
  let moved = 0;
  for (const c of costs) {
    if (battery >= c) {
      battery -= c;
      moved++;
      if (chargers.includes(moved)) battery = full;
    } else break;
  }
  return { moved, battery, stoppedZone: moved < costs.length ? moved + 1 : 0 };
}
function chargeShaft(costs, chargers) {
  const w = shaft(costs.length + 1);
  w.grid = w.grid.map((_, i) => (i > 0 && chargers.includes(i) ? 'C' : i === costs.length ? 'F' : '.'));
  return w;
}

/** 지도에서 충전소 구역 번호를 읽는다 (트로피 재실행 때도 지도만으로 채점할 수 있게) */
function chargersOf(world) {
  return world.grid.map((row, i) => (row === 'C' ? i : -1)).filter((i) => i > 0);
}

function label(b) { return b <= 20 ? '위험' : b <= 50 ? '주의' : '정상'; }

export const CHALLENGES = [
  // ───── 1단원 도전: 출력문 하나로 두 줄 ─────
  {
    id: 'u1c', version: 1, unit: 1, type: 'challenge', title: '도전: 출력문 하나로 두 줄 신호',
    concept: 'output', newConcept: null, prereq: ['문자열 출력', '문장 실행 순서'], review: ['문자열 출력'], baseLevel: 4,
    vars: { main: { a: 'SOS', b: '기지 응답 바람' } },
    goal: '출력문을 딱 하나만 써서 두 줄 신호를 보내세요. 첫 줄 "{{a}}", 둘째 줄 "{{b}}".',
    cases: () => [{ label: '구조 통신', world: pad(), inputs: {} }],
    checks: (v) => [
      check.output(() => [v.a, v.b]),
      check.requires({ python: { re: /\bprint\s*\(/, min: 1, max: 1 }, javascript: { re: /console\.log\s*\(/, min: 1, max: 1 }, java: { re: /System\.out\.print/, min: 1, max: 1 }, cpp: { re: /\bcout\b/, min: 1, max: 1 } }, '출력문은 하나만 써야 해요.'),
    ],
    hints: [
      '출력 결과는 두 줄인가요? 출력문을 몇 개 썼는지 세어 보세요.',
      '문자열 안에서 줄을 바꾸는 특별한 표기(이스케이프 문자)가 있어요.',
      '문자열 안의 \\n 은 줄바꿈이에요. 예) "첫 줄\\n둘째 줄"',
    ],
    why: '`{{key}}` 안의 \\n 줄바꿈 문자 덕분에 출력문 하나로 두 줄을 보냈어요.',
    learn: {
      title: '도전 팁: 이스케이프 문자',
      text: '문자열 안에서 \\ (역슬래시)로 시작하는 표기는 특별한 글자를 뜻해요. \\n은 줄바꿈, \\" 는 큰따옴표, \\t는 탭이에요.',
      code: { python: 'print("하나\\n둘")', javascript: 'console.log("하나\\n둘");', java: 'System.out.println("하나\\n둘");', cpp: 'std::cout << "하나\\n둘\\n";' },
    },
    code: {
      python: r`!print("{{a}}\n{{b}}")`,
      javascript: r`!console.log("{{a}}\n{{b}}");`,
      java: r`!System.out.println("{{a}}\n{{b}}");`,
      cpp: r`!std::cout << "{{a}}\n{{b}}\n";`,
    },
  },

  // ───── 2단원 도전: 배터리 막대 계기판 ─────
  {
    id: 'u2c', version: 1, unit: 2, type: 'challenge', title: '도전: 배터리 막대 계기판',
    concept: 'variable', newConcept: null, prereq: ['변수', '산술식', '수와 문자열'], review: ['산술식', '수와 문자열'], baseLevel: 4,
    vars: { main: { values: [80, 35, 100, 0, 9] } },
    goal: '배터리 10마다 막대 하나(#), 나머지는 -로 채운 10칸 계기판을 출력하세요. 예) 배터리 80 → "[########--] 80%", 35 → "[###-------] 35%"',
    cases: (v) => v.values.map((battery) => ({ label: `배터리 ${battery}`, world: pad(), inputs: { battery } })),
    checks: () => [check.output((inp) => {
      const n = Math.floor(inp.battery / 10);
      return [`[${'#'.repeat(n)}${'-'.repeat(10 - n)}] ${inp.battery}%`];
    })],
    hints: [
      '35일 때 막대가 몇 개여야 하나요? 소수점 아래는 버려요.',
      '정수 나눗셈으로 막대 수를 구하고, 같은 글자를 여러 번 이어 붙이는 방법을 찾아보세요.',
      { python: 'bars = battery // 10 → "#" * bars + "-" * (10 - bars)', javascript: 'const bars = Math.floor(battery / 10); → "#".repeat(bars) + "-".repeat(10 - bars)', java: 'int bars = battery / 10; → "#".repeat(bars) + "-".repeat(10 - bars)', cpp: "int bars = battery / 10; → std::string(bars, '#') + std::string(10 - bars, '-')" },
    ],
    why: '`{{key}}`로 막대 수를 계산하고 글자를 반복해 어떤 배터리 값이든 계기판을 그렸어요.',
    learn: {
      title: '도전 팁: 정수 나눗셈과 글자 반복',
      text: '정수끼리 나눈 몫만 필요할 때가 있어요. 그리고 같은 글자를 n번 이어 붙이는 기능은 언어마다 달라요.',
      code: { python: 'print(35 // 10)      # 3\nprint("#" * 3)       # ###', javascript: 'console.log(Math.floor(35 / 10));   // 3\nconsole.log("#".repeat(3));         // ###', java: 'System.out.println(35 / 10);         // 3 (int끼리 나누면 몫)\nSystem.out.println("#".repeat(3));   // ###', cpp: "std::cout << 35 / 10 << '\\n';                // 3 (int끼리 나누면 몫)\nstd::cout << std::string(3, '#') << '\\n';  // ###" },
    },
    code: {
      python: r`=battery = mission.number("battery")
!bars = battery // 10
print("[" + "#" * bars + "-" * (10 - bars) + "] " + str(battery) + "%")`,
      javascript: r`=const battery = mission.number("battery");
!const bars = Math.floor(battery / 10);
console.log("[" + "#".repeat(bars) + "-".repeat(10 - bars) + "] " + battery + "%");`,
      java: r`=int battery = mission.number("battery");
!int bars = battery / 10;
System.out.println("[" + "#".repeat(bars) + "-".repeat(10 - bars) + "] " + battery + "%");`,
      cpp: r`=int battery = mission.number("battery");
!int bars = battery / 10;
std::cout << "[" << std::string(bars, '#') << std::string(10 - bars, '-') << "] " << battery << "%" << '\n';`,
    },
  },

  // ───── 3단원 도전: 3단계 경보 ─────
  {
    id: 'u3c', version: 1, unit: 3, type: 'challenge', title: '도전: 3단계 경보와 경계값',
    concept: 'condition', newConcept: null, prereq: ['비교 연산자', '조건 분기'], review: ['비교 연산자', '조건 분기'], baseLevel: 4,
    vars: { main: { values: [20, 21, 50, 51, 5, 95] } },
    goal: '배터리가 20 이하면 "경보: 위험", 50 이하면 "경보: 주의", 그보다 크면 "경보: 정상"을 출력하세요. 경계값 6개 사례를 모두 통과해야 해요.',
    cases: (v) => v.values.map((battery) => ({ label: `배터리 ${battery}`, world: pad(), inputs: { battery } })),
    checks: () => [check.output((inp) => [`경보: ${label(inp.battery)}`])],
    hints: [
      '실패한 사례의 배터리 값이 20이나 50처럼 기준값과 같지 않나요?',
      '조건을 검사하는 순서도 중요해요. 더 좁은 조건(20 이하)을 먼저 검사해 보세요.',
      { python: 'if ... elif ... else 로 세 갈래를 만들어요.', javascript: 'if ... else if ... else 로 세 갈래를 만들어요.', java: 'if ... else if ... else 로 세 갈래를 만들어요.', cpp: 'if ... else if ... else 로 세 갈래를 만들어요.' },
    ],
    why: '`{{key}}`처럼 조건을 순서대로 검사해서 경계값까지 정확히 구분했어요.',
    learn: {
      title: '도전 팁: 여러 갈래 조건',
      text: '갈래가 셋 이상이면 조건을 이어서 검사해요. 위에서부터 처음으로 참인 갈래 하나만 실행돼요.',
      code: { python: 'if x <= 20:\n    ...\nelif x <= 50:\n    ...\nelse:\n    ...', javascript: 'if (x <= 20) {\n  ...\n} else if (x <= 50) {\n  ...\n} else {\n  ...\n}', java: 'if (x <= 20) {\n    ...\n} else if (x <= 50) {\n    ...\n} else {\n    ...\n}', cpp: 'if (x <= 20) {\n    ...\n} else if (x <= 50) {\n    ...\n} else {\n    ...\n}' },
    },
    code: {
      python: r`=battery = mission.number("battery")
if battery <= 20:
    print("경보: 위험")
!elif battery <= 50:
    print("경보: 주의")
else:
    print("경보: 정상")`,
      javascript: r`=const battery = mission.number("battery");
if (battery <= 20) {
  console.log("경보: 위험");
!} else if (battery <= 50) {
  console.log("경보: 주의");
} else {
  console.log("경보: 정상");
}`,
      java: r`=int battery = mission.number("battery");
if (battery <= 20) {
    System.out.println("경보: 위험");
!} else if (battery <= 50) {
    System.out.println("경보: 주의");
} else {
    System.out.println("경보: 정상");
}`,
      cpp: r`=int battery = mission.number("battery");
if (battery <= 20) {
    std::cout << "경보: 위험" << '\n';
!} else if (battery <= 50) {
    std::cout << "경보: 주의" << '\n';
} else {
    std::cout << "경보: 정상" << '\n';
}`,
    },
  },

  // ───── 4단원 도전: ㄱ자 복도 ─────
  {
    id: 'u4c', version: 1, unit: 4, type: 'challenge', title: '도전: 꺾인 복도 자동 주행',
    concept: 'loop', newConcept: null, prereq: ['조건 반복', '조건 분기'], review: ['조건 반복', '조건 분기'], baseLevel: 4,
    vars: { main: { shapes: [[3, 2], [5, 1], [1, 4]] } },
    goal: '오른쪽으로 가다가 아래로 꺾이는 복도예요. 꺾이는 위치와 길이가 다른 세 복도에서, 같은 코드로 충전소까지 스스로 찾아가게 하세요.',
    gameNote: { python: 'robot.front_is_clear()는 바로 앞 칸이 비어 있으면 True, robot.turn_right()는 오른쪽으로 90도 돌아요.', javascript: 'robot.frontIsClear()는 바로 앞 칸이 비어 있으면 true, robot.turnRight()는 오른쪽으로 90도 돌아요.', java: 'robot.frontIsClear()는 바로 앞 칸이 비어 있으면 true, robot.turnRight()는 오른쪽으로 90도 돌아요.', cpp: 'robot.front_is_clear()는 바로 앞 칸이 비어 있으면 true, robot.turn_right()는 오른쪽으로 90도 돌아요.' },
    cases: (v) => v.shapes.map(([a, b]) => ({ label: `오른쪽 ${a}칸 · 아래 ${b}칸`, world: lCorridor(a, b), inputs: {} })),
    checks: () => [check.reach()],
    hints: [
      '로봇이 벽에 부딪히고 있나요? 꺾이는 곳에서 무엇을 해야 할지 생각해 보세요.',
      '반복할 때마다 "앞이 비었으면 전진, 아니면 회전"을 판단하면 꺾이는 위치를 몰라도 돼요.',
      { python: 'while not robot.on_charger(): 안에서 if robot.front_is_clear(): robot.move() / else: robot.turn_right()', javascript: 'while (!robot.onCharger()) { if (robot.frontIsClear()) robot.move(); else robot.turnRight(); }', java: 'while (!robot.onCharger()) { if (robot.frontIsClear()) robot.move(); else robot.turnRight(); }', cpp: 'while (!robot.on_charger()) { if (robot.front_is_clear()) robot.move(); else robot.turn_right(); }' },
    ],
    why: '반복 안에서 `{{key}}`로 앞을 살피며 판단해서 꺾이는 위치가 달라도 충전소를 찾았어요.',
    code: {
      python: r`while not robot.on_charger():
!    if robot.front_is_clear():
        robot.move()
    else:
        robot.turn_right()`,
      javascript: r`while (!robot.onCharger()) {
!  if (robot.frontIsClear()) {
    robot.move();
  } else {
    robot.turnRight();
  }
}`,
      java: r`while (!robot.onCharger()) {
!    if (robot.frontIsClear()) {
        robot.move();
    } else {
        robot.turnRight();
    }
}`,
      cpp: r`while (!robot.on_charger()) {
!    if (robot.front_is_clear()) {
        robot.move();
    } else {
        robot.turn_right();
    }
}`,
    },
  },

  // ───── 5단원 도전: 중복 보급품 정리 ─────
  {
    id: 'u5c', version: 1, unit: 5, type: 'challenge', title: '도전: 중복 보급품 정리',
    concept: 'list', newConcept: null, prereq: ['순회', '길이', '조건 분기'], review: ['순회', '길이'], baseLevel: 4,
    vars: { main: { lists: [['물', '배터리', '물', '밧줄', '배터리'], ['지도', '지도', '지도'], ['식량', '물']] } },
    goal: '보급품 목록에 같은 물건이 여러 번 들어 있어요. 처음 나온 순서대로 한 번씩만 출력하고, 마지막 줄에 "중복 N개 제거"를 출력하세요.',
    cases: (v) => v.lists.map((items, i) => ({ label: `목록 ${i + 1} (${items.length}개)`, world: pad(), inputs: { supplies: items } })),
    checks: () => [check.output((inp) => {
      const unique = [...new Set(inp.supplies)];
      return [...unique, `중복 ${inp.supplies.length - unique.length}개 제거`];
    })],
    hints: [
      '같은 물건이 두 번 출력된 사례가 있나요? 이미 출력한 물건을 기억해야 해요.',
      '새 목록을 하나 만들고, 아직 없는 물건만 넣어 보세요. 중복 수는 두 목록의 길이 차이예요.',
      { python: 'if item not in unique: unique.append(item)', javascript: 'if (!unique.includes(item)) unique.push(item);', java: 'if (!unique.contains(item)) unique.add(item);', cpp: '안쪽 반복으로 unique에 이미 있는지 확인한 뒤 없으면 unique.push_back(item);' },
    ],
    why: '`{{key}}`로 이미 본 물건을 걸러서 중복 없는 보급품 목록을 만들었어요.',
    learn: {
      title: '도전 팁: 목록에 값 추가하기와 포함 여부',
      text: '빈 목록을 만들고 값을 하나씩 추가할 수 있어요. 어떤 값이 목록에 이미 있는지도 확인할 수 있어요.',
      code: { python: 'unique = []\nunique.append("물")\nprint("물" in unique)   # True', javascript: 'const unique = [];\nunique.push("물");\nconsole.log(unique.includes("물"));   // true', java: 'ArrayList<String> unique = new ArrayList<>();\nunique.add("물");\nSystem.out.println(unique.contains("물"));   // true', cpp: 'std::vector<std::string> unique;\nunique.push_back("물");\n// 포함 여부는 반복으로 하나씩 비교해요' },
    },
    code: {
      python: r`=supplies = mission.texts("supplies")
unique = []
for item in supplies:
!    if item not in unique:
        unique.append(item)
for item in unique:
    print(item)
print("중복 " + str(len(supplies) - len(unique)) + "개 제거")`,
      javascript: r`=const supplies = mission.texts("supplies");
const unique = [];
for (const item of supplies) {
!  if (!unique.includes(item)) {
    unique.push(item);
  }
}
for (const item of unique) {
  console.log(item);
}
console.log("중복 " + (supplies.length - unique.length) + "개 제거");`,
      java: r`=ArrayList<String> supplies = mission.texts("supplies");
ArrayList<String> unique = new ArrayList<>();
for (String item : supplies) {
!    if (!unique.contains(item)) {
        unique.add(item);
    }
}
for (String item : unique) {
    System.out.println(item);
}
System.out.println("중복 " + (supplies.size() - unique.size()) + "개 제거");`,
      cpp: r`=std::vector<std::string> supplies = mission.texts("supplies");
std::vector<std::string> unique;
for (const std::string& item : supplies) {
    bool seen = false;
    for (const std::string& u : unique) {
        if (u == item) {
            seen = true;
        }
    }
!    if (!seen) {
        unique.push_back(item);
    }
}
for (const std::string& item : unique) {
    std::cout << item << '\n';
}
std::cout << "중복 " << supplies.size() - unique.size() << "개 제거" << '\n';`,
    },
  },

  // ───── 6단원 도전: 가장 좋은 경로 고르기 ─────
  {
    id: 'u6c', version: 1, unit: 6, type: 'challenge', title: '도전: 가장 좋은 경로 고르기',
    concept: 'function', newConcept: null, prereq: ['함수 정의와 호출', '매개변수', '반환값', '순회'], review: ['반환값', '매개변수'], baseLevel: 4, scope: 'program',
    vars: {
      main: { data: [[100, [10, 20, 30], [25, 25], [40, 5, 5]], [60, [5, 5], [30], [1, 1, 1, 1]], [80, [10], [20], [30]]] },
    },
    goal: '세 경로(A, B, C) 중 이동 후 전력이 가장 많이 남는 경로를 고르세요. 남은 전력을 계산하는 함수를 만들어 재사용하고, "가장 좋은 경로: B"와 "남은 전력: 50"처럼 출력해요. 남은 전력이 같으면 앞 글자 경로를 골라요.',
    cases: (v) => v.data.map(([battery, a, b, c], i) => ({ label: `사례 ${i + 1} · 전력 ${battery}`, world: pad(), inputs: { battery, route_a: a, route_b: b, route_c: c } })),
    checks: () => [
      check.output((inp) => {
        const rem = (route) => inp.battery - route.reduce((s, x) => s + x, 0);
        const vals = [['A', rem(inp.route_a)], ['B', rem(inp.route_b)], ['C', rem(inp.route_c)]];
        let best = vals[0];
        for (const v of vals) if (v[1] > best[1]) best = v;
        return [`가장 좋은 경로: ${best[0]}`, `남은 전력: ${best[1]}`];
      }),
      check.requires(FUNC, '남은 전력을 계산하는 함수를 직접 정의하고 재사용해 주세요.'),
    ],
    hints: [
      '사례마다 세 경로의 남은 전력을 직접 계산해 비교해 보세요. 같은 값일 때 어느 경로를 골랐나요?',
      '지금까지 가장 좋은 경로와 그 값을 변수 두 개로 기억하고, 더 큰 값이 나오면 바꿔요. "같을 때"는 바꾸지 않아요.',
      '함수 remaining(battery, route)를 세 번 불러 값을 구한 뒤 > 로 비교하세요 (>= 를 쓰면 같을 때 뒤 경로로 바뀌어요).',
    ],
    why: '한 번 만든 함수를 세 경로에 재사용하고 `{{key}}`로 비교해서 가장 좋은 경로를 골랐어요.',
    code: {
      python: r`=battery = mission.number("battery")
=route_a = mission.numbers("route_a")
=route_b = mission.numbers("route_b")
=route_c = mission.numbers("route_c")

def remaining(battery, route):
    total = 0
    for cost in route:
        total = total + cost
    return battery - total

best = "A"
best_value = remaining(battery, route_a)
!if remaining(battery, route_b) > best_value:
    best = "B"
    best_value = remaining(battery, route_b)
if remaining(battery, route_c) > best_value:
    best = "C"
    best_value = remaining(battery, route_c)
print("가장 좋은 경로: " + best)
print("남은 전력: " + str(best_value))`,
      javascript: r`=const battery = mission.number("battery");
=const routeA = mission.numbers("route_a");
=const routeB = mission.numbers("route_b");
=const routeC = mission.numbers("route_c");

function remaining(battery, route) {
  let total = 0;
  for (const cost of route) {
    total = total + cost;
  }
  return battery - total;
}

let best = "A";
let bestValue = remaining(battery, routeA);
!if (remaining(battery, routeB) > bestValue) {
  best = "B";
  bestValue = remaining(battery, routeB);
}
if (remaining(battery, routeC) > bestValue) {
  best = "C";
  bestValue = remaining(battery, routeC);
}
console.log("가장 좋은 경로: " + best);
console.log("남은 전력: " + bestValue);`,
      java: r`static int remaining(int battery, ArrayList<Integer> route) {
    int total = 0;
    for (int cost : route) {
        total = total + cost;
    }
    return battery - total;
}

=public static void main(String[] args) {
=    int battery = mission.number("battery");
=    ArrayList<Integer> routeA = mission.numbers("route_a");
=    ArrayList<Integer> routeB = mission.numbers("route_b");
=    ArrayList<Integer> routeC = mission.numbers("route_c");
    String best = "A";
    int bestValue = remaining(battery, routeA);
!    if (remaining(battery, routeB) > bestValue) {
        best = "B";
        bestValue = remaining(battery, routeB);
    }
    if (remaining(battery, routeC) > bestValue) {
        best = "C";
        bestValue = remaining(battery, routeC);
    }
    System.out.println("가장 좋은 경로: " + best);
    System.out.println("남은 전력: " + bestValue);
=}`,
      cpp: r`int remaining(int battery, std::vector<int> route) {
    int total = 0;
    for (int cost : route) {
        total = total + cost;
    }
    return battery - total;
}

=int main() {
=    int battery = mission.number("battery");
=    std::vector<int> route_a = mission.numbers("route_a");
=    std::vector<int> route_b = mission.numbers("route_b");
=    std::vector<int> route_c = mission.numbers("route_c");
    std::string best = "A";
    int best_value = remaining(battery, route_a);
!    if (remaining(battery, route_b) > best_value) {
        best = "B";
        best_value = remaining(battery, route_b);
    }
    if (remaining(battery, route_c) > best_value) {
        best = "C";
        best_value = remaining(battery, route_c);
    }
    std::cout << "가장 좋은 경로: " << best << '\n';
    std::cout << "남은 전력: " << best_value << '\n';
=}`,
    },
  },

  // ───── 7단원 도전: 보급품 배급 ─────
  {
    id: 'u7c', version: 1, unit: 7, type: 'challenge', title: '도전: 보급품 배급 처리',
    concept: 'dict', newConcept: null, prereq: ['조회', '갱신', '순회', '조건 분기'], review: ['조회', '갱신'], baseLevel: 4,
    vars: {
      main: { data: [[{ 북쪽: 2, 남쪽: 0, 동쪽: 1 }, ['북쪽', '남쪽', '북쪽', '북쪽', '동쪽']], [{ 숲: 3, 호수: 1 }, ['호수', '호수', '숲']], [{ 기지: 1 }, ['기지', '기지']]] },
    },
    goal: '요청 목록(requests)의 지역마다 보급품을 1개씩 나눠 줘요. 남은 수량이 있으면 1을 빼고 "지역: 지급", 없으면 "지역: 부족"을 출력하고, 마지막에 기록부 전체의 "남은 합계: N"을 출력하세요.',
    cases: (v) => v.data.map(([stock, requests], i) => ({ label: `사례 ${i + 1} · 요청 ${requests.length}건`, world: pad(), inputs: { stock, requests } })),
    checks: () => [check.output((inp) => {
      const st = { ...inp.stock };
      const out = inp.requests.map((r0) => (st[r0] > 0 ? (st[r0]--, `${r0}: 지급`) : `${r0}: 부족`));
      return [...out, `남은 합계: ${Object.values(st).reduce((a, b) => a + b, 0)}`];
    })],
    hints: [
      '같은 지역을 여러 번 요청한 사례에서 몇 번째부터 "부족"이 나와야 하나요?',
      '요청마다 기록부를 실제로 갱신해야 다음 요청에 반영돼요. 합계는 기록부의 모든 값을 순회해서 더해요.',
      { python: 'for value in stock.values(): total = total + value', javascript: 'for (const value of stock.values()) { total = total + value; }', java: 'for (int value : stock.values()) { total = total + value; }', cpp: 'for (const auto& entry : stock) { total = total + entry.second; }' },
    ],
    why: '요청마다 `{{key}}`처럼 기록부를 갱신해서 남은 수량이 정확히 반영됐어요.',
    learn: {
      title: '도전 팁: 기록부의 값 모두 순회하기',
      text: '기록부(사전)의 값만 하나씩 꺼내 반복할 수 있어요.',
      code: { python: 'for value in stock.values():\n    print(value)', javascript: 'for (const value of stock.values()) {\n  console.log(value);\n}', java: 'for (int value : stock.values()) {\n    System.out.println(value);\n}', cpp: "for (const auto& entry : stock) {\n    std::cout << entry.second << '\\n';   // entry.first는 키\n}" },
    },
    code: {
      python: r`=stock = mission.table("stock")
=requests = mission.texts("requests")
for region in requests:
    if stock[region] > 0:
!        stock[region] = stock[region] - 1
        print(region + ": 지급")
    else:
        print(region + ": 부족")
total = 0
for value in stock.values():
    total = total + value
print("남은 합계: " + str(total))`,
      javascript: r`=const stock = mission.table("stock");
=const requests = mission.texts("requests");
for (const region of requests) {
  if (stock.get(region) > 0) {
!    stock.set(region, stock.get(region) - 1);
    console.log(region + ": 지급");
  } else {
    console.log(region + ": 부족");
  }
}
let total = 0;
for (const value of stock.values()) {
  total = total + value;
}
console.log("남은 합계: " + total);`,
      java: r`=HashMap<String, Integer> stock = mission.table("stock");
=ArrayList<String> requests = mission.texts("requests");
for (String region : requests) {
    if (stock.get(region) > 0) {
!        stock.put(region, stock.get(region) - 1);
        System.out.println(region + ": 지급");
    } else {
        System.out.println(region + ": 부족");
    }
}
int total = 0;
for (int value : stock.values()) {
    total = total + value;
}
System.out.println("남은 합계: " + total);`,
      cpp: r`=std::map<std::string, int> stock = mission.table("stock");
=std::vector<std::string> requests = mission.texts("requests");
for (const std::string& region : requests) {
    if (stock[region] > 0) {
!        stock[region] = stock[region] - 1;
        std::cout << region << ": 지급" << '\n';
    } else {
        std::cout << region << ": 부족" << '\n';
    }
}
int total = 0;
for (const auto& entry : stock) {
    total = total + entry.second;
}
std::cout << "남은 합계: " << total << '\n';`,
    },
  },

  // ───── 8단원 도전: 충전소가 있는 깊은 갱도 ─────
  {
    id: 'u8c', version: 1, unit: 8, type: 'challenge', title: '도전: 충전소가 숨은 깊은 갱도',
    concept: 'combine', newConcept: null, prereq: ['순회', '조건 분기', '반환값', '값 갱신'], review: ['순회', '조건 분기', '반환값'], baseLevel: 4, scope: 'program',
    vars: {
      main: { data: [[30, [10, 15, 20, 25], [2]], [20, [20, 20, 20], [1, 2]], [15, [5, 5, 10, 1], []]] },
    },
    goal: '아래로 내려가는 갱도예요. 전력이 비용 이상이면 다음 구역으로 이동하고 비용만큼 줄어요. 도착한 구역이 충전소(⚡)면 전력이 처음 값으로 다시 가득 차요. 끝까지 가면 "구조 완료", 못 가는 구역을 만나면 "구조 요청: N번 구역"을 출력하고 마지막에 "남은 전력: 값"을 출력하세요. 이동 가능 여부는 함수로 판단해요.',
    gameNote: { python: '충전소 위치는 미션 데이터에 없어요. 이동한 뒤 robot.on_charger()로 확인하세요.', javascript: '충전소 위치는 미션 데이터에 없어요. 이동한 뒤 robot.onCharger()로 확인하세요.', java: '충전소 위치는 미션 데이터에 없어요. 이동한 뒤 robot.onCharger()로 확인하세요.', cpp: '충전소 위치는 미션 데이터에 없어요. 이동한 뒤 robot.on_charger()로 확인하세요.' },
    cases: (v) => v.data.map(([battery, costs, chargers], i) => {
      const run = chargeRun(battery, costs, chargers);
      const world = chargeShaft(costs, chargers);
      world.goal = { x: 0, y: run.moved };
      return { label: `사례 ${i + 1} · 전력 ${battery} · 비용 ${costs.join(', ')}`, world, inputs: { battery, costs } };
    }),
    checks: () => [
      check.reach(),
      check.output((inp, lang, vars, c) => {
        const run = chargeRun(inp.battery, inp.costs, chargersOf(c.world));
        return [run.stoppedZone ? `구조 요청: ${run.stoppedZone}번 구역` : '구조 완료', `남은 전력: ${run.battery}`];
      }),
      check.requires(FUNC, '이동 가능 여부를 판단하는 함수를 직접 정의하고 사용해 주세요.'),
    ],
    hints: [
      '충전소 구역을 지난 뒤 남은 전력이 기대와 다른가요? 충전은 그 구역에 "도착한 뒤"에 일어나요.',
      '전력의 처음 값을 따로 변수에 기억해 두어야 다시 가득 채울 수 있어요.',
      '이동 → 비용 빼기 → 충전소인지 확인 → 맞으면 전력 = 처음 값. 못 가면 구역 번호를 기억하고 반복을 멈춰요(break).',
    ],
    why: '센서 `{{key}}`로 숨은 충전소를 찾아 전력을 채우는 전략으로 갱도를 탐험했어요.',
    code: {
      python: r`=full = mission.number("battery")
=costs = mission.numbers("costs")

def can_move(battery, cost):
    return battery >= cost

battery = full
stopped = 0
zone = 1
for cost in costs:
    if can_move(battery, cost):
        robot.move()
        battery = battery - cost
!        if robot.on_charger():
            battery = full
    else:
        stopped = zone
        break
    zone = zone + 1

if stopped == 0:
    print("구조 완료")
else:
    print("구조 요청: " + str(stopped) + "번 구역")
print("남은 전력: " + str(battery))`,
      javascript: r`=const full = mission.number("battery");
=const costs = mission.numbers("costs");

function canMove(battery, cost) {
  return battery >= cost;
}

let battery = full;
let stopped = 0;
let zone = 1;
for (const cost of costs) {
  if (canMove(battery, cost)) {
    robot.move();
    battery = battery - cost;
!    if (robot.onCharger()) {
      battery = full;
    }
  } else {
    stopped = zone;
    break;
  }
  zone = zone + 1;
}

if (stopped === 0) {
  console.log("구조 완료");
} else {
  console.log("구조 요청: " + stopped + "번 구역");
}
console.log("남은 전력: " + battery);`,
      java: r`static boolean canMove(int battery, int cost) {
    return battery >= cost;
}

=public static void main(String[] args) {
=    int full = mission.number("battery");
=    ArrayList<Integer> costs = mission.numbers("costs");
    int battery = full;
    int stopped = 0;
    for (int i = 0; i < costs.size(); i++) {
        if (canMove(battery, costs.get(i))) {
            robot.move();
            battery = battery - costs.get(i);
!            if (robot.onCharger()) {
                battery = full;
            }
        } else {
            stopped = i + 1;
            break;
        }
    }
    if (stopped == 0) {
        System.out.println("구조 완료");
    } else {
        System.out.println("구조 요청: " + stopped + "번 구역");
    }
    System.out.println("남은 전력: " + battery);
=}`,
      cpp: r`bool can_move(int battery, int cost) {
    return battery >= cost;
}

=int main() {
=    int full = mission.number("battery");
=    std::vector<int> costs = mission.numbers("costs");
    int battery = full;
    int stopped = 0;
    for (size_t i = 0; i < costs.size(); i++) {
        if (can_move(battery, costs[i])) {
            robot.move();
            battery = battery - costs[i];
!            if (robot.on_charger()) {
                battery = full;
            }
        } else {
            stopped = i + 1;
            break;
        }
    }
    if (stopped == 0) {
        std::cout << "구조 완료" << '\n';
    } else {
        std::cout << "구조 요청: " << stopped << "번 구역" << '\n';
    }
    std::cout << "남은 전력: " << battery << '\n';
=}`,
    },
  },
];
