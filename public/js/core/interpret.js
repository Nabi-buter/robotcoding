// 실행 결과(표식이 들어간 stdout/stderr)를 화면 재생용 기록과 쉬운 오류 설명으로 바꾼다.

const FRIENDLY = {
  python: [
    [/was never closed|unexpected EOF|'\(' was never closed/i, '괄호가 닫히지 않았어요. 여는 괄호 ( 와 닫는 괄호 ) 의 짝을 확인해 보세요.'],
    [/unterminated string|EOL while scanning/i, '따옴표가 닫히지 않았어요. 글자의 앞뒤에 같은 따옴표(")가 있는지 확인해 보세요.'],
    [/expected ':'/i, '이 줄 끝에 콜론(:)이 필요해요. if, for, while, def 줄은 :로 끝나요.'],
    [/IndentationError|unexpected indent|expected an indented block|unindent/i, '들여쓰기가 맞지 않아요. 반복이나 조건 안에 들어갈 줄은 같은 칸만큼 들여 써야 해요.'],
    [/invalid syntax\. Perhaps you forgot a comma/i, '값 사이에 쉼표(,)가 빠졌을 수 있어요.'],
    [/name '(.+?)' is not defined/, (m) => `'${m[1]}'라는 이름을 찾을 수 없어요. 철자와 대소문자를 확인하고, 변수라면 먼저 값을 저장했는지 살펴보세요.`],
    [/can only concatenate str \(not "(int|float)"\) to str/, '문자열과 숫자를 +로 바로 이을 수 없어요. str(숫자)로 문자열로 바꾼 뒤 이어 보세요.'],
    [/unsupported operand type\(s\) for [-+]: 'int' and 'str'/, '숫자와 문자열을 계산할 수 없어요. 값의 종류(수, 문자열)를 확인해 보세요.'],
    [/list index out of range/, '목록 범위를 벗어난 위치를 읽으려 했어요. 인덱스는 0부터 시작하고 마지막은 길이-1이에요.'],
    [/^KeyError/, '기록부(dict)에 없는 키를 찾으려 했어요. 키 이름의 철자를 확인해 보세요.'],
    [/division by zero/, '0으로 나눌 수 없어요.'],
    [/object is not callable/, '함수가 아닌 것을 함수처럼 () 로 불렀어요.'],
    [/missing \d+ required positional argument/, '함수를 부를 때 필요한 값(인자)이 부족해요.'],
    [/takes \d+ positional arguments? but \d+ (were|was) given/, '함수에 넘긴 값(인자)의 개수가 정의와 달라요.'],
    [/has no attribute '(.+?)'/, (m) => `'${m[1]}'라는 기능을 찾을 수 없어요. 철자를 확인해 보세요. (예: robot.move())`],
    [/maximum recursion depth/, '함수가 자기 자신을 끝없이 부르고 있어요.'],
    [/invalid syntax/i, '파이썬 문법에 맞지 않는 부분이 있어요. 표시된 줄의 괄호, 따옴표, 콜론을 확인해 보세요.'],
  ],
  javascript: [
    [/missing \) after argument list/i, '괄호가 닫히지 않았거나 쉼표가 빠졌어요.'],
    [/Invalid or unexpected token|unterminated string|Unterminated string/i, '따옴표가 닫히지 않았거나 쓸 수 없는 글자가 있어요.'],
    [/Unexpected end of input/i, '중괄호 } 나 괄호 ) 가 부족해요.'],
    [/Unexpected token '?\}'?/i, '중괄호 } 의 짝이 맞지 않아요.'],
    [/Unexpected token|Unexpected identifier|Unexpected string|Unexpected number/i, '자바스크립트 문법에 맞지 않는 부분이 있어요. 괄호, 따옴표, 세미콜론을 확인해 보세요.'],
    [/(\S+) is not defined/, (m) => `'${m[1]}'라는 이름을 찾을 수 없어요. 철자와 대소문자를 확인하고, 변수라면 먼저 let이나 const로 만들었는지 살펴보세요.`],
    [/Identifier '(.+?)' has already been declared/, (m) => `'${m[1]}'라는 이름을 이미 만들었어요. 다른 이름을 쓰거나 let/const를 한 번만 쓰세요.`],
    [/Assignment to constant variable/, 'const로 만든 변수는 값을 바꿀 수 없어요. 바꿔야 한다면 let을 사용하세요.'],
    [/(\S+) is not a function/, (m) => `'${m[1]}'는 함수가 아니에요. 이름의 철자와 괄호를 확인해 보세요. (예: robot.move())`],
    [/Cannot read properties of undefined/, '값이 없는(undefined) 것에서 무언가를 읽으려 했어요. 목록의 인덱스나 Map의 키를 확인해 보세요.'],
  ],
  java: [
    [/';' expected/, '문장 끝에 세미콜론(;)이 필요해요.'],
    [/cannot find symbol/, '이름을 찾을 수 없어요. 철자와 대소문자를 확인하고, 변수라면 먼저 타입과 함께 선언했는지 살펴보세요.'],
    [/unclosed string literal/, '따옴표가 닫히지 않았어요.'],
    [/reached end of file while parsing/, '중괄호 } 가 부족해요. 여는 { 와 닫는 } 의 짝을 확인해 보세요.'],
    [/missing return statement/, '값을 돌려줘야 하는 메서드인데 return 문이 없어요.'],
    [/incompatible types: (.+?) cannot be converted to (.+)/, (m) => `${m[1]} 값을 ${m[2]} 변수에 넣을 수 없어요. 값의 종류(타입)를 확인해 보세요.`],
    [/not a statement/, '실행할 수 있는 문장이 아니에요. 계산한 값을 변수에 저장(=)했는지 확인해 보세요.'],
    [/variable (\w+) is already defined/, (m) => `'${m[1]}' 변수를 이미 선언했어요. 다시 선언하지 말고 값만 바꾸세요.`],
    [/might not have been initialized/, '값을 넣기 전에 변수를 사용했어요.'],
    [/illegal start of expression|class, interface, enum, or record expected|<identifier> expected/, '자바 문법에 맞지 않는 위치예요. 중괄호와 세미콜론, 메서드가 클래스 안에 있는지 확인해 보세요.'],
    [/ArrayIndexOutOfBounds|IndexOutOfBounds/, '목록(배열) 범위를 벗어난 위치를 읽으려 했어요. 인덱스는 0부터 길이-1까지예요.'],
    [/NullPointerException/, '값이 없는(null) 것을 사용했어요. HashMap에 없는 키를 get 했는지 확인해 보세요.'],
    [/ArithmeticException/, '0으로 나눌 수 없어요.'],
    [/StackOverflowError/, '메서드가 자기 자신을 끝없이 부르고 있어요.'],
  ],
  cpp: [
    [/expected ';'/, '문장 끝에 세미콜론(;)이 필요해요.'],
    [/was not declared in this scope/, '이름을 찾을 수 없어요. 철자와 대소문자를 확인하고, 변수라면 먼저 타입과 함께 선언했는지 살펴보세요.'],
    [/missing terminating/, '따옴표가 닫히지 않았어요.'],
    [/expected '\}' at end of input|expected '\}'$/, '중괄호 } 가 부족해요.'],
    [/no return statement|control reaches end of non-void|does not return a value/, '값을 돌려줘야 하는 함수인데 return 문이 없어요.'],
    [/use of undeclared identifier '(.+?)'/, (m) => `'${m[1]}'라는 이름을 찾을 수 없어요. 철자와 대소문자를 확인하고, 변수라면 먼저 타입과 함께 선언했는지 살펴보세요.`],
    [/libc\+\+ Hardening|out-of-bounds|out of bounds/, '목록(vector) 범위를 벗어난 위치를 읽으려 했어요. 인덱스는 0부터 size()-1까지예요.'],
    [/redeclaration of|conflicting declaration/, '같은 이름의 변수를 두 번 선언했어요.'],
    [/no match for 'operator/, '이 값들에는 그 연산자를 쓸 수 없어요. 값의 종류(타입)를 확인해 보세요.'],
    [/invalid conversion|cannot convert/, '값의 종류(타입)가 맞지 않아요.'],
    [/expected primary-expression|expected unqualified-id|expected '\)'/, 'C++ 문법에 맞지 않는 부분이 있어요. 괄호와 세미콜론을 확인해 보세요.'],
    [/__n < this->size\(\)|out_of_range/, '목록(vector) 범위를 벗어난 위치를 읽으려 했어요. 인덱스는 0부터 size()-1까지예요.'],
    [/divide by zero/i, '0으로 나눌 수 없어요.'],
    [/^unreachable$|memory access out of bounds/, '프로그램이 비정상 종료했어요. 목록(vector) 인덱스가 0부터 size()-1 범위 안인지, map에 없는 키를 쓰지 않았는지 확인해 보세요.'],
  ],
};

