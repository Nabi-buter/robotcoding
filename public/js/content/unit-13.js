// 13단원: 언어마다 다른 "그 언어다운 코드" (미션마다 langs로 한 언어만)
//  Python: f-문자열, 리스트 내포, enumerate·zip, sort()가 None을 돌려주는 함정
//  JavaScript: 템플릿 문자열, 화살표 함수, filter·map·reduce, 기본 sort()가 글자 순인 함정
//  Java: StringBuilder, 향상된 for·삼항 연산자, switch, 문자열 == 함정
//  C++: 참조(&), 범위 기반 for의 참조, 람다와 std::sort, 값 전달 함정
import { check } from '../core/grading.js';
import { pad, openGrid, corridor, simulate } from '../core/world.js';

const r = String.raw;
const L = (...lines) => lines.join('\n'); // 백틱·${}가 들어가는 JavaScript 코드용
const need = (lang, patterns, message) => check.requires({ [lang]: patterns }, message);

/** 명령 목록을 실행한 뒤 도착할 칸을 목표로 하는 지도 */
function commandWorld(rows, cols, cmds) {
  const world = openGrid(rows, cols);
  const timeline = cmds.map((c) => ({ t: c === 'F' ? 'move' : c === 'R' ? 'right' : 'left' }));
  const end = simulate(world, timeline).final;
  world.goal = { x: end.x, y: end.y };
  return world;
}

