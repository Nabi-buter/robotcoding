// 작성 도움 단계에 따라 시작 코드를 만든다.
//   0 관찰: 완성된 예제를 실행해 한 동작을 관찰한다.
//   1 부분 바꾸기: 예제의 한 부분만 바꾼다.
//   2 한 줄 쓰기: 핵심 줄을 직접 쓴다.
//   3 여러 줄 조합: 단계 설명 주석만 보고 여러 줄을 조합한다.
//   4 처음부터 설계: 게임이 주는 데이터 줄(=)만 남기고 설계부터 직접 한다.
//
// 콘텐츠 표기법 (미션 code 문자열 안)
//   [[정답~~다른값]]  1단계에서는 '다른값'을 보여 준다. 고치기 미션은 모든 단계에서 '다른값'(AI의 실수).
//   줄 맨 앞 '!'      핵심 줄: 2단계에서는 TODO 주석으로 바뀌고, 3단계에서는 사라진다.
//   줄 맨 앞 '='      바탕 줄: 모든 단계에 남는다. (4단계에서도 남는 유일한 줄)
//   줄 맨 앞 '?'      3단계에서만 보이는 단계 설명 주석.
//   줄 맨 앞 '|'      앞 기호를 무시하고 그대로 쓴다.
//   {{이름}}          변형(main/review/apply)의 값으로 바꾼다. 목록은 언어별 표기로 바뀐다.
import { LANGS, literal } from './languages.js';

export const LEVEL_NAMES = ['관찰하기', '한 부분 바꾸기', '한 줄 쓰기', '여러 줄 조합하기', '처음부터 설계하기'];
export const LEVEL_SHORT = ['관찰', '부분 바꾸기', '한 줄 쓰기', '여러 줄 조합', '처음부터 설계'];

export function fillTemplate(text, vars, lang) {
  return String(text).replace(/\{\{([a-zA-Z_]\w*)\}\}/g, (m, name) => {
    if (!(name in vars)) return m;
    const v = vars[name];
    return Array.isArray(v) ? literal(lang, v) : String(v);
  });
}

function resolveInline(text, useAlt) {
  return text.replace(/\[\[([\s\S]*?)~~([\s\S]*?)\]\]/g, (m, good, alt) => (useAlt ? alt : good));
}

/**
 * @param {string} raw   미션 code 문자열(표기법 포함)
 * @param {object} o     { level, type, vars, lang, todo }
 */
export function makeStarter(raw, { level, type, vars, lang }) {
  const c = LANGS[lang].comment;
  const fix = type === 'fix';
  let text = fillTemplate(raw, vars, lang);
  if (fix && level === 0) {
    // 관찰 단계: AI가 실수한 줄을 짚어 준다.
    text = text.split('\n').map((l) => {
      if (!l.includes('[[')) return l;
      const indent = l.replace(/^[!=|]/, '').match(/^\s*/)[0];
      return `${indent}${c} 관찰: AI가 이 아래 줄에서 실수했어요. 실행해서 무엇이 다른지 살펴보세요.\n${l}`;
    }).join('\n');
  }
  // 고치기 미션은 늘 AI의 코드(다른값)를, 작성 미션은 1단계에서만 다른값을 보여 준다.
  text = resolveInline(text, fix || level === 1);
  const out = [];
  let pendingTodo = null;
  const flushTodo = () => {
    if (!pendingTodo) return;
    const n = pendingTodo.count;
    out.push(`${pendingTodo.indent}${c} TODO: 여기에 코드를 ${n === 1 ? '한 줄' : `${n}줄`} 쓰세요`);
    pendingTodo = null;
  };
  const effective = fix ? Math.min(level, 1) : level;
  for (const line of text.split('\n')) {
    const tag = line[0];
    const rest = line.slice(1);
    if (tag === '?') {
      flushTodo();
      if (effective === 3) { // 4단계에서는 단계 설명도 주지 않는다
        const m = rest.match(/^(\s*)(.*)$/);
        out.push(`${m[1]}${c} ${m[2]}`);
      }
      continue;
    }
    if (tag === '=') { flushTodo(); out.push(rest); continue; }
    if (tag === '|') { flushTodo(); out.push(rest); continue; }
    if (tag === '!') {
      if (effective === 2) {
        const indent = rest.match(/^\s*/)[0];
        if (pendingTodo) pendingTodo.count++; else pendingTodo = { indent, count: 1 };
        continue;
      }
      if (effective >= 3) continue;
      out.push(rest);
      continue;
    }
    flushTodo();
    if (effective >= 3) {
      if (line.trim() === '') out.push('');
      continue;
    }
    out.push(line);
  }
  flushTodo();
  // 연속 빈 줄과 앞뒤 빈 줄 정리
  const cleaned = [];
  for (const l of out) {
    if (l.trim() === '' && (cleaned.length === 0 || cleaned[cleaned.length - 1].trim() === '')) continue;
    cleaned.push(l);
  }
  while (cleaned.length && cleaned[cleaned.length - 1].trim() === '') cleaned.pop();
  if (effective === 4) cleaned.unshift(`${c} 처음부터 설계하기: 목표를 읽고 필요한 코드를 직접 설계해 작성하세요.`);
  else if (effective === 3 && !cleaned.some((l) => l.trim() && !l.trim().startsWith(c))) cleaned.unshift(`${c} 목표를 보고 코드를 직접 작성하세요.`);
  return cleaned.join('\n') + '\n';
}

/** 정답(참고) 코드: 모든 표기를 정답 쪽으로 풀어 쓴다. */
export function makeSolution(raw, { vars, lang }) {
  const text = resolveInline(fillTemplate(raw, vars, lang), false);
  return text.split('\n').filter((l) => l[0] !== '?').map((l) => ('!=|'.includes(l[0]) && l.length ? l.slice(1) : l)).join('\n').replace(/\n+$/, '') + '\n';
}

/** 성공 설명에 쓸 핵심 줄 후보(정답 기준) */
export function keyLines(raw, { vars, lang }) {
  const filled = fillTemplate(raw, vars, lang);
  const lines = filled.split('\n');
  const keys = [];
  for (const l of lines) {
    if (l[0] === '!' || l.includes('[[')) keys.push(resolveInline(l, false).replace(/^[!=|]/, '').trim());
  }
  return keys.filter(Boolean).flatMap((k) => k.split('\n').map((s) => s.trim())).filter((s) => s && s !== '}' && s !== '{');
}

const tokenize = (s) => (s.match(/[A-Za-z_가-힣][\w가-힣]*|\d+|[<>=!]=|[-+*/%<>()[\]."]/g) || []);

/** 학생 코드에서 핵심 줄과 가장 닮은 줄을 찾는다. */
export function findContributingLine(studentCode, candidates) {
  const lines = studentCode.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#') && !l.startsWith('//'));
  const norm = (s) => s.replace(/\s+/g, '');
  for (const cand of candidates) {
    const hit = lines.find((l) => norm(l) === norm(cand));
    if (hit) return hit;
  }
  let best = null;
  let bestScore = 0;
  for (const cand of candidates) {
    const ct = tokenize(cand);
    if (!ct.length) continue;
    for (const l of lines) {
      const lt = new Set(tokenize(l));
      const score = ct.filter((t) => lt.has(t)).length / ct.length;
      if (score > bestScore) { bestScore = score; best = l; }
    }
  }
  return bestScore >= 0.5 ? best : candidates[0] || null;
}
