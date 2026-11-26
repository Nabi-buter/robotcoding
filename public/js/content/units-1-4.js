// 1~4단원 미션
// 코드 표기법은 core/levels.js 참고. 코드 문자열은 String.raw로 써서 '\n'이 그대로 남게 한다.
import { check } from '../core/grading.js';
import { corridor, pad, fork } from '../core/world.js';

const r = String.raw;
const TF = (v, lang) => (lang === 'python' ? (v ? 'True' : 'False') : (v ? 'true' : 'false'));

export const UNITS_1_4 = [
  // ───────────────────────── 1. 통신 켜기 ─────────────────────────
  {
    id: 'u1m1', version: 1, unit: 1, type: 'write', title: '첫 통신',
    concept: 'output', newConcept: '문자열 출력', prereq: [], review: [], baseLevel: 1,
    vars: { main: { name: '별빛', placeholder: '탐험가' }, review: { name: '새벽', placeholder: '새싹' }, apply: { name: '번개', placeholder: '로봇' } },
    goal: '로봇이 "호출명: (내 호출명)"을 말하게 하세요.',
    cases: () => [{ label: '통신 시험', world: pad(), inputs: {} }],
    checks: () => [check.changedFrom((v) => `호출명: ${v.placeholder}`)],
    hints: [
      '로봇 말풍선에 나온 글자는 코드의 어느 부분과 똑같나요?',
      '따옴표(") 안의 글자가 그대로 출력돼요. 따옴표 안만 바꿔 보세요.',
      { python: 'print("글자")는 괄호 안 따옴표 속 글자를 한 줄 출력해요.', javascript: 'console.log("글자");는 따옴표 속 글자를 한 줄 출력해요.', java: 'System.out.println("글자");는 따옴표 속 글자를 한 줄 출력해요.', cpp: "std::cout << \"글자\" << '\\n';은 따옴표 속 글자를 출력하고 '\\n'으로 줄을 바꿔요." },
    ],
    why: '`{{key}}`가 따옴표 안의 글자를 그대로 출력해서 로봇 말풍선에 내 호출명이 나타났어요.',
    learn: {
      text: '출력문은 따옴표 안의 글자(문자열)를 화면에 보여 줘요. 이 게임에서는 출력한 글자가 로봇의 말풍선으로 나타나요.',
      code: { python: 'print("출발")', javascript: 'console.log("출발");', java: 'System.out.println("출발");', cpp: "std::cout << \"출발\" << '\\n';" },
      note: { java: 'Java는 실행에 필요한 바깥 코드(class, main)가 이미 준비돼 있어요. ‘전체 코드 보기’로 펼쳐 볼 수 있어요.', cpp: 'C++는 실행에 필요한 바깥 코드(#include, main)가 이미 준비돼 있어요. ‘전체 코드 보기’로 펼쳐 볼 수 있어요.' },
    },
    code: {
      python: r`!print("호출명: [[{{name}}~~{{placeholder}}]]")`,
      javascript: r`!console.log("호출명: [[{{name}}~~{{placeholder}}]]");`,
      java: r`!System.out.println("호출명: [[{{name}}~~{{placeholder}}]]");`,
      cpp: r`!std::cout << "호출명: [[{{name}}~~{{placeholder}}]]" << '\n';`,
    },
  },
  {
    id: 'u1m2', version: 1, unit: 1, type: 'write', title: '구조 신호 한 줄',
    concept: 'output', newConcept: null, prereq: ['문자열 출력'], review: ['문자열 출력'], baseLevel: 2,
    vars: { main: { msg: 'SOS' }, review: { msg: 'MAYDAY' }, apply: { msg: '구조 요청 SOS' } },
    goal: '로봇이 구조 신호 "{{msg}}"를 보내도록 출력문 한 줄을 쓰세요.',
    cases: () => [{ label: '구조 신호', world: pad(), inputs: {} }],
    checks: (v) => [check.output(() => [v.msg])],
    hints: [
      '로봇이 실제로 말한 글자와 "{{msg}}"를 한 글자씩 비교해 보세요.',
      '출력문의 따옴표 안에 보낼 글자를 정확히 써야 해요. 대문자와 띄어쓰기도 같아야 해요.',
      { python: 'print("{{msg}}")', javascript: 'console.log("{{msg}}");', java: 'System.out.println("{{msg}}");', cpp: "std::cout << \"{{msg}}\" << '\\n';" },
    ],
    why: '`{{key}}`로 정확한 구조 신호를 보냈어요.',
    code: {
      python: r`![[print("{{msg}}")~~print("???")]]`,
      javascript: r`![[console.log("{{msg}}");~~console.log("???");]]`,
      java: r`![[System.out.println("{{msg}}");~~System.out.println("???");]]`,
      cpp: r`![[std::cout << "{{msg}}" << '\n';~~std::cout << "???" << '\n';]]`,
    },
  },
  {
    id: 'u1m3', version: 1, unit: 1, type: 'write', title: '차례대로 움직이기',
    concept: 'output', newConcept: '문장 실행 순서', prereq: ['문자열 출력'], review: ['문자열 출력'], baseLevel: 1,
    vars: { main: { a: '출발', b: '도착' }, review: { a: '이동 시작', b: '이동 끝' }, apply: { a: '탐사 개시', b: '탐사 지점 도착' } },
    goal: '로봇이 "{{a}}"라고 말한 뒤 두 칸 전진하고, 도착해서 "{{b}}"라고 말하게 하세요.',
    gameNote: { python: 'robot.move()는 게임이 제공하는 로봇 조종 기능이에요. 부를 때마다 바라보는 방향으로 한 칸 전진해요.', javascript: 'robot.move()는 게임이 제공하는 로봇 조종 기능이에요. 부를 때마다 한 칸 전진해요.', java: 'robot.move()는 게임이 제공하는 로봇 조종 기능이에요. 부를 때마다 한 칸 전진해요.', cpp: 'robot.move()는 게임이 제공하는 로봇 조종 기능이에요. 부를 때마다 한 칸 전진해요.' },
    cases: () => [{ label: '짧은 통로', world: corridor(3, { charger: -1 }), inputs: {} }].map((c) => ({ ...c, world: { ...c.world, goal: { x: 2, y: 0 } } })),
    checks: (v) => [check.sequence(() => [`say:${v.a}`, 'move', 'move', `say:${v.b}`]), check.reach()],
    hints: [
      '로봇이 말한 순서와 움직인 순서를 결과에서 확인해 보세요.',
      '코드는 위에서 아래로 한 줄씩 실행돼요. 어떤 줄이 먼저 와야 할까요?',
      '말하기 → 전진 → 전진 → 말하기 순서가 되도록 줄의 위치를 바꾸거나 써 보세요.',
    ],
    why: '코드가 위에서 아래로 실행되어 `{{key}}`가 두 칸 이동한 다음에 실행됐어요.',
    learn: {
      text: '프로그램은 맨 위 줄부터 한 줄씩 차례대로 실행돼요. 줄의 순서를 바꾸면 로봇이 하는 일의 순서도 바뀌어요. robot.move()는 게임이 주는 로봇 조종 명령이에요.',
      code: { python: 'print("하나")\nrobot.move()\nprint("둘")', javascript: 'console.log("하나");\nrobot.move();\nconsole.log("둘");', java: 'System.out.println("하나");\nrobot.move();\nSystem.out.println("둘");', cpp: "std::cout << \"하나\" << '\\n';\nrobot.move();\nstd::cout << \"둘\" << '\\n';" },
    },
    code: {
      python: r`[[print("{{a}}")~~print("{{b}}")]]
robot.move()
robot.move()
![[print("{{b}}")~~print("{{a}}")]]`,
      javascript: r`[[console.log("{{a}}");~~console.log("{{b}}");]]
robot.move();
robot.move();
![[console.log("{{b}}");~~console.log("{{a}}");]]`,
      java: r`[[System.out.println("{{a}}");~~System.out.println("{{b}}");]]
robot.move();
robot.move();
![[System.out.println("{{b}}");~~System.out.println("{{a}}");]]`,
      cpp: r`[[std::cout << "{{a}}" << '\n';~~std::cout << "{{b}}" << '\n';]]
robot.move();
robot.move();
![[std::cout << "{{b}}" << '\n';~~std::cout << "{{a}}" << '\n';]]`,
    },
  },
  {
    id: 'u1m4', version: 1, unit: 1, type: 'fix', title: 'AI 코드 고치기: 뒤바뀐 신호',
    concept: 'output', newConcept: null, prereq: ['문자열 출력', '문장 실행 순서'], review: ['문장 실행 순서'], baseLevel: 2,
    vars: { main: { a: '구조 요청', b: '위치 0번 칸' }, review: { a: '배터리 점검', b: '점검 완료' }, apply: { a: '통신 시험', b: '시험 종료' } },
    goal: 'AI가 쓴 코드는 신호 순서가 뒤바뀌었어요. 첫 줄 "{{a}}", 둘째 줄 "{{b}}" 순서가 되게 고치세요.',
    cases: () => [{ label: '기지 통신', world: pad(), inputs: {} }],
    checks: (v) => [check.output(() => [v.a, v.b])],
    hints: [
      '실행 결과의 첫 줄과 목표의 첫 줄을 비교해 보세요.',
      '두 출력문 중 어느 줄이 먼저 실행되는지 보세요.',
      '프로그램은 위에서 아래로 실행돼요. 두 줄의 순서를 바꾸면 신호 순서도 바뀌어요.',
    ],
    why: '`{{key}}`를 먼저 실행하도록 순서를 고쳐서 신호가 올바른 차례로 전달됐어요.',
    code: {
      python: r`# AI 제안: 기지에 신호 두 줄을 보내는 코드
[[print("{{a}}")~~print("{{b}}")]]
[[print("{{b}}")~~print("{{a}}")]]`,
      javascript: r`// AI 제안: 기지에 신호 두 줄을 보내는 코드
[[console.log("{{a}}");~~console.log("{{b}}");]]
[[console.log("{{b}}");~~console.log("{{a}}");]]`,
      java: r`// AI 제안: 기지에 신호 두 줄을 보내는 코드
[[System.out.println("{{a}}");~~System.out.println("{{b}}");]]
[[System.out.println("{{b}}");~~System.out.println("{{a}}");]]`,
      cpp: r`// AI 제안: 기지에 신호 두 줄을 보내는 코드
[[std::cout << "{{a}}" << '\n';~~std::cout << "{{b}}" << '\n';]]
[[std::cout << "{{b}}" << '\n';~~std::cout << "{{a}}" << '\n';]]`,
    },
  },
  {
    id: 'u1m5', version: 1, unit: 1, type: 'final', title: '종합 탐험: 구조 신호 두 줄',
    concept: 'output', newConcept: null, prereq: ['문자열 출력', '문장 실행 순서'], review: ['문자열 출력', '문장 실행 순서'], baseLevel: 3,
    vars: { main: { a: 'SOS', b: '탐사 로봇 7호 응답 바람' }, review: { a: 'MAYDAY', b: '기지 응답 바람' }, apply: { a: '긴급 신호', b: '로봇 위치 확인 바람' } },
    goal: '구조 신호 두 줄을 지정된 순서로 보내세요. 첫 줄 "{{a}}", 둘째 줄 "{{b}}".',
    cases: () => [{ label: '구조 통신', world: pad(), inputs: {} }],
    checks: (v) => [check.output(() => [v.a, v.b])],
    hints: [
      '결과에서 몇 번째 줄이 목표와 다른지 확인해 보세요.',
      '출력문 하나가 한 줄을 보내요. 두 줄이 필요하니 출력문도 두 개예요.',
      '첫 번째 출력문에 "{{a}}", 그 아래 두 번째 출력문에 "{{b}}"를 쓰세요.',
    ],
    why: '출력문 두 개를 순서대로 써서 `{{key}}`까지 지정된 차례로 신호를 보냈어요.',
    code: {
      python: r`?첫 번째 구조 신호를 보내요
print("{{a}}")
?두 번째 구조 신호를 보내요
![[print("{{b}}")~~print("???")]]`,
      javascript: r`?첫 번째 구조 신호를 보내요
console.log("{{a}}");
?두 번째 구조 신호를 보내요
![[console.log("{{b}}");~~console.log("???");]]`,
      java: r`?첫 번째 구조 신호를 보내요
System.out.println("{{a}}");
?두 번째 구조 신호를 보내요
![[System.out.println("{{b}}");~~System.out.println("???");]]`,
      cpp: r`?첫 번째 구조 신호를 보내요
std::cout << "{{a}}" << '\n';
?두 번째 구조 신호를 보내요
![[std::cout << "{{b}}" << '\n';~~std::cout << "???" << '\n';]]`,
    },
  },

  // ───────────────────────── 2. 배터리 계기판 ─────────────────────────
  {
    id: 'u2m1', version: 1, unit: 2, type: 'write', title: '배터리 값 기억하기',
    concept: 'variable', newConcept: '변수', prereq: ['문자열 출력'], review: ['문자열 출력'], baseLevel: 1,
    vars: { main: { b: 80 }, review: { b: 65 }, apply: { b: 92 } },
    goal: '변수 battery에 {{b}}을(를) 저장하고 battery를 출력하세요.',
    cases: () => [{ label: '계기판', world: pad(), inputs: {} }],
    checks: (v) => [check.output(() => [String(v.b)]), check.requires({ python: /battery\s*=/, javascript: /battery\s*=/, java: /battery\s*=/, cpp: /battery\s*=/ }, 'battery라는 변수를 만들어 값을 저장해 주세요.')],
    hints: [
      '로봇이 말한 숫자는 어디에서 왔을까요?',
      'battery = 다음에 오는 값이 변수에 저장돼요.',
      { python: 'battery = {{b}} 처럼 쓰면 battery라는 이름에 {{b}}이 저장돼요.', javascript: 'let battery = {{b}}; 처럼 쓰면 battery에 {{b}}이 저장돼요.', java: 'int battery = {{b}}; 처럼 쓰면 정수 변수 battery에 {{b}}이 저장돼요.', cpp: 'int battery = {{b}}; 처럼 쓰면 정수 변수 battery에 {{b}}이 저장돼요.' },
    ],
    why: '`{{key}}`로 배터리 값을 변수에 저장해 두었기 때문에 출력문이 그 값을 보여 줄 수 있었어요.',
    learn: {
      text: '변수는 값에 이름을 붙여 기억해 두는 상자예요. = 오른쪽의 값을 왼쪽 이름에 저장해요. 따옴표 없이 이름을 출력하면 그 안에 든 값이 나와요.',
      code: { python: 'battery = 80\nprint(battery)', javascript: 'let battery = 80;\nconsole.log(battery);', java: 'int battery = 80;\nSystem.out.println(battery);', cpp: "int battery = 80;\nstd::cout << battery << '\\n';" },
      note: { java: 'Java는 변수를 만들 때 값의 종류(타입)를 앞에 써요. int는 정수예요.', cpp: 'C++는 변수를 만들 때 값의 종류(타입)를 앞에 써요. int는 정수예요.', javascript: 'let은 값을 바꿀 수 있는 변수, const는 바꾸지 않을 변수를 만들어요.' },
    },
    code: {
      python: r`![[battery = {{b}}~~battery = 0]]
print(battery)`,
      javascript: r`![[let battery = {{b}};~~let battery = 0;]]
console.log(battery);`,
      java: r`![[int battery = {{b}};~~int battery = 0;]]
System.out.println(battery);`,
      cpp: r`![[int battery = {{b}};~~int battery = 0;]]
std::cout << battery << '\n';`,
    },
  },
  {
    id: 'u2m2', version: 1, unit: 2, type: 'write', title: '계기판 글자 붙이기',
    concept: 'variable', newConcept: '수와 문자열', prereq: ['변수'], review: ['변수', '문자열 출력'], baseLevel: 2,
    vars: { main: { b: 80 }, review: { b: 47 }, apply: { b: 100 } },
    goal: '계기판에 "배터리: {{b}}"처럼 글자와 battery 값을 함께 출력하세요.',
    cases: () => [{ label: '계기판', world: pad(), inputs: {} }],
    checks: (v) => [check.output(() => [`배터리: ${v.b}`])],
    hints: [
      '출력된 글자와 "배터리: {{b}}"를 비교해 보세요. 콜론과 띄어쓰기도 같아야 해요.',
      '따옴표 안은 글자 그대로, 따옴표 밖의 battery는 저장된 값으로 바뀌어요.',
      { python: '수는 str(battery)로 문자열로 바꾼 뒤 + 로 이어요: print("배터리: " + str(battery))', javascript: '문자열 + 수는 이어 붙여져요: console.log("배터리: " + battery);', java: '문자열 + 수는 이어 붙여져요: System.out.println("배터리: " + battery);', cpp: "<< 로 차례대로 출력해요: std::cout << \"배터리: \" << battery << '\\n';" },
    ],
    why: '`{{key}}`에서 글자와 수를 이어 붙여 계기판 문장이 완성됐어요.',
    learn: {
      text: '"80"처럼 따옴표가 있으면 문자열(글자), 80처럼 따옴표가 없으면 수예요. 글자와 수를 함께 출력하려면 언어마다 정해진 방법으로 이어 붙여요.',
      code: { python: 'battery = 80\nprint("배터리: " + str(battery))', javascript: 'let battery = 80;\nconsole.log("배터리: " + battery);', java: 'int battery = 80;\nSystem.out.println("배터리: " + battery);', cpp: "int battery = 80;\nstd::cout << \"배터리: \" << battery << '\\n';" },
      note: { python: 'Python은 문자열과 수를 +로 바로 이을 수 없어요. str()로 수를 문자열로 바꿔요.' },
    },
    code: {
      python: r`battery = {{b}}
![[print("배터리: " + str(battery))~~print("???: " + str(battery))]]`,
      javascript: r`let battery = {{b}};
![[console.log("배터리: " + battery);~~console.log("???: " + battery);]]`,
      java: r`int battery = {{b}};
![[System.out.println("배터리: " + battery);~~System.out.println("???: " + battery);]]`,
      cpp: r`int battery = {{b}};
![[std::cout << "배터리: " << battery << '\n';~~std::cout << "???: " << battery << '\n';]]`,
    },
  },
  {
    id: 'u2m3', version: 1, unit: 2, type: 'write', title: '이동 비용 계산',
    concept: 'variable', newConcept: '산술식', prereq: ['변수'], review: ['변수'], baseLevel: 2,
    vars: { main: { b: 80, c: 15 }, review: { b: 70, c: 25 }, apply: { b: 90, c: 35 } },
    goal: '배터리 {{b}}에서 이동 비용 {{c}}을(를) 뺀 값을 출력하세요.',
    cases: () => [{ label: '계산', world: pad(), inputs: {} }],
    checks: (v) => [check.output(() => [String(v.b - v.c)])],
    hints: [
      '출력된 값이 {{b}}보다 커졌나요, 작아졌나요?',
      '출력문 안의 계산식에 쓰인 연산자를 확인해 보세요.',
      '빼기는 - 연산자를 써요. battery - cost 는 두 변수의 차를 계산해요.',
    ],
    why: '`{{key}}`의 빼기 계산 덕분에 남은 배터리가 정확히 나왔어요.',
    learn: {
      text: '+ - * / 연산자로 계산할 수 있어요. 변수 이름을 계산식에 쓰면 그 안의 값으로 계산돼요.',
      code: { python: 'battery = 80\ncost = 15\nprint(battery - cost)', javascript: 'let battery = 80;\nlet cost = 15;\nconsole.log(battery - cost);', java: 'int battery = 80;\nint cost = 15;\nSystem.out.println(battery - cost);', cpp: "int battery = 80;\nint cost = 15;\nstd::cout << battery - cost << '\\n';" },
    },
    code: {
      python: r`battery = {{b}}
cost = {{c}}
![[print(battery - cost)~~print(battery + cost)]]`,
      javascript: r`let battery = {{b}};
let cost = {{c}};
![[console.log(battery - cost);~~console.log(battery + cost);]]`,
      java: r`int battery = {{b}};
int cost = {{c}};
![[System.out.println(battery - cost);~~System.out.println(battery + cost);]]`,
      cpp: r`int battery = {{b}};
int cost = {{c}};
![[std::cout << battery - cost << '\n';~~std::cout << battery + cost << '\n';]]`,
    },
  },
  {
    id: 'u2m4', version: 1, unit: 2, type: 'fix', title: 'AI 코드 고치기: 줄지 않는 배터리',
    concept: 'variable', newConcept: '값 갱신', prereq: ['변수', '산술식'], review: ['산술식'], baseLevel: 2,
    vars: { main: { b: 80, c: 20 }, review: { b: 60, c: 35 }, apply: { b: 75, c: 50 } },
    goal: '이동 비용 {{c}}을(를) 뺀 뒤 battery를 출력하면 남은 값이 나와야 해요. AI 코드는 배터리가 줄지 않아요. 고쳐 보세요.',
    cases: () => [{ label: '계기판', world: pad(), inputs: {} }],
    checks: (v) => [check.output(() => [String(v.b - v.c)])],
    hints: [
      '출력된 값이 처음 배터리 값과 같지 않나요?',
      '빼기를 계산한 줄을 보세요. 계산한 결과가 어디에 저장되나요?',
      '변수의 값을 바꾸려면 battery = battery - {{c}} 처럼 계산 결과를 다시 battery에 저장(=)해야 해요.',
    ],
    why: '`{{key}}`로 계산 결과를 battery에 다시 저장해서 값이 갱신됐어요.',
    learn: {
      text: '변수에 새 값을 저장하면 이전 값은 사라지고 바뀌어요. battery = battery - 20 은 "지금 battery에서 20을 뺀 값을 다시 battery에 저장"이라는 뜻이에요.',
      code: { python: 'battery = 80\nbattery = battery - 20\nprint(battery)', javascript: 'let battery = 80;\nbattery = battery - 20;\nconsole.log(battery);', java: 'int battery = 80;\nbattery = battery - 20;\nSystem.out.println(battery);', cpp: "int battery = 80;\nbattery = battery - 20;\nstd::cout << battery << '\\n';" },
    },
    code: {
      python: r`# AI 제안: 이동 비용만큼 배터리를 줄여요
battery = {{b}}
[[battery = battery - {{c}}~~battery - {{c}}]]
print(battery)`,
      javascript: r`// AI 제안: 이동 비용만큼 배터리를 줄여요
let battery = {{b}};
[[battery = battery - {{c}};~~battery - {{c}};]]
console.log(battery);`,
      java: r`// AI 제안: 이동 비용만큼 배터리를 줄여요
int battery = {{b}};
[[battery = battery - {{c}};~~int remain = battery - {{c}};]]
System.out.println(battery);`,
      cpp: r`// AI 제안: 이동 비용만큼 배터리를 줄여요
int battery = {{b}};
[[battery = battery - {{c}};~~int remain = battery - {{c}};]]
std::cout << battery << '\n';`,
    },
  },
  {
    id: 'u2m5', version: 1, unit: 2, type: 'final', title: '종합 탐험: 출발 전 점검',
    concept: 'variable', newConcept: null, prereq: ['변수', '수와 문자열', '산술식', '값 갱신'], review: ['변수', '수와 문자열', '산술식', '값 갱신'], baseLevel: 3,
    vars: {
      main: { data: [[80, 25], [55, 30]] },
      review: { data: [[70, 10], [40, 15]] },
      apply: { data: [[100, 45], [33, 33]] },
    },
    goal: '게임이 알려 주는 배터리(battery)에서 이동 비용(cost)을 빼서 battery를 갱신하고 "남은 배터리: 값"을 출력하세요.',
    gameNote: { python: 'mission.number("battery")는 게임이 알려 주는 미션 값이에요. 실행할 때마다 다른 값이 올 수 있어요.', javascript: 'mission.number("battery")는 게임이 알려 주는 미션 값이에요. 실행할 때마다 다른 값이 올 수 있어요.', java: 'mission.number("battery")는 게임이 알려 주는 미션 값(int)이에요. 실행할 때마다 다른 값이 올 수 있어요.', cpp: 'mission.number("battery")는 게임이 알려 주는 미션 값(int)이에요. 실행할 때마다 다른 값이 올 수 있어요.' },
    cases: (v) => v.data.map(([battery, cost], i) => ({ label: `점검 ${i + 1} · 배터리 ${battery}, 비용 ${cost}`, world: pad(), inputs: { battery, cost } })),
    checks: () => [check.output((inp) => [`남은 배터리: ${inp.battery - inp.cost}`])],
    hints: [
      '결과의 사례마다 기대한 값과 실제 값을 비교해 보세요. 숫자를 직접 쓰면 다른 사례에서 틀려요.',
      '이동 비용을 뺀 결과를 battery에 다시 저장하는 줄이 있나요?',
      { python: 'battery = battery - cost 로 갱신한 뒤 print("남은 배터리: " + str(battery))', javascript: 'battery = battery - cost; 로 갱신한 뒤 console.log("남은 배터리: " + battery);', java: 'battery = battery - cost; 로 갱신한 뒤 System.out.println("남은 배터리: " + battery);', cpp: "battery = battery - cost; 로 갱신한 뒤 std::cout << \"남은 배터리: \" << battery << '\\n';" },
    ],
    why: '`{{key}}`로 배터리를 갱신해서 어떤 값이 와도 남은 배터리를 정확히 출력했어요.',
    code: {
      python: r`=battery = mission.number("battery")
=cost = mission.number("cost")
?배터리에서 이동 비용을 빼서 battery를 갱신해요
![[battery = battery - cost~~battery = battery + cost]]
?"남은 배터리: 값" 형식으로 출력해요
print("남은 배터리: " + str(battery))`,
      javascript: r`=let battery = mission.number("battery");
=const cost = mission.number("cost");
?배터리에서 이동 비용을 빼서 battery를 갱신해요
![[battery = battery - cost;~~battery = battery + cost;]]
?"남은 배터리: 값" 형식으로 출력해요
console.log("남은 배터리: " + battery);`,
      java: r`=int battery = mission.number("battery");
=int cost = mission.number("cost");
?배터리에서 이동 비용을 빼서 battery를 갱신해요
![[battery = battery - cost;~~battery = battery + cost;]]
?"남은 배터리: 값" 형식으로 출력해요
System.out.println("남은 배터리: " + battery);`,
      cpp: r`=int battery = mission.number("battery");
=int cost = mission.number("cost");
?배터리에서 이동 비용을 빼서 battery를 갱신해요
![[battery = battery - cost;~~battery = battery + cost;]]
?"남은 배터리: 값" 형식으로 출력해요
std::cout << "남은 배터리: " << battery << '\n';`,
    },
  },

  // ───────────────────────── 3. 갈림길 ─────────────────────────
  {
    id: 'u3m1', version: 1, unit: 3, type: 'write', title: '참일까 거짓일까',
    concept: 'condition', newConcept: '참·거짓', prereq: ['변수'], review: ['변수'], baseLevel: 1,
    vars: { main: { b: 30 }, review: { b: 45 }, apply: { b: 12 } },
    goal: '"배터리가 50보다 작은가?"를 식으로 써서 출력하세요. battery가 {{b}}이면 참이 나와야 해요.',
    cases: () => [{ label: '배터리 질문', world: pad(), inputs: {} }],
    checks: (v) => [check.output((inp, lang) => [TF(v.b < 50, lang)]), check.requires({ python: /50/, javascript: /50/, java: /50/, cpp: /50/ }, '기준값 50과 비교하는 식을 써 주세요.')],
    hints: [
      '출력이 참인가요, 거짓인가요? 배터리 {{b}}은 50보다 작나요?',
      '비교 기호의 방향을 확인해 보세요. < 는 "왼쪽이 더 작다", > 는 "왼쪽이 더 크다"예요.',
      { python: 'battery < 50 은 참이면 True, 거짓이면 False가 돼요.', javascript: 'battery < 50 은 참이면 true, 거짓이면 false가 돼요.', java: 'battery < 50 은 boolean 값 true 또는 false가 돼요.', cpp: 'battery < 50 은 bool 값이 돼요. 이 게임은 true/false 글자로 보여 줘요.' },
    ],
    why: '`{{key}}`의 비교식이 참(true)을 만들어 배터리가 부족하다는 것을 알려 줬어요.',
    learn: {
      text: '비교식은 참 또는 거짓 중 하나의 값이 돼요. 이런 값을 불리언(boolean)이라고 해요. 조건에 따라 다르게 움직이려면 먼저 참·거짓을 만들 수 있어야 해요.',
      code: { python: 'battery = 30\nprint(battery < 50)   # True', javascript: 'let battery = 30;\nconsole.log(battery < 50);   // true', java: 'int battery = 30;\nSystem.out.println(battery < 50);   // true', cpp: "int battery = 30;\nstd::cout << (battery < 50) << '\\n';   // true" },
      note: { python: 'Python은 True, False처럼 첫 글자가 대문자예요.', cpp: 'C++에서 << 로 비교식을 출력할 때는 괄호로 묶어요. 이 게임의 실행기는 bool을 true/false 글자로 보여 주도록 설정돼 있어요(std::boolalpha).' },
    },
    code: {
      python: r`battery = {{b}}
![[print(battery < 50)~~print(battery > 50)]]`,
      javascript: r`let battery = {{b}};
![[console.log(battery < 50);~~console.log(battery > 50);]]`,
      java: r`int battery = {{b}};
![[System.out.println(battery < 50);~~System.out.println(battery > 50);]]`,
      cpp: r`int battery = {{b}};
![[std::cout << (battery < 50) << '\n';~~std::cout << (battery > 50) << '\n';]]`,
    },
  },
  {
    id: 'u3m2', version: 1, unit: 3, type: 'write', title: '기준값과 비교하기',
    concept: 'condition', newConcept: '비교 연산자', prereq: ['참·거짓'], review: ['참·거짓'], baseLevel: 2,
    vars: { main: { b: 20, limit: 20 }, review: { b: 35, limit: 35 }, apply: { b: 25, limit: 25 } },
    goal: '배터리 {{b}}이 기준값 {{limit}} "이하"인지 출력하세요. 같은 값도 이하에 포함돼요.',
    cases: () => [{ label: '기준값 비교', world: pad(), inputs: {} }],
    checks: (v) => [check.output((inp, lang) => [TF(v.b <= v.limit, lang)])],
    hints: [
      '배터리와 기준값이 같을 때 결과가 어떻게 나왔나요?',
      '"작다"( < )와 "작거나 같다"( <= )는 다른 연산자예요.',
      '이하는 <= , 이상은 >= , 같다는 == , 다르다는 != 로 써요.',
    ],
    why: '`{{key}}`에서 <= 를 써서 기준값과 같을 때도 참이 나왔어요.',
    learn: {
      text: '비교 연산자: < 작다, <= 작거나 같다(이하), > 크다, >= 크거나 같다(이상), == 같다, != 다르다. 같은 값을 포함하는지 꼭 확인해요.',
      code: { python: 'print(20 <= 20)   # True\nprint(20 < 20)    # False', javascript: 'console.log(20 <= 20);   // true\nconsole.log(20 < 20);    // false', java: 'System.out.println(20 <= 20);   // true\nSystem.out.println(20 < 20);    // false', cpp: "std::cout << (20 <= 20) << '\\n';   // true\nstd::cout << (20 < 20) << '\\n';    // false" },
    },
    code: {
      python: r`battery = {{b}}
limit = {{limit}}
![[print(battery <= limit)~~print(battery < limit)]]`,
      javascript: r`let battery = {{b}};
let limit = {{limit}};
![[console.log(battery <= limit);~~console.log(battery < limit);]]`,
      java: r`int battery = {{b}};
int limit = {{limit}};
![[System.out.println(battery <= limit);~~System.out.println(battery < limit);]]`,
      cpp: r`int battery = {{b}};
int limit = {{limit}};
![[std::cout << (battery <= limit) << '\n';~~std::cout << (battery < limit) << '\n';]]`,
    },
  },
  {
    id: 'u3m3', version: 1, unit: 3, type: 'write', title: '갈림길 선택',
    concept: 'condition', newConcept: '조건 분기', prereq: ['비교 연산자'], review: ['비교 연산자', '문장 실행 순서'], baseLevel: 2,
    vars: { main: { t: 50 }, review: { t: 40 }, apply: { t: 60 } },
    goal: '배터리가 {{t}}보다 낮으면 오른쪽으로 돌아 충전소(아래)로, 아니면 탐사 지점(오른쪽 끝)으로 보내세요.',
    gameNote: { python: 'robot.turn_right()는 제자리에서 오른쪽으로 90도 도는 게임 기능이에요.', javascript: 'robot.turnRight()는 제자리에서 오른쪽으로 90도 도는 게임 기능이에요.', java: 'robot.turnRight()는 제자리에서 오른쪽으로 90도 도는 게임 기능이에요.', cpp: 'robot.turn_right()는 제자리에서 오른쪽으로 90도 도는 게임 기능이에요.' },
    cases: (v) => [
      { label: `배터리 ${v.t - 20} (부족)`, world: fork('charger'), inputs: { battery: v.t - 20 } },
      { label: `배터리 ${v.t + 20} (충분)`, world: fork('explore'), inputs: { battery: v.t + 20 } },
    ],
    checks: () => [check.reach()],
    hints: [
      '배터리가 부족한 사례에서 로봇은 어느 쪽으로 갔나요?',
      'if 줄의 조건식을 보세요. 조건이 참일 때 아래 블록이, 거짓일 때 else 블록이 실행돼요.',
      { python: 'if battery < {{t}}: 처럼 조건을 쓰고, 끝에 콜론(:)을 붙여요.', javascript: 'if (battery < {{t}}) { ... } else { ... } 처럼 조건은 괄호 안에 써요.', java: 'if (battery < {{t}}) { ... } else { ... } 처럼 조건은 괄호 안에 써요.', cpp: 'if (battery < {{t}}) { ... } else { ... } 처럼 조건은 괄호 안에 써요.' },
    ],
    why: '`{{key}}`의 조건에 따라 로봇이 배터리 상태에 맞는 길을 골랐어요.',
    learn: {
      text: 'if 문은 조건이 참일 때만 그 안의 코드를 실행해요. else는 조건이 거짓일 때 실행할 코드예요. 갈림길에서 하나의 길만 선택돼요.',
      code: { python: 'if battery < 50:\n    print("충전하러 가요")\nelse:\n    print("탐사하러 가요")', javascript: 'if (battery < 50) {\n  console.log("충전하러 가요");\n} else {\n  console.log("탐사하러 가요");\n}', java: 'if (battery < 50) {\n    System.out.println("충전하러 가요");\n} else {\n    System.out.println("탐사하러 가요");\n}', cpp: "if (battery < 50) {\n    std::cout << \"충전하러 가요\" << '\\n';\n} else {\n    std::cout << \"탐사하러 가요\" << '\\n';\n}" },
      note: { python: 'Python은 들여쓰기(빈칸 4개)로 if 안에 들어가는 줄을 표시해요.' },
    },
    code: {
      python: r`=battery = mission.number("battery")
![[if battery < {{t}}:~~if battery < 0:]]
    robot.turn_right()
    robot.move()
    robot.move()
else:
    robot.move()
    robot.move()
    robot.move()`,
      javascript: r`=const battery = mission.number("battery");
![[if (battery < {{t}}) {~~if (battery < 0) {]]
  robot.turnRight();
  robot.move();
  robot.move();
} else {
  robot.move();
  robot.move();
  robot.move();
}`,
      java: r`=int battery = mission.number("battery");
![[if (battery < {{t}}) {~~if (battery < 0) {]]
    robot.turnRight();
    robot.move();
    robot.move();
} else {
    robot.move();
    robot.move();
    robot.move();
}`,
      cpp: r`=int battery = mission.number("battery");
![[if (battery < {{t}}) {~~if (battery < 0) {]]
    robot.turn_right();
    robot.move();
    robot.move();
} else {
    robot.move();
    robot.move();
    robot.move();
}`,
    },
  },
  {
    id: 'u3m4', version: 1, unit: 3, type: 'fix', title: 'AI 코드 고치기: 기준값의 함정',
    concept: 'condition', newConcept: null, prereq: ['비교 연산자', '조건 분기'], review: ['비교 연산자', '조건 분기'], baseLevel: 2,
    vars: { main: { t: 20 }, review: { t: 35 }, apply: { t: 45 } },
    goal: '규칙: 배터리가 {{t}} "이하"이면 충전소로, 아니면 탐사 지점으로. AI 코드는 한 사례에서 길을 잘못 골라요. 고쳐 보세요.',
    cases: (v) => [
      { label: `배터리 ${v.t - 5}`, world: fork('charger'), inputs: { battery: v.t - 5 } },
      { label: `배터리 ${v.t} (기준값과 같음)`, world: fork('charger'), inputs: { battery: v.t } },
      { label: `배터리 ${v.t + 10}`, world: fork('explore'), inputs: { battery: v.t + 10 } },
    ],
    checks: () => [check.reach()],
    hints: [
      '실패한 사례의 배터리 값을 보세요. 기준값과 어떤 관계인가요?',
      'if 줄의 비교 연산자가 "이하"를 제대로 표현하나요?',
      '"이하"는 같은 값도 포함하므로 < 가 아니라 <= 를 써야 해요.',
    ],
    why: '`{{key}}`로 고쳐서 기준값과 같은 경우에도 충전소로 가게 됐어요.',
    code: {
      python: r`# AI 제안: 배터리가 기준값 이하이면 충전소로 가요
battery = mission.number("battery")
[[if battery <= {{t}}:~~if battery < {{t}}:]]
    robot.turn_right()
    robot.move()
    robot.move()
else:
    robot.move()
    robot.move()
    robot.move()`,
      javascript: r`// AI 제안: 배터리가 기준값 이하이면 충전소로 가요
const battery = mission.number("battery");
[[if (battery <= {{t}}) {~~if (battery < {{t}}) {]]
  robot.turnRight();
  robot.move();
  robot.move();
} else {
  robot.move();
  robot.move();
  robot.move();
}`,
      java: r`// AI 제안: 배터리가 기준값 이하이면 충전소로 가요
int battery = mission.number("battery");
[[if (battery <= {{t}}) {~~if (battery < {{t}}) {]]
    robot.turnRight();
    robot.move();
    robot.move();
} else {
    robot.move();
    robot.move();
    robot.move();
}`,
      cpp: r`// AI 제안: 배터리가 기준값 이하이면 충전소로 가요
int battery = mission.number("battery");
[[if (battery <= {{t}}) {~~if (battery < {{t}}) {]]
    robot.turn_right();
    robot.move();
    robot.move();
} else {
    robot.move();
    robot.move();
    robot.move();
}`,
    },
  },
  {
    id: 'u3m5', version: 1, unit: 3, type: 'final', title: '종합 탐험: 충전소로 갈까?',
    concept: 'condition', newConcept: null, prereq: ['참·거짓', '비교 연산자', '조건 분기'], review: ['참·거짓', '비교 연산자', '조건 분기'], baseLevel: 3,
    vars: { main: { limit: 30 }, review: { limit: 45 }, apply: { limit: 25 } },
    goal: '배터리(battery)가 기준값(limit) 이하이면 충전소(아래)로, 아니면 탐사 지점(오른쪽 끝)으로 보내세요. 기준값과 같은 경우도 실행해 봐요.',
    cases: (v) => [
      { label: `배터리 ${v.limit - 10} · 기준 ${v.limit}`, world: fork('charger'), inputs: { battery: v.limit - 10, limit: v.limit } },
      { label: `배터리 ${v.limit} · 기준 ${v.limit} (같음)`, world: fork('charger'), inputs: { battery: v.limit, limit: v.limit } },
      { label: `배터리 ${v.limit + 25} · 기준 ${v.limit}`, world: fork('explore'), inputs: { battery: v.limit + 25, limit: v.limit } },
    ],
    checks: () => [check.reach()],
    hints: [
      '사례별로 로봇이 간 곳을 보세요. 기준값과 같은 사례는 어디로 가야 하나요?',
      '충전소는 오른쪽으로 돈 뒤 두 칸, 탐사 지점은 앞으로 세 칸이에요.',
      { python: 'if battery <= limit: 아래에 충전소 경로를, else: 아래에 탐사 경로를 써요.', javascript: 'if (battery <= limit) { 충전소 경로 } else { 탐사 경로 }', java: 'if (battery <= limit) { 충전소 경로 } else { 탐사 경로 }', cpp: 'if (battery <= limit) { 충전소 경로 } else { 탐사 경로 }' },
    ],
    why: '`{{key}}`의 조건이 기준값과 같은 경우까지 포함해 모든 사례에서 올바른 길을 골랐어요.',
    code: {
      python: r`=battery = mission.number("battery")
=limit = mission.number("limit")
?배터리가 기준값 이하이면: 오른쪽으로 돌고 두 칸 전진해 충전소로
![[if battery <= limit:~~if battery < limit:]]
    robot.turn_right()
    robot.move()
    robot.move()
?아니면: 세 칸 전진해 탐사 지점으로
else:
    robot.move()
    robot.move()
    robot.move()`,
      javascript: r`=const battery = mission.number("battery");
=const limit = mission.number("limit");
?배터리가 기준값 이하이면: 오른쪽으로 돌고 두 칸 전진해 충전소로
![[if (battery <= limit) {~~if (battery < limit) {]]
  robot.turnRight();
  robot.move();
  robot.move();
?아니면: 세 칸 전진해 탐사 지점으로
} else {
  robot.move();
  robot.move();
  robot.move();
}`,
      java: r`=int battery = mission.number("battery");
=int limit = mission.number("limit");
?배터리가 기준값 이하이면: 오른쪽으로 돌고 두 칸 전진해 충전소로
![[if (battery <= limit) {~~if (battery < limit) {]]
    robot.turnRight();
    robot.move();
    robot.move();
?아니면: 세 칸 전진해 탐사 지점으로
} else {
    robot.move();
    robot.move();
    robot.move();
}`,
      cpp: r`=int battery = mission.number("battery");
=int limit = mission.number("limit");
?배터리가 기준값 이하이면: 오른쪽으로 돌고 두 칸 전진해 충전소로
![[if (battery <= limit) {~~if (battery < limit) {]]
    robot.turn_right();
    robot.move();
    robot.move();
?아니면: 세 칸 전진해 탐사 지점으로
} else {
    robot.move();
    robot.move();
    robot.move();
}`,
    },
  },

  // ───────────────────────── 4. 긴 복도 ─────────────────────────
  {
    id: 'u4m1', version: 1, unit: 4, type: 'write', title: '세 칸 앞 충전소',
    concept: 'loop', newConcept: '횟수 반복', prereq: ['문장 실행 순서'], review: ['문장 실행 순서'], baseLevel: 1,
    vars: { main: { n: 3, wrong: 2, word: '세' }, review: { n: 5, wrong: 2, word: '다섯' }, apply: { n: 4, wrong: 2, word: '네' } },
    goal: '오른쪽을 보는 로봇이 0번 칸에서 출발해요. 반복문으로 {{n}}번 칸 충전소까지 보내세요.',
    cases: (v) => [{ label: `${v.word} 칸 복도`, world: corridor(v.n + 1), inputs: {} }],
    checks: () => [check.reach()],
    hints: [
      '한 번에 몇 칸 움직였나요?',
      '반복 횟수를 정하는 부분을 찾아보세요.',
      { python: 'for _ in range(3): 는 아래 들여 쓴 줄을 3번 반복해요. 괄호 안의 수가 반복 횟수예요.', javascript: 'for (let i = 0; i < 3; i++) { } 는 i가 0, 1, 2일 때 3번 반복해요. i < 뒤의 수가 반복 횟수예요.', java: 'for (int i = 0; i < 3; i++) { } 는 i가 0, 1, 2일 때 3번 반복해요. i < 뒤의 수가 반복 횟수예요.', cpp: 'for (int i = 0; i < 3; i++) { } 는 i가 0, 1, 2일 때 3번 반복해요. i < 뒤의 수가 반복 횟수예요.' },
    ],
    why: '`{{key}}`가 반복 횟수를 {{n}}번으로 정해서 로봇이 {{n}}칸 전진해 충전소에 도착했어요.',
    learn: {
      text: '같은 일을 여러 번 해야 할 때는 같은 줄을 여러 번 쓰는 대신 반복문을 써요. 반복 횟수를 정하면 그 안의 코드가 그만큼 실행돼요.',
      code: { python: 'for _ in range(3):\n    robot.move()', javascript: 'for (let i = 0; i < 3; i++) {\n  robot.move();\n}', java: 'for (int i = 0; i < 3; i++) {\n    robot.move();\n}', cpp: 'for (int i = 0; i < 3; i++) {\n    robot.move();\n}' },
    },
    code: {
      python: r`![[for _ in range({{n}}):~~for _ in range({{wrong}}):]]
    robot.move()`,
      javascript: r`![[for (let i = 0; i < {{n}}; i++) {~~for (let i = 0; i < {{wrong}}; i++) {]]
  robot.move();
}`,
      java: r`![[for (int i = 0; i < {{n}}; i++) {~~for (int i = 0; i < {{wrong}}; i++) {]]
    robot.move();
}`,
      cpp: r`![[for (int i = 0; i < {{n}}; i++) {~~for (int i = 0; i < {{wrong}}; i++) {]]
    robot.move();
}`,
    },
  },
  {
    id: 'u4m2', version: 1, unit: 4, type: 'write', title: '몇 번째 칸일까',
    concept: 'loop', newConcept: '반복 변수', prereq: ['횟수 반복'], review: ['횟수 반복', '수와 문자열'], baseLevel: 2,
    vars: { main: { n: 4 }, review: { n: 3 }, apply: { n: 6 } },
    goal: '{{n}}칸 전진하면서, 한 칸 갈 때마다 "1칸 이동", "2칸 이동"처럼 지금까지 이동한 칸 수를 말하게 하세요.',
    cases: (v) => [{ label: `${v.n}칸 복도`, world: corridor(v.n + 1), inputs: {} }],
    checks: (v) => [check.reach(), check.output(() => Array.from({ length: v.n }, (_, i) => `${i + 1}칸 이동`))],
    hints: [
      '첫 번째로 말한 숫자가 1인가요, 0인가요?',
      '반복 변수 i는 0부터 시작해요. 출력할 때 i에 무엇을 더해야 할까요?',
      { python: 'for i in range(4): 에서 i는 0, 1, 2, 3이 돼요. str(i + 1) + "칸 이동"을 출력해 보세요.', javascript: 'i는 0부터 시작해요. console.log((i + 1) + "칸 이동"); 을 써 보세요.', java: 'i는 0부터 시작해요. System.out.println((i + 1) + "칸 이동"); 을 써 보세요.', cpp: "i는 0부터 시작해요. std::cout << i + 1 << \"칸 이동\" << '\\n'; 을 써 보세요." },
    ],
    why: '`{{key}}`에서 반복 변수 i를 사용해 매번 다른 칸 수를 말했어요.',
    learn: {
      text: '반복문은 몇 번째 반복인지 알려 주는 반복 변수를 가질 수 있어요. 반복할 때마다 값이 1씩 커지고, 보통 0부터 시작해요.',
      code: { python: 'for i in range(3):\n    print(i)      # 0, 1, 2', javascript: 'for (let i = 0; i < 3; i++) {\n  console.log(i);   // 0, 1, 2\n}', java: 'for (int i = 0; i < 3; i++) {\n    System.out.println(i);   // 0, 1, 2\n}', cpp: "for (int i = 0; i < 3; i++) {\n    std::cout << i << '\\n';   // 0, 1, 2\n}" },
    },
    code: {
      python: r`for i in range({{n}}):
    robot.move()
!    print(str([[i + 1~~i]]) + "칸 이동")`,
      javascript: r`for (let i = 0; i < {{n}}; i++) {
  robot.move();
!  console.log([[(i + 1)~~i]] + "칸 이동");
}`,
      java: r`for (int i = 0; i < {{n}}; i++) {
    robot.move();
!    System.out.println([[(i + 1)~~i]] + "칸 이동");
}`,
      cpp: r`for (int i = 0; i < {{n}}; i++) {
    robot.move();
!    std::cout << [[i + 1~~i]] << "칸 이동" << '\n';
}`,
    },
  },
  {
    id: 'u4m3', version: 1, unit: 4, type: 'write', title: '끝이 보이지 않는 복도',
    concept: 'loop', newConcept: '조건 반복', prereq: ['횟수 반복', '참·거짓'], review: ['참·거짓'], baseLevel: 2,
    vars: { main: { lens: [3, 6] }, review: { lens: [2, 5] }, apply: { lens: [7, 4] } },
    goal: '복도 길이를 몰라도 충전소에 도착할 때까지 전진하세요. 길이가 다른 복도에서 같은 코드를 실행해요.',
    gameNote: { python: 'robot.on_charger()는 로봇이 충전소 위에 있으면 True를 돌려주는 게임 기능이에요.', javascript: 'robot.onCharger()는 로봇이 충전소 위에 있으면 true를 돌려주는 게임 기능이에요.', java: 'robot.onCharger()는 로봇이 충전소 위에 있으면 true를 돌려주는 게임 기능이에요.', cpp: 'robot.on_charger()는 로봇이 충전소 위에 있으면 true를 돌려주는 게임 기능이에요.' },
    cases: (v) => v.lens.map((n) => ({ label: `${n}칸 복도`, world: corridor(n + 1), inputs: {} })),
    checks: () => [check.reach()],
    hints: [
      '로봇이 한 칸이라도 움직였나요? 처음부터 조건이 거짓이었을 수 있어요.',
      '반복 조건은 "충전소에 있지 않은 동안"이어야 해요.',
      { python: 'while not robot.on_charger(): 는 충전소에 닿기 전까지 계속 반복해요.', javascript: 'while (!robot.onCharger()) { } 는 충전소에 닿기 전까지 계속 반복해요. !는 "아니다"예요.', java: 'while (!robot.onCharger()) { } 는 충전소에 닿기 전까지 계속 반복해요. !는 "아니다"예요.', cpp: 'while (!robot.on_charger()) { } 는 충전소에 닿기 전까지 계속 반복해요. !는 "아니다"예요.' },
    ],
    why: '`{{key}}`가 충전소에 닿을 때까지 반복해서 복도 길이와 상관없이 도착했어요.',
    learn: {
      text: 'while 반복은 조건이 참인 동안 계속 반복해요. 반복 횟수를 미리 몰라도 "언제 멈출지"만 알면 쓸 수 있어요. 조건이 영원히 참이면 끝나지 않으니 주의해요.',
      code: { python: 'while not robot.on_charger():\n    robot.move()', javascript: 'while (!robot.onCharger()) {\n  robot.move();\n}', java: 'while (!robot.onCharger()) {\n    robot.move();\n}', cpp: 'while (!robot.on_charger()) {\n    robot.move();\n}' },
    },
    code: {
      python: r`![[while not robot.on_charger():~~while robot.on_charger():]]
    robot.move()`,
      javascript: r`![[while (!robot.onCharger()) {~~while (robot.onCharger()) {]]
  robot.move();
}`,
      java: r`![[while (!robot.onCharger()) {~~while (robot.onCharger()) {]]
    robot.move();
}`,
      cpp: r`![[while (!robot.on_charger()) {~~while (robot.on_charger()) {]]
    robot.move();
}`,
    },
  },
  {
    id: 'u4m4', version: 1, unit: 4, type: 'fix', title: 'AI 코드 고치기: 끝나지 않는 복도',
    concept: 'loop', newConcept: null, prereq: ['조건 반복'], review: ['조건 반복'], baseLevel: 2,
    vars: { main: { lens: [4, 2] }, review: { lens: [3, 5] }, apply: { lens: [6, 1] } },
    goal: '로봇은 한 칸 갈 때마다 "이동 중"이라고 말하고, 충전소에 닿으면 "충전소 도착"이라고 말해야 해요. AI 코드는 멈추지 않아요. 멈춤 버튼으로 세우고 고쳐 보세요.',
    cases: (v) => v.lens.map((n) => ({ label: `${n}칸 복도`, world: corridor(n + 1), inputs: {} })),
    checks: () => [check.reach(), check.output((inp, lang, v, c) => [...Array(c.world.goal.x).fill('이동 중'), '충전소 도착'])],
    hints: [
      '로봇이 움직였나요? 말만 계속하고 있지는 않나요?',
      '반복 안에 들어 있는 줄과 반복 밖에 있는 줄을 구분해 보세요.',
      { python: '반복 안에 넣을 줄은 while 아래에 같은 칸만큼 들여 써야 해요. robot.move()도 들여 써 보세요.', javascript: '반복 안에 넣을 줄은 { } 안에 있어야 해요. robot.move();를 } 위로 옮겨 보세요.', java: '반복 안에 넣을 줄은 { } 안에 있어야 해요. robot.move();를 } 위로 옮겨 보세요.', cpp: '반복 안에 넣을 줄은 { } 안에 있어야 해요. robot.move();를 } 위로 옮겨 보세요.' },
    ],
    why: '`{{key}}`가 반복 안으로 들어가서 로봇이 매번 전진했고, 충전소에서 반복이 끝났어요.',
    code: {
      python: r`# AI 제안: 이동 상황을 알리며 충전소까지 전진해요
while not robot.on_charger():
    print("이동 중")
[[    robot.move()~~robot.move()]]
print("충전소 도착")`,
      javascript: r`// AI 제안: 이동 상황을 알리며 충전소까지 전진해요
while (!robot.onCharger()) {
  console.log("이동 중");
[[  robot.move();
}~~}
robot.move();]]
console.log("충전소 도착");`,
      java: r`// AI 제안: 이동 상황을 알리며 충전소까지 전진해요
while (!robot.onCharger()) {
    System.out.println("이동 중");
[[    robot.move();
}~~}
robot.move();]]
System.out.println("충전소 도착");`,
      cpp: r`// AI 제안: 이동 상황을 알리며 충전소까지 전진해요
while (!robot.on_charger()) {
    std::cout << "이동 중" << '\n';
[[    robot.move();
}~~}
robot.move();]]
std::cout << "충전소 도착" << '\n';`,
    },
  },
  {
    id: 'u4m5', version: 1, unit: 4, type: 'final', title: '종합 탐험: 길이가 다른 복도',
    concept: 'loop', newConcept: null, prereq: ['횟수 반복', '반복 변수', '조건 반복', '값 갱신'], review: ['조건 반복', '값 갱신'], baseLevel: 3,
    vars: { main: { lens: [4, 7, 2] }, review: { lens: [3, 5, 1] }, apply: { lens: [6, 2, 8] } },
    goal: '길이가 다른 복도에서 같은 코드로 충전소까지 이동하고, 마지막에 "이동한 칸: N"을 출력하세요.',
    cases: (v) => v.lens.map((n) => ({ label: `${n}칸 복도`, world: corridor(n + 1), inputs: {} })),
    checks: () => [check.reach(), check.output((inp, lang, v, c) => [`이동한 칸: ${c.world.goal.x}`])],
    hints: [
      '사례마다 도착 위치와 출력한 칸 수를 확인해 보세요.',
      '칸 수를 세는 변수를 0으로 시작해서, 한 칸 갈 때마다 1씩 늘려 보세요.',
      { python: 'steps = 0 → while not robot.on_charger(): 안에서 robot.move()와 steps = steps + 1', javascript: 'let steps = 0; → while (!robot.onCharger()) { robot.move(); steps = steps + 1; }', java: 'int steps = 0; → while (!robot.onCharger()) { robot.move(); steps = steps + 1; }', cpp: 'int steps = 0; → while (!robot.on_charger()) { robot.move(); steps = steps + 1; }' },
    ],
    why: '조건 반복과 `{{key}}` 덕분에 복도 길이가 달라도 충전소까지 가서 이동한 칸을 정확히 셌어요.',
    code: {
      python: r`?이동한 칸 수를 셀 변수를 만들어요
steps = 0
?충전소에 도착할 때까지 전진하며 칸 수를 세요
while not robot.on_charger():
!    robot.move()
!    steps = steps + [[1~~0]]
?이동한 칸 수를 출력해요
print("이동한 칸: " + str(steps))`,
      javascript: r`?이동한 칸 수를 셀 변수를 만들어요
let steps = 0;
?충전소에 도착할 때까지 전진하며 칸 수를 세요
while (!robot.onCharger()) {
!  robot.move();
!  steps = steps + [[1~~0]];
}
?이동한 칸 수를 출력해요
console.log("이동한 칸: " + steps);`,
      java: r`?이동한 칸 수를 셀 변수를 만들어요
int steps = 0;
?충전소에 도착할 때까지 전진하며 칸 수를 세요
while (!robot.onCharger()) {
!    robot.move();
!    steps = steps + [[1~~0]];
}
?이동한 칸 수를 출력해요
System.out.println("이동한 칸: " + steps);`,
      cpp: r`?이동한 칸 수를 셀 변수를 만들어요
int steps = 0;
?충전소에 도착할 때까지 전진하며 칸 수를 세요
while (!robot.on_charger()) {
!    robot.move();
!    steps = steps + [[1~~0]];
}
?이동한 칸 수를 출력해요
std::cout << "이동한 칸: " << steps << '\n';`,
    },
  },
];