const COMMON = [
  [/^CommandLimit|로봇 명령이/, '로봇 명령이 너무 많아 멈췄어요. 반복이 끝나는 조건을 확인해 보세요.'],
  [/미션 데이터에/, (m, msg) => msg],
];

export function friendly(lang, kind, message) {
  const text = `${kind}: ${message}`;
  for (const [re, f] of [...COMMON, ...(FRIENDLY[lang] || [])]) {
    const m = text.match(re) || message.match(re);
    if (m) return typeof f === 'function' ? f(m, message) : f;
  }
  return '코드에 오류가 있어요. 표시된 줄 근처를 살펴보세요.';
}

/** 컴파일 오류(javac, g++) 해석 */
export function parseCompileError(lang, stderr, offset, bodyLines) {
  const lines = stderr.split('\n');
  const re = lang === 'java' ? /Main\.java:(\d+): error: (.*)/ : /main\.cpp:(\d+):(?:\d+:)? (?:fatal )?error: (.*)/;
  for (const l of lines) {
    const m = l.match(re);
    if (m) {
      const full = Number(m[1]);
      let line = full - offset;
      const outside = line < 1 || line > bodyLines;
      if (outside) line = line < 1 ? 1 : bodyLines;
      return { kind: 'compile', line, outside, message: m[2], friendly: friendly(lang, 'compile', m[2]) };
    }
  }
  const first = lines.find((l) => l.trim()) || '컴파일하지 못했어요.';
  return { kind: 'compile', line: 0, message: first, friendly: friendly(lang, 'compile', first) };
}

