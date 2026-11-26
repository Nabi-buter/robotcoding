// 5~8단원 미션
import { check } from '../core/grading.js';
import { corridor, pad, shaft } from '../core/world.js';

const r = String.raw;
const TF = (v, lang) => (lang === 'python' ? (v ? 'True' : 'False') : (v ? 'true' : 'false'));
void TF;

const FUNC = {
  python: /def\s+\w+\s*\(/,
  javascript: /function\s+\w+\s*\(|\w+\s*=\s*(\([^)]*\)|\w+)\s*=>/,
  java: { re: /static\s+[\w<>[\]]+\s+\w+\s*\(/, min: 2 },
  cpp: { re: /^[\w:<>]+\s+\w+\s*\([^;{]*\)\s*\{/m, min: 2 },
};
const requireFunction = (what = '함수') => check.requires(FUNC, `${what}를 직접 정의하고 불러서 사용해 주세요.`);

/** 구역을 차례로 지나가는 규칙: 전력이 비용 이상이면 이동하고 비용만큼 줄어든다. */
function zoneRun(battery, costs) {
  let moved = 0;
  for (const c of costs) {
    if (battery >= c) { battery -= c; moved++; } else break;
  }
  return { moved, battery, stoppedZone: moved < costs.length ? moved + 1 : 0 };
}

export const UNITS_5_8 = [
  // ───────────────────────── 5. 보급품 목록 ─────────────────────────
  {
    id: 'u5m1', version: 1, unit: 5, type: 'write', title: '보급품 상자',
    concept: 'list', newConcept: '목록과 인덱스', prereq: ['변수'], review: ['변수'], baseLevel: 1,
    vars: {
      main: { items: ['물', '배터리', '밧줄'], idx: 2, nth: '세' },
      review: { items: ['지도', '손전등', '물', '붕대'], idx: 3, nth: '네' },
      apply: { items: ['산소통', '통신기', '식량', '장갑', '로프'], idx: 1, nth: '두' },
    },
    goal: '목록에서 {{nth}} 번째 보급품을 출력하세요. 인덱스는 0부터 세요.',
    cases: () => [{ label: '보급품 상자', world: pad(), inputs: {} }],
    checks: (v) => [check.output(() => [v.items[v.idx]])],
    hints: [
      '출력된 보급품은 목록에서 몇 번째에 있나요?',
      '대괄호 [ ] 안의 수가 인덱스예요. 첫 번째는 0이에요.',
      '{{nth}} 번째 보급품의 인덱스는 {{idx}}예요. supplies[{{idx}}]',
    ],
    why: '`{{key}}`에서 인덱스 {{idx}}로 {{nth}} 번째 보급품을 꺼냈어요.',
    learn: {
      text: '목록은 여러 값을 순서대로 한곳에 저장해요. 각 값은 위치 번호(인덱스)로 꺼내며, 인덱스는 0부터 시작해요.',
      code: { python: 'supplies = ["물", "배터리", "밧줄"]\nprint(supplies[0])   # 물', javascript: 'const supplies = ["물", "배터리", "밧줄"];\nconsole.log(supplies[0]);   // 물', java: 'String[] supplies = {"물", "배터리", "밧줄"};\nSystem.out.println(supplies[0]);   // 물', cpp: 'std::vector<std::string> supplies = {"물", "배터리", "밧줄"};\nstd::cout << supplies[0] << \'\\n\';   // 물' },
      note: { java: 'Java 배열(String[])은 만들 때 길이가 정해지고 바꿀 수 없어요(고정 길이). 다음 미션들에서 길이와, 길이를 바꿀 수 있는 ArrayList를 배워요.', python: 'Python에서는 list라고 불러요.', javascript: 'JavaScript에서는 Array(배열)라고 불러요.', cpp: 'C++에서는 std::vector를 많이 써요.' },
    },
    code: {
      python: r`supplies = {{items}}
![[print(supplies[{{idx}}])~~print(supplies[0])]]`,
      javascript: r`const supplies = {{items}};
![[console.log(supplies[{{idx}}]);~~console.log(supplies[0]);]]`,
      java: r`String[] supplies = {{items}};
![[System.out.println(supplies[{{idx}}]);~~System.out.println(supplies[0]);]]`,
      cpp: r`std::vector<std::string> supplies = {{items}};
![[std::cout << supplies[{{idx}}] << '\n';~~std::cout << supplies[0] << '\n';]]`,
    },
  },
  {
    id: 'u5m2', version: 1, unit: 5, type: 'write', title: '보급품은 몇 개?',
    concept: 'list', newConcept: '길이', prereq: ['목록과 인덱스'], review: ['수와 문자열'], baseLevel: 2,
    vars: {
      main: { lists: [['물', '배터리', '밧줄'], ['지도', '손전등', '물', '붕대', '식량']] },
      review: { lists: [['산소통', '로프'], ['물', '장갑', '통신기', '식량']] },
      apply: { lists: [['물', '배터리', '밧줄', '지도', '손전등', '붕대'], ['통신기']] },
    },
    goal: '게임이 알려 주는 보급품 목록의 개수를 "보급품 N개"로 출력하세요. 개수가 다른 목록에서도 맞아야 해요.',
    gameNote: { python: 'mission.texts("supplies")는 게임이 주는 문자열 목록(list)이에요.', javascript: 'mission.texts("supplies")는 게임이 주는 문자열 배열(Array)이에요.', java: 'mission.textArray("supplies")는 게임이 주는 문자열 배열(String[])이에요.', cpp: 'mission.texts("supplies")는 게임이 주는 std::vector<std::string>이에요.' },
    cases: (v) => v.lists.map((items, i) => ({ label: `목록 ${i + 1} (${items.length}개)`, world: pad(), inputs: { supplies: items } })),
    checks: () => [check.output((inp) => [`보급품 ${inp.supplies.length}개`])],
    hints: [
      '실패한 목록의 실제 개수와 출력된 개수를 비교해 보세요.',
      '숫자를 직접 쓰면 목록이 바뀔 때 틀려요. 목록의 길이를 알려 주는 기능을 쓰세요.',
      { python: 'len(supplies)는 목록의 길이(개수)예요.', javascript: 'supplies.length는 배열의 길이(개수)예요.', java: '배열의 길이는 supplies.length로 알 수 있어요. 배열은 길이가 고정돼 있어요.', cpp: 'supplies.size()는 vector의 길이(개수)예요.' },
    ],
    why: '`{{key}}`가 목록의 길이를 직접 세어서 목록이 바뀌어도 개수가 맞았어요.',
    learn: {
      text: '목록의 길이(값의 개수)는 언어가 제공하는 기능으로 알 수 있어요. 길이를 쓰면 목록이 바뀌어도 코드를 고칠 필요가 없어요. 마지막 값의 인덱스는 길이-1이에요.',
      code: { python: 'supplies = ["물", "배터리"]\nprint(len(supplies))   # 2', javascript: 'const supplies = ["물", "배터리"];\nconsole.log(supplies.length);   // 2', java: 'String[] supplies = {"물", "배터리"};\nSystem.out.println(supplies.length);   // 2 (고정 길이)', cpp: 'std::vector<std::string> supplies = {"물", "배터리"};\nstd::cout << supplies.size() << \'\\n\';   // 2' },
      note: { java: '배열 길이는 메서드가 아니라 속성이라 괄호 없이 .length로 써요.' },
    },
    code: {
      python: r`=supplies = mission.texts("supplies")
![[print("보급품 " + str(len(supplies)) + "개")~~print("보급품 " + str(3) + "개")]]`,
      javascript: r`=const supplies = mission.texts("supplies");
![[console.log("보급품 " + supplies.length + "개");~~console.log("보급품 " + 3 + "개");]]`,
      java: r`=String[] supplies = mission.textArray("supplies");
![[System.out.println("보급품 " + supplies.length + "개");~~System.out.println("보급품 " + 3 + "개");]]`,
      cpp: r`=std::vector<std::string> supplies = mission.texts("supplies");
![[std::cout << "보급품 " << supplies.size() << "개" << '\n';~~std::cout << "보급품 " << 3 << "개" << '\n';]]`,
    },
  },
  {
    id: 'u5m3', version: 1, unit: 5, type: 'write', title: '하나씩 꺼내기',
    concept: 'list', newConcept: '순회', prereq: ['목록과 인덱스', '길이', '횟수 반복'], review: ['횟수 반복', '길이'], baseLevel: 2,
    vars: {
      main: { lists: [['물', '배터리', '밧줄'], ['지도', '붕대']] },
      review: { lists: [['손전등', '식량', '장갑', '로프'], ['물']] },
      apply: { lists: [['산소통', '통신기', '물', '지도', '붕대'], ['배터리', '밧줄']] },
    },
    goal: '보급품 목록을 처음부터 끝까지 순서대로 한 줄에 하나씩 출력하세요.',
    cases: (v) => v.lists.map((items, i) => ({ label: `목록 ${i + 1} (${items.length}개)`, world: pad(), inputs: { supplies: items } })),
    checks: () => [check.output((inp) => inp.supplies)],
    hints: [
      '출력된 줄이 보급품 이름인가요, 아니면 다른 글자인가요?',
      '반복할 때마다 꺼낸 값(변수)을 출력해야 해요. 따옴표로 감싸면 글자 그대로 나와요.',
      { python: 'for item in supplies: 아래에서 print(item)', javascript: 'for (const item of supplies) { console.log(item); }', java: 'ArrayList는 get(i)로 꺼내고 size()로 길이를 알아요: for (int i = 0; i < supplies.size(); i++) { System.out.println(supplies.get(i)); }', cpp: "for (const std::string& item : supplies) { std::cout << item << '\\n'; }" },
    ],
    why: '`{{key}}`가 목록의 값을 처음부터 끝까지 하나씩 꺼내서 개수가 달라도 모두 출력했어요.',
    learn: {
      text: '순회는 목록의 값을 처음부터 끝까지 하나씩 꺼내 같은 일을 하는 거예요. 목록 길이만큼 반복이 자동으로 정해져요.',
      code: { python: 'for item in supplies:\n    print(item)', javascript: 'for (const item of supplies) {\n  console.log(item);\n}', java: 'ArrayList<String> supplies = mission.texts("supplies");\nfor (int i = 0; i < supplies.size(); i++) {\n    System.out.println(supplies.get(i));\n}', cpp: 'for (const std::string& item : supplies) {\n    std::cout << item << \'\\n\';\n}' },
      note: { java: 'ArrayList<String>은 길이를 바꿀 수 있는 목록이에요. get(i)로 i번째 값을, size()로 개수를 알아요. (배열은 [i]와 .length)', cpp: '범위 기반 for 문은 vector의 값을 차례로 item에 담아 반복해요.', javascript: 'for...of는 배열의 값을 차례로 꺼내요.' },
    },
    code: {
      python: r`=supplies = mission.texts("supplies")
!for item in supplies:
    print([[item~~"item"]])`,
      javascript: r`=const supplies = mission.texts("supplies");
!for (const item of supplies) {
  console.log([[item~~"item"]]);
}`,
      java: r`=ArrayList<String> supplies = mission.texts("supplies");
!for (int i = 0; i < supplies.size(); i++) {
    System.out.println([[supplies.get(i)~~"supplies"]]);
}`,
      cpp: r`=std::vector<std::string> supplies = mission.texts("supplies");
!for (const std::string& item : supplies) {
    std::cout << [[item~~"item"]] << '\n';
}`,
    },
  },
  {
    id: 'u5m4', version: 1, unit: 5, type: 'fix', title: 'AI 코드 고치기: 사라진 마지막 보급품',
    concept: 'list', newConcept: null, prereq: ['길이', '순회'], review: ['길이', '목록과 인덱스'], baseLevel: 2,
    vars: {
      main: { lists: [['물', '배터리', '밧줄'], ['지도', '손전등', '붕대', '식량']] },
      review: { lists: [['통신기', '장갑'], ['물', '로프', '산소통']] },
      apply: { lists: [['식량', '물', '배터리', '지도', '밧줄'], ['붕대']] },
    },
    goal: '보급품을 모두 순서대로 출력해야 하는데, AI 코드는 마지막 보급품을 빠뜨려요. 고쳐 보세요.',
    cases: (v) => v.lists.map((items, i) => ({ label: `목록 ${i + 1} (${items.length}개)`, world: pad(), inputs: { supplies: items } })),
    checks: () => [check.output((inp) => inp.supplies)],
    hints: [
      '빠진 보급품은 목록의 어디에 있나요?',
      '반복 횟수를 정하는 식을 보세요. 목록 길이보다 적게 반복하고 있지 않나요?',
      '인덱스는 0부터 길이-1까지예요. 반복은 "인덱스 < 길이" 동안 해야 마지막 값까지 꺼내요.',
    ],
    why: '`{{key}}`로 반복 범위를 목록 길이 전체로 고쳐서 마지막 보급품까지 출력됐어요.',
    code: {
      python: r`# AI 제안: 보급품을 인덱스 순서대로 출력해요
supplies = mission.texts("supplies")
for i in range([[len(supplies)~~len(supplies) - 1]]):
    print(supplies[i])`,
      javascript: r`// AI 제안: 보급품을 인덱스 순서대로 출력해요
const supplies = mission.texts("supplies");
for (let i = 0; i < [[supplies.length~~supplies.length - 1]]; i++) {
  console.log(supplies[i]);
}`,
      java: r`// AI 제안: 보급품을 인덱스 순서대로 출력해요
ArrayList<String> supplies = mission.texts("supplies");
for (int i = 0; i < [[supplies.size()~~supplies.size() - 1]]; i++) {
    System.out.println(supplies.get(i));
}`,
      cpp: r`// AI 제안: 보급품을 인덱스 순서대로 출력해요
std::vector<std::string> supplies = mission.texts("supplies");
for (size_t i = 0; i < [[supplies.size()~~supplies.size() - 1]]; i++) {
    std::cout << supplies[i] << '\n';
}`,
    },
  },
  {
    id: 'u5m5', version: 1, unit: 5, type: 'final', title: '종합 탐험: 탐사 기록 완성',
    concept: 'list', newConcept: null, prereq: ['목록과 인덱스', '길이', '순회'], review: ['목록과 인덱스', '길이', '순회', '값 갱신'], baseLevel: 3,
    vars: {
      main: { lists: [['물', '배터리', '밧줄'], ['산소통', '식량', '지도', '붕대', '통신기']] },
      review: { lists: [['손전등', '장갑'], ['물', '로프', '지도', '식량']] },
      apply: { lists: [['통신기', '물', '배터리', '붕대', '밧줄', '지도'], ['산소통']] },
    },
    goal: '바뀐 보급품 목록을 순서대로 읽어 "1. 물"처럼 번호를 붙여 기록하고, 마지막 줄에 "총 N개"를 출력하세요.',
    cases: (v) => v.lists.map((items, i) => ({ label: `목록 ${i + 1} (${items.length}개)`, world: pad(), inputs: { supplies: items } })),
    checks: () => [check.output((inp) => [...inp.supplies.map((s, i) => `${i + 1}. ${s}`), `총 ${inp.supplies.length}개`])],
    hints: [
      '사례별 결과에서 번호와 총 개수를 기대한 값과 비교해 보세요.',
      '번호는 1부터 시작해 한 줄 쓸 때마다 1씩 커져야 해요. 총 개수는 목록의 길이예요.',
      { python: 'number = 1 → for item in supplies: print(str(number) + ". " + item); number = number + 1 → print("총 " + str(len(supplies)) + "개")', javascript: 'let number = 1; for (const item of supplies) { console.log(number + ". " + item); number++; } console.log("총 " + supplies.length + "개");', java: 'for (int i = 0; i < supplies.size(); i++) { System.out.println((i + 1) + ". " + supplies.get(i)); } System.out.println("총 " + supplies.size() + "개");', cpp: "int number = 1; for (const std::string& item : supplies) { std::cout << number << \". \" << item << '\\n'; number++; } std::cout << \"총 \" << supplies.size() << \"개\" << '\\n';" },
    ],
    why: '순회와 `{{key}}` 덕분에 목록이 바뀌어도 번호와 총 개수가 정확한 탐사 기록이 완성됐어요.',
    code: {
      python: r`=supplies = mission.texts("supplies")
?번호를 붙여 보급품을 하나씩 기록해요 (예: 1. 물)
number = 1
for item in supplies:
!    print(str(number) + ". " + item)
    number = number + 1
?마지막 줄에 전체 개수를 기록해요 (예: 총 3개)
![[print("총 " + str(len(supplies)) + "개")~~print("총 " + str(number) + "개")]]`,
      javascript: r`=const supplies = mission.texts("supplies");
?번호를 붙여 보급품을 하나씩 기록해요 (예: 1. 물)
let number = 1;
for (const item of supplies) {
!  console.log(number + ". " + item);
  number = number + 1;
}
?마지막 줄에 전체 개수를 기록해요 (예: 총 3개)
![[console.log("총 " + supplies.length + "개");~~console.log("총 " + number + "개");]]`,
      java: r`=ArrayList<String> supplies = mission.texts("supplies");
?번호를 붙여 보급품을 하나씩 기록해요 (예: 1. 물)
for (int i = 0; i < supplies.size(); i++) {
!    System.out.println((i + 1) + ". " + supplies.get(i));
}
?마지막 줄에 전체 개수를 기록해요 (예: 총 3개)
![[System.out.println("총 " + supplies.size() + "개");~~System.out.println("총 " + (supplies.size() + 1) + "개");]]`,
      cpp: r`=std::vector<std::string> supplies = mission.texts("supplies");
?번호를 붙여 보급품을 하나씩 기록해요 (예: 1. 물)
int number = 1;
for (const std::string& item : supplies) {
!    std::cout << number << ". " << item << '\n';
    number = number + 1;
}
?마지막 줄에 전체 개수를 기록해요 (예: 총 3개)
![[std::cout << "총 " << supplies.size() << "개" << '\n';~~std::cout << "총 " << number << "개" << '\n';]]`,
    },
  },

  // ───────────────────────── 6. 명령 재사용 ─────────────────────────
  {
    id: 'u6m1', version: 1, unit: 6, type: 'write', title: '나만의 명령 만들기',
    concept: 'function', newConcept: '함수 정의와 호출', prereq: ['문장 실행 순서'], review: ['문장 실행 순서'], baseLevel: 1, scope: 'program',
    vars: { main: { msg: '한 칸 이동' }, review: { msg: '전진 완료' }, apply: { msg: '구역 통과' } },
    goal: '한 칸 전진하고 "{{msg}}"라고 말하는 명령(함수)을 만들고, 세 번 불러서 3번 칸 충전소까지 가세요.',
    cases: () => [{ label: '세 칸 복도', world: corridor(4), inputs: {} }],
    checks: (v) => [check.reach(), check.output(() => [v.msg, v.msg, v.msg]), requireFunction()],
    hints: [
      '로봇이 몇 칸 갔나요? 함수를 몇 번 불렀는지 세어 보세요.',
      '함수를 정의만 하면 실행되지 않아요. 이름 뒤에 ()를 붙여 불러야 실행돼요.',
      { python: 'def step(): 아래에 들여 쓴 줄이 함수 내용이에요. step()을 세 번 쓰면 세 번 실행돼요.', javascript: 'function step() { ... } 를 정의하고 step();을 세 번 쓰세요.', java: 'static void step() { ... } 를 main 밖에 정의하고, main 안에서 step();을 세 번 쓰세요.', cpp: 'void step() { ... } 를 main 위에 정의하고, main 안에서 step();을 세 번 쓰세요.' },
    ],
    why: '`{{key}}`처럼 만든 명령을 불러 쓸 때마다 같은 동작이 반복돼 충전소에 도착했어요.',
    learn: {
      text: '함수는 여러 줄의 코드에 이름을 붙인 나만의 명령이에요. 한 번 정의(만들기)해 두면 이름()으로 언제든 불러(호출) 다시 쓸 수 있어요.',
      code: { python: 'def step():\n    robot.move()\n    print("한 칸 이동")\n\nstep()\nstep()', javascript: 'function step() {\n  robot.move();\n  console.log("한 칸 이동");\n}\n\nstep();\nstep();', java: 'static void step() {\n    robot.move();\n    System.out.println("한 칸 이동");\n}\n\npublic static void main(String[] args) {\n    step();\n    step();\n}', cpp: 'void step() {\n    robot.move();\n    std::cout << "한 칸 이동" << \'\\n\';\n}\n\nint main() {\n    step();\n    step();\n}' },
      note: { java: '이 단원부터는 메서드를 직접 만들 수 있도록 편집기에 main도 함께 보여요. Java 함수는 클래스 안의 static 메서드로 만들어요. void는 돌려주는 값이 없다는 뜻이에요.', cpp: '이 단원부터는 함수를 직접 만들 수 있도록 편집기에 main도 함께 보여요. void는 돌려주는 값이 없다는 뜻이에요.' },
    },
    code: {
      python: r`def step():
!    robot.move()
    print("{{msg}}")

step()
step()
[[step()~~]]`,
      javascript: r`function step() {
!  robot.move();
  console.log("{{msg}}");
}

step();
step();
[[step();~~]]`,
      java: r`static void step() {
!    robot.move();
    System.out.println("{{msg}}");
}

=public static void main(String[] args) {
    step();
    step();
    [[step();~~]]
=}`,
      cpp: r`void step() {
!    robot.move();
    std::cout << "{{msg}}" << '\n';
}

=int main() {
    step();
    step();
    [[step();~~]]
=}`,
    },
  },
  {
    id: 'u6m2', version: 1, unit: 6, type: 'write', title: '몇 칸이든 이동',
    concept: 'function', newConcept: '매개변수', prereq: ['함수 정의와 호출', '횟수 반복'], review: ['횟수 반복'], baseLevel: 2, scope: 'program',
    vars: { main: { a: 2, b: 3 }, review: { a: 1, b: 4 }, apply: { a: 3, b: 2 } },
    goal: 'n칸 이동하는 함수 하나로, {{a}}칸 이동 → "중간 지점" 말하기 → {{b}}칸 이동을 해서 충전소에 가세요.',
    cases: (v) => [{ label: `${v.a + v.b}칸 복도`, world: corridor(v.a + v.b + 1), inputs: {} }],
    checks: (v) => [check.sequence(() => [...Array(v.a).fill('move'), 'say:중간 지점', ...Array(v.b).fill('move')]), check.reach(), requireFunction()],
    hints: [
      '함수를 부를 때마다 로봇이 몇 칸씩 움직였나요?',
      '함수 안의 반복 횟수가 매개변수 n을 사용하고 있나요?',
      { python: 'def move_n(n): 안에서 for _ in range(n): 로 반복하면, move_n(2)는 2칸, move_n(3)은 3칸 이동해요.', javascript: 'function moveN(n) 안에서 i < n 동안 반복하면, moveN(2)는 2칸 이동해요.', java: 'static void moveN(int n) 안에서 i < n 동안 반복하면, moveN(2)는 2칸 이동해요.', cpp: 'void move_n(int n) 안에서 i < n 동안 반복하면, move_n(2)는 2칸 이동해요.' },
    ],
    why: '`{{key}}`처럼 매개변수로 칸 수를 넘겨서 같은 함수가 서로 다른 거리만큼 이동했어요.',
    learn: {
      text: '매개변수는 함수를 부를 때 넘겨주는 값을 받는 변수예요. 같은 함수라도 넘기는 값에 따라 다르게 동작할 수 있어요.',
      code: { python: 'def move_n(n):\n    for _ in range(n):\n        robot.move()\n\nmove_n(2)', javascript: 'function moveN(n) {\n  for (let i = 0; i < n; i++) {\n    robot.move();\n  }\n}\n\nmoveN(2);', java: 'static void moveN(int n) {\n    for (int i = 0; i < n; i++) {\n        robot.move();\n    }\n}', cpp: 'void move_n(int n) {\n    for (int i = 0; i < n; i++) {\n        robot.move();\n    }\n}' },
      note: { java: '매개변수에도 타입을 써요: (int n)', cpp: '매개변수에도 타입을 써요: (int n)' },
    },
    code: {
      python: r`def move_n(n):
    for _ in range([[n~~1]]):
        robot.move()

!move_n({{a}})
print("중간 지점")
move_n({{b}})`,
      javascript: r`function moveN(n) {
  for (let i = 0; i < [[n~~1]]; i++) {
    robot.move();
  }
}

!moveN({{a}});
console.log("중간 지점");
moveN({{b}});`,
      java: r`static void moveN(int n) {
    for (int i = 0; i < [[n~~1]]; i++) {
        robot.move();
    }
}

=public static void main(String[] args) {
!    moveN({{a}});
    System.out.println("중간 지점");
    moveN({{b}});
=}`,
      cpp: r`void move_n(int n) {
    for (int i = 0; i < [[n~~1]]; i++) {
        robot.move();
    }
}

=int main() {
!    move_n({{a}});
    std::cout << "중간 지점" << '\n';
    move_n({{b}});
=}`,
    },
  },
  {
    id: 'u6m3', version: 1, unit: 6, type: 'write', title: '남은 전력 계산기',
    concept: 'function', newConcept: '반환값', prereq: ['매개변수', '산술식'], review: ['산술식', '매개변수'], baseLevel: 2, scope: 'program',
    vars: { main: { b: 80, c: 30 }, review: { b: 60, c: 45 }, apply: { b: 95, c: 20 } },
    goal: '배터리와 비용을 받아 남은 전력을 돌려주는(return) 함수를 완성하고, remaining({{b}}, {{c}})의 결과를 출력하세요.',
    cases: () => [{ label: '계산기', world: pad(), inputs: {} }],
    checks: (v) => [check.output(() => [String(v.b - v.c)]), requireFunction()],
    hints: [
      '출력된 값이 {{b}} - {{c}}과 같나요?',
      'return 뒤에 오는 계산식이 함수가 돌려주는 값이에요.',
      'return battery - cost 처럼 쓰면 함수를 부른 자리에 계산 결과가 돌아와요.',
    ],
    why: '`{{key}}`가 계산 결과를 돌려줘서, 함수를 부른 자리에서 그 값을 출력할 수 있었어요.',
    learn: {
      text: 'return은 함수의 계산 결과를 부른 곳으로 돌려줘요. 돌려받은 값은 변수에 저장하거나 바로 출력할 수 있어요.',
      code: { python: 'def remaining(battery, cost):\n    return battery - cost\n\nprint(remaining(80, 30))   # 50', javascript: 'function remaining(battery, cost) {\n  return battery - cost;\n}\n\nconsole.log(remaining(80, 30));   // 50', java: 'static int remaining(int battery, int cost) {\n    return battery - cost;\n}', cpp: 'int remaining(int battery, int cost) {\n    return battery - cost;\n}' },
      note: { java: '돌려주는 값의 타입을 메서드 이름 앞에 써요: static int remaining(...)', cpp: '돌려주는 값의 타입을 함수 이름 앞에 써요: int remaining(...)' },
    },
    code: {
      python: r`def remaining(battery, cost):
!    return battery [[-~~+]] cost

print(remaining({{b}}, {{c}}))`,
      javascript: r`function remaining(battery, cost) {
!  return battery [[-~~+]] cost;
}

console.log(remaining({{b}}, {{c}}));`,
      java: r`static int remaining(int battery, int cost) {
!    return battery [[-~~+]] cost;
}

=public static void main(String[] args) {
    System.out.println(remaining({{b}}, {{c}}));
=}`,
      cpp: r`int remaining(int battery, int cost) {
!    return battery [[-~~+]] cost;
}

=int main() {
    std::cout << remaining({{b}}, {{c}}) << '\n';
=}`,
    },
  },
  {
    id: 'u6m4', version: 1, unit: 6, type: 'fix', title: 'AI 코드 고치기: 돌아오지 않는 값',
    concept: 'function', newConcept: null, prereq: ['반환값'], review: ['반환값'], baseLevel: 2, scope: 'program',
    vars: { main: { b: 70, c: 25 }, review: { b: 50, c: 15 }, apply: { b: 90, c: 55 } },
    goal: '"남은 전력: {{b}}-{{c}}의 값"이 출력돼야 하는데, AI가 만든 함수는 값을 돌려주지 않아요. 고쳐 보세요.',
    cases: () => [{ label: '계산기', world: pad(), inputs: {} }],
    checks: (v) => [check.output(() => [`남은 전력: ${v.b - v.c}`])],
    hints: [
      { python: '출력에 None이 보이나요? 함수가 아무것도 돌려주지 않으면 None이 돼요.', javascript: '출력에 undefined가 보이나요? 함수가 아무것도 돌려주지 않으면 undefined가 돼요.', java: '컴파일 오류 메시지를 읽어 보세요. 값을 돌려줘야 하는 메서드예요.', cpp: '컴파일 오류 메시지를 읽어 보세요. 값을 돌려줘야 하는 함수예요.' },
      '함수 안에서 계산한 결과가 함수 밖으로 나가고 있나요?',
      '계산 결과를 변수에 담기만 하면 함수 밖에서는 쓸 수 없어요. return으로 돌려줘야 해요.',
    ],
    why: '`{{key}}`로 계산 결과를 돌려주게 되어, 함수를 부른 자리에서 남은 전력을 출력했어요.',
    code: {
      python: r`# AI 제안: 남은 전력을 계산하는 함수
def remaining(battery, cost):
    [[return battery - cost~~result = battery - cost]]

print("남은 전력: " + str(remaining({{b}}, {{c}})))`,
      javascript: r`// AI 제안: 남은 전력을 계산하는 함수
function remaining(battery, cost) {
  [[return battery - cost;~~const result = battery - cost;]]
}

console.log("남은 전력: " + remaining({{b}}, {{c}}));`,
      java: r`// AI 제안: 남은 전력을 계산하는 메서드
static int remaining(int battery, int cost) {
    [[return battery - cost;~~int result = battery - cost;]]
}

public static void main(String[] args) {
    System.out.println("남은 전력: " + remaining({{b}}, {{c}}));
}`,
      cpp: r`// AI 제안: 남은 전력을 계산하는 함수
int remaining(int battery, int cost) {
    [[return battery - cost;~~int result = battery - cost;]]
}

int main() {
    std::cout << "남은 전력: " << remaining({{b}}, {{c}}) << '\n';
}`,
    },
  },
  {
    id: 'u6m5', version: 1, unit: 6, type: 'final', title: '종합 탐험: 두 경로의 남은 전력',
    concept: 'function', newConcept: null, prereq: ['함수 정의와 호출', '매개변수', '반환값', '순회'], review: ['함수 정의와 호출', '매개변수', '반환값', '순회'], baseLevel: 3, scope: 'program',
    vars: {
      main: { data: [[100, [10, 20, 15], [30, 25]], [80, [5, 5, 5, 5], [40]]] },
      review: { data: [[90, [30, 30], [10, 10, 10]], [60, [12], [20, 20, 5]]] },
      apply: { data: [[120, [25, 25, 25, 25], [50, 30]], [45, [9, 9], [44]]] },
    },
    goal: '경로의 이동 비용을 모두 더해 남은 전력을 돌려주는 함수를 만들고, 서로 다른 두 경로(A, B)에 재사용해 "A 경로: 값", "B 경로: 값"을 출력하세요.',
    cases: (v) => v.data.map(([battery, a, b], i) => ({ label: `사례 ${i + 1} · 배터리 ${battery}`, world: pad(), inputs: { battery, route_a: a, route_b: b } })),
    checks: () => [
      check.output((inp) => {
        const sum = (l) => l.reduce((s, x) => s + x, 0);
        return [`A 경로: ${inp.battery - sum(inp.route_a)}`, `B 경로: ${inp.battery - sum(inp.route_b)}`];
      }),
      requireFunction(),
    ],
    hints: [
      '사례마다 A와 B의 결과를 비교해 보세요. 두 줄 중 어느 쪽이 틀렸나요?',
      '두 번째 호출에 넘긴 경로가 B 경로인지 확인하고, 함수 안에서 비용을 모두 더하는지 보세요.',
      '함수 안에서 total을 0으로 시작해 경로의 비용을 하나씩 더한 뒤, battery - total을 돌려주세요.',
    ],
    why: '한 번 만든 함수를 `{{key}}`처럼 경로만 바꿔 다시 불러서 두 경로의 남은 전력을 모두 계산했어요.',
    code: {
      python: r`=battery = mission.number("battery")
=route_a = mission.numbers("route_a")
=route_b = mission.numbers("route_b")

?경로의 비용을 모두 더해 남은 전력을 돌려주는 함수를 만들어요
def remaining(battery, route):
    total = 0
    for cost in route:
!        total = total + cost
!    return battery - total

?같은 함수를 두 경로에 다시 사용해요
print("A 경로: " + str(remaining(battery, route_a)))
print("B 경로: " + str([[remaining(battery, route_b)~~remaining(battery, route_a)]]))`,
      javascript: r`=const battery = mission.number("battery");
=const routeA = mission.numbers("route_a");
=const routeB = mission.numbers("route_b");

?경로의 비용을 모두 더해 남은 전력을 돌려주는 함수를 만들어요
function remaining(battery, route) {
  let total = 0;
  for (const cost of route) {
!    total = total + cost;
  }
!  return battery - total;
}

?같은 함수를 두 경로에 다시 사용해요
console.log("A 경로: " + remaining(battery, routeA));
console.log("B 경로: " + [[remaining(battery, routeB)~~remaining(battery, routeA)]]);`,
      java: r`?경로의 비용을 모두 더해 남은 전력을 돌려주는 메서드를 만들어요
static int remaining(int battery, ArrayList<Integer> route) {
    int total = 0;
    for (int cost : route) {
!        total = total + cost;
    }
!    return battery - total;
}

=public static void main(String[] args) {
=    int battery = mission.number("battery");
=    ArrayList<Integer> routeA = mission.numbers("route_a");
=    ArrayList<Integer> routeB = mission.numbers("route_b");
?    같은 메서드를 두 경로에 다시 사용해요
    System.out.println("A 경로: " + remaining(battery, routeA));
    System.out.println("B 경로: " + remaining(battery, [[routeB~~routeA]]));
=}`,
      cpp: r`?경로의 비용을 모두 더해 남은 전력을 돌려주는 함수를 만들어요
int remaining(int battery, std::vector<int> route) {
    int total = 0;
    for (int cost : route) {
!        total = total + cost;
    }
!    return battery - total;
}

=int main() {
=    int battery = mission.number("battery");
=    std::vector<int> route_a = mission.numbers("route_a");
=    std::vector<int> route_b = mission.numbers("route_b");
?    같은 함수를 두 경로에 다시 사용해요
    std::cout << "A 경로: " << remaining(battery, route_a) << '\n';
    std::cout << "B 경로: " << remaining(battery, [[route_b~~route_a]]) << '\n';
=}`,
    },
  },

  // ───────────────────────── 7. 탐사 기록부 ─────────────────────────
  {
    id: 'u7m1', version: 1, unit: 7, type: 'write', title: '지역별 보급량',
    concept: 'dict', newConcept: '키와 값', prereq: ['변수'], review: ['변수'], baseLevel: 1,
    vars: { main: { region: '남쪽', v: 3 }, review: { region: '동쪽', v: 8 }, apply: { region: '북쪽', v: 5 } },
    goal: '탐사 기록부에서 "{{region}}" 지역의 보급량을 꺼내 출력하세요.',
    cases: () => [{ label: '탐사 기록부', world: pad(), inputs: {} }],
    checks: (v) => [check.output(() => [String(v.v)])],
    hints: [
      '출력된 보급량은 어느 지역의 값인가요?',
      '어떤 키로 값을 꺼내고 있는지 보세요. 키는 지역 이름이에요.',
      { python: 'stock["{{region}}"]처럼 대괄호 안에 키를 쓰면 그 키의 값이 나와요.', javascript: 'stock.get("{{region}}")처럼 get에 키를 넘기면 값이 나와요.', java: 'stock.get("{{region}}")처럼 get에 키를 넘기면 값이 나와요.', cpp: 'stock["{{region}}"]처럼 대괄호 안에 키를 쓰면 값이 나와요.' },
    ],
    why: '`{{key}}`에서 지역 이름(키)으로 보급량(값)을 바로 찾았어요.',
    learn: {
      text: '기록부(사전)는 "키 → 값" 짝을 저장해요. 순서 번호 대신 이름(키)으로 값을 찾을 수 있어요.',
      code: { python: 'stock = {"북쪽": 5, "남쪽": 3}\nprint(stock["북쪽"])   # 5', javascript: 'const stock = new Map([["북쪽", 5], ["남쪽", 3]]);\nconsole.log(stock.get("북쪽"));   // 5', java: 'HashMap<String, Integer> stock = new HashMap<>();\nstock.put("북쪽", 5);\nSystem.out.println(stock.get("북쪽"));   // 5', cpp: 'std::map<std::string, int> stock = {{"북쪽", 5}, {"남쪽", 3}};\nstd::cout << stock["북쪽"] << \'\\n\';   // 5' },
      note: { python: 'Python에서는 dict라고 불러요.', javascript: 'JavaScript의 Map은 get(키)로 찾고 set(키, 값)으로 저장해요.', java: 'HashMap<키 타입, 값 타입>으로 만들고 put으로 저장, get으로 찾아요.', cpp: 'std::map<키 타입, 값 타입>으로 만들어요.' },
    },
    code: {
      python: r`stock = {"북쪽": 5, "남쪽": 3, "동쪽": 8, "서쪽": 6}
![[print(stock["{{region}}"])~~print(stock["서쪽"])]]`,
      javascript: r`const stock = new Map([ ["북쪽", 5], ["남쪽", 3], ["동쪽", 8], ["서쪽", 6] ]);
![[console.log(stock.get("{{region}}"));~~console.log(stock.get("서쪽"));]]`,
      java: r`HashMap<String, Integer> stock = new HashMap<>();
stock.put("북쪽", 5);
stock.put("남쪽", 3);
stock.put("동쪽", 8);
stock.put("서쪽", 6);
![[System.out.println(stock.get("{{region}}"));~~System.out.println(stock.get("서쪽"));]]`,
      cpp: r`std::map<std::string, int> stock = {{"북쪽", 5}, {"남쪽", 3}, {"동쪽", 8}, {"서쪽", 6}};
![[std::cout << stock["{{region}}"] << '\n';~~std::cout << stock["서쪽"] << '\n';]]`,
    },
  },
  {
    id: 'u7m2', version: 1, unit: 7, type: 'write', title: '지역 이름으로 찾기',
    concept: 'dict', newConcept: '조회', prereq: ['키와 값'], review: ['키와 값', '수와 문자열'], baseLevel: 2,
    vars: {
      main: { data: [[{ 북쪽: 5, 남쪽: 3, 동쪽: 8 }, '동쪽'], [{ 북쪽: 2, 남쪽: 9, 서쪽: 4 }, '남쪽']] },
      review: { data: [[{ 언덕: 7, 동굴: 1 }, '동굴'], [{ 호수: 6, 숲: 3, 언덕: 2 }, '호수']] },
      apply: { data: [[{ 기지: 12, 계곡: 4, 숲: 9 }, '계곡'], [{ 동굴: 11, 호수: 5 }, '동굴']] },
    },
    goal: '게임이 알려 주는 지역 이름(region)으로 기록부(stock)에서 보급량을 찾아 "지역 보급량: 값"을 출력하세요.',
    gameNote: { python: 'mission.table("stock")은 게임이 주는 dict, mission.text("region")은 문자열이에요.', javascript: 'mission.table("stock")은 게임이 주는 Map, mission.text("region")은 문자열이에요.', java: 'mission.table("stock")은 HashMap<String, Integer>, mission.text("region")은 String이에요.', cpp: 'mission.table("stock")은 std::map<std::string, int>, mission.text("region")은 std::string이에요.' },
    cases: (v) => v.data.map(([stock, region], i) => ({ label: `사례 ${i + 1} · ${region}`, world: pad(), inputs: { stock, region } })),
    checks: () => [check.output((inp) => [`${inp.region} 보급량: ${inp.stock[inp.region]}`])],
    hints: [
      '실패한 사례의 지역 이름과 출력된 값을 비교해 보세요.',
      '키를 글자로 직접 쓰지 말고 region 변수를 키로 써 보세요.',
      { python: 'stock[region]', javascript: 'stock.get(region)', java: 'stock.get(region)', cpp: 'stock[region]' },
    ],
    why: '`{{key}}`에서 region 변수를 키로 써서 어떤 지역이 와도 보급량을 찾았어요.',
    learn: {
      text: '키 자리에 변수를 쓰면 그 변수에 담긴 이름으로 값을 찾아요. 찾을 지역이 바뀌어도 같은 코드로 조회할 수 있어요.',
      code: { python: 'region = "남쪽"\nprint(stock[region])', javascript: 'const region = "남쪽";\nconsole.log(stock.get(region));', java: 'String region = "남쪽";\nSystem.out.println(stock.get(region));', cpp: 'std::string region = "남쪽";\nstd::cout << stock[region] << \'\\n\';' },
    },
    code: {
      python: r`=stock = mission.table("stock")
=region = mission.text("region")
![[print(region + " 보급량: " + str(stock[region]))~~print(region + " 보급량: " + str(stock["북쪽"]))]]`,
      javascript: r`=const stock = mission.table("stock");
=const region = mission.text("region");
![[console.log(region + " 보급량: " + stock.get(region));~~console.log(region + " 보급량: " + stock.get("북쪽"));]]`,
      java: r`=HashMap<String, Integer> stock = mission.table("stock");
=String region = mission.text("region");
![[System.out.println(region + " 보급량: " + stock.get(region));~~System.out.println(region + " 보급량: " + stock.get("북쪽"));]]`,
      cpp: r`=std::map<std::string, int> stock = mission.table("stock");
=std::string region = mission.text("region");
![[std::cout << region << " 보급량: " << stock[region] << '\n';~~std::cout << region << " 보급량: " << stock["북쪽"] << '\n';]]`,
    },
  },
  {
    id: 'u7m3', version: 1, unit: 7, type: 'write', title: '보급품 수집',
    concept: 'dict', newConcept: '갱신', prereq: ['조회', '값 갱신'], review: ['조회', '값 갱신'], baseLevel: 2,
    vars: {
      main: { take: 2, data: [[{ 북쪽: 5, 남쪽: 3 }, '북쪽'], [{ 동쪽: 8, 서쪽: 6 }, '서쪽']] },
      review: { take: 3, data: [[{ 숲: 7, 호수: 4 }, '호수'], [{ 동굴: 9, 언덕: 3 }, '동굴']] },
      apply: { take: 4, data: [[{ 기지: 10, 계곡: 6, 숲: 5 }, '계곡'], [{ 북쪽: 4, 남쪽: 12 }, '남쪽']] },
    },
    goal: '수집한 {{take}}개만큼 기록부의 region 보급량을 줄여서 갱신하고, "지역 남은 수량: 값"을 출력하세요.',
    cases: (v) => v.data.map(([stock, region], i) => ({ label: `사례 ${i + 1} · ${region}`, world: pad(), inputs: { stock, region } })),
    checks: (v) => [check.output((inp) => [`${inp.region} 남은 수량: ${inp.stock[inp.region] - v.take}`])],
    hints: [
      '출력된 남은 수량이 처음 값에서 {{take}}만큼 줄었나요?',
      '기록부를 갱신하는 줄에서 몇을 빼고 있는지 보세요.',
      { python: 'stock[region] = stock[region] - {{take}}', javascript: 'stock.set(region, stock.get(region) - {{take}});', java: 'stock.put(region, stock.get(region) - {{take}});', cpp: 'stock[region] = stock[region] - {{take}};' },
    ],
    why: '`{{key}}`로 기록부의 값을 새 값으로 갱신해서 남은 수량이 정확했어요.',
    learn: {
      text: '같은 키에 새 값을 저장하면 기록부의 값이 바뀌어요(갱신). 지금 값을 꺼내 계산한 뒤 다시 저장하면 돼요.',
      code: { python: 'stock[region] = stock[region] - 2', javascript: 'stock.set(region, stock.get(region) - 2);', java: 'stock.put(region, stock.get(region) - 2);', cpp: 'stock[region] = stock[region] - 2;' },
    },
    code: {
      python: r`=stock = mission.table("stock")
=region = mission.text("region")
!stock[region] = stock[region] - [[{{take}}~~0]]
print(region + " 남은 수량: " + str(stock[region]))`,
      javascript: r`=const stock = mission.table("stock");
=const region = mission.text("region");
!stock.set(region, stock.get(region) - [[{{take}}~~0]]);
console.log(region + " 남은 수량: " + stock.get(region));`,
      java: r`=HashMap<String, Integer> stock = mission.table("stock");
=String region = mission.text("region");
!stock.put(region, stock.get(region) - [[{{take}}~~0]]);
System.out.println(region + " 남은 수량: " + stock.get(region));`,
      cpp: r`=std::map<std::string, int> stock = mission.table("stock");
=std::string region = mission.text("region");
!stock[region] = stock[region] - [[{{take}}~~0]];
std::cout << region << " 남은 수량: " << stock[region] << '\n';`,
    },
  },
  {
    id: 'u7m4', version: 1, unit: 7, type: 'fix', title: 'AI 코드 고치기: 엉뚱한 지역 갱신',
    concept: 'dict', newConcept: null, prereq: ['조회', '갱신'], review: ['갱신'], baseLevel: 2,
    vars: {
      main: { data: [[{ 북쪽: 6, 남쪽: 5, 동쪽: 9 }, '남쪽', 2], [{ 북쪽: 3, 동쪽: 7 }, '동쪽', 4]] },
      review: { data: [[{ 북쪽: 8, 숲: 6 }, '숲', 1], [{ 북쪽: 2, 호수: 9 }, '호수', 5]] },
      apply: { data: [[{ 북쪽: 10, 계곡: 7, 기지: 4 }, '기지', 3], [{ 북쪽: 1, 언덕: 6 }, '언덕', 6]] },
    },
    goal: '수집한 지역(region)의 보급량에서 수집량(taken)을 빼서 기록해야 하는데, AI 코드는 다른 지역을 갱신해요. 고쳐 보세요.',
    cases: (v) => v.data.map(([stock, region, taken], i) => ({ label: `사례 ${i + 1} · ${region} ${taken}개 수집`, world: pad(), inputs: { stock, region, taken } })),
    checks: () => [check.output((inp) => [`${inp.region} 남은 수량: ${inp.stock[inp.region] - inp.taken}`])],
    hints: [
      '출력된 남은 수량이 처음 값 그대로인가요?',
      '갱신하는 줄의 키를 보세요. 어느 지역의 값을 바꾸고 있나요?',
      '바꿀 지역도 region 변수로 지정해야 해요. 키 자리에 글자 대신 region을 쓰세요.',
    ],
    why: '`{{key}}`로 수집한 지역 자체를 갱신해서 남은 수량이 맞게 기록됐어요.',
    code: {
      python: r`# AI 제안: 수집한 지역의 보급량을 갱신해요
stock = mission.table("stock")
region = mission.text("region")
taken = mission.number("taken")
[[stock[region] = stock[region] - taken~~stock["북쪽"] = stock[region] - taken]]
print(region + " 남은 수량: " + str(stock[region]))`,
      javascript: r`// AI 제안: 수집한 지역의 보급량을 갱신해요
const stock = mission.table("stock");
const region = mission.text("region");
const taken = mission.number("taken");
[[stock.set(region, stock.get(region) - taken);~~stock.set("북쪽", stock.get(region) - taken);]]
console.log(region + " 남은 수량: " + stock.get(region));`,
      java: r`// AI 제안: 수집한 지역의 보급량을 갱신해요
HashMap<String, Integer> stock = mission.table("stock");
String region = mission.text("region");
int taken = mission.number("taken");
[[stock.put(region, stock.get(region) - taken);~~stock.put("북쪽", stock.get(region) - taken);]]
System.out.println(region + " 남은 수량: " + stock.get(region));`,
      cpp: r`// AI 제안: 수집한 지역의 보급량을 갱신해요
std::map<std::string, int> stock = mission.table("stock");
std::string region = mission.text("region");
int taken = mission.number("taken");
[[stock[region] = stock[region] - taken;~~stock["북쪽"] = stock[region] - taken;]]
std::cout << region << " 남은 수량: " << stock[region] << '\n';`,
    },
  },
  {
    id: 'u7m5', version: 1, unit: 7, type: 'final', title: '종합 탐험: 탐사 기록부',
    concept: 'dict', newConcept: null, prereq: ['키와 값', '조회', '갱신'], review: ['키와 값', '조회', '갱신'], baseLevel: 3,
    vars: {
      main: { data: [[{ 북쪽: 12, 남쪽: 7, 동굴: 4 }, '남쪽', 3], [{ 호수: 9, 숲: 15 }, '숲', 6]] },
      review: { data: [[{ 언덕: 5, 계곡: 8 }, '언덕', 5], [{ 기지: 20, 동쪽: 3, 서쪽: 6 }, '기지', 7]] },
      apply: { data: [[{ 동굴: 14, 호수: 2 }, '동굴', 9], [{ 북쪽: 6, 남쪽: 6, 숲: 11 }, '북쪽', 1]] },
    },
    goal: '지역 이름(region)으로 보급량을 찾아 출력하고, 수집량(taken)만큼 빼서 기록부를 갱신한 뒤 남은 수량을 기록하세요.',
    cases: (v) => v.data.map(([stock, region, taken], i) => ({ label: `사례 ${i + 1} · ${region} ${taken}개 수집`, world: pad(), inputs: { stock, region, taken } })),
    checks: () => [check.output((inp) => [`${inp.region} 보급량: ${inp.stock[inp.region]}`, `수집: ${inp.taken}개`, `남은 수량: ${inp.stock[inp.region] - inp.taken}`])],
    hints: [
      '사례별로 세 줄의 기록을 기대한 결과와 비교해 보세요.',
      '"남은 수량"은 기록부를 갱신한 다음에 기록부에서 다시 꺼낸 값이어야 해요.',
      '순서: ① region 보급량 출력 ② 기록부 갱신 ③ "수집: N개" 출력 ④ 갱신된 값으로 "남은 수량" 출력',
    ],
    why: '`{{key}}`로 기록부를 갱신한 뒤 다시 조회해서 모든 사례의 탐사 기록이 정확해졌어요.',
    code: {
      python: r`=stock = mission.table("stock")
=region = mission.text("region")
=taken = mission.number("taken")
?지역 이름으로 보급량을 찾아 "지역 보급량: 값"을 출력해요
print(region + " 보급량: " + str(stock[region]))
?수집한 만큼 빼서 기록부를 갱신해요
!stock[region] = stock[region] - [[taken~~1]]
?"수집: N개"를 출력해요
print("수집: " + str(taken) + "개")
?갱신된 기록부에서 "남은 수량: 값"을 출력해요
print("남은 수량: " + str(stock[region]))`,
      javascript: r`=const stock = mission.table("stock");
=const region = mission.text("region");
=const taken = mission.number("taken");
?지역 이름으로 보급량을 찾아 "지역 보급량: 값"을 출력해요
console.log(region + " 보급량: " + stock.get(region));
?수집한 만큼 빼서 기록부를 갱신해요
!stock.set(region, stock.get(region) - [[taken~~1]]);
?"수집: N개"를 출력해요
console.log("수집: " + taken + "개");
?갱신된 기록부에서 "남은 수량: 값"을 출력해요
console.log("남은 수량: " + stock.get(region));`,
      java: r`=HashMap<String, Integer> stock = mission.table("stock");
=String region = mission.text("region");
=int taken = mission.number("taken");
?지역 이름으로 보급량을 찾아 "지역 보급량: 값"을 출력해요
System.out.println(region + " 보급량: " + stock.get(region));
?수집한 만큼 빼서 기록부를 갱신해요
!stock.put(region, stock.get(region) - [[taken~~1]]);
?"수집: N개"를 출력해요
System.out.println("수집: " + taken + "개");
?갱신된 기록부에서 "남은 수량: 값"을 출력해요
System.out.println("남은 수량: " + stock.get(region));`,
      cpp: r`=std::map<std::string, int> stock = mission.table("stock");
=std::string region = mission.text("region");
=int taken = mission.number("taken");
?지역 이름으로 보급량을 찾아 "지역 보급량: 값"을 출력해요
std::cout << region << " 보급량: " << stock[region] << '\n';
?수집한 만큼 빼서 기록부를 갱신해요
!stock[region] = stock[region] - [[taken~~1]];
?"수집: N개"를 출력해요
std::cout << "수집: " << taken << "개" << '\n';
?갱신된 기록부에서 "남은 수량: 값"을 출력해요
std::cout << "남은 수량: " << stock[region] << '\n';`,
    },
  },

  // ───────────────────────── 8. 마지막 구조 탐험 ─────────────────────────
  {
    id: 'u8m1', version: 1, unit: 8, type: 'write', title: '구역 비용 모두 더하기',
    concept: 'combine', newConcept: '개념 조합하기', prereq: ['순회', '값 갱신'], review: ['순회', '값 갱신', '목록과 인덱스'], baseLevel: 2,
    vars: {
      main: { lists: [[10, 15, 25], [5, 30, 12, 8]] },
      review: { lists: [[40, 20], [7, 7, 7, 7, 7]] },
      apply: { lists: [[18, 22, 9, 31], [50]] },
    },
    goal: '여러 구역의 에너지 비용 목록(costs)을 순회하며 모두 더해 "총 비용: 값"을 출력하세요.',
    cases: (v) => v.lists.map((costs, i) => ({ label: `구역 ${costs.length}곳`, world: pad(), inputs: { costs } })),
    checks: () => [check.output((inp) => [`총 비용: ${inp.costs.reduce((s, x) => s + x, 0)}`])],
    hints: [
      '총 비용이 실제 비용의 합보다 작거나 개수와 같지 않나요?',
      '반복할 때마다 total에 무엇을 더하고 있는지 보세요.',
      '꺼낸 비용(cost)을 total에 더해 다시 저장해요: total = total + cost',
    ],
    why: '순회하면서 `{{key}}`로 비용을 누적해 모든 구역의 총 비용을 구했어요.',
    learn: {
      text: '마지막 단원에서는 지금까지 배운 목록·조건·반복·함수를 함께 써요. 먼저 목록을 순회하며 값을 누적하는 방법을 복습해요. 누적 변수는 반복 전에 0으로 시작해요.',
      code: { python: 'total = 0\nfor cost in costs:\n    total = total + cost', javascript: 'let total = 0;\nfor (const cost of costs) {\n  total = total + cost;\n}', java: 'int total = 0;\nfor (int cost : costs) {\n    total = total + cost;\n}', cpp: 'int total = 0;\nfor (int cost : costs) {\n    total = total + cost;\n}' },
    },
    code: {
      python: r`=costs = mission.numbers("costs")
total = 0
for cost in costs:
!    total = total + [[cost~~1]]
print("총 비용: " + str(total))`,
      javascript: r`=const costs = mission.numbers("costs");
let total = 0;
for (const cost of costs) {
!  total = total + [[cost~~1]];
}
console.log("총 비용: " + total);`,
      java: r`=ArrayList<Integer> costs = mission.numbers("costs");
int total = 0;
for (int cost : costs) {
!    total = total + [[cost~~1]];
}
System.out.println("총 비용: " + total);`,
      cpp: r`=std::vector<int> costs = mission.numbers("costs");
int total = 0;
for (int cost : costs) {
!    total = total + [[cost~~1]];
}
std::cout << "총 비용: " << total << '\n';`,
    },
  },
  {
    id: 'u8m2', version: 1, unit: 8, type: 'write', title: '이동 가능 판단 함수',
    concept: 'combine', newConcept: null, prereq: ['반환값', '비교 연산자', '조건 분기', '순회'], review: ['반환값', '비교 연산자', '조건 분기'], baseLevel: 2, scope: 'program',
    vars: {
      main: { data: [[20, [10, 20, 30]], [15, [16, 15, 3]]] },
      review: { data: [[40, [40, 41]], [9, [1, 9, 10, 2]]] },
      apply: { data: [[25, [30, 25, 24]], [50, [49, 50, 51, 60]]] },
    },
    goal: '전력이 비용 이상이면 이동할 수 있어요. 이동 가능 여부를 돌려주는 함수를 완성하고, 구역마다 "구역 N: 가능" 또는 "구역 N: 불가"를 출력하세요.',
    cases: (v) => v.data.map(([battery, costs], i) => ({ label: `사례 ${i + 1} · 전력 ${battery}`, world: pad(), inputs: { battery, costs } })),
    checks: () => [check.output((inp) => inp.costs.map((c, i) => `구역 ${i + 1}: ${inp.battery >= c ? '가능' : '불가'}`)), requireFunction()],
    hints: [
      '전력과 비용이 같은 구역의 결과를 확인해 보세요.',
      '함수가 돌려주는 비교식의 연산자를 보세요.',
      '"이상"은 같은 값도 포함하니 >= 를 써요: return battery >= cost',
    ],
    why: '`{{key}}`가 이동 가능 여부를 참·거짓으로 돌려줘서 if 문이 구역마다 올바르게 판단했어요.',
    code: {
      python: r`def can_move(battery, cost):
!    return battery [[>=~~<=]] cost

=battery = mission.number("battery")
=costs = mission.numbers("costs")
number = 1
for cost in costs:
    if can_move(battery, cost):
        print("구역 " + str(number) + ": 가능")
    else:
        print("구역 " + str(number) + ": 불가")
    number = number + 1`,
      javascript: r`function canMove(battery, cost) {
!  return battery [[>=~~<=]] cost;
}

=const battery = mission.number("battery");
=const costs = mission.numbers("costs");
let number = 1;
for (const cost of costs) {
  if (canMove(battery, cost)) {
    console.log("구역 " + number + ": 가능");
  } else {
    console.log("구역 " + number + ": 불가");
  }
  number = number + 1;
}`,
      java: r`static boolean canMove(int battery, int cost) {
!    return battery [[>=~~<=]] cost;
}

=public static void main(String[] args) {
=    int battery = mission.number("battery");
=    ArrayList<Integer> costs = mission.numbers("costs");
    for (int i = 0; i < costs.size(); i++) {
        if (canMove(battery, costs.get(i))) {
            System.out.println("구역 " + (i + 1) + ": 가능");
        } else {
            System.out.println("구역 " + (i + 1) + ": 불가");
        }
    }
=}`,
      cpp: r`bool can_move(int battery, int cost) {
!    return battery [[>=~~<=]] cost;
}

=int main() {
=    int battery = mission.number("battery");
=    std::vector<int> costs = mission.numbers("costs");
    for (size_t i = 0; i < costs.size(); i++) {
        if (can_move(battery, costs[i])) {
            std::cout << "구역 " << i + 1 << ": 가능" << '\n';
        } else {
            std::cout << "구역 " << i + 1 << ": 불가" << '\n';
        }
    }
=}`,
    },
  },
  {
    id: 'u8m3', version: 1, unit: 8, type: 'fix', title: 'AI 코드 고치기: 경계값 오류',
    concept: 'combine', newConcept: null, prereq: ['반환값', '비교 연산자', '순회', '조건 분기'], review: ['비교 연산자', '반환값'], baseLevel: 2, scope: 'program',
    vars: {
      main: { data: [[30, [10, 20, 5]], [25, [5, 10, 10, 1]]] },
      review: { data: [[12, [4, 4, 4, 4]], [50, [25, 25, 1]]] },
      apply: { data: [[18, [9, 9, 9]], [40, [10, 30, 2]]] },
    },
    goal: '전력이 비용 "이상"이면 다음 구역으로 이동하고 전력이 비용만큼 줄어요. AI 코드는 전력과 비용이 같을 때 멈춰 버려요. 경계값 오류를 찾아 고치세요.',
    cases: (v) => v.data.map(([battery, costs], i) => {
      const run = zoneRun(battery, costs);
      const world = corridor(costs.length + 1);
      world.goal = { x: run.moved, y: 0 };
      return { label: `사례 ${i + 1} · 전력 ${battery} · 비용 ${costs.join(', ')}`, world, inputs: { battery, costs } };
    }),
    checks: () => [check.reach(), check.output((inp) => [`남은 전력: ${zoneRun(inp.battery, inp.costs).battery}`])],
    hints: [
      '로봇이 멈춘 구역의 비용과 그때 남은 전력을 비교해 보세요.',
      '이동 가능 여부를 판단하는 함수의 비교 연산자를 보세요.',
      '전력과 비용이 같아도 이동할 수 있어요. > 는 같은 값을 포함하지 않아요. >= 로 바꿔 보세요.',
    ],
    why: '`{{key}}`로 경계값(같은 경우)을 포함하게 고쳐서 전력을 남김없이 써서 끝까지 이동했어요.',
    code: {
      python: r`# AI 제안: 전력이 충분한 동안 다음 구역으로 이동해요
def can_move(battery, cost):
    return [[battery >= cost~~battery > cost]]

battery = mission.number("battery")
costs = mission.numbers("costs")
for cost in costs:
    if can_move(battery, cost):
        robot.move()
        battery = battery - cost
    else:
        break
print("남은 전력: " + str(battery))`,
      javascript: r`// AI 제안: 전력이 충분한 동안 다음 구역으로 이동해요
function canMove(battery, cost) {
  return [[battery >= cost~~battery > cost]];
}

let battery = mission.number("battery");
const costs = mission.numbers("costs");
for (const cost of costs) {
  if (canMove(battery, cost)) {
    robot.move();
    battery = battery - cost;
  } else {
    break;
  }
}
console.log("남은 전력: " + battery);`,
      java: r`// AI 제안: 전력이 충분한 동안 다음 구역으로 이동해요
static boolean canMove(int battery, int cost) {
    return [[battery >= cost~~battery > cost]];
}

public static void main(String[] args) {
    int battery = mission.number("battery");
    ArrayList<Integer> costs = mission.numbers("costs");
    for (int cost : costs) {
        if (canMove(battery, cost)) {
            robot.move();
            battery = battery - cost;
        } else {
            break;
        }
    }
    System.out.println("남은 전력: " + battery);
}`,
      cpp: r`// AI 제안: 전력이 충분한 동안 다음 구역으로 이동해요
bool can_move(int battery, int cost) {
    return [[battery >= cost~~battery > cost]];
}

int main() {
    int battery = mission.number("battery");
    std::vector<int> costs = mission.numbers("costs");
    for (int cost : costs) {
        if (can_move(battery, cost)) {
            robot.move();
            battery = battery - cost;
        } else {
            break;
        }
    }
    std::cout << "남은 전력: " << battery << '\n';
}`,
    },
  },
  {
    id: 'u8m4', version: 1, unit: 8, type: 'final', title: '종합 탐험: 새로운 지도, 나만의 구조 전략',
    concept: 'combine', newConcept: null, prereq: ['순회', '조건 분기', '반환값', '값 갱신'], review: ['목록과 인덱스', '순회', '조건 분기', '반환값', '값 갱신'], baseLevel: 3, scope: 'program',
    vars: {
      main: { data: [[50, [10, 15, 25]], [30, [10, 25, 5]], [100, [20, 20, 20, 20]]] },
      review: { data: [[20, [5, 5, 10]], [12, [6, 7, 1]], [9, [3, 3, 3, 1]]] },
      apply: { data: [[60, [30, 30, 1]], [45, [15, 15, 15]], [10, [11, 2]]] },
    },
    goal: '새로운 세로 지도예요. 로봇은 아래로 내려가며 구역을 지나요. 전력이 비용 이상이면 이동하고 전력이 줄어요. 끝(충전소)에 닿으면 "구조 완료", 못 가는 구역을 만나면 그 자리에서 "구조 요청: N번 구역"을 출력하고, 마지막에 "남은 전력: 값"을 출력하세요. 이동 가능 여부는 함수로 판단해요.',
    cases: (v) => v.data.map(([battery, costs], i) => {
      const run = zoneRun(battery, costs);
      const world = shaft(costs.length + 1);
      world.goal = { x: 0, y: run.moved };
      return { label: `사례 ${i + 1} · 전력 ${battery} · 비용 ${costs.join(', ')}`, world, inputs: { battery, costs } };
    }),
    checks: () => [
      check.reach(),
      check.output((inp) => {
        const run = zoneRun(inp.battery, inp.costs);
        return [run.stoppedZone ? `구조 요청: ${run.stoppedZone}번 구역` : '구조 완료', `남은 전력: ${run.battery}`];
      }),
      requireFunction(),
    ],
    hints: [
      '사례마다 로봇이 멈춘 위치와 출력을 비교해 보세요. 전력과 비용이 같은 구역이 있나요?',
      '구역을 순회하면서 함수로 이동 여부를 묻고, 못 가면 몇 번 구역인지 기억한 뒤 반복을 멈춰요(break).',
      '끝까지 갔는지(멈춘 구역이 없는지)에 따라 "구조 완료"와 "구조 요청: N번 구역" 중 하나를 출력하고, 마지막에 남은 전력을 출력해요.',
    ],
    why: '함수 판단과 `{{key}}`를 조합한 나만의 전략으로 모든 사례에서 구조 임무를 완수했어요.',
    code: {
      python: r`=battery = mission.number("battery")
=costs = mission.numbers("costs")

?이동 가능 여부를 판단하는 함수를 만들어요 (전력이 비용과 같아도 이동할 수 있어요)
def can_move(battery, cost):
    return [[battery >= cost~~battery > cost]]

?구역을 차례로 살펴보며 이동하고, 못 가는 구역을 만나면 번호를 기억하고 멈춰요
stopped = 0
zone = 1
for cost in costs:
    if can_move(battery, cost):
        robot.move()
        battery = battery - cost
    else:
!        stopped = zone
!        break
    zone = zone + 1

?결과를 기록해요
if stopped == 0:
    print("구조 완료")
else:
    print("구조 요청: " + str(stopped) + "번 구역")
print("남은 전력: " + str(battery))`,
      javascript: r`=let battery = mission.number("battery");
=const costs = mission.numbers("costs");

?이동 가능 여부를 판단하는 함수를 만들어요 (전력이 비용과 같아도 이동할 수 있어요)
function canMove(battery, cost) {
  return [[battery >= cost~~battery > cost]];
}

?구역을 차례로 살펴보며 이동하고, 못 가는 구역을 만나면 번호를 기억하고 멈춰요
let stopped = 0;
let zone = 1;
for (const cost of costs) {
  if (canMove(battery, cost)) {
    robot.move();
    battery = battery - cost;
  } else {
!    stopped = zone;
!    break;
  }
  zone = zone + 1;
}

?결과를 기록해요
if (stopped === 0) {
  console.log("구조 완료");
} else {
  console.log("구조 요청: " + stopped + "번 구역");
}
console.log("남은 전력: " + battery);`,
      java: r`?이동 가능 여부를 판단하는 메서드를 만들어요 (전력이 비용과 같아도 이동할 수 있어요)
static boolean canMove(int battery, int cost) {
    return [[battery >= cost~~battery > cost]];
}

=public static void main(String[] args) {
=    int battery = mission.number("battery");
=    ArrayList<Integer> costs = mission.numbers("costs");
?    구역을 차례로 살펴보며 이동하고, 못 가는 구역을 만나면 번호를 기억하고 멈춰요
    int stopped = 0;
    for (int i = 0; i < costs.size(); i++) {
        if (canMove(battery, costs.get(i))) {
            robot.move();
            battery = battery - costs.get(i);
        } else {
!            stopped = i + 1;
!            break;
        }
    }
?    결과를 기록해요
    if (stopped == 0) {
        System.out.println("구조 완료");
    } else {
        System.out.println("구조 요청: " + stopped + "번 구역");
    }
    System.out.println("남은 전력: " + battery);
=}`,
      cpp: r`?이동 가능 여부를 판단하는 함수를 만들어요 (전력이 비용과 같아도 이동할 수 있어요)
bool can_move(int battery, int cost) {
    return [[battery >= cost~~battery > cost]];
}

=int main() {
=    int battery = mission.number("battery");
=    std::vector<int> costs = mission.numbers("costs");
?    구역을 차례로 살펴보며 이동하고, 못 가는 구역을 만나면 번호를 기억하고 멈춰요
    int stopped = 0;
    for (size_t i = 0; i < costs.size(); i++) {
        if (can_move(battery, costs[i])) {
            robot.move();
            battery = battery - costs[i];
        } else {
!            stopped = i + 1;
!            break;
        }
    }
?    결과를 기록해요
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