export const UNIT_13 = [
  // ───────────── Python ─────────────
  {
    id: 'u13py1', langs: ['python'], version: 1, unit: 13, type: 'write', title: 'f-문자열 보고',
    concept: 'idiom', newConcept: 'f-문자열', prereq: ['수와 문자열'], review: ['수와 문자열'], baseLevel: 1,
    vars: { main: { data: [['R1', 80], ['ZETA', 5]] }, review: { data: [['BETA', 55], ['X', 100]] }, apply: { data: [['M7', 0], ['OMEGA', 42]] } },
    goal: 'f-문자열로 대원 이름(name)과 배터리(battery)를 "R1 배터리 80%"처럼 한 줄로 출력하세요. str()과 +를 쓰지 않아도 돼요.',
    cases: (v) => v.data.map(([name, battery]) => ({ label: `${name} · ${battery}`, world: pad(), inputs: { name, battery } })),
    checks: () => [check.output((inp) => [`${inp.name} 배터리 ${inp.battery}%`]), need('python', /\bf"|\bf'/, 'f"..." 형태의 f-문자열을 써 주세요.')],
    hints: ['배터리 자리에 이름이 나오지 않았나요?', 'f-문자열 안의 {} 에는 변수 이름을 그대로 써요.', 'print(f"{name} 배터리 {battery}%")'],
    why: '`{{key}}`처럼 f-문자열 안에 변수를 바로 넣어 str()과 + 없이 한 줄을 만들었어요.',
    learn: { text: '따옴표 앞에 f를 붙이면 {} 안에 변수나 식을 바로 넣을 수 있어요. 수를 str()로 바꾸고 +로 잇는 것보다 짧고 읽기 쉬워요.', code: { python: 'name = "R1"\nbattery = 80\nprint(f"{name} 배터리 {battery}%")\nprint(f"두 배: {battery * 2}")' } },
    code: { python: r`=name = mission.text("name")
=battery = mission.number("battery")
!print(f"{name} 배터리 {[[battery~~name]]}%")` },
  },
  {
    id: 'u13py2', langs: ['python'], version: 1, unit: 13, type: 'write', title: '리스트 내포로 두 배',
    concept: 'idiom', newConcept: '리스트 내포', prereq: ['순회'], review: ['순회'], baseLevel: 2,
    vars: { main: { lists: [[1, 2, 3], [10, 0]] }, review: { lists: [[5], [7, 8, 9, 10]] }, apply: { lists: [[0, 0, 1], [50, 25]] } },
    goal: '비용 목록(costs)의 값을 모두 두 배로 만든 새 목록을 리스트 내포 한 줄로 만들어 그대로 출력하세요. 예) [1, 2, 3] → [2, 4, 6]',
    cases: (v) => v.lists.map((costs, i) => ({ label: `목록 ${i + 1}`, world: pad(), inputs: { costs } })),
    checks: () => [check.output((inp) => [`[${inp.costs.map((c) => c * 2).join(', ')}]`]), need('python', /\[[^\]\n]+\bfor\b[^\]\n]+\bin\b[^\]\n]+\]/, '[식 for 변수 in 목록] 형태의 리스트 내포를 써 주세요.')],
    hints: ['값이 두 배가 됐나요?', '[c * 2 for c in costs] 는 "costs의 각 c에 대해 c * 2를 모은 목록"이에요.', 'doubled = [c * 2 for c in costs]'],
    why: '`{{key}}` 한 줄로 반복과 목록 만들기를 한 번에 했어요.',
    learn: { text: '리스트 내포는 for 반복으로 새 목록을 만드는 일을 한 줄로 써요. 끝에 if를 붙이면 조건에 맞는 것만 골라요.', code: { python: 'nums = [1, 2, 3, 4]\nprint([n * 10 for n in nums])          # [10, 20, 30, 40]\nprint([n for n in nums if n % 2 == 0]) # [2, 4]' } },
    code: { python: r`=costs = mission.numbers("costs")
!doubled = [c * [[2~~1]] for c in costs]
print(doubled)` },
  },
  {
    id: 'u13py3', langs: ['python'], version: 1, unit: 13, type: 'write', title: 'enumerate와 zip 명단',
    concept: 'idiom', newConcept: 'enumerate와 zip', prereq: ['순회', 'f-문자열'], review: ['순회'], baseLevel: 2,
    vars: { main: { data: [[['R1', 'R2'], [80, 45]], [['A', 'B', 'C'], [1, 2, 3]]] }, review: { data: [[['X'], [9]], [['P', 'Q'], [70, 7]]] }, apply: { data: [[['M1', 'M2', 'M3', 'M4'], [4, 3, 2, 1]], [['K'], [100]]] } },
    goal: '이름 목록과 배터리 목록을 짝지어 "1. R1 80"처럼 번호를 1부터 붙여 출력하세요. enumerate와 zip을 함께 써요.',
    cases: (v) => v.data.map(([names, batteries], i) => ({ label: `명단 ${i + 1}`, world: pad(), inputs: { names, batteries } })),
    checks: () => [check.output((inp) => inp.names.map((n, i) => `${i + 1}. ${n} ${inp.batteries[i]}`)), need('python', [/enumerate\(/, /zip\(/], 'enumerate와 zip을 함께 써 주세요.')],
    hints: ['번호가 0부터 시작하지 않았나요?', 'enumerate(..., start=1)로 번호 시작을 정할 수 있어요.', 'for i, (name, battery) in enumerate(zip(names, batteries), start=1):'],
    why: '`{{key}}`로 두 목록을 짝짓고 번호까지 붙여 인덱스 없이 명단을 만들었어요.',
    learn: { text: 'zip은 여러 목록을 같은 위치끼리 짝지어 주고, enumerate는 번호를 붙여 줘요. 인덱스를 직접 다루지 않아도 돼요.', code: { python: 'for i, (a, b) in enumerate(zip(["R1", "R2"], [80, 45]), start=1):\n    print(i, a, b)   # 1 R1 80 / 2 R2 45' } },
    code: { python: r`=names = mission.texts("names")
=batteries = mission.numbers("batteries")
!for i, (name, battery) in enumerate(zip(names, batteries), start=[[1~~0]]):
    print(f"{i}. {name} {battery}")` },
  },
  {
    id: 'u13py4', langs: ['python'], version: 1, unit: 13, type: 'fix', title: 'AI 코드 고치기: None이 나오는 정렬',
    concept: 'idiom', newConcept: null, prereq: ['정렬'], review: ['정렬'], baseLevel: 2,
    vars: { main: { lists: [[5, 9, 2], [1, 3]] }, review: { lists: [[4], [8, 8, 1]] }, apply: { lists: [[0, 10, 5], [7, 6]] } },
    goal: '무게를 큰 것부터 정렬한 목록을 출력해야 하는데, AI 코드는 None을 출력해요. 고쳐 보세요.',
    cases: (v) => v.lists.map((weights, i) => ({ label: `무게 ${i + 1}`, world: pad(), inputs: { weights } })),
    checks: () => [check.output((inp) => [`[${[...inp.weights].sort((a, b) => b - a).join(', ')}]`])],
    hints: ['None은 "아무 값도 없음"이에요. 어떤 함수가 아무것도 돌려주지 않을까요?', 'list.sort()는 목록 자체를 바꾸고 None을 돌려줘요. sorted()는 정렬된 새 목록을 돌려줘요.', 'result = sorted(weights, reverse=True)'],
    why: '`{{key}}`처럼 새 목록을 돌려주는 sorted를 써서 정렬 결과를 받았어요.',
    code: { python: r`# AI 제안: 무게를 큰 것부터 정렬해 출력해요
weights = mission.numbers("weights")
result = [[sorted(weights, reverse=True)~~weights.sort(reverse=True)]]
print(result)` },
  },
  {
    id: 'u13py5', langs: ['python'], version: 1, unit: 13, type: 'final', title: '종합 탐험: 한 줄 보고서',
    concept: 'idiom', newConcept: null, prereq: ['f-문자열', '리스트 내포', 'enumerate와 zip'], review: ['f-문자열', '리스트 내포', 'enumerate와 zip'], baseLevel: 3,
    vars: {
      main: { data: [[['R1', 'R2', 'R3'], [80, 20, 35], 40], [['A', 'B'], [90, 91], 50]] },
      review: { data: [[['X', 'Y', 'Z'], [1, 2, 3], 3], [['P'], [0], 1]] },
      apply: { data: [[['M1', 'M2', 'M3', 'M4'], [10, 60, 5, 70], 50], [['K1', 'K2'], [50, 49], 50]] },
    },
    goal: '배터리가 기준(limit)보다 낮은 대원 이름을 리스트 내포와 zip으로 모으고, f-문자열로 "충전 필요 2명: R2, R3"처럼 한 줄 보고서를 출력하세요. 없으면 "충전 필요 0명: 없음".',
    cases: (v) => v.data.map(([names, batteries, limit], i) => ({ label: `사례 ${i + 1} · 기준 ${limit}`, world: pad(), inputs: { names, batteries, limit } })),
    checks: () => [
      check.output((inp) => { const low = inp.names.filter((_, i) => inp.batteries[i] < inp.limit); return [low.length ? `충전 필요 ${low.length}명: ${low.join(', ')}` : '충전 필요 0명: 없음']; }),
      need('python', [/\[[^\]\n]+\bfor\b[^\]\n]+\bin\b[^\]\n]+\]/, /\bf"|\bf'/], '리스트 내포와 f-문자열을 써 주세요.'),
    ],
    hints: ['기준과 같은 대원을 포함하지 않았나요? "낮은"은 < 예요.', '[name for name, battery in zip(names, batteries) if battery < limit]', 'f"충전 필요 {len(low)}명: {\', \'.join(low)}" — 목록이 비었으면 따로 처리해요.'],
    why: '`{{key}}` 한 줄로 조건에 맞는 대원을 모아 짧고 분명한 보고서를 만들었어요.',
    code: { python: r`=names = mission.texts("names")
=batteries = mission.numbers("batteries")
=limit = mission.number("limit")
?리스트 내포와 zip으로 배터리가 기준보다 낮은 대원 이름을 모아요
!low = [name for name, battery in zip(names, batteries) if battery < [[limit~~0]]]
?f-문자열로 한 줄 보고서 (없으면 "없음")
if low:
    print(f"충전 필요 {len(low)}명: {', '.join(low)}")
else:
    print("충전 필요 0명: 없음")` },
  },

  // ───────────── JavaScript ─────────────
  {
    id: 'u13js1', langs: ['javascript'], version: 1, unit: 13, type: 'write', title: '템플릿 문자열 보고',
    concept: 'idiom', newConcept: '템플릿 문자열', prereq: ['수와 문자열'], review: ['수와 문자열'], baseLevel: 1,
    vars: { main: { data: [['R1', 80], ['ZETA', 5]] }, review: { data: [['BETA', 55], ['X', 100]] }, apply: { data: [['M7', 0], ['OMEGA', 42]] } },
    goal: '템플릿 문자열(백틱 `)로 대원 이름(name)과 배터리(battery)를 "R1 배터리 80%"처럼 한 줄로 출력하세요.',
    cases: (v) => v.data.map(([name, battery]) => ({ label: `${name} · ${battery}`, world: pad(), inputs: { name, battery } })),
    checks: () => [check.output((inp) => [`${inp.name} 배터리 ${inp.battery}%`]), need('javascript', /`[^`]*\$\{/, '백틱(`)과 ${...}를 쓰는 템플릿 문자열로 써 주세요.')],
    hints: ['배터리 자리에 이름이 나오지 않았나요?', '`...` 안의 ${} 에 변수 이름을 그대로 써요.', 'console.log(`${name} 배터리 ${battery}%`);'],
    why: '`{{key}}`처럼 템플릿 문자열 안에 변수를 바로 넣어 +로 잇지 않고 한 줄을 만들었어요.',
    learn: { text: '백틱(`)으로 감싼 문자열에서는 ${} 안에 변수나 식을 바로 넣을 수 있어요. 여러 줄 문자열도 쓸 수 있어요.', code: { javascript: 'const name = "R1";\nconst battery = 80;\nconsole.log(`${name} 배터리 ${battery}%`);\nconsole.log(`두 배: ${battery * 2}`);' } },
    code: { javascript: L('=const name = mission.text("name");', '=const battery = mission.number("battery");', '!console.log(`${name} 배터리 ${[[battery~~name]]}%`);') },
  },
  {
    id: 'u13js2', langs: ['javascript'], version: 1, unit: 13, type: 'write', title: '화살표 함수 계산기',
    concept: 'idiom', newConcept: '화살표 함수', prereq: ['반환값'], review: ['반환값'], baseLevel: 2,
    vars: { main: { data: [[80, 30], [50, 50]] }, review: { data: [[9, 4], [100, 1]] }, apply: { data: [[60, 15], [33, 0]] } },
    goal: '남은 전력을 계산하는 화살표 함수 remaining을 만들어 "남은 전력: 50"처럼 출력하세요.',
    cases: (v) => v.data.map(([battery, cost], i) => ({ label: `사례 ${i + 1}`, world: pad(), inputs: { battery, cost } })),
    checks: () => [check.output((inp) => [`남은 전력: ${inp.battery - inp.cost}`]), need('javascript', /=>/, '화살표 함수(=>)로 만들어 주세요.')],
    hints: ['결과가 더한 값이 나오지 않았나요?', '화살표 함수는 (매개변수) => 식 이에요. 식의 값이 그대로 돌아와요.', 'const remaining = (battery, cost) => battery - cost;'],
    why: '`{{key}}` 한 줄로 함수를 만들어 return 없이 계산 결과를 돌려받았어요.',
    learn: { text: '화살표 함수는 function을 짧게 쓰는 방법이에요. 몸통이 식 하나면 그 값이 자동으로 돌아와요.', code: { javascript: 'const double = (x) => x * 2;\nconsole.log(double(21));   // 42\nconst add = (a, b) => a + b;' } },
    code: { javascript: L('=const battery = mission.number("battery");', '=const cost = mission.number("cost");', '!const remaining = (b, c) => b [[-~~+]] c;', 'console.log("남은 전력: " + remaining(battery, cost));') },
  },
  {
    id: 'u13js3', langs: ['javascript'], version: 1, unit: 13, type: 'write', title: 'filter와 map',
    concept: 'idiom', newConcept: 'filter와 map', prereq: ['화살표 함수', '순회'], review: ['화살표 함수'], baseLevel: 2,
    vars: { main: { data: [[[5, 12, 8, 20], 10], [[1, 2, 3], 3]] }, review: { data: [[[40, 4], 40], [[9, 9, 10], 9]] }, apply: { data: [[[0, 7, 14], 7], [[100, 30, 3], 50]] } },
    goal: '비용 목록(costs)에서 기준(limit) 이하만 골라(filter) 두 배로 만든(map) 결과를 "2배: 10, 16"처럼 출력하세요.',
    cases: (v) => v.data.map(([costs, limit], i) => ({ label: `사례 ${i + 1} · 기준 ${limit}`, world: pad(), inputs: { costs, limit } })),
    checks: () => [check.output((inp) => [`2배: ${inp.costs.filter((c) => c <= inp.limit).map((c) => c * 2).join(', ')}`]), need('javascript', [/\.filter\(/, /\.map\(/], 'filter와 map을 써 주세요.')],
    hints: ['기준과 같은 값도 골랐나요? "이하"는 <= 예요.', 'costs.filter(조건).map(바꾸는 식) 처럼 이어서 써요.', 'costs.filter((c) => c <= limit).map((c) => c * 2).join(", ")'],
    why: '`{{key}}`처럼 고르기와 바꾸기를 이어 붙여 반복문 없이 결과를 만들었어요.',
    learn: { text: 'filter는 조건이 참인 값만 남긴 새 배열을, map은 값마다 식을 적용한 새 배열을 돌려줘요. 화살표 함수와 함께 이어서 쓰면 짧아요.', code: { javascript: 'const nums = [1, 2, 3, 4];\nconsole.log(nums.filter((n) => n % 2 === 0));   // [2, 4]\nconsole.log(nums.map((n) => n * 10));            // [10, 20, 30, 40]' } },
    code: { javascript: L('=const costs = mission.numbers("costs");', '=const limit = mission.number("limit");', '!const result = costs.filter((c) => c [[<=~~<]] limit).map((c) => c * 2);', 'console.log("2배: " + result.join(", "));') },
  },
  {
    id: 'u13js4', langs: ['javascript'], version: 1, unit: 13, type: 'fix', title: 'AI 코드 고치기: 글자 순으로 정렬돼요',
    concept: 'idiom', newConcept: null, prereq: ['정렬', '화살표 함수'], review: ['정렬'], baseLevel: 2,
    vars: { main: { lists: [[10, 9, 100, 2], [5, 30, 4]] }, review: { lists: [[21, 3], [8, 80, 800, 9]] }, apply: { lists: [[1000, 20], [15, 150, 2]] } },
    goal: '무게를 작은 것부터 정렬해 "정렬: 2 9 10 100"처럼 출력해야 하는데, AI 코드는 10이 9보다 앞에 와요. 고쳐 보세요.',
    cases: (v) => v.lists.map((weights, i) => ({ label: `무게 ${i + 1}`, world: pad(), inputs: { weights } })),
    checks: () => [check.output((inp) => [`정렬: ${[...inp.weights].sort((a, b) => a - b).join(' ')}`])],
    hints: ['"10"과 "9"를 글자로 비교하면 어느 쪽이 앞일까요?', 'sort()에 비교 함수를 주지 않으면 값을 문자열로 바꿔 사전 순으로 정렬해요.', 'weights.sort((a, b) => a - b);'],
    why: '`{{key}}`로 비교 함수를 넣어 숫자 크기대로 정렬했어요.',
    code: { javascript: L('// AI 제안: 무게를 작은 것부터 정렬해요', 'const weights = mission.numbers("weights");', '[[weights.sort((a, b) => a - b);~~weights.sort();]]', 'console.log("정렬: " + weights.join(" "));') },
  },
  {
    id: 'u13js5', langs: ['javascript'], version: 1, unit: 13, type: 'final', title: '종합 탐험: reduce 보고서',
    concept: 'idiom', newConcept: null, prereq: ['템플릿 문자열', '화살표 함수', 'filter와 map'], review: ['템플릿 문자열', '화살표 함수', 'filter와 map'], baseLevel: 3,
    vars: {
      main: { lists: [[10, 25, 5], [7, 7, 7, 7]] },
      review: { lists: [[100], [3, 1, 4, 1, 5]] },
      apply: { lists: [[20, 0, 30], [9, 99]] },
    },
    goal: '구역 비용 목록(costs)에서 첫 구역과 나머지를 구조 분해로 나누고, reduce로 합계를 구해 템플릿 문자열로 "첫 구역 10, 나머지 2곳, 합계 40"처럼 출력하세요.',
    cases: (v) => v.lists.map((costs, i) => ({ label: `구역 ${costs.length}곳`, world: pad(), inputs: { costs } })),
    checks: () => [
      check.output((inp) => [`첫 구역 ${inp.costs[0]}, 나머지 ${inp.costs.length - 1}곳, 합계 ${inp.costs.reduce((a, b) => a + b, 0)}`]),
      need('javascript', [/\.reduce\(/, /\[\s*\w+\s*,\s*\.\.\.\w+\s*\]/, /`[^`]*\$\{/], 'reduce, 구조 분해 [첫, ...나머지], 템플릿 문자열을 써 주세요.'),
    ],
    hints: ['합계의 시작값을 0으로 줬나요?', 'const [first, ...rest] = costs; 는 첫 값과 나머지 배열로 나눠요.', 'const total = costs.reduce((sum, c) => sum + c, 0);'],
    why: '`{{key}}`처럼 배열 기능을 조합해 반복문 없이 보고서를 만들었어요.',
    code: { javascript: L('=const costs = mission.numbers("costs");', '?첫 구역과 나머지를 구조 분해로 나눠요', 'const [first, ...rest] = costs;', '?reduce로 합계를 구해요 (시작값 0)', '!const total = costs.reduce((sum, c) => sum + c, [[0~~first]]);', '?템플릿 문자열로 한 줄 보고서', 'console.log(`첫 구역 ${first}, 나머지 ${rest.length}곳, 합계 ${total}`);') },
  },

  // ───────────── Java ─────────────
  {
    id: 'u13jv1', langs: ['java'], version: 1, unit: 13, type: 'write', title: 'StringBuilder 명령 기록',
    concept: 'idiom', newConcept: 'StringBuilder', prereq: ['순회'], review: ['순회'], baseLevel: 1,
    vars: { main: { lists: [['F', 'F', 'R'], ['L']] }, review: { lists: [['R', 'R'], ['F', 'L', 'F', 'R']] }, apply: { lists: [['F'], ['L', 'L', 'L']] } },
    goal: '명령 목록(cmds)을 StringBuilder로 이어 붙여 "기록: F-F-R"처럼 출력하세요.',
    cases: (v) => v.lists.map((cmds, i) => ({ label: `명령 ${cmds.length}개`, world: pad(), inputs: { cmds } })),
    checks: () => [check.output((inp) => [`기록: ${inp.cmds.join('-')}`]), need('java', /StringBuilder/, 'StringBuilder를 써 주세요.')],
    hints: ['맨 앞이나 맨 뒤에 "-"가 붙지 않았나요?', '두 번째 명령부터 앞에 "-"를 붙여요. sb.length() > 0 으로 확인할 수 있어요.', 'if (sb.length() > 0) sb.append("-"); sb.append(c);'],
    why: '`{{key}}`처럼 StringBuilder에 이어 붙여서 문자열을 매번 새로 만들지 않았어요.',
    learn: { text: '문자열을 +로 계속 이으면 매번 새 문자열이 만들어져요. StringBuilder는 하나의 버퍼에 append로 이어 붙이고, 마지막에 toString()으로 꺼내요.', code: { java: 'StringBuilder sb = new StringBuilder();\nsb.append("F");\nsb.append("-");\nsb.append("R");\nSystem.out.println(sb.toString());   // F-R' } },
    code: { java: r`=ArrayList<String> cmds = mission.texts("cmds");
StringBuilder sb = new StringBuilder();
for (String c : cmds) {
    if (sb.length() > [[0~~-1]]) {
        sb.append("-");
    }
!    sb.append(c);
}
System.out.println("기록: " + sb.toString());` },
  },
  {
    id: 'u13jv2', langs: ['java'], version: 1, unit: 13, type: 'write', title: '향상된 for와 삼항 연산자',
    concept: 'idiom', newConcept: '삼항 연산자', prereq: ['조건 분기', '순회'], review: ['조건 분기'], baseLevel: 2,
    vars: { main: { data: [[[80, 20, 50], 50], [[1], 2]] }, review: { data: [[[70, 69], 70], [[100, 0, 99], 99]] }, apply: { data: [[[30, 60], 45], [[5, 5], 5]] } },
    goal: '배터리 목록을 향상된 for로 돌면서 기준(limit) 이상이면 "충분", 아니면 "부족"을 삼항 연산자로 골라 출력하세요.',
    cases: (v) => v.data.map(([batteries, limit], i) => ({ label: `사례 ${i + 1} · 기준 ${limit}`, world: pad(), inputs: { batteries, limit } })),
    checks: () => [check.output((inp) => inp.batteries.map((b) => (b >= inp.limit ? '충분' : '부족'))), need('java', [/\?[^:;]+:/, /for\s*\(\s*\w+\s+\w+\s*:/], '향상된 for(타입 변수 : 목록)와 삼항 연산자(조건 ? 값1 : 값2)를 써 주세요.')],
    hints: ['기준과 같은 값이 "부족"으로 나오지 않았나요?', '조건 ? 참일 때 값 : 거짓일 때 값', 'System.out.println(b >= limit ? "충분" : "부족");'],
    why: '`{{key}}` 한 줄로 if-else 없이 두 값 중 하나를 골랐어요.',
    learn: { text: '삼항 연산자 "조건 ? 값1 : 값2"는 조건이 참이면 값1, 거짓이면 값2가 돼요. 향상된 for는 인덱스 없이 목록의 값을 하나씩 꺼내요.', code: { java: 'for (int b : List.of(80, 20)) {\n    String s = b >= 50 ? "충분" : "부족";\n    System.out.println(s);\n}' } },
    code: { java: r`=ArrayList<Integer> batteries = mission.numbers("batteries");
=int limit = mission.number("limit");
for (int b : batteries) {
!    System.out.println(b [[>=~~>]] limit ? "충분" : "부족");
}` },
  },
  {
    id: 'u13jv3', langs: ['java'], version: 1, unit: 13, type: 'write', title: 'switch로 명령 실행',
    concept: 'idiom', newConcept: 'switch 문', prereq: ['조건 분기', '순회'], review: ['조건 분기'], baseLevel: 2,
    vars: {
      main: { data: [[3, 4, ['F', 'F', 'R', 'F']], [3, 3, ['R', 'F', 'F', 'L', 'F']]] },
      review: { data: [[2, 5, ['F', 'F', 'F', 'F']], [3, 3, ['R', 'F', 'L', 'F', 'R', 'F']]] },
      apply: { data: [[4, 4, ['F', 'R', 'F', 'F', 'L', 'F']], [2, 2, ['R', 'F', 'L', 'F']]] },
    },
    goal: '명령 목록(cmds)을 하나씩 switch로 실행하세요. "F"는 전진, "R"은 오른쪽으로 돌기, "L"은 왼쪽으로 돌기예요.',
    cases: (v) => v.data.map(([rows, cols, cmds], i) => ({ label: `명령 ${cmds.join('')}`, world: commandWorld(rows, cols, cmds), inputs: { cmds } })),
    checks: () => [check.reach(), need('java', /switch\s*\(/, 'switch 문을 써 주세요.')],
    hints: ['로봇이 엉뚱한 쪽으로 돌았나요? 각 case에 맞는 명령을 연결했는지 보세요.', 'case마다 끝에 break를 써야 아래 case로 넘어가지 않아요.', 'switch (c) { case "F": robot.move(); break; case "R": robot.turnRight(); break; case "L": robot.turnLeft(); break; }'],
    why: '`{{key}}`처럼 switch로 명령마다 할 일을 나눠서 순서대로 실행했어요.',
    learn: { text: 'switch는 값에 따라 여러 갈래 중 하나로 가요. case마다 할 일을 쓰고 break로 끝내요. Java의 switch는 문자열 값도 쓸 수 있어요.', code: { java: 'switch (cmd) {\n    case "F":\n        robot.move();\n        break;\n    case "R":\n        robot.turnRight();\n        break;\n    default:\n        break;\n}' } },
    code: { java: r`=ArrayList<String> cmds = mission.texts("cmds");
for (String c : cmds) {
!    switch (c) {
        case "F":
            robot.move();
            break;
        case "R":
            robot.[[turnRight~~turnLeft]]();
            break;
        case "L":
            robot.turnLeft();
            break;
        default:
            break;
    }
}` },
  },
  {
    id: 'u13jv4', langs: ['java'], version: 1, unit: 13, type: 'fix', title: 'AI 코드 고치기: 같은데 다르대요 (==)',
    concept: 'idiom', newConcept: null, prereq: ['switch 문', '조건 분기'], review: ['조건 분기'], baseLevel: 2,
    vars: { main: { cmds: [['F', 'F', 'F'], ['F', 'F']] }, review: { cmds: [['F'], ['F', 'F', 'F', 'F']] }, apply: { cmds: [['F', 'F'], ['F', 'F', 'F', 'F', 'F']] } },
    goal: '명령이 "F"일 때마다 전진해야 하는데, AI 코드는 로봇이 한 칸도 움직이지 않아요. 고쳐 보세요.',
    cases: (v) => v.cmds.map((cmds, i) => ({ label: `F ${cmds.length}번`, world: corridor(cmds.length + 1), inputs: { cmds } })),
    checks: () => [check.reach()],
    hints: ['명령은 분명 "F"인데 if 조건이 참이 되지 않아요. 비교 방법을 보세요.', 'Java에서 == 는 문자열의 "내용"이 아니라 "같은 객체인지"를 비교해요.', 'if (c.equals("F")) 처럼 equals로 내용을 비교해요.'],
    why: '`{{key}}`로 문자열 내용을 비교해서 명령을 제대로 알아들었어요.',
    code: { java: r`// AI 제안: 명령이 "F"면 전진해요
ArrayList<String> cmds = mission.texts("cmds");
for (String c : cmds) {
    if ([[c.equals("F")~~c == "F"]]) {
        robot.move();
    }
}` },
  },
  {
    id: 'u13jv5', langs: ['java'], version: 1, unit: 13, type: 'final', title: '종합 탐험: 명령 실행기와 기록',
    concept: 'idiom', newConcept: null, prereq: ['StringBuilder', '삼항 연산자', 'switch 문'], review: ['StringBuilder', '삼항 연산자', 'switch 문'], baseLevel: 3,
    vars: {
      main: { data: [[3, 4, ['F', 'R', 'F', 'L', 'F']], [3, 3, ['F', 'X', 'F', 'R']]] },
      review: { data: [[2, 3, ['F', 'F']], [3, 3, ['R', 'F', 'F', 'L', 'Q']]] },
      apply: { data: [[3, 5, ['F', 'F', 'R', 'F', 'L', 'F', 'F']], [2, 2, ['Z']]] },
    },
    goal: '명령 목록을 switch로 실행하세요(F 전진, R 오른쪽, L 왼쪽). 모르는 명령은 건너뛰어요. 실행한 명령만 StringBuilder로 "실행: F-R-F"처럼 기록하고, 마지막에 "회전 2번" 또는 회전이 없으면 "회전 없음"을 출력하세요.',
    cases: (v) => v.data.map(([rows, cols, cmds]) => ({ label: `명령 ${cmds.join('')}`, world: commandWorld(rows, cols, cmds.filter((c) => 'FRL'.includes(c))), inputs: { cmds } })),
    checks: () => [
      check.reach(),
      check.output((inp) => { const ok = inp.cmds.filter((c) => 'FRL'.includes(c)); const turns = ok.filter((c) => c !== 'F').length; return [`실행: ${ok.join('-')}`, turns > 0 ? `회전 ${turns}번` : '회전 없음']; }),
      need('java', [/switch\s*\(/, /StringBuilder/], 'switch와 StringBuilder를 써 주세요.'),
    ],
    hints: ['모르는 명령(X, Q 등)까지 기록하지 않았나요?', 'switch의 default에서는 아무것도 하지 않고, 아는 명령의 case에서만 기록에 붙여요.', '회전 수는 R과 L을 실행할 때 1씩 세요. 출력은 삼항 연산자로 고를 수 있어요.'],
    why: '`{{key}}`처럼 switch와 StringBuilder를 함께 써서 실행과 기록을 깔끔하게 나눴어요.',
    code: { java: r`=ArrayList<String> cmds = mission.texts("cmds");
?실행한 명령만 기록하고 회전 수를 세요
StringBuilder log = new StringBuilder();
int turns = 0;
for (String c : cmds) {
    boolean known = true;
!    switch (c) {
        case "F":
            robot.move();
            break;
        case "R":
            robot.turnRight();
            turns++;
            break;
        case "L":
            robot.turnLeft();
            turns++;
            break;
        default:
            known = [[false~~true]];
            break;
    }
    if (known) {
        if (log.length() > 0) {
            log.append("-");
        }
        log.append(c);
    }
}
?기록과 회전 수를 출력해요
System.out.println("실행: " + log.toString());
System.out.println(turns > 0 ? "회전 " + turns + "번" : "회전 없음");` },
  },

  // ───────────── C++ ─────────────
  {
    id: 'u13cp1', langs: ['cpp'], version: 1, unit: 13, type: 'write', title: '참조로 충전하기',
    concept: 'idiom', newConcept: '참조(&)', prereq: ['매개변수'], review: ['매개변수', '값 갱신'], baseLevel: 1, scope: 'program',
    vars: { main: { data: [[30, 20], [0, 100]] }, review: { data: [[55, 5], [90, 10]] }, apply: { data: [[1, 1], [40, 60]] } },
    goal: '배터리를 직접 바꾸는 함수 charge(배터리, 충전량)를 참조(&)로 만들어, 충전한 뒤 "충전 후: 50"처럼 출력하세요.',
    cases: (v) => v.data.map(([battery, amount], i) => ({ label: `사례 ${i + 1} · +${amount}`, world: pad(), inputs: { battery, amount } })),
    checks: () => [check.output((inp) => [`충전 후: ${inp.battery + inp.amount}`]), need('cpp', /int\s*&\s*\w+/, '매개변수를 참조(int& 이름)로 받아 주세요.')],
    hints: ['충전 후 값이 처음 값 그대로인가요?', '매개변수를 그냥 int로 받으면 복사본이 바뀌어요. 원래 변수를 바꾸려면 &를 붙여요.', 'void charge(int& battery, int amount) { battery = battery + amount; }'],
    why: '`{{key}}`처럼 참조로 받아서 함수 안에서 원래 변수를 직접 바꿨어요.',
    learn: { text: '매개변수 타입 뒤에 &를 붙이면 참조가 돼요. 복사본이 아니라 원래 변수를 가리키므로, 함수 안에서 바꾸면 부른 쪽 변수도 바뀌어요.', code: { cpp: 'void addOne(int& x) {\n    x = x + 1;\n}\n\nint main() {\n    int n = 5;\n    addOne(n);\n    std::cout << n << \'\\n\';   // 6\n}' } },
    code: { cpp: r`void charge(int[[&~~]] battery, int amount) {
!    battery = battery + amount;
}

=int main() {
=    int battery = mission.number("battery");
=    int amount = mission.number("amount");
    charge(battery, amount);
    std::cout << "충전 후: " << battery << '\n';
=}` },
  },
  {
    id: 'u13cp2', langs: ['cpp'], version: 1, unit: 13, type: 'write', title: '참조로 목록 고치기',
    concept: 'idiom', newConcept: '범위 기반 for와 참조', prereq: ['참조(&)', '순회'], review: ['순회'], baseLevel: 2,
    vars: { main: { lists: [[1, 2, 3], [10]] }, review: { lists: [[0, 5], [7, 7, 7]] }, apply: { lists: [[4, 3, 2, 1], [50, 25]] } },
    goal: '범위 기반 for에서 참조로 목록의 값을 모두 두 배로 바꾼 뒤 "두 배: 2 4 6"처럼 출력하세요.',
    cases: (v) => v.lists.map((costs, i) => ({ label: `목록 ${i + 1}`, world: pad(), inputs: { costs } })),
    checks: () => [check.output((inp) => [`두 배: ${inp.costs.map((c) => c * 2).join(' ')}`]), need('cpp', /for\s*\(\s*int\s*&\s*\w+\s*:/, 'for (int& 이름 : 목록) 형태로 써 주세요.')],
    hints: ['값이 그대로 나오지 않았나요?', 'for (int c : costs) 의 c는 복사본이에요. &를 붙이면 목록의 칸 자체를 바꿔요.', 'for (int& c : costs) { c = c * 2; }'],
    why: '`{{key}}`로 목록의 칸을 직접 가리켜서 값을 바꿨어요.',
    learn: { text: '범위 기반 for에서 변수에 &를 붙이면 목록의 원소 자체를 가리켜요. 그래서 반복 안에서 바꾸면 목록이 바뀌어요. 읽기만 할 때는 const를 붙여요.', code: { cpp: 'std::vector<int> v = {1, 2, 3};\nfor (int& x : v) x = x * 10;   // v는 10 20 30\nfor (const int& x : v) std::cout << x << \' \';' } },
    code: { cpp: r`=std::vector<int> costs = mission.numbers("costs");
!for (int[[&~~]] c : costs) {
    c = c * 2;
}
std::cout << "두 배:";
for (int c : costs) {
    std::cout << " " << c;
}
std::cout << '\n';` },
  },
  {
    id: 'u13cp3', langs: ['cpp'], version: 1, unit: 13, type: 'write', title: '람다로 정렬하기',
    concept: 'idiom', newConcept: '람다와 std::sort', prereq: ['정렬', '반환값'], review: ['정렬'], baseLevel: 2,
    vars: { main: { lists: [[5, 2, 9, 3], [1, 10]] }, review: { lists: [[8, 8, 1], [7]] }, apply: { lists: [[0, 100, 50], [3, 2, 1, 4]] } },
    goal: 'std::sort에 람다를 넘겨 무게를 큰 것부터 정렬하고 "내림차순: 9 5 3 2"처럼 출력하세요.',
    cases: (v) => v.lists.map((weights, i) => ({ label: `무게 ${i + 1}`, world: pad(), inputs: { weights } })),
    checks: () => [check.output((inp) => [`내림차순: ${[...inp.weights].sort((a, b) => b - a).join(' ')}`]), need('cpp', /\[[^\]]*\]\s*\(/, '람다([](int a, int b) { ... })를 써 주세요.')],
    hints: ['작은 것부터 나오지 않았나요?', '람다는 "a가 b보다 앞에 와야 하면 true"를 돌려줘요.', 'std::sort(w.begin(), w.end(), [](int a, int b) { return a > b; });'],
    why: '`{{key}}`처럼 정렬 기준을 람다로 바로 넘겨 내림차순을 만들었어요.',
    learn: { text: '람다는 이름 없는 작은 함수예요. [](매개변수) { 몸통 } 형태로 쓰고, std::sort 같은 함수에 정렬 기준으로 넘길 수 있어요.', code: { cpp: 'std::vector<int> v = {3, 1, 2};\nstd::sort(v.begin(), v.end(), [](int a, int b) { return a > b; });\n// v는 3 2 1' } },
    code: { cpp: r`=std::vector<int> weights = mission.numbers("weights");
!std::sort(weights.begin(), weights.end(), [](int a, int b) { return a [[>~~<]] b; });
std::cout << "내림차순:";
for (int w : weights) {
    std::cout << " " << w;
}
std::cout << '\n';` },
  },
  {
    id: 'u13cp4', langs: ['cpp'], version: 1, unit: 13, type: 'fix', title: 'AI 코드 고치기: 바뀌지 않는 목록',
    concept: 'idiom', newConcept: null, prereq: ['참조(&)'], review: ['참조(&)'], baseLevel: 2, scope: 'program',
    vars: { main: { data: [[[1, 2, 3], 10], [[5], 1]] }, review: { data: [[[0, 0], 7], [[9, 8, 7], 2]] }, apply: { data: [[[100], 100], [[3, 6], 3]] } },
    goal: '모든 비용에 추가 비용(extra)을 더한 뒤 "비용: 11 12 13"처럼 출력해야 하는데, AI 코드는 목록이 그대로예요. 고쳐 보세요.',
    cases: (v) => v.data.map(([costs, extra], i) => ({ label: `사례 ${i + 1} · +${extra}`, world: pad(), inputs: { costs, extra } })),
    checks: () => [check.output((inp) => [`비용: ${inp.costs.map((c) => c + inp.extra).join(' ')}`])],
    hints: ['함수 안에서는 바뀌었는데 main에서는 그대로예요. 함수가 무엇을 받았을까요?', '목록을 그냥 받으면 복사본이 만들어져요.', '매개변수를 std::vector<int>& costs 처럼 참조로 받아요.'],
    why: '`{{key}}`로 원래 목록을 참조해서 함수 안의 변경이 main에도 남았어요.',
    code: { cpp: r`// AI 제안: 모든 비용에 추가 비용을 더해요
void addAll([[std::vector<int>& costs~~std::vector<int> costs]], int extra) {
    for (size_t i = 0; i < costs.size(); i++) {
        costs[i] = costs[i] + extra;
    }
}

int main() {
    std::vector<int> costs = mission.numbers("costs");
    addAll(costs, mission.number("extra"));
    std::cout << "비용:";
    for (int c : costs) {
        std::cout << " " << c;
    }
    std::cout << '\n';
}` },
  },
  {
    id: 'u13cp5', langs: ['cpp'], version: 1, unit: 13, type: 'final', title: '종합 탐험: 대원 순위표',
    concept: 'idiom', newConcept: null, prereq: ['참조(&)', '범위 기반 for와 참조', '람다와 std::sort'], review: ['참조(&)', '람다와 std::sort'], baseLevel: 3, scope: 'program',
    vars: {
      main: { data: [[['R1', 'R2', 'R3'], [50, 90, 70]], [['A', 'B'], [10, 10]]] },
      review: { data: [[['X', 'Y', 'Z'], [1, 3, 2]], [['P'], [99]]] },
      apply: { data: [[['M1', 'M2', 'M3', 'M4'], [5, 50, 50, 20]], [['K1', 'K2'], [0, 1]]] },
    },
    goal: '대원(이름, 배터리) 구조체 목록을 만들고, 모든 대원의 배터리에 10을 참조로 더한 뒤, 람다로 배터리 큰 순서(같으면 원래 순서)로 정렬해 "1위 R2 100"처럼 출력하세요.',
    cases: (v) => v.data.map(([names, batteries], i) => ({ label: `사례 ${i + 1} · 대원 ${names.length}명`, world: pad(), inputs: { names, batteries } })),
    checks: () => [
      check.output((inp) => inp.names.map((n, i) => ({ n, b: inp.batteries[i] + 10, i })).sort((a, b) => b.b - a.b || a.i - b.i).map((x, k) => `${k + 1}위 ${x.n} ${x.b}`)),
      need('cpp', [/(struct|class)\s+\w+/, /\[[^\]]*\]\s*\(/, /&\s*\w+\s*:/], '구조체, 람다, 참조를 쓰는 범위 기반 for를 써 주세요.'),
    ],
    hints: ['배터리가 같은 대원의 순서가 바뀌지 않았나요? 원래 순서를 지키는 정렬을 써요.', 'for (Rover& r : team) r.battery += 10; 처럼 참조로 바꿔요.', 'std::stable_sort(team.begin(), team.end(), [](const Rover& a, const Rover& b) { return a.battery > b.battery; });'],
    why: '`{{key}}`처럼 참조, 람다, 구조체를 조합해서 순위표를 만들었어요.',
    code: { cpp: r`struct Rover {
    std::string name;
    int battery;
};

=int main() {
=    std::vector<std::string> names = mission.texts("names");
=    std::vector<int> batteries = mission.numbers("batteries");
?    대원 목록을 만들어요
    std::vector<Rover> team;
    for (size_t i = 0; i < names.size(); i++) {
        team.push_back({names[i], batteries[i]});
    }
?    참조로 모든 대원의 배터리에 10을 더해요
    for (Rover& r : team) {
        r.battery = r.battery + 10;
    }
?    배터리 큰 순서로 정렬해요 (같으면 원래 순서)
!    std::stable_sort(team.begin(), team.end(), [](const Rover& a, const Rover& b) { return a.battery [[>~~<]] b.battery; });
?    순위표를 출력해요
    for (size_t i = 0; i < team.size(); i++) {
        std::cout << i + 1 << "위 " << team[i].name << " " << team[i].battery << '\n';
    }
=}` },
  },
];