/**
 * 한 사례의 실행 결과를 해석한다.
 * @returns {{timeline, output, error, limit, timedOut, outputLimited}}
 */
export function interpretCase(lang, raw, token, offset, bodyLines) {
  const timeline = [];
  const marker = new RegExp(`\\x1eRBT:${token}:(\\w+)\\n`, 'g');
  let last = 0;
  let pending = '';
  const pushText = (text) => {
    pending += text;
    const parts = pending.split('\n');
    pending = parts.pop();
    for (const p of parts) timeline.push({ t: 'say', text: p });
  };
  let limit = false;
  let m;
  const stdout = raw.stdout || '';
  while ((m = marker.exec(stdout))) {
    pushText(stdout.slice(last, m.index));
    if (pending) { timeline.push({ t: 'say', text: pending }); pending = ''; }
    if (m[1] === 'limit') limit = true; else timeline.push({ t: m[1] });
    last = marker.lastIndex;
  }
  pushText(stdout.slice(last));
  if (pending) timeline.push({ t: 'say', text: pending });
  const output = timeline.filter((e) => e.t === 'say').map((e) => e.text);

  let error = null;
  const stderr = raw.stderr || '';
  const em = stderr.match(new RegExp(`\\x1eERR:${token}:([^\\t]*)\\t(\\d+)\\t([^\\n]*)`));
  if (em) {
    const kind = em[1];
    let line = Number(em[2]);
    if (line > 0) line -= offset;
    const outside = line < 0 || line > bodyLines;
    error = { kind, line: line > 0 && !outside ? line : 0, message: em[3], friendly: friendly(lang, kind, em[3]) };
    if (kind === 'CommandLimit') limit = true;
  } else if (raw.signal === 'SIGABRT' || raw.signal === 'SIGSEGV' || (raw.exitCode && raw.exitCode !== 0 && !raw.timedOut && !raw.stopped && !raw.outputLimited)) {
    const msg = stderr.trim().split('\n').pop() || `프로그램이 비정상 종료했어요 (${raw.signal || raw.exitCode})`;
    const segv = raw.signal === 'SIGSEGV';
    error = { kind: raw.signal || 'exit', line: 0, message: msg, friendly: segv ? '허용되지 않은 메모리를 사용했어요. 목록 인덱스가 범위 안인지 확인해 보세요.' : friendly(lang, 'runtime', msg) };
  }
  const cpuKilled = (raw.signal === 'SIGKILL' || raw.signal === 'SIGXCPU') && !raw.stopped && !raw.outputLimited;
  if ((raw.timedOut || cpuKilled) && !error) {
    error = { kind: 'timeout', line: 0, message: '', friendly: '실행 시간이 너무 길어 멈췄어요. 끝나지 않는 반복이 있는지 확인해 보세요.' };
  }
  if (raw.outputLimited && !error) {
    error = { kind: 'output', line: 0, message: '', friendly: '출력이 너무 많아 멈췄어요. 반복이 끝나지 않고 같은 말을 계속하는지 확인해 보세요.' };
  }
  if (limit && (!error || error.kind === 'CommandLimit')) {
    error = { kind: 'CommandLimit', line: 0, message: '', friendly: '로봇 명령이 너무 많아(500번 초과) 멈췄어요. 반복이 끝나는 조건을 확인해 보세요.' };
  }
  return { timeline, output, error, timedOut: !!raw.timedOut, outputLimited: !!raw.outputLimited };
}
