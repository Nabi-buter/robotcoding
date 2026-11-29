// 9~12단원 미션 (네 언어 공통): 문자열, 격자 지도, 찾기와 정렬, 나만의 자료형
// 코드 표기법은 core/levels.js 참고. 문자열 단원의 신호는 영문 대문자만 쓴다(C++ std::string은 바이트 단위라서).
import { check } from '../core/grading.js';
import { pad, ring, openGrid, maze } from '../core/world.js';

const r = String.raw;
const CLASS = check.requires({ python: /class\s+\w+/, javascript: /class\s+\w+/, java: /class\s+\w+/, cpp: /(struct|class)\s+\w+/ }, '클래스(C++는 struct도 가능)를 직접 정의해서 써 주세요.');
const rle = (s) => { let out = ''; for (let i = 0; i < s.length;) { let j = i; while (j < s.length && s[j] === s[i]) j++; out += s[i] + (j - i); i = j; } return out; };
const rev = (s) => [...s].reverse().join('');

export const UNITS_9_12 = [
  // ───────────────────────── 9. 문자열 탐사 ─────────────────────────
  {
    id: 'u9m1', version: 1, unit: 9, type: 'write', title: '신호 해독기',
    concept: 'string', newConcept: '문자열 인덱스와 길이', prereq: ['목록과 인덱스', '길이'], review: ['목록과 인덱스'], baseLevel: 1,
    vars: { main: { sigs: ['ROVER', 'SOS'] }, review: { sigs: ['HELP', 'GO'] }, apply: { sigs: ['ALPHA', 'BASE'] } },
    goal: '받은 신호(signal)의 첫 글자와 길이를 "첫 글자: R", "길이: 5"처럼 출력하세요.',
    cases: (v) => v.sigs.map((sig) => ({ label: `신호 ${sig}`, world: pad(), inputs: { signal: sig } })),
    checks: () => [check.output((inp) => [`첫 글자: ${inp.signal[0]}`, `길이: ${inp.signal.length}`])],
    hints: [
      '출력된 길이가 실제 글자 수와 같나요? 두 사례를 모두 보세요.',
      '숫자를 직접 쓰면 신호가 바뀔 때 틀려요. 길이를 알려 주는 기능을 쓰세요.',
      { python: 'signal[0]은 첫 글자, len(signal)은 글자 수예요.', javascript: 'signal[0]은 첫 글자, signal.length는 글자 수예요.', java: 'signal.charAt(0)은 첫 글자, signal.length()는 글자 수예요.', cpp: 'signal[0]은 첫 글자, signal.size()는 글자 수예요.' },
    ],
    why: '`{{key}}`로 글자 수를 직접 세어서 어떤 신호가 와도 맞았어요.',
    learn: {
      text: '문자열은 글자가 순서대로 놓인 목록과 비슷해요. 인덱스로 글자 하나를 꺼내고, 길이로 글자 수를 알아요. 인덱스는 0부터예요.',
      code: { python: 'signal = "ROVER"\nprint(signal[0])     # R\nprint(len(signal))   # 5', javascript: 'const signal = "ROVER";\nconsole.log(signal[0]);       // R\nconsole.log(signal.length);   // 5', java: 'String signal = "ROVER";\nSystem.out.println(signal.charAt(0));    // R\nSystem.out.println(signal.length());     // 5', cpp: 'std::string signal = "ROVER";\nstd::cout << signal[0] << \'\\n\';       // R\nstd::cout << signal.size() << \'\\n\';   // 5' },
      note: { java: 'Java 문자열의 길이는 메서드라서 괄호를 붙여요: length(). (배열은 괄호 없는 .length)' },
    },
    code: {
      python: r`=signal = mission.text("signal")
print("첫 글자: " + signal[0])
!print("길이: " + str([[len(signal)~~0]]))`,
      javascript: r`=const signal = mission.text("signal");
console.log("첫 글자: " + signal[0]);
!console.log("길이: " + [[signal.length~~0]]);`,
      java: r`=String signal = mission.text("signal");
System.out.println("첫 글자: " + signal.charAt(0));
!System.out.println("길이: " + [[signal.length()~~0]]);`,
      cpp: r`=std::string signal = mission.text("signal");
std::cout << "첫 글자: " << signal[0] << '\n';
!std::cout << "길이: " << [[signal.size()~~0]] << '\n';`,
    },
  },
  {
    id: 'u9m2', version: 1, unit: 9, type: 'write', title: '같은 글자 세기',
    concept: 'string', newConcept: '문자열 순회', prereq: ['문자열 인덱스와 길이', '순회', '조건 분기'], review: ['순회', '값 갱신'], baseLevel: 2,
    vars: { main: { data: [['BANANA', 'A'], ['SOS', 'S']] }, review: { data: [['ROBOT', 'O'], ['LEVEL', 'L']] }, apply: { data: [['MISSISSIPPI', 'S'], ['XYZ', 'A']] } },
    goal: '신호(signal)에 찾는 글자(letter)가 몇 번 나오는지 세어 "A 개수: 3"처럼 출력하세요.',
    cases: (v) => v.data.map(([signal, letter]) => ({ label: `${signal}에서 ${letter}`, world: pad(), inputs: { signal, letter } })),
    checks: () => [check.output((inp) => [`${inp.letter} 개수: ${[...inp.signal].filter((c) => c === inp.letter).length}`])],
    hints: [
      '출력된 개수가 0이거나 너무 크지 않나요? 글자를 하나씩 비교하고 있는지 보세요.',
      '반복할 때마다 꺼낸 글자가 찾는 글자와 같을 때만 1을 더해요.',
      { python: 'for ch in signal: 안에서 if ch == letter: count = count + 1', javascript: 'for (const ch of signal) { if (ch === letter) count++; }', java: 'signal.charAt(i) == letter.charAt(0) 처럼 char끼리 비교해요.', cpp: 'for (char ch : signal) { if (ch == letter[0]) count++; }' },
    ],
    why: '`{{key}}`로 글자를 하나씩 비교해서 정확한 개수를 셌어요.',
    learn: {
      text: '목록처럼 문자열도 반복문으로 글자를 하나씩 꺼낼 수 있어요. 꺼낸 글자를 비교해서 개수를 세요.',
      code: { python: 'for ch in "SOS":\n    print(ch)', javascript: 'for (const ch of "SOS") {\n  console.log(ch);\n}', java: 'String s = "SOS";\nfor (int i = 0; i < s.length(); i++) {\n    System.out.println(s.charAt(i));\n}', cpp: 'for (char ch : std::string("SOS")) {\n    std::cout << ch << \'\\n\';\n}' },
      note: { java: 'charAt(i)는 글자 하나(char)를 돌려줘요. char끼리는 == 로 비교해도 돼요.', cpp: 'std::string의 글자는 char예요. char끼리는 == 로 비교해요.' },
    },
    code: {
      python: r`=signal = mission.text("signal")
=letter = mission.text("letter")
count = 0
for ch in signal:
!    if ch == letter:
        count = count + [[1~~0]]
print(letter + " 개수: " + str(count))`,
      javascript: r`=const signal = mission.text("signal");
=const letter = mission.text("letter");
let count = 0;
for (const ch of signal) {
!  if (ch === letter) {
    count = count + [[1~~0]];
  }
}
console.log(letter + " 개수: " + count);`,
      java: r`=String signal = mission.text("signal");
=String letter = mission.text("letter");
int count = 0;
for (int i = 0; i < signal.length(); i++) {
!    if (signal.charAt(i) == letter.charAt(0)) {
        count = count + [[1~~0]];
    }
}
System.out.println(letter + " 개수: " + count);`,
      cpp: r`=std::string signal = mission.text("signal");
=std::string letter = mission.text("letter");
int count = 0;
for (char ch : signal) {
!    if (ch == letter[0]) {
        count = count + [[1~~0]];
    }
}
std::cout << letter << " 개수: " << count << '\n';`,
    },
  },
  {
    id: 'u9m3', version: 1, unit: 9, type: 'write', title: '큰 소리 신호',
    concept: 'string', newConcept: '문자열 바꾸기와 포함 검사', prereq: ['문자열 순회', '조건 분기'], review: ['조건 분기'], baseLevel: 2,
    vars: { main: { msgs: ['help sos now', 'all clear'] }, review: { msgs: ['sos', 'go home'] }, apply: { msgs: ['robot ok', 'need sos soon'] } },
    goal: '소문자 메시지(msg)를 모두 대문자로 바꿔 출력하고, 그 안에 "SOS"가 있으면 "긴급: 예", 없으면 "긴급: 아니오"를 출력하세요.',
    cases: (v) => v.msgs.map((msg) => ({ label: `"${msg}"`, world: pad(), inputs: { msg } })),
    checks: () => [check.output((inp) => { const loud = inp.msg.toUpperCase(); return [loud, `긴급: ${loud.includes('SOS') ? '예' : '아니오'}`]; })],
    hints: [
      '첫 줄이 대문자로 바뀌었나요?',
      '대문자로 바꾸는 기능과, 문자열 안에 다른 문자열이 있는지 확인하는 기능을 찾아보세요.',
      { python: 'loud = msg.upper(), "SOS" in loud', javascript: 'loud = msg.toUpperCase(), loud.includes("SOS")', java: 'loud = msg.toUpperCase(), loud.contains("SOS")', cpp: '글자마다 std::toupper로 바꾸고, loud.find("SOS") != std::string::npos 로 확인해요.' },
    ],
    why: '`{{key}}`로 바꾼 신호에서 "SOS"를 찾아 긴급 여부를 판단했어요.',
    learn: {
      text: '언어마다 문자열을 다루는 기능이 있어요. 대문자로 바꾸기, 다른 문자열이 들어 있는지 확인하기가 자주 쓰여요.',
      code: { python: 'loud = "sos".upper()      # "SOS"\nprint("O" in loud)        # True', javascript: 'const loud = "sos".toUpperCase();   // "SOS"\nconsole.log(loud.includes("O"));    // true', java: 'String loud = "sos".toUpperCase();      // "SOS"\nSystem.out.println(loud.contains("O")); // true', cpp: 'std::string loud = "sos";\nfor (char& ch : loud) ch = std::toupper(ch);   // "SOS"\nbool has = loud.find("O") != std::string::npos;' },
      note: { cpp: 'for (char& ch : loud) 의 &는 "글자를 직접 바꾼다"는 뜻이에요. &가 없으면 복사본만 바뀌어요.' },
    },
    code: {
      python: r`=msg = mission.text("msg")
loud = [[msg.upper()~~msg]]
print(loud)
!if "SOS" in loud:
    print("긴급: 예")
else:
    print("긴급: 아니오")`,
      javascript: r`=const msg = mission.text("msg");
const loud = [[msg.toUpperCase()~~msg]];
console.log(loud);
!if (loud.includes("SOS")) {
  console.log("긴급: 예");
} else {
  console.log("긴급: 아니오");
}`,
      java: r`=String msg = mission.text("msg");
String loud = [[msg.toUpperCase()~~msg]];
System.out.println(loud);
!if (loud.contains("SOS")) {
    System.out.println("긴급: 예");
} else {
    System.out.println("긴급: 아니오");
}`,
      cpp: r`=std::string msg = mission.text("msg");
std::string loud = msg;
for (char& ch : loud) {
    ch = [[std::toupper(ch)~~ch]];
}
std::cout << loud << '\n';
!if (loud.find("SOS") != std::string::npos) {
    std::cout << "긴급: 예" << '\n';
} else {
    std::cout << "긴급: 아니오" << '\n';
}`,
    },
  },
  {
    id: 'u9m4', version: 1, unit: 9, type: 'fix', title: 'AI 코드 고치기: 첫 글자가 사라진 거꾸로 신호',
    concept: 'string', newConcept: null, prereq: ['문자열 인덱스와 길이', '횟수 반복'], review: ['문자열 인덱스와 길이'], baseLevel: 2,
    vars: { main: { sigs: ['ROVER', 'SOS'] }, review: { sigs: ['STAR', 'AB'] }, apply: { sigs: ['ROBOT', 'XYZ'] } },
    goal: '신호를 거꾸로 뒤집어 출력해야 하는데, AI 코드는 첫 글자를 빠뜨려요. 고쳐 보세요.',
    cases: (v) => v.sigs.map((sig) => ({ label: `신호 ${sig}`, world: pad(), inputs: { signal: sig } })),
    checks: () => [check.output((inp) => [rev(inp.signal)])],
    hints: [
      '뒤집힌 결과에서 어떤 글자가 빠졌나요? 원래 신호의 몇 번째 글자인가요?',
      '반복이 어디서 멈추는지 보세요. 인덱스 0도 꺼내야 해요.',
      '마지막 인덱스(길이-1)부터 0까지 거꾸로 세야 해요. 0을 포함하는 조건인지 확인하세요.',
    ],
    why: '`{{key}}`로 인덱스 0까지 반복해서 첫 글자도 빠짐없이 뒤집었어요.',
    code: {
      python: r`# AI 제안: 신호를 거꾸로 뒤집어요
signal = mission.text("signal")
result = ""
for i in range(len(signal) - 1, [[-1~~0]], -1):
    result = result + signal[i]
print(result)`,
      javascript: r`// AI 제안: 신호를 거꾸로 뒤집어요
const signal = mission.text("signal");
let result = "";
for (let i = signal.length - 1; i [[>=~~>]] 0; i--) {
  result = result + signal[i];
}
console.log(result);`,
      java: r`// AI 제안: 신호를 거꾸로 뒤집어요
String signal = mission.text("signal");
String result = "";
for (int i = signal.length() - 1; i [[>=~~>]] 0; i--) {
    result = result + signal.charAt(i);
}
System.out.println(result);`,
      cpp: r`// AI 제안: 신호를 거꾸로 뒤집어요
std::string signal = mission.text("signal");
std::string result = "";
for (int i = (int)signal.size() - 1; i [[>=~~>]] 0; i--) {
    result = result + signal[i];
}
std::cout << result << '\n';`,
    },
  },
  {
    id: 'u9m5', version: 1, unit: 9, type: 'final', title: '종합 탐험: 잡음 걸러 내기',
    concept: 'string', newConcept: null, prereq: ['문자열 순회', '문자열 인덱스와 길이', '조건 분기'], review: ['문자열 순회', '문자열 인덱스와 길이', '조건 분기'], baseLevel: 3,
    vars: { main: { sigs: ['LE#V#EL', '#ROB#OT', 'A#B#A#'] }, review: { sigs: ['#N#OON', 'HE##LP', 'R#ADA#R'] }, apply: { sigs: ['##XX##', 'S#O#S', '#GO#'] } },
    goal: '신호에 섞인 잡음 "#"을 모두 빼고 정리된 신호, 글자 수, 앞뒤가 같은지(회문)를 "정리된 신호: LEVEL", "글자 수: 5", "앞뒤 같음: 예"처럼 출력하세요.',
    cases: (v) => v.sigs.map((sig) => ({ label: `신호 ${sig}`, world: pad(), inputs: { signal: sig } })),
    checks: () => [check.output((inp) => { const clean = inp.signal.replace(/#/g, ''); return [`정리된 신호: ${clean}`, `글자 수: ${clean.length}`, `앞뒤 같음: ${clean === rev(clean) ? '예' : '아니오'}`]; })],
    hints: [
      '사례마다 세 줄을 기대한 결과와 비교해 보세요. 회문이 아닌 신호도 있어요.',
      '"#"이 아닌 글자만 이어 붙여 새 문자열을 만들고, 그 문자열을 뒤집어 원래와 비교해요.',
      '뒤집기: 글자를 하나씩 꺼내 앞쪽에 붙이면(글자 + 뒤집은 것) 거꾸로 된 문자열이 돼요.',
    ],
    why: '`{{key}}`처럼 잡음을 걸러 낸 뒤 뒤집은 신호와 비교해서 모든 신호를 정확히 해독했어요.',
    code: {
      python: r`=signal = mission.text("signal")
?'#'이 아닌 글자만 모아 정리된 신호를 만들어요
clean = ""
for ch in signal:
!    if ch != "#":
!        clean = clean + ch
?정리된 신호를 뒤집어요
reverse = ""
for ch in clean:
    reverse = ch + reverse
?세 줄을 출력해요
print("정리된 신호: " + clean)
print("글자 수: " + str(len(clean)))
if clean == [[reverse~~clean]]:
    print("앞뒤 같음: 예")
else:
    print("앞뒤 같음: 아니오")`,
      javascript: r`=const signal = mission.text("signal");
?'#'이 아닌 글자만 모아 정리된 신호를 만들어요
let clean = "";
for (const ch of signal) {
!  if (ch !== "#") {
!    clean = clean + ch;
  }
}
?정리된 신호를 뒤집어요
let reverse = "";
for (const ch of clean) {
  reverse = ch + reverse;
}
?세 줄을 출력해요
console.log("정리된 신호: " + clean);
console.log("글자 수: " + clean.length);
if (clean === [[reverse~~clean]]) {
  console.log("앞뒤 같음: 예");
} else {
  console.log("앞뒤 같음: 아니오");
}`,
      java: r`=String signal = mission.text("signal");
?'#'이 아닌 글자만 모아 정리된 신호를 만들어요
String clean = "";
for (int i = 0; i < signal.length(); i++) {
!    if (signal.charAt(i) != '#') {
!        clean = clean + signal.charAt(i);
    }
}
?정리된 신호를 뒤집어요
String reverse = "";
for (int i = 0; i < clean.length(); i++) {
    reverse = clean.charAt(i) + reverse;
}
?세 줄을 출력해요
System.out.println("정리된 신호: " + clean);
System.out.println("글자 수: " + clean.length());
if (clean.equals([[reverse~~clean]])) {
    System.out.println("앞뒤 같음: 예");
} else {
    System.out.println("앞뒤 같음: 아니오");
}`,
      cpp: r`=std::string signal = mission.text("signal");
?'#'이 아닌 글자만 모아 정리된 신호를 만들어요
std::string clean = "";
for (char ch : signal) {
!    if (ch != '#') {
!        clean = clean + ch;
    }
}
?정리된 신호를 뒤집어요
std::string reverse = "";
for (char ch : clean) {
    reverse = ch + reverse;
}
?세 줄을 출력해요
std::cout << "정리된 신호: " << clean << '\n';
std::cout << "글자 수: " << clean.size() << '\n';
if (clean == [[reverse~~clean]]) {
    std::cout << "앞뒤 같음: 예" << '\n';
} else {
    std::cout << "앞뒤 같음: 아니오" << '\n';
}`,
    },
  },
  {
    id: 'u9c', version: 1, unit: 9, type: 'challenge', title: '도전: 신호 압축',
    concept: 'string', newConcept: null, prereq: ['문자열 순회', '조건 반복'], review: ['문자열 순회', '조건 반복'], baseLevel: 4,
    vars: { main: { sigs: ['AAABCC', 'SOS', 'XXXXXXXXXX'] } },
    goal: '같은 글자가 이어지면 "글자+개수"로 줄여 보내요. 예) AAABCC → A3B1C2, SOS → S1O1S1. 압축한 신호를 출력하세요.',
    cases: (v) => v.sigs.map((sig) => ({ label: `신호 ${sig}`, world: pad(), inputs: { signal: sig } })),
    checks: () => [check.output((inp) => [rle(inp.signal)])],
    hints: [
      'XXXXXXXXXX처럼 같은 글자가 10번 이어질 때 숫자가 두 자리로 나오나요?',
      '지금 글자와 같은 글자가 어디까지 이어지는지 안쪽 반복으로 세고, 다음 시작 위치를 그 끝으로 옮겨요.',
      'i는 구간의 시작, j는 같은 글자가 끝나는 다음 위치예요. 구간 길이는 j - i예요.',
    ],
    why: '`{{key}}`로 같은 글자 구간을 한 번에 세어 붙여서 신호를 짧게 압축했어요.',
    learn: { title: '도전 팁: 구간 세기', text: '바깥 반복은 구간의 시작을, 안쪽 반복은 같은 글자가 이어지는 끝을 찾아요. 끝을 찾으면 다음 구간은 거기서 시작해요.', code: { python: 'j = i\nwhile j < len(s) and s[j] == s[i]:\n    j = j + 1', javascript: 'let j = i;\nwhile (j < s.length && s[j] === s[i]) j++;', java: 'int j = i;\nwhile (j < s.length() && s.charAt(j) == s.charAt(i)) j++;', cpp: 'size_t j = i;\nwhile (j < s.size() && s[j] == s[i]) j++;' } },
    code: {
      python: r`=signal = mission.text("signal")
result = ""
i = 0
while i < len(signal):
    j = i
    while j < len(signal) and signal[j] == signal[i]:
        j = j + 1
!    result = result + signal[i] + str(j - i)
    i = j
print(result)`,
      javascript: r`=const signal = mission.text("signal");
let result = "";
let i = 0;
while (i < signal.length) {
  let j = i;
  while (j < signal.length && signal[j] === signal[i]) {
    j = j + 1;
  }
!  result = result + signal[i] + (j - i);
  i = j;
}
console.log(result);`,
      java: r`=String signal = mission.text("signal");
String result = "";
int i = 0;
while (i < signal.length()) {
    int j = i;
    while (j < signal.length() && signal.charAt(j) == signal.charAt(i)) {
        j = j + 1;
    }
!    result = result + signal.charAt(i) + (j - i);
    i = j;
}
System.out.println(result);`,
      cpp: r`=std::string signal = mission.text("signal");
std::string result = "";
size_t i = 0;
while (i < signal.size()) {
    size_t j = i;
    while (j < signal.size() && signal[j] == signal[i]) {
        j = j + 1;
    }
!    result = result + signal[i] + std::to_string(j - i);
    i = j;
}
std::cout << result << '\n';`,
    },
  },

  // ───────────────────────── 10. 격자 지도 ─────────────────────────
  {
    id: 'u10m1', version: 1, unit: 10, type: 'write', title: '사각형 순찰',
    concept: 'grid', newConcept: '반복 안의 반복', prereq: ['횟수 반복'], review: ['횟수 반복'], baseLevel: 1,
    vars: { main: { n: 3 }, review: { n: 2 }, apply: { n: 4 } },
    goal: '한 변이 {{n}}칸인 순찰로를 한 바퀴 돌아 출발점으로 돌아오세요. "한 변 걷기 + 오른쪽으로 돌기"를 4번 반복해요.',
    gameNote: { python: 'robot.turn_right()는 제자리에서 오른쪽으로 90도 돌아요.', javascript: 'robot.turnRight()는 제자리에서 오른쪽으로 90도 돌아요.', java: 'robot.turnRight()는 제자리에서 오른쪽으로 90도 돌아요.', cpp: 'robot.turn_right()는 제자리에서 오른쪽으로 90도 돌아요.' },
    cases: (v) => [{ label: `${v.n}칸 정사각형`, world: ring(v.n), inputs: {} }],
    checks: (v) => [check.sequence(() => Array.from({ length: 4 }, () => [...Array(v.n).fill('move'), 'right']).flat()), check.reach()],
    hints: [
      '한 변에서 몇 칸 걸었나요? 벽에 부딪히거나 덜 걸은 곳이 있나요?',
      '안쪽 반복은 한 변을 걷고, 바깥 반복은 그걸 네 번 되풀이해요. 안쪽 반복 횟수를 보세요.',
      '안쪽 반복 횟수는 한 변의 칸 수 {{n}}이에요.',
    ],
    why: '바깥 반복 안에 `{{key}}`를 넣어서 한 변 걷기를 네 번 되풀이했어요.',
    learn: {
      text: '반복문 안에 또 반복문을 넣을 수 있어요. 안쪽 반복이 한 번 다 끝나야 바깥 반복이 한 번 진행돼요.',
      code: { python: 'for side in range(4):\n    for step in range(3):\n        robot.move()\n    robot.turn_right()', javascript: 'for (let side = 0; side < 4; side++) {\n  for (let step = 0; step < 3; step++) {\n    robot.move();\n  }\n  robot.turnRight();\n}', java: 'for (int side = 0; side < 4; side++) {\n    for (int step = 0; step < 3; step++) {\n        robot.move();\n    }\n    robot.turnRight();\n}', cpp: 'for (int side = 0; side < 4; side++) {\n    for (int step = 0; step < 3; step++) {\n        robot.move();\n    }\n    robot.turn_right();\n}' },
      note: { javascript: '안쪽과 바깥 반복 변수 이름은 달라야 해요 (side, step).', java: '안쪽과 바깥 반복 변수 이름은 달라야 해요 (side, step).', cpp: '안쪽과 바깥 반복 변수 이름은 달라야 해요 (side, step).' },
    },
    code: {
      python: r`for side in range(4):
!    for step in range([[{{n}}~~1]]):
        robot.move()
    robot.turn_right()`,
      javascript: r`for (let side = 0; side < 4; side++) {
!  for (let step = 0; step < [[{{n}}~~1]]; step++) {
    robot.move();
  }
  robot.turnRight();
}`,
      java: r`for (int side = 0; side < 4; side++) {
!    for (int step = 0; step < [[{{n}}~~1]]; step++) {
        robot.move();
    }
    robot.turnRight();
}`,
      cpp: r`for (int side = 0; side < 4; side++) {
!    for (int step = 0; step < [[{{n}}~~1]]; step++) {
        robot.move();
    }
    robot.turn_right();
}`,
    },
  },
  {
    id: 'u10m2', version: 1, unit: 10, type: 'write', title: '지그재그 청소',
    concept: 'grid', newConcept: '나머지로 번갈아 하기', prereq: ['반복 안의 반복', '조건 분기'], review: ['반복 안의 반복', '조건 분기'], baseLevel: 2,
    vars: { main: { sizes: [[3, 4], [2, 5]] }, review: { sizes: [[4, 3], [2, 3]] }, apply: { sizes: [[5, 3], [3, 6]] } },
    goal: '모든 칸을 한 번 이상 지나가며 청소하세요. 한 줄을 끝까지 간 뒤 아래 줄로 내려가고, 줄마다 방향을 번갈아 바꿔요(지그재그).',
    cases: (v) => v.sizes.map(([rows, cols]) => ({ label: `${rows}줄 × ${cols}칸`, world: openGrid(rows, cols), inputs: { rows, cols } })),
    checks: () => [check.visitAll()],
    hints: [
      '로봇이 벽에 부딪힌 곳이 있나요? 둘째 줄 끝에서 어느 쪽으로 돌았는지 보세요.',
      '짝수 번째 줄(0, 2, …)이 끝나면 오른쪽으로, 홀수 번째 줄이 끝나면 왼쪽으로 돌아 내려가요.',
      { python: 'r % 2 == 0 은 r이 짝수인지 물어요. 짝수면 turn_right → move → turn_right, 홀수면 turn_left → move → turn_left', javascript: 'r % 2 === 0 은 r이 짝수인지 물어요. 짝수면 turnRight → move → turnRight, 홀수면 turnLeft → move → turnLeft', java: 'r % 2 == 0 은 r이 짝수인지 물어요. 짝수면 turnRight → move → turnRight, 홀수면 turnLeft → move → turnLeft', cpp: 'r % 2 == 0 은 r이 짝수인지 물어요. 짝수면 turn_right → move → turn_right, 홀수면 turn_left → move → turn_left' },
    ],
    why: '`{{key}}`로 줄마다 도는 방향을 번갈아 바꿔서 모든 칸을 지나갔어요.',
    learn: {
      text: '% 는 나눈 나머지예요. 어떤 수를 2로 나눈 나머지가 0이면 짝수, 1이면 홀수예요. 번갈아 해야 하는 일에 자주 써요.',
      code: { python: 'print(4 % 2)   # 0 (짝수)\nprint(5 % 2)   # 1 (홀수)', javascript: 'console.log(4 % 2);   // 0 (짝수)\nconsole.log(5 % 2);   // 1 (홀수)', java: 'System.out.println(4 % 2);   // 0 (짝수)\nSystem.out.println(5 % 2);   // 1 (홀수)', cpp: "std::cout << 4 % 2 << '\\n';   // 0 (짝수)\nstd::cout << 5 % 2 << '\\n';   // 1 (홀수)" },
    },
    code: {
      python: r`=rows = mission.number("rows")
=cols = mission.number("cols")
for r in range(rows):
    for c in range(cols - 1):
        robot.move()
    if r < rows - 1:
!        if r % 2 == [[0~~1]]:
            robot.turn_right()
            robot.move()
            robot.turn_right()
        else:
            robot.turn_left()
            robot.move()
            robot.turn_left()`,
      javascript: r`=const rows = mission.number("rows");
=const cols = mission.number("cols");
for (let r = 0; r < rows; r++) {
  for (let c = 0; c < cols - 1; c++) {
    robot.move();
  }
  if (r < rows - 1) {
!    if (r % 2 === [[0~~1]]) {
      robot.turnRight();
      robot.move();
      robot.turnRight();
    } else {
      robot.turnLeft();
      robot.move();
      robot.turnLeft();
    }
  }
}`,
      java: r`=int rows = mission.number("rows");
=int cols = mission.number("cols");
for (int r = 0; r < rows; r++) {
    for (int c = 0; c < cols - 1; c++) {
        robot.move();
    }
    if (r < rows - 1) {
!        if (r % 2 == [[0~~1]]) {
            robot.turnRight();
            robot.move();
            robot.turnRight();
        } else {
            robot.turnLeft();
            robot.move();
            robot.turnLeft();
        }
    }
}`,
      cpp: r`=int rows = mission.number("rows");
=int cols = mission.number("cols");
for (int r = 0; r < rows; r++) {
    for (int c = 0; c < cols - 1; c++) {
        robot.move();
    }
    if (r < rows - 1) {
!        if (r % 2 == [[0~~1]]) {
            robot.turn_right();
            robot.move();
            robot.turn_right();
        } else {
            robot.turn_left();
            robot.move();
            robot.turn_left();
        }
    }
}`,
    },
  },
  {
    id: 'u10m3', version: 1, unit: 10, type: 'write', title: '에너지 지도 읽기',
    concept: 'grid', newConcept: '2차원 목록', prereq: ['목록과 인덱스', '길이'], review: ['목록과 인덱스', '길이'], baseLevel: 2,
    vars: {
      main: { data: [[[[3, 0, 2], [1, 5, 4]], 1, 2], [[[7, 1], [2, 2], [9, 0]], 2, 0]] },
      review: { data: [[[[4, 4, 4, 1]], 0, 3], [[[1], [6], [2]], 1, 0]] },
      apply: { data: [[[[2, 8, 1], [5, 3, 0]], 1, 1], [[[0, 1], [2, 3], [4, 5]], 2, 1]] },
    },
    goal: '에너지 지도(energy)는 줄마다 칸의 값이 든 2차원 목록이에요. "크기: 2행 3열"과 "(1, 2) 에너지: 4"처럼 지도 크기와 (row, col) 칸의 값을 출력하세요.',
    gameNote: { python: 'mission.grid("energy")는 게임이 주는 2차원 목록(list 안의 list)이에요.', javascript: 'mission.grid("energy")는 게임이 주는 2차원 배열(배열 안의 배열)이에요.', java: 'mission.grid("energy")는 게임이 주는 2차원 배열(int[][])이에요.', cpp: 'mission.grid("energy")는 게임이 주는 std::vector<std::vector<int>>예요.' },
    cases: (v) => v.data.map(([grid, row, col], i) => ({ label: `지도 ${i + 1} (${grid.length}×${grid[0].length})`, world: pad(), inputs: { energy: grid, row, col } })),
    checks: () => [check.output((inp) => [`크기: ${inp.energy.length}행 ${inp.energy[0].length}열`, `(${inp.row}, ${inp.col}) 에너지: ${inp.energy[inp.row][inp.col]}`])],
    hints: [
      '행(줄) 수와 열(칸) 수가 바뀌어 나오지 않았나요?',
      '바깥 목록의 길이는 행 수, 한 줄(energy[0])의 길이는 열 수예요.',
      '칸 하나는 energy[행][열]로 꺼내요. 행을 먼저, 열을 나중에 써요.',
    ],
    why: '`{{key}}`처럼 행과 열 두 인덱스로 지도의 칸을 정확히 찾았어요.',
    learn: {
      text: '목록 안에 목록을 넣으면 표처럼 행과 열이 있는 2차원 목록이 돼요. 먼저 행을 고르고, 그 행에서 열을 골라요.',
      code: { python: 'energy = [ [3, 0, 2], [1, 5, 4] ]\nprint(energy[1][2])    # 4 (1행 2열)\nprint(len(energy))     # 2 (행 수)', javascript: 'const energy = [ [3, 0, 2], [1, 5, 4] ];\nconsole.log(energy[1][2]);   // 4\nconsole.log(energy.length);  // 2', java: 'int[][] energy = {{3, 0, 2}, {1, 5, 4}};\nSystem.out.println(energy[1][2]);    // 4\nSystem.out.println(energy.length);   // 2', cpp: 'std::vector<std::vector<int>> energy = {{3, 0, 2}, {1, 5, 4}};\nstd::cout << energy[1][2] << \'\\n\';   // 4' },
    },
    code: {
      python: r`=energy = mission.grid("energy")
=row = mission.number("row")
=col = mission.number("col")
print("크기: " + str(len(energy)) + "행 " + str(len([[energy[0]~~energy]])) + "열")
!print("(" + str(row) + ", " + str(col) + ") 에너지: " + str(energy[row][col]))`,
      javascript: r`=const energy = mission.grid("energy");
=const row = mission.number("row");
=const col = mission.number("col");
console.log("크기: " + energy.length + "행 " + [[energy[0].length~~energy.length]] + "열");
!console.log("(" + row + ", " + col + ") 에너지: " + energy[row][col]);`,
      java: r`=int[][] energy = mission.grid("energy");
=int row = mission.number("row");
=int col = mission.number("col");
System.out.println("크기: " + energy.length + "행 " + [[energy[0].length~~energy.length]] + "열");
!System.out.println("(" + row + ", " + col + ") 에너지: " + energy[row][col]);`,
      cpp: r`=std::vector<std::vector<int>> energy = mission.grid("energy");
=int row = mission.number("row");
=int col = mission.number("col");
std::cout << "크기: " << energy.size() << "행 " << [[energy[0].size()~~energy.size()]] << "열" << '\n';
!std::cout << "(" << row << ", " << col << ") 에너지: " << energy[row][col] << '\n';`,
    },
  },
  {
    id: 'u10m4', version: 1, unit: 10, type: 'fix', title: 'AI 코드 고치기: 빠진 마지막 열',
    concept: 'grid', newConcept: null, prereq: ['2차원 목록', '반복 안의 반복'], review: ['2차원 목록', '반복 안의 반복'], baseLevel: 2,
    vars: {
      main: { grids: [[[1, 2, 3], [4, 5, 6]], [[10, 20], [30, 40]]] },
      review: { grids: [[[5, 5, 5]], [[1, 1], [1, 1], [1, 1]]] },
      apply: { grids: [[[0, 9], [9, 0]], [[2, 4, 6, 8]]] },
    },
    goal: '지도 전체의 에너지를 모두 더해 "전체 에너지: 21"처럼 출력해야 하는데, AI 코드는 합이 모자라요. 고쳐 보세요.',
    cases: (v) => v.grids.map((grid, i) => ({ label: `지도 ${i + 1} (${grid.length}×${grid[0].length})`, world: pad(), inputs: { energy: grid } })),
    checks: () => [check.output((inp) => [`전체 에너지: ${inp.energy.flat().reduce((a, b) => a + b, 0)}`])],
    hints: [
      '모자란 만큼이 어느 칸들의 합과 같은지 보세요. 맨 오른쪽 열인가요?',
      '안쪽 반복의 범위를 보세요. 한 줄의 모든 칸을 도는지 확인하세요.',
      '열 인덱스는 0부터 (한 줄의 길이 - 1)까지예요. 반복은 "열 < 한 줄의 길이"까지 해야 해요.',
    ],
    why: '`{{key}}`로 안쪽 반복이 한 줄의 모든 칸을 돌게 고쳐서 합이 맞았어요.',
    code: {
      python: r`# AI 제안: 지도 전체의 에너지를 더해요
energy = mission.grid("energy")
total = 0
for r in range(len(energy)):
    for c in range([[len(energy[r])~~len(energy[r]) - 1]]):
        total = total + energy[r][c]
print("전체 에너지: " + str(total))`,
      javascript: r`// AI 제안: 지도 전체의 에너지를 더해요
const energy = mission.grid("energy");
let total = 0;
for (let r = 0; r < energy.length; r++) {
  for (let c = 0; c < [[energy[r].length~~energy[r].length - 1]]; c++) {
    total = total + energy[r][c];
  }
}
console.log("전체 에너지: " + total);`,
      java: r`// AI 제안: 지도 전체의 에너지를 더해요
int[][] energy = mission.grid("energy");
int total = 0;
for (int r = 0; r < energy.length; r++) {
    for (int c = 0; c < [[energy[r].length~~energy[r].length - 1]]; c++) {
        total = total + energy[r][c];
    }
}
System.out.println("전체 에너지: " + total);`,
      cpp: r`// AI 제안: 지도 전체의 에너지를 더해요
std::vector<std::vector<int>> energy = mission.grid("energy");
int total = 0;
for (size_t r = 0; r < energy.size(); r++) {
    for (size_t c = 0; c < [[energy[r].size()~~energy[r].size() - 1]]; c++) {
        total = total + energy[r][c];
    }
}
std::cout << "전체 에너지: " << total << '\n';`,
    },
  },
  {
    id: 'u10m5', version: 1, unit: 10, type: 'final', title: '종합 탐험: 가장 밝은 칸으로',
    concept: 'grid', newConcept: null, prereq: ['2차원 목록', '반복 안의 반복', '조건 분기'], review: ['2차원 목록', '반복 안의 반복', '조건 분기', '횟수 반복'], baseLevel: 3,
    vars: {
      main: { grids: [[[3, 8, 1], [9, 2, 4]], [[1, 2, 3], [4, 5, 6], [7, 8, 0]]] },
      review: { grids: [[[5, 1], [2, 7]], [[1, 2], [3, 4], [9, 5]]] },
      apply: { grids: [[[4, 4], [4, 6], [1, 2]], [[0, 1, 2], [8, 3, 4]]] },
    },
    goal: '에너지 지도에서 가장 큰 값과 그 위치를 찾아 "최대 에너지 9 (1, 0)"처럼 출력하고(같은 값이면 먼저 나온 칸), 로봇을 그 칸으로 보내세요. 로봇은 (0, 0)에서 오른쪽을 보고 있어요: 열 수만큼 오른쪽으로 간 뒤, 오른쪽으로 돌아 행 수만큼 내려가요.',
    cases: (v) => v.grids.map((grid, i) => {
      let best = grid[0][0]; let br = 0; let bc = 0;
      grid.forEach((row, r) => row.forEach((x, c) => { if (x > best) { best = x; br = r; bc = c; } }));
      return { label: `지도 ${i + 1}`, world: openGrid(grid.length, grid[0].length, { x: bc, y: br }), inputs: { energy: grid } };
    }),
    checks: () => [check.reach(), check.output((inp, lang, vars, c) => [`최대 에너지 ${inp.energy[c.world.goal.y][c.world.goal.x]} (${c.world.goal.y}, ${c.world.goal.x})`])],
    hints: [
      '출력한 위치와 로봇이 멈춘 칸이 같나요? 행과 열이 바뀌지 않았는지 보세요.',
      '가장 큰 값을 찾으면서 그 행 번호와 열 번호도 함께 기억해요. "더 클 때만" 바꿔야 먼저 나온 칸이 남아요.',
      '이동: 열 번호만큼 move → turn_right → 행 번호만큼 move',
    ],
    why: '`{{key}}`로 가장 큰 칸의 행·열을 기억한 뒤 그만큼 움직여 정확히 도착했어요.',
    code: {
      python: r`=energy = mission.grid("energy")
?가장 큰 에너지와 그 위치(행, 열)를 찾아요
best = energy[0][0]
best_r = 0
best_c = 0
for r in range(len(energy)):
    for c in range(len(energy[r])):
!        if energy[r][c] > best:
            best = energy[r][c]
            best_r = r
            best_c = c
print("최대 에너지 " + str(best) + " (" + str(best_r) + ", " + str(best_c) + ")")
?열 수만큼 오른쪽으로, 돌아서 행 수만큼 아래로 이동해요
for _ in range(best_c):
    robot.move()
robot.turn_right()
for _ in range([[best_r~~best_c]]):
    robot.move()`,
      javascript: r`=const energy = mission.grid("energy");
?가장 큰 에너지와 그 위치(행, 열)를 찾아요
let best = energy[0][0];
let bestR = 0;
let bestC = 0;
for (let r = 0; r < energy.length; r++) {
  for (let c = 0; c < energy[r].length; c++) {
!    if (energy[r][c] > best) {
      best = energy[r][c];
      bestR = r;
      bestC = c;
    }
  }
}
console.log("최대 에너지 " + best + " (" + bestR + ", " + bestC + ")");
?열 수만큼 오른쪽으로, 돌아서 행 수만큼 아래로 이동해요
for (let i = 0; i < bestC; i++) {
  robot.move();
}
robot.turnRight();
for (let i = 0; i < [[bestR~~bestC]]; i++) {
  robot.move();
}`,
      java: r`=int[][] energy = mission.grid("energy");
?가장 큰 에너지와 그 위치(행, 열)를 찾아요
int best = energy[0][0];
int bestR = 0;
int bestC = 0;
for (int r = 0; r < energy.length; r++) {
    for (int c = 0; c < energy[r].length; c++) {
!        if (energy[r][c] > best) {
            best = energy[r][c];
            bestR = r;
            bestC = c;
        }
    }
}
System.out.println("최대 에너지 " + best + " (" + bestR + ", " + bestC + ")");
?열 수만큼 오른쪽으로, 돌아서 행 수만큼 아래로 이동해요
for (int i = 0; i < bestC; i++) {
    robot.move();
}
robot.turnRight();
for (int i = 0; i < [[bestR~~bestC]]; i++) {
    robot.move();
}`,
      cpp: r`=std::vector<std::vector<int>> energy = mission.grid("energy");
?가장 큰 에너지와 그 위치(행, 열)를 찾아요
int best = energy[0][0];
int best_r = 0;
int best_c = 0;
for (int r = 0; r < (int)energy.size(); r++) {
    for (int c = 0; c < (int)energy[r].size(); c++) {
!        if (energy[r][c] > best) {
            best = energy[r][c];
            best_r = r;
            best_c = c;
        }
    }
}
std::cout << "최대 에너지 " << best << " (" << best_r << ", " << best_c << ")" << '\n';
?열 수만큼 오른쪽으로, 돌아서 행 수만큼 아래로 이동해요
for (int i = 0; i < best_c; i++) {
    robot.move();
}
robot.turn_right();
for (int i = 0; i < [[best_r~~best_c]]; i++) {
    robot.move();
}`,
    },
  },
  {
    id: 'u10c', version: 1, unit: 10, type: 'challenge', title: '도전: 오른손 법칙 미로 탈출',
    concept: 'grid', newConcept: null, prereq: ['조건 반복', '조건 분기'], review: ['조건 반복'], baseLevel: 4,
    vars: { main: { mazes: [['..#..', '#.#.#', '#....', '###.#', 'C....'], ['...#...', '.#.#.#.', '.#...#.', '.#####.', '.....#C'], ['....#', '.##.#', '.#..C', '.#.##', '.....']] } },
    goal: '모양이 다른 미로 세 개를 같은 코드로 빠져나가 충전소에 닿으세요. 미로 모양은 미리 알 수 없어요. 힌트: 오른손을 벽에 대고 걷는 "오른손 법칙".',
    gameNote: { python: 'robot.front_is_clear(), robot.on_charger(), robot.turn_left(), robot.turn_right()를 쓸 수 있어요.', javascript: 'robot.frontIsClear(), robot.onCharger(), robot.turnLeft(), robot.turnRight()를 쓸 수 있어요.', java: 'robot.frontIsClear(), robot.onCharger(), robot.turnLeft(), robot.turnRight()를 쓸 수 있어요.', cpp: 'robot.front_is_clear(), robot.on_charger(), robot.turn_left(), robot.turn_right()를 쓸 수 있어요.' },
    cases: (v) => v.mazes.map((lines, i) => ({ label: `미로 ${i + 1}`, world: maze(lines), inputs: {} })),
    checks: () => [check.reach()],
    hints: [
      '로봇이 같은 곳을 맴돌거나 막다른 길에서 멈췄나요?',
      '오른손 법칙: 매 걸음 먼저 오른쪽으로 돌아 보고, 앞이 막혀 있으면 열릴 때까지 왼쪽으로 돌아요. 그리고 한 칸 가요.',
      '반복: (충전소가 아닌 동안) 오른쪽으로 돌기 → (앞이 막힌 동안) 왼쪽으로 돌기 → 전진',
    ],
    why: '매 걸음 `{{key}}`부터 해 보는 오른손 법칙 덕분에 모양을 몰라도 미로를 빠져나갔어요.',
    code: {
      python: r`while not robot.on_charger():
!    robot.turn_right()
    while not robot.front_is_clear():
        robot.turn_left()
    robot.move()`,
      javascript: r`while (!robot.onCharger()) {
!  robot.turnRight();
  while (!robot.frontIsClear()) {
    robot.turnLeft();
  }
  robot.move();
}`,
      java: r`while (!robot.onCharger()) {
!    robot.turnRight();
    while (!robot.frontIsClear()) {
        robot.turnLeft();
    }
    robot.move();
}`,
      cpp: r`while (!robot.on_charger()) {
!    robot.turn_right();
    while (!robot.front_is_clear()) {
        robot.turn_left();
    }
    robot.move();
}`,
    },
  },

  // ───────────────────────── 11. 찾기와 정렬 ─────────────────────────
  {
    id: 'u11m1', version: 1, unit: 11, type: 'write', title: '가장 무거운 상자',
    concept: 'search', newConcept: '최댓값 찾기', prereq: ['순회', '조건 분기'], review: ['순회'], baseLevel: 1,
    vars: { main: { lists: [[4, 9, 2, 7], [5, 1, 3]] }, review: { lists: [[1, 8, 8, 2], [6]] }, apply: { lists: [[3, 3, 10, 1], [2, 7, 9]] } },
    goal: '상자 무게 목록(boxes)에서 가장 무거운 무게와 몇 번째인지 "최대: 9 (2번째)"처럼 출력하세요. 같은 무게면 먼저 나온 상자예요.',
    cases: (v) => v.lists.map((boxes, i) => ({ label: `상자 ${boxes.length}개 (${i + 1})`, world: pad(), inputs: { boxes } })),
    checks: () => [check.output((inp) => { const m = Math.max(...inp.boxes); return [`최대: ${m} (${inp.boxes.indexOf(m) + 1}번째)`]; })],
    hints: [
      '출력한 무게가 정말 가장 큰 값인가요? 마지막 상자 무게가 나오고 있지 않나요?',
      '지금까지 본 것 중 가장 큰 값을 변수에 기억하고, 그보다 클 때만 바꿔요.',
      '처음엔 첫 상자를 가장 큰 값으로 두고, 비교는 "지금 상자 > 지금까지 최대"로 해요.',
    ],
    why: '`{{key}}`로 지금까지의 최대와 비교해서 가장 무거운 상자를 찾았어요.',
    learn: {
      text: '목록에서 가장 큰 값을 찾으려면 "지금까지 가장 큰 값"을 하나 기억해 두고, 새 값이 더 클 때마다 바꿔요. 위치도 같이 기억하면 몇 번째인지 알 수 있어요.',
      code: { python: 'best = boxes[0]\nfor b in boxes:\n    if b > best:\n        best = b', javascript: 'let best = boxes[0];\nfor (const b of boxes) {\n  if (b > best) best = b;\n}', java: 'int best = boxes.get(0);\nfor (int b : boxes) {\n    if (b > best) best = b;\n}', cpp: 'int best = boxes[0];\nfor (int b : boxes) {\n    if (b > best) best = b;\n}' },
    },
    code: {
      python: r`=boxes = mission.numbers("boxes")
best = boxes[0]
pos = 0
for i in range(len(boxes)):
!    if boxes[i] > [[best~~0]]:
        best = boxes[i]
        pos = i
print("최대: " + str(best) + " (" + str(pos + 1) + "번째)")`,
      javascript: r`=const boxes = mission.numbers("boxes");
let best = boxes[0];
let pos = 0;
for (let i = 0; i < boxes.length; i++) {
!  if (boxes[i] > [[best~~0]]) {
    best = boxes[i];
    pos = i;
  }
}
console.log("최대: " + best + " (" + (pos + 1) + "번째)");`,
      java: r`=ArrayList<Integer> boxes = mission.numbers("boxes");
int best = boxes.get(0);
int pos = 0;
for (int i = 0; i < boxes.size(); i++) {
!    if (boxes.get(i) > [[best~~0]]) {
        best = boxes.get(i);
        pos = i;
    }
}
System.out.println("최대: " + best + " (" + (pos + 1) + "번째)");`,
      cpp: r`=std::vector<int> boxes = mission.numbers("boxes");
int best = boxes[0];
int pos = 0;
for (size_t i = 0; i < boxes.size(); i++) {
!    if (boxes[i] > [[best~~0]]) {
        best = boxes[i];
        pos = i;
    }
}
std::cout << "최대: " << best << " (" << pos + 1 << "번째)" << '\n';`,
    },
  },
  {
    id: 'u11m2', version: 1, unit: 11, type: 'write', title: '지역 찾기',
    concept: 'search', newConcept: '선형 탐색', prereq: ['순회', '조건 분기'], review: ['순회', '조건 분기'], baseLevel: 2,
    vars: {
      main: { data: [[['북쪽', '숲', '동굴'], '숲'], [['호수', '기지'], '동굴']] },
      review: { data: [[['언덕', '숲', '숲'], '숲'], [['기지'], '기지']] },
      apply: { data: [[['계곡', '호수', '기지', '동굴'], '동굴'], [['숲'], '호수']] },
    },
    goal: '지역 목록(regions)에서 찾는 지역(target)이 처음 나오는 위치를 "숲: 2번째"처럼, 없으면 "동굴: 없음"처럼 출력하세요.',
    cases: (v) => v.data.map(([regions, target], i) => ({ label: `사례 ${i + 1} · ${target}`, world: pad(), inputs: { regions, target } })),
    checks: () => [check.output((inp) => { const i = inp.regions.indexOf(inp.target); return [i < 0 ? `${inp.target}: 없음` : `${inp.target}: ${i + 1}번째`]; })],
    hints: [
      '찾는 지역이 첫 번째에 있을 때나 아예 없을 때 결과가 맞나요?',
      '처음 찾은 위치를 기억하고 반복을 멈춰요(break). "못 찾음"을 나타낼 값은 위치로 쓰일 수 없는 값이어야 해요.',
      '못 찾음은 -1로 두고, 반복이 끝난 뒤 -1인지로 판단해요. 0은 "첫 번째"라서 안 돼요.',
    ],
    why: '`{{key}}`로 하나씩 비교하다 처음 찾은 곳에서 멈춰서 정확한 위치를 알려 줬어요.',
    learn: {
      text: '선형 탐색은 목록을 처음부터 하나씩 보며 원하는 값을 찾는 방법이에요. 찾으면 위치를 기억하고 break로 멈춰요. 못 찾은 상태는 -1처럼 위치가 될 수 없는 값으로 나타내요.',
      code: { python: 'found = -1\nfor i in range(len(regions)):\n    if regions[i] == target:\n        found = i\n        break', javascript: 'let found = -1;\nfor (let i = 0; i < regions.length; i++) {\n  if (regions[i] === target) { found = i; break; }\n}', java: 'int found = -1;\nfor (int i = 0; i < regions.size(); i++) {\n    if (regions.get(i).equals(target)) { found = i; break; }\n}', cpp: 'int found = -1;\nfor (size_t i = 0; i < regions.size(); i++) {\n    if (regions[i] == target) { found = i; break; }\n}' },
      note: { java: 'Java에서 문자열 내용이 같은지는 == 가 아니라 equals로 비교해요.' },
    },
    code: {
      python: r`=regions = mission.texts("regions")
=target = mission.text("target")
found = -1
for i in range(len(regions)):
!    if regions[i] == target:
        found = i
        break
if found == [[-1~~0]]:
    print(target + ": 없음")
else:
    print(target + ": " + str(found + 1) + "번째")`,
      javascript: r`=const regions = mission.texts("regions");
=const target = mission.text("target");
let found = -1;
for (let i = 0; i < regions.length; i++) {
!  if (regions[i] === target) {
    found = i;
    break;
  }
}
if (found === [[-1~~0]]) {
  console.log(target + ": 없음");
} else {
  console.log(target + ": " + (found + 1) + "번째");
}`,
      java: r`=ArrayList<String> regions = mission.texts("regions");
=String target = mission.text("target");
int found = -1;
for (int i = 0; i < regions.size(); i++) {
!    if (regions.get(i).equals(target)) {
        found = i;
        break;
    }
}
if (found == [[-1~~0]]) {
    System.out.println(target + ": 없음");
} else {
    System.out.println(target + ": " + (found + 1) + "번째");
}`,
      cpp: r`=std::vector<std::string> regions = mission.texts("regions");
=std::string target = mission.text("target");
int found = -1;
for (size_t i = 0; i < regions.size(); i++) {
!    if (regions[i] == target) {
        found = i;
        break;
    }
}
if (found == [[-1~~0]]) {
    std::cout << target << ": 없음" << '\n';
} else {
    std::cout << target << ": " << found + 1 << "번째" << '\n';
}`,
    },
  },
  {
    id: 'u11m3', version: 1, unit: 11, type: 'write', title: '무게 순으로 싣기',
    concept: 'search', newConcept: '정렬', prereq: ['순회'], review: ['순회', '수와 문자열'], baseLevel: 2,
    vars: { main: { lists: [[5, 2, 9, 3], [10, 1, 7]] }, review: { lists: [[8, 1, 8], [2, 4, 3]] }, apply: { lists: [[30, 4, 100, 9], [6]] } },
    goal: '무게 목록(weights)을 가벼운 것부터 정렬해 "정렬: 2 3 5 9"처럼 한 줄로 출력하세요.',
    cases: (v) => v.lists.map((weights, i) => ({ label: `무게 ${weights.length}개 (${i + 1})`, world: pad(), inputs: { weights } })),
    checks: () => [check.output((inp) => [`정렬: ${[...inp.weights].sort((a, b) => a - b).join(' ')}`])],
    hints: [
      '출력 순서가 작은 수부터 큰 수인가요? 단순히 뒤집기만 한 건 아닌가요?',
      '언어가 제공하는 정렬 기능을 써요. 정렬한 뒤 하나씩 이어 붙여 출력해요.',
      { python: 'weights.sort() 는 목록을 작은 순서로 정렬해요.', javascript: 'weights.sort((a, b) => a - b) 처럼 비교 함수를 넣어야 숫자로 정렬돼요.', java: 'Collections.sort(weights) 는 ArrayList를 작은 순서로 정렬해요.', cpp: 'std::sort(weights.begin(), weights.end()) 로 정렬해요.' },
    ],
    why: '`{{key}}`로 무게를 정렬해서 가벼운 것부터 실을 수 있게 됐어요.',
    learn: {
      text: '정렬은 값을 순서대로 늘어놓는 일이에요. 직접 만들 수도 있지만, 언어가 주는 정렬 기능을 쓰면 빠르고 정확해요.',
      code: { python: 'w = [5, 2, 9]\nw.sort()        # [2, 5, 9]', javascript: 'const w = [5, 2, 9];\nw.sort((a, b) => a - b);   // [2, 5, 9]', java: 'ArrayList<Integer> w = new ArrayList<>(List.of(5, 2, 9));\nCollections.sort(w);   // [2, 5, 9]', cpp: 'std::vector<int> w = {5, 2, 9};\nstd::sort(w.begin(), w.end());   // 2 5 9' },
      note: { javascript: 'JavaScript의 sort()는 비교 함수가 없으면 글자 순서로 정렬해요(10이 9보다 앞). 숫자는 꼭 (a, b) => a - b를 넣어요.' },
    },
    code: {
      python: r`=weights = mission.numbers("weights")
![[weights.sort()~~weights.reverse()]]
line = "정렬:"
for w in weights:
    line = line + " " + str(w)
print(line)`,
      javascript: r`=const weights = mission.numbers("weights");
![[weights.sort((a, b) => a - b);~~weights.reverse();]]
let line = "정렬:";
for (const w of weights) {
  line = line + " " + w;
}
console.log(line);`,
      java: r`=ArrayList<Integer> weights = mission.numbers("weights");
![[Collections.sort(weights);~~Collections.reverse(weights);]]
String line = "정렬:";
for (int w : weights) {
    line = line + " " + w;
}
System.out.println(line);`,
      cpp: r`=std::vector<int> weights = mission.numbers("weights");
![[std::sort(weights.begin(), weights.end());~~std::reverse(weights.begin(), weights.end());]]
std::string line = "정렬:";
for (int w : weights) {
    line = line + " " + std::to_string(w);
}
std::cout << line << '\n';`,
    },
  },
  {
    id: 'u11m4', version: 1, unit: 11, type: 'fix', title: 'AI 코드 고치기: 늘 0이 나오는 최솟값',
    concept: 'search', newConcept: null, prereq: ['최댓값 찾기'], review: ['최댓값 찾기'], baseLevel: 2,
    vars: { main: { lists: [[7, 3, 9], [12, 15]] }, review: { lists: [[5], [8, 2, 2]] }, apply: { lists: [[40, 41, 39], [3, 1, 2]] } },
    goal: '가장 가벼운 상자 무게를 "최소: 3"처럼 출력해야 하는데, AI 코드는 늘 0을 출력해요. 고쳐 보세요.',
    cases: (v) => v.lists.map((boxes, i) => ({ label: `상자 ${boxes.length}개 (${i + 1})`, world: pad(), inputs: { boxes } })),
    checks: () => [check.output((inp) => [`최소: ${Math.min(...inp.boxes)}`])],
    hints: [
      '왜 0이 나올까요? 목록에 0이 있나요?',
      '시작값을 보세요. 시작값이 모든 상자보다 작으면 한 번도 바뀌지 않아요.',
      '시작값은 목록의 첫 상자로 두어야 해요.',
    ],
    why: '`{{key}}`처럼 첫 상자에서 시작해서 실제로 가장 가벼운 상자를 찾았어요.',
    code: {
      python: r`# AI 제안: 가장 가벼운 상자를 찾아요
boxes = mission.numbers("boxes")
lightest = [[boxes[0]~~0]]
for b in boxes:
    if b < lightest:
        lightest = b
print("최소: " + str(lightest))`,
      javascript: r`// AI 제안: 가장 가벼운 상자를 찾아요
const boxes = mission.numbers("boxes");
let lightest = [[boxes[0]~~0]];
for (const b of boxes) {
  if (b < lightest) {
    lightest = b;
  }
}
console.log("최소: " + lightest);`,
      java: r`// AI 제안: 가장 가벼운 상자를 찾아요
ArrayList<Integer> boxes = mission.numbers("boxes");
int lightest = [[boxes.get(0)~~0]];
for (int b : boxes) {
    if (b < lightest) {
        lightest = b;
    }
}
System.out.println("최소: " + lightest);`,
      cpp: r`// AI 제안: 가장 가벼운 상자를 찾아요
std::vector<int> boxes = mission.numbers("boxes");
int lightest = [[boxes[0]~~0]];
for (int b : boxes) {
    if (b < lightest) {
        lightest = b;
    }
}
std::cout << "최소: " << lightest << '\n';`,
    },
  },
  {
    id: 'u11m5', version: 1, unit: 11, type: 'final', title: '종합 탐험: 최대한 많이 싣기',
    concept: 'search', newConcept: null, prereq: ['정렬', '순회', '조건 분기'], review: ['정렬', '순회', '조건 분기', '값 갱신'], baseLevel: 3,
    vars: {
      main: { data: [[[5, 2, 9, 3], 10], [[7, 7, 7], 6]] },
      review: { data: [[[1, 1, 1, 1], 3], [[4, 8, 2], 6]] },
      apply: { data: [[[10, 1, 2, 3], 6], [[9, 9], 18]] },
    },
    goal: '용량(capacity)을 넘지 않게 상자를 최대한 많이 실어요. 가벼운 상자부터 싣고, 넘치는 순간 멈춰요. "실은 개수: 3", "총 무게: 10"처럼 출력하세요. 무게 합이 용량과 같으면 실을 수 있어요.',
    cases: (v) => v.data.map(([weights, capacity], i) => ({ label: `사례 ${i + 1} · 용량 ${capacity}`, world: pad(), inputs: { weights, capacity } })),
    checks: () => [check.output((inp) => {
      let count = 0; let total = 0;
      for (const w of [...inp.weights].sort((a, b) => a - b)) { if (total + w <= inp.capacity) { total += w; count++; } else break; }
      return [`실은 개수: ${count}`, `총 무게: ${total}`];
    })],
    hints: [
      '무게 합이 용량과 딱 같은 사례에서 하나 덜 실었나요?',
      '먼저 가벼운 순서로 정렬해요. 그다음 "지금까지 합 + 이번 상자 ≤ 용량"일 때만 실어요.',
      '실을 수 없는 상자를 만나면 그 뒤 상자는 더 무거우니 break로 멈춰요.',
    ],
    why: '정렬한 뒤 `{{key}}` 조건으로 실어서 용량 안에서 가장 많은 상자를 실었어요.',
    code: {
      python: r`=weights = mission.numbers("weights")
=capacity = mission.number("capacity")
?가벼운 상자부터 싣도록 정렬해요
weights.sort()
?용량을 넘지 않는 동안 하나씩 실어요
count = 0
total = 0
for w in weights:
!    if total + w <= [[capacity~~capacity - 1]]:
        total = total + w
        count = count + 1
    else:
        break
print("실은 개수: " + str(count))
print("총 무게: " + str(total))`,
      javascript: r`=const weights = mission.numbers("weights");
=const capacity = mission.number("capacity");
?가벼운 상자부터 싣도록 정렬해요
weights.sort((a, b) => a - b);
?용량을 넘지 않는 동안 하나씩 실어요
let count = 0;
let total = 0;
for (const w of weights) {
!  if (total + w <= [[capacity~~capacity - 1]]) {
    total = total + w;
    count = count + 1;
  } else {
    break;
  }
}
console.log("실은 개수: " + count);
console.log("총 무게: " + total);`,
      java: r`=ArrayList<Integer> weights = mission.numbers("weights");
=int capacity = mission.number("capacity");
?가벼운 상자부터 싣도록 정렬해요
Collections.sort(weights);
?용량을 넘지 않는 동안 하나씩 실어요
int count = 0;
int total = 0;
for (int w : weights) {
!    if (total + w <= [[capacity~~capacity - 1]]) {
        total = total + w;
        count = count + 1;
    } else {
        break;
    }
}
System.out.println("실은 개수: " + count);
System.out.println("총 무게: " + total);`,
      cpp: r`=std::vector<int> weights = mission.numbers("weights");
=int capacity = mission.number("capacity");
?가벼운 상자부터 싣도록 정렬해요
std::sort(weights.begin(), weights.end());
?용량을 넘지 않는 동안 하나씩 실어요
int count = 0;
int total = 0;
for (int w : weights) {
!    if (total + w <= [[capacity~~capacity - 1]]) {
        total = total + w;
        count = count + 1;
    } else {
        break;
    }
}
std::cout << "실은 개수: " << count << '\n';
std::cout << "총 무게: " << total << '\n';`,
    },
  },
  {
    id: 'u11c', version: 1, unit: 11, type: 'challenge', title: '도전: 두 상자로 무게 맞추기',
    concept: 'search', newConcept: null, prereq: ['반복 안의 반복', '선형 탐색'], review: ['반복 안의 반복'], baseLevel: 4,
    vars: { main: { data: [[[3, 5, 2, 8], 10], [[1, 2, 3], 7], [[4, 4, 1], 8]] } },
    goal: '서로 다른 상자 두 개의 무게 합이 목표(target)와 같은 첫 번째 쌍을 "2번, 4번"처럼 출력하세요(앞 상자 번호가 작은 쌍 먼저, 같으면 뒤 상자 번호가 작은 쌍 먼저). 없으면 "없음".',
    cases: (v) => v.data.map(([boxes, target], i) => ({ label: `사례 ${i + 1} · 목표 ${target}`, world: pad(), inputs: { boxes, target } })),
    checks: () => [check.output((inp) => {
      for (let i = 0; i < inp.boxes.length; i++) for (let j = i + 1; j < inp.boxes.length; j++) if (inp.boxes[i] + inp.boxes[j] === inp.target) return [`${i + 1}번, ${j + 1}번`];
      return ['없음'];
    })],
    hints: [
      '같은 상자를 두 번 고르지 않았나요? 두 번째 상자는 첫 번째보다 뒤에서만 골라요.',
      '바깥 반복은 첫 상자 i, 안쪽 반복은 i+1부터 끝까지 j를 돌며 합을 확인해요.',
      '처음 찾은 쌍만 남기도록, 찾았으면 더 바꾸지 않게 해요(찾음 표시 변수나 이미 정한 답 확인).',
    ],
    why: '`{{key}}`처럼 모든 쌍을 순서대로 살펴서 첫 번째 쌍을 찾았어요.',
    code: {
      python: r`=boxes = mission.numbers("boxes")
=target = mission.number("target")
answer = "없음"
for i in range(len(boxes)):
    for j in range(i + 1, len(boxes)):
!        if boxes[i] + boxes[j] == target and answer == "없음":
            answer = str(i + 1) + "번, " + str(j + 1) + "번"
print(answer)`,
      javascript: r`=const boxes = mission.numbers("boxes");
=const target = mission.number("target");
let answer = "없음";
for (let i = 0; i < boxes.length; i++) {
  for (let j = i + 1; j < boxes.length; j++) {
!    if (boxes[i] + boxes[j] === target && answer === "없음") {
      answer = (i + 1) + "번, " + (j + 1) + "번";
    }
  }
}
console.log(answer);`,
      java: r`=ArrayList<Integer> boxes = mission.numbers("boxes");
=int target = mission.number("target");
String answer = "없음";
for (int i = 0; i < boxes.size(); i++) {
    for (int j = i + 1; j < boxes.size(); j++) {
!        if (boxes.get(i) + boxes.get(j) == target && answer.equals("없음")) {
            answer = (i + 1) + "번, " + (j + 1) + "번";
        }
    }
}
System.out.println(answer);`,
      cpp: r`=std::vector<int> boxes = mission.numbers("boxes");
=int target = mission.number("target");
std::string answer = "없음";
for (size_t i = 0; i < boxes.size(); i++) {
    for (size_t j = i + 1; j < boxes.size(); j++) {
!        if (boxes[i] + boxes[j] == target && answer == "없음") {
            answer = std::to_string(i + 1) + "번, " + std::to_string(j + 1) + "번";
        }
    }
}
std::cout << answer << '\n';`,
    },
  },

  // ───────────────────────── 12. 나만의 자료형 ─────────────────────────
  {
    id: 'u12m1', version: 1, unit: 12, type: 'write', title: '탐사 대원 카드',
    concept: 'object', newConcept: '클래스로 묶기', prereq: ['변수'], review: ['변수', '수와 문자열'], baseLevel: 1, scope: 'program',
    vars: { main: { name: 'R1', b: 80 }, review: { name: 'BETA', b: 55 }, apply: { name: 'ZETA', b: 100 } },
    goal: '이름과 배터리를 함께 담는 대원(Rover) 자료형을 만들고, 대원 {{name}}(배터리 {{b}})의 카드를 "이름: {{name}}, 배터리: {{b}}"처럼 출력하세요.',
    cases: () => [{ label: '대원 카드', world: pad(), inputs: {} }],
    checks: (v) => [check.output(() => [`이름: ${v.name}, 배터리: ${v.b}`]), CLASS],
    hints: [
      '배터리 자리에 이름이 나오지 않았나요?',
      '대원.속성 으로 대원 안의 값을 꺼내요. 어떤 속성을 꺼냈는지 보세요.',
      { python: 'rover.name은 이름, rover.battery는 배터리예요.', javascript: 'rover.name은 이름, rover.battery는 배터리예요.', java: 'rover.name은 이름, rover.battery는 배터리예요.', cpp: 'rover.name은 이름, rover.battery는 배터리예요.' },
    ],
    why: '`{{key}}`처럼 한 대원 안에 묶어 둔 값을 꺼내 카드를 만들었어요.',
    learn: {
      text: '서로 관련된 값(이름, 배터리)을 하나로 묶은 나만의 자료형을 만들 수 있어요. 이름표가 붙은 상자를 여러 개 가진 물건이라고 생각해요.',
      code: { python: 'class Rover:\n    def __init__(self, name, battery):\n        self.name = name\n        self.battery = battery\n\nrover = Rover("R1", 80)\nprint(rover.name)', javascript: 'class Rover {\n  constructor(name, battery) {\n    this.name = name;\n    this.battery = battery;\n  }\n}\nconst rover = new Rover("R1", 80);', java: 'static class Rover {\n    String name;\n    int battery;\n    Rover(String name, int battery) {\n        this.name = name;\n        this.battery = battery;\n    }\n}\n// main 안에서: Rover rover = new Rover("R1", 80);', cpp: 'struct Rover {\n    std::string name;\n    int battery;\n};\n// main 안에서: Rover rover{"R1", 80};' },
      note: { python: '__init__은 새 대원을 만들 때 실행돼요. self는 "이 대원 자신"이에요.', javascript: 'constructor는 new로 만들 때 실행돼요. this는 "이 대원 자신"이에요.', java: 'Main 클래스 안에 static class로 만들어요. 생성자 Rover(...)는 new로 만들 때 실행돼요.', cpp: 'C++의 struct는 값들을 묶는 가장 간단한 방법이에요. {값, 값}으로 순서대로 채워요.' },
    },
    code: {
      python: r`class Rover:
    def __init__(self, name, battery):
        self.name = name
        self.battery = battery

rover = Rover("{{name}}", {{b}})
!print("이름: " + rover.name + ", 배터리: " + str(rover.[[battery~~name]]))`,
      javascript: r`class Rover {
  constructor(name, battery) {
    this.name = name;
    this.battery = battery;
  }
}

const rover = new Rover("{{name}}", {{b}});
!console.log("이름: " + rover.name + ", 배터리: " + rover.[[battery~~name]]);`,
      java: r`static class Rover {
    String name;
    int battery;

    Rover(String name, int battery) {
        this.name = name;
        this.battery = battery;
    }
}

=public static void main(String[] args) {
    Rover rover = new Rover("{{name}}", {{b}});
!    System.out.println("이름: " + rover.name + ", 배터리: " + rover.[[battery~~name]]);
=}`,
      cpp: r`struct Rover {
    std::string name;
    int battery;
};

=int main() {
    Rover rover{"{{name}}", {{b}}};
!    std::cout << "이름: " << rover.name << ", 배터리: " << rover.[[battery~~name]] << '\n';
=}`,
    },
  },
  {
    id: 'u12m2', version: 1, unit: 12, type: 'write', title: '배터리 쓰기 명령',
    concept: 'object', newConcept: '메서드', prereq: ['클래스로 묶기', '함수 정의와 호출', '값 갱신'], review: ['함수 정의와 호출', '값 갱신'], baseLevel: 2, scope: 'program',
    vars: { main: { b: 80, c1: 15, c2: 20 }, review: { b: 50, c1: 5, c2: 30 }, apply: { b: 99, c1: 33, c2: 33 } },
    goal: '대원이 배터리를 쓰는 명령(메서드) use(cost)를 완성하세요. 배터리 {{b}}인 대원이 {{c1}}, {{c2}}만큼 쓴 뒤 남은 배터리를 출력해요.',
    cases: () => [{ label: '배터리 쓰기', world: pad(), inputs: {} }],
    checks: (v) => [check.output(() => [String(v.b - v.c1 - v.c2)]), CLASS],
    hints: [
      '남은 배터리가 처음 값 그대로인가요?',
      'use 안에서 대원 자신의 배터리를 비용만큼 줄여 다시 저장해야 해요.',
      { python: 'self.battery = self.battery - cost', javascript: 'this.battery = this.battery - cost;', java: 'battery = battery - cost; (또는 this.battery)', cpp: 'battery = battery - cost;' },
    ],
    why: '`{{key}}`로 대원 자신의 배터리를 바꾸는 명령을 만들어 두 번 재사용했어요.',
    learn: {
      text: '메서드는 자료형 안에 들어 있는 함수예요. 대원.use(15)처럼 부르면 그 대원 자신의 값을 읽고 바꿀 수 있어요.',
      code: { python: 'class Rover:\n    def __init__(self, battery):\n        self.battery = battery\n\n    def use(self, cost):\n        self.battery = self.battery - cost', javascript: 'class Rover {\n  constructor(battery) { this.battery = battery; }\n  use(cost) { this.battery = this.battery - cost; }\n}', java: 'static class Rover {\n    int battery;\n    Rover(int battery) { this.battery = battery; }\n    void use(int cost) { battery = battery - cost; }\n}', cpp: 'struct Rover {\n    int battery;\n    void use(int cost) { battery = battery - cost; }\n};' },
    },
    code: {
      python: r`class Rover:
    def __init__(self, battery):
        self.battery = battery

    def use(self, cost):
!        self.battery = self.battery - [[cost~~0]]

rover = Rover({{b}})
rover.use({{c1}})
rover.use({{c2}})
print(rover.battery)`,
      javascript: r`class Rover {
  constructor(battery) {
    this.battery = battery;
  }

  use(cost) {
!    this.battery = this.battery - [[cost~~0]];
  }
}

const rover = new Rover({{b}});
rover.use({{c1}});
rover.use({{c2}});
console.log(rover.battery);`,
      java: r`static class Rover {
    int battery;

    Rover(int battery) {
        this.battery = battery;
    }

    void use(int cost) {
!        battery = battery - [[cost~~0]];
    }
}

=public static void main(String[] args) {
    Rover rover = new Rover({{b}});
    rover.use({{c1}});
    rover.use({{c2}});
    System.out.println(rover.battery);
=}`,
      cpp: r`struct Rover {
    int battery;

    void use(int cost) {
!        battery = battery - [[cost~~0]];
    }
};

=int main() {
    Rover rover{ {{b}} };
    rover.use({{c1}});
    rover.use({{c2}});
    std::cout << rover.battery << '\n';
=}`,
    },
  },
  {
    id: 'u12m3', version: 1, unit: 12, type: 'write', title: '대원 명단',
    concept: 'object', newConcept: '객체 목록', prereq: ['클래스로 묶기', '순회'], review: ['순회', '조건 분기'], baseLevel: 2, scope: 'program',
    vars: {
      main: { data: [[['R1', 'R2', 'R3'], [80, 20, 50], 50], [['A', 'B'], [10, 10], 30]] },
      review: { data: [[['X', 'Y'], [70, 71], 71], [['P', 'Q', 'S'], [5, 90, 40], 40]] },
      apply: { data: [[['M1', 'M2', 'M3', 'M4'], [33, 66, 99, 0], 60], [['K'], [100], 1]] },
    },
    goal: '이름 목록(names)과 배터리 목록(batteries)으로 대원 목록을 만든 뒤, 배터리가 기준(limit) 이상인 대원의 이름을 한 줄씩 출력하고 마지막에 "출동 가능 2명"을 출력하세요.',
    cases: (v) => v.data.map(([names, batteries, limit], i) => ({ label: `사례 ${i + 1} · 기준 ${limit}`, world: pad(), inputs: { names, batteries, limit } })),
    checks: () => [check.output((inp) => { const ok = inp.names.filter((_, i) => inp.batteries[i] >= inp.limit); return [...ok, `출동 가능 ${ok.length}명`]; }), CLASS],
    hints: [
      '기준보다 낮은 대원까지 출력하지 않았나요?',
      '대원 목록을 만든 뒤 순회하면서 대원의 배터리를 기준과 비교해요.',
      '이상은 >= 예요. 기준과 같은 대원도 출동할 수 있어요.',
    ],
    why: '`{{key}}`로 대원 객체를 목록에 모은 뒤 하나씩 살펴 출동할 대원을 골랐어요.',
    learn: {
      text: '직접 만든 자료형도 목록에 여러 개 담을 수 있어요. 목록을 순회하면 대원 하나하나의 값을 꺼내 쓸 수 있어요.',
      code: { python: 'team = []\nteam.append(Rover("R1", 80))\nfor rover in team:\n    print(rover.name)', javascript: 'const team = [];\nteam.push(new Rover("R1", 80));\nfor (const rover of team) console.log(rover.name);', java: 'ArrayList<Rover> team = new ArrayList<>();\nteam.add(new Rover("R1", 80));\nfor (Rover rover : team) System.out.println(rover.name);', cpp: 'std::vector<Rover> team;\nteam.push_back({"R1", 80});\nfor (const Rover& rover : team) std::cout << rover.name << \'\\n\';' },
    },
    code: {
      python: r`=names = mission.texts("names")
=batteries = mission.numbers("batteries")
=limit = mission.number("limit")

class Rover:
    def __init__(self, name, battery):
        self.name = name
        self.battery = battery

team = []
for i in range(len(names)):
!    team.append(Rover(names[i], batteries[i]))

count = 0
for rover in team:
    if rover.battery >= [[limit~~0]]:
        print(rover.name)
        count = count + 1
print("출동 가능 " + str(count) + "명")`,
      javascript: r`=const names = mission.texts("names");
=const batteries = mission.numbers("batteries");
=const limit = mission.number("limit");

class Rover {
  constructor(name, battery) {
    this.name = name;
    this.battery = battery;
  }
}

const team = [];
for (let i = 0; i < names.length; i++) {
!  team.push(new Rover(names[i], batteries[i]));
}

let count = 0;
for (const rover of team) {
  if (rover.battery >= [[limit~~0]]) {
    console.log(rover.name);
    count = count + 1;
  }
}
console.log("출동 가능 " + count + "명");`,
      java: r`static class Rover {
    String name;
    int battery;

    Rover(String name, int battery) {
        this.name = name;
        this.battery = battery;
    }
}

=public static void main(String[] args) {
=    ArrayList<String> names = mission.texts("names");
=    ArrayList<Integer> batteries = mission.numbers("batteries");
=    int limit = mission.number("limit");
    ArrayList<Rover> team = new ArrayList<>();
    for (int i = 0; i < names.size(); i++) {
!        team.add(new Rover(names.get(i), batteries.get(i)));
    }
    int count = 0;
    for (Rover rover : team) {
        if (rover.battery >= [[limit~~0]]) {
            System.out.println(rover.name);
            count = count + 1;
        }
    }
    System.out.println("출동 가능 " + count + "명");
=}`,
      cpp: r`struct Rover {
    std::string name;
    int battery;
};

=int main() {
=    std::vector<std::string> names = mission.texts("names");
=    std::vector<int> batteries = mission.numbers("batteries");
=    int limit = mission.number("limit");
    std::vector<Rover> team;
    for (size_t i = 0; i < names.size(); i++) {
!        team.push_back({names[i], batteries[i]});
    }
    int count = 0;
    for (const Rover& rover : team) {
        if (rover.battery >= [[limit~~0]]) {
            std::cout << rover.name << '\n';
            count = count + 1;
        }
    }
    std::cout << "출동 가능 " << count << "명" << '\n';
=}`,
    },
  },
  {
    id: 'u12m4', version: 1, unit: 12, type: 'fix', title: 'AI 코드 고치기: 그대로인 배터리',
    concept: 'object', newConcept: null, prereq: ['메서드'], review: ['메서드'], baseLevel: 2, scope: 'program',
    vars: { main: { data: [[80, 25], [40, 40]] }, review: { data: [[60, 1], [9, 4]] }, apply: { data: [[100, 99], [50, 10]] } },
    goal: '대원이 이동하면 배터리가 비용만큼 줄어 "남은 배터리: 55"처럼 나와야 하는데, AI 코드는 배터리가 줄지 않아요. 고쳐 보세요.',
    cases: (v) => v.data.map(([battery, cost], i) => ({ label: `사례 ${i + 1} · 배터리 ${battery}, 비용 ${cost}`, world: pad(), inputs: { battery, cost } })),
    checks: () => [check.output((inp) => [`남은 배터리: ${inp.battery - inp.cost}`])],
    hints: [
      '남은 배터리가 처음 값과 같나요? use 안에서 계산한 값은 어디에 저장되나요?',
      'use 안에서 새 지역 변수를 만들면, 대원이 가진 배터리는 그대로예요.',
      { python: 'self.를 빼먹으면 지역 변수가 돼요: self.battery = self.battery - cost', javascript: 'let으로 새 변수를 만들지 말고 this.battery에 저장해요.', java: 'int로 새 변수를 선언하지 말고 필드 battery에 저장해요.', cpp: 'int로 새 변수를 선언하지 말고 멤버 battery에 저장해요.' },
    ],
    why: '`{{key}}`로 대원 자신의 배터리에 저장해서 값이 실제로 줄었어요.',
    code: {
      python: r`# AI 제안: 대원이 이동하면 배터리를 줄여요
class Rover:
    def __init__(self, battery):
        self.battery = battery

    def use(self, cost):
        [[self.battery = self.battery - cost~~battery = self.battery - cost]]

rover = Rover(mission.number("battery"))
rover.use(mission.number("cost"))
print("남은 배터리: " + str(rover.battery))`,
      javascript: r`// AI 제안: 대원이 이동하면 배터리를 줄여요
class Rover {
  constructor(battery) {
    this.battery = battery;
  }

  use(cost) {
    [[this.battery = this.battery - cost;~~let battery = this.battery - cost;]]
  }
}

const rover = new Rover(mission.number("battery"));
rover.use(mission.number("cost"));
console.log("남은 배터리: " + rover.battery);`,
      java: r`// AI 제안: 대원이 이동하면 배터리를 줄여요
static class Rover {
    int battery;

    Rover(int battery) {
        this.battery = battery;
    }

    void use(int cost) {
        [[battery = battery - cost;~~int battery = this.battery - cost;]]
    }
}

public static void main(String[] args) {
    Rover rover = new Rover(mission.number("battery"));
    rover.use(mission.number("cost"));
    System.out.println("남은 배터리: " + rover.battery);
}`,
      cpp: r`// AI 제안: 대원이 이동하면 배터리를 줄여요
struct Rover {
    int battery;

    void use(int cost) {
        [[battery = battery - cost;~~int battery = this->battery - cost;]]
    }
};

int main() {
    Rover rover{mission.number("battery")};
    rover.use(mission.number("cost"));
    std::cout << "남은 배터리: " << rover.battery << '\n';
}`,
    },
  },
  {
    id: 'u12m5', version: 1, unit: 12, type: 'final', title: '종합 탐험: 구조대 편성',
    concept: 'object', newConcept: null, prereq: ['클래스로 묶기', '메서드', '객체 목록'], review: ['클래스로 묶기', '메서드', '객체 목록', '조건 분기'], baseLevel: 3, scope: 'program',
    vars: {
      main: { data: [[['R1', 'R2', 'R3'], [50, 20, 30], [20, 25, 30]], [['X'], [5], [6]]] },
      review: { data: [[['A', 'B'], [10, 99], [10, 100]], [['P', 'Q', 'S'], [1, 2, 3], [0, 2, 4]]] },
      apply: { data: [[['M1', 'M2'], [40, 40], [39, 41]], [['K1', 'K2', 'K3'], [70, 0, 7], [70, 1, 7]]] },
    },
    goal: '대원마다 자기 비용(costs)으로 출동할 수 있는지(배터리 ≥ 비용) 메서드 can으로 판단하고, 출동하면 메서드 use로 배터리를 줄여 "R1 출동 (남은 30)", 아니면 "R2 대기"를 출력하세요. 마지막 줄은 "출동 2대".',
    cases: (v) => v.data.map(([names, batteries, costs], i) => ({ label: `사례 ${i + 1} · 대원 ${names.length}명`, world: pad(), inputs: { names, batteries, costs } })),
    checks: () => [check.output((inp) => {
      const out = []; let sent = 0;
      inp.names.forEach((n, i) => { if (inp.batteries[i] >= inp.costs[i]) { out.push(`${n} 출동 (남은 ${inp.batteries[i] - inp.costs[i]})`); sent++; } else out.push(`${n} 대기`); });
      return [...out, `출동 ${sent}대`];
    }), CLASS],
    hints: [
      '배터리와 비용이 같은 대원은 출동했나요?',
      'can은 참·거짓을 돌려주고, use는 배터리를 줄여요. 출동할 때만 use를 불러요.',
      '"이상"은 >= 예요. can 안의 비교를 확인하세요.',
    ],
    why: '대원마다 `{{key}}`처럼 메서드로 판단하고 배터리를 써서 구조대를 정확히 편성했어요.',
    code: {
      python: r`=names = mission.texts("names")
=batteries = mission.numbers("batteries")
=costs = mission.numbers("costs")

?이름과 배터리를 가진 대원 클래스: 갈 수 있는지(can), 배터리 쓰기(use)
class Rover:
    def __init__(self, name, battery):
        self.name = name
        self.battery = battery

    def can(self, cost):
        return self.battery [[>=~~>]] cost

    def use(self, cost):
        self.battery = self.battery - cost

?대원마다 자기 비용으로 출동할 수 있으면 출동, 아니면 대기
sent = 0
for i in range(len(names)):
    rover = Rover(names[i], batteries[i])
!    if rover.can(costs[i]):
        rover.use(costs[i])
        print(rover.name + " 출동 (남은 " + str(rover.battery) + ")")
        sent = sent + 1
    else:
        print(rover.name + " 대기")
?출동한 대원 수
print("출동 " + str(sent) + "대")`,
      javascript: r`=const names = mission.texts("names");
=const batteries = mission.numbers("batteries");
=const costs = mission.numbers("costs");

?이름과 배터리를 가진 대원 클래스: 갈 수 있는지(can), 배터리 쓰기(use)
class Rover {
  constructor(name, battery) {
    this.name = name;
    this.battery = battery;
  }

  can(cost) {
    return this.battery [[>=~~>]] cost;
  }

  use(cost) {
    this.battery = this.battery - cost;
  }
}

?대원마다 자기 비용으로 출동할 수 있으면 출동, 아니면 대기
let sent = 0;
for (let i = 0; i < names.length; i++) {
  const rover = new Rover(names[i], batteries[i]);
!  if (rover.can(costs[i])) {
    rover.use(costs[i]);
    console.log(rover.name + " 출동 (남은 " + rover.battery + ")");
    sent = sent + 1;
  } else {
    console.log(rover.name + " 대기");
  }
}
?출동한 대원 수
console.log("출동 " + sent + "대");`,
      java: r`?이름과 배터리를 가진 대원 클래스: 갈 수 있는지(can), 배터리 쓰기(use)
static class Rover {
    String name;
    int battery;

    Rover(String name, int battery) {
        this.name = name;
        this.battery = battery;
    }

    boolean can(int cost) {
        return battery [[>=~~>]] cost;
    }

    void use(int cost) {
        battery = battery - cost;
    }
}

=public static void main(String[] args) {
=    ArrayList<String> names = mission.texts("names");
=    ArrayList<Integer> batteries = mission.numbers("batteries");
=    ArrayList<Integer> costs = mission.numbers("costs");
?    대원마다 자기 비용으로 출동할 수 있으면 출동, 아니면 대기
    int sent = 0;
    for (int i = 0; i < names.size(); i++) {
        Rover rover = new Rover(names.get(i), batteries.get(i));
!        if (rover.can(costs.get(i))) {
            rover.use(costs.get(i));
            System.out.println(rover.name + " 출동 (남은 " + rover.battery + ")");
            sent = sent + 1;
        } else {
            System.out.println(rover.name + " 대기");
        }
    }
?    출동한 대원 수
    System.out.println("출동 " + sent + "대");
=}`,
      cpp: r`?이름과 배터리를 가진 대원 구조체: 갈 수 있는지(can), 배터리 쓰기(use)
struct Rover {
    std::string name;
    int battery;

    bool can(int cost) {
        return battery [[>=~~>]] cost;
    }

    void use(int cost) {
        battery = battery - cost;
    }
};

=int main() {
=    std::vector<std::string> names = mission.texts("names");
=    std::vector<int> batteries = mission.numbers("batteries");
=    std::vector<int> costs = mission.numbers("costs");
?    대원마다 자기 비용으로 출동할 수 있으면 출동, 아니면 대기
    int sent = 0;
    for (size_t i = 0; i < names.size(); i++) {
        Rover rover{names[i], batteries[i]};
!        if (rover.can(costs[i])) {
            rover.use(costs[i]);
            std::cout << rover.name << " 출동 (남은 " << rover.battery << ")" << '\n';
            sent = sent + 1;
        } else {
            std::cout << rover.name << " 대기" << '\n';
        }
    }
?    출동한 대원 수
    std::cout << "출동 " << sent << "대" << '\n';
=}`,
    },
  },
  {
    id: 'u12c', version: 1, unit: 12, type: 'challenge', title: '도전: 가장 오래 버티는 대원',
    concept: 'object', newConcept: null, prereq: ['메서드', '객체 목록', '최댓값 찾기'], review: ['메서드', '객체 목록'], baseLevel: 4, scope: 'program',
    vars: { main: { data: [[['R1', 'R2', 'R3'], [90, 60, 100], [10, 5, 20]], [['A', 'B'], [10, 20], [5, 10]], [['Z'], [7], [3]]] } },
    goal: '대원마다 배터리(batteries)와 한 걸음당 소모량(drains)이 있어요. 걸을 수 있는 걸음 수(배터리 ÷ 소모량의 몫)를 메서드 steps로 계산해서, 가장 오래 버티는 대원을 "가장 오래: R2 (12걸음)"처럼 출력하세요. 같으면 먼저 나온 대원이에요.',
    cases: (v) => v.data.map(([names, batteries, drains], i) => ({ label: `사례 ${i + 1}`, world: pad(), inputs: { names, batteries, drains } })),
    checks: () => [check.output((inp) => {
      let best = 0;
      const steps = inp.names.map((_, i) => Math.floor(inp.batteries[i] / inp.drains[i]));
      steps.forEach((s, i) => { if (s > steps[best]) best = i; });
      return [`가장 오래: ${inp.names[best]} (${steps[best]}걸음)`];
    }), CLASS],
    hints: [
      '같은 걸음 수일 때 나중 대원으로 바뀌지 않았나요?',
      'steps는 배터리를 소모량으로 나눈 몫이에요(소수점 버림). 최댓값 찾기처럼 "더 클 때만" 바꿔요.',
      { python: '몫은 // 연산자예요.', javascript: '몫은 Math.floor(a / b)예요.', java: 'int끼리 나누면 몫이 나와요.', cpp: 'int끼리 나누면 몫이 나와요.' },
    ],
    why: '메서드 `{{key}}`로 걸음 수를 계산하고 최댓값을 찾아 가장 오래 버틸 대원을 골랐어요.',
    code: {
      python: r`=names = mission.texts("names")
=batteries = mission.numbers("batteries")
=drains = mission.numbers("drains")

class Rover:
    def __init__(self, name, battery, drain):
        self.name = name
        self.battery = battery
        self.drain = drain

    def steps(self):
!        return self.battery // self.drain

best = Rover(names[0], batteries[0], drains[0])
for i in range(1, len(names)):
    rover = Rover(names[i], batteries[i], drains[i])
    if rover.steps() > best.steps():
        best = rover
print("가장 오래: " + best.name + " (" + str(best.steps()) + "걸음)")`,
      javascript: r`=const names = mission.texts("names");
=const batteries = mission.numbers("batteries");
=const drains = mission.numbers("drains");

class Rover {
  constructor(name, battery, drain) {
    this.name = name;
    this.battery = battery;
    this.drain = drain;
  }

  steps() {
!    return Math.floor(this.battery / this.drain);
  }
}

let best = new Rover(names[0], batteries[0], drains[0]);
for (let i = 1; i < names.length; i++) {
  const rover = new Rover(names[i], batteries[i], drains[i]);
  if (rover.steps() > best.steps()) {
    best = rover;
  }
}
console.log("가장 오래: " + best.name + " (" + best.steps() + "걸음)");`,
      java: r`static class Rover {
    String name;
    int battery;
    int drain;

    Rover(String name, int battery, int drain) {
        this.name = name;
        this.battery = battery;
        this.drain = drain;
    }

    int steps() {
!        return battery / drain;
    }
}

=public static void main(String[] args) {
=    ArrayList<String> names = mission.texts("names");
=    ArrayList<Integer> batteries = mission.numbers("batteries");
=    ArrayList<Integer> drains = mission.numbers("drains");
    Rover best = new Rover(names.get(0), batteries.get(0), drains.get(0));
    for (int i = 1; i < names.size(); i++) {
        Rover rover = new Rover(names.get(i), batteries.get(i), drains.get(i));
        if (rover.steps() > best.steps()) {
            best = rover;
        }
    }
    System.out.println("가장 오래: " + best.name + " (" + best.steps() + "걸음)");
=}`,
      cpp: r`struct Rover {
    std::string name;
    int battery;
    int drain;

    int steps() const {
!        return battery / drain;
    }
};

=int main() {
=    std::vector<std::string> names = mission.texts("names");
=    std::vector<int> batteries = mission.numbers("batteries");
=    std::vector<int> drains = mission.numbers("drains");
    Rover best{names[0], batteries[0], drains[0]};
    for (size_t i = 1; i < names.size(); i++) {
        Rover rover{names[i], batteries[i], drains[i]};
        if (rover.steps() > best.steps()) {
            best = rover;
        }
    }
    std::cout << "가장 오래: " << best.name << " (" << best.steps() << "걸음)" << '\n';
=}`,
    },
  },
];
