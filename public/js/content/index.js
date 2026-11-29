// 커리큘럼: 13개 단원과 미션 목록, 미션을 언어·변형·도움 단계에 맞게 풀어내는 도구
//  1~12단원은 네 언어 공통, 13단원은 언어마다 다른 "그 언어다운 코드" 단원
import { UNITS_1_4 } from './units-1-4.js';
import { UNITS_5_8 } from './units-5-8.js';
import { UNITS_9_12 } from './units-9-12.js';
import { UNIT_13 } from './unit-13.js';
import { CHALLENGES } from './challenges.js';
import { fillTemplate, makeStarter, makeSolution, keyLines } from '../core/levels.js';

export const UNITS = [
  { id: 1, title: '통신 켜기', concept: 'output', learn: ['문자열 출력', '문장 실행 순서'], finale: '구조 신호 두 줄을 지정된 순서로 보낸다.' },
  { id: 2, title: '배터리 계기판', concept: 'variable', learn: ['변수', '수와 문자열', '산술식', '값 갱신'], finale: '출발 전 배터리에서 이동 비용을 빼고 잔량을 출력한다.' },
  { id: 3, title: '갈림길', concept: 'condition', learn: ['참·거짓', '비교 연산자', '조건 분기'], finale: '배터리가 기준값 이하일 때 충전소로 보낸다. 기준값과 같은 경우도 실행해 본다.' },
  { id: 4, title: '긴 복도', concept: 'loop', learn: ['횟수 반복', '반복 변수', '조건 반복'], finale: '길이가 다른 복도에서 같은 코드로 충전소까지 이동한다.' },
  { id: 5, title: '보급품 목록', concept: 'list', learn: ['목록과 인덱스', '길이', '순회'], finale: '바뀐 보급품 목록을 순서대로 읽어 탐사 기록을 완성한다.' },
  { id: 6, title: '명령 재사용', concept: 'function', learn: ['함수 정의와 호출', '매개변수', '반환값'], finale: '남은 전력을 계산하는 함수를 작성하고 서로 다른 두 이동 경로에 재사용한다.' },
  { id: 7, title: '탐사 기록부', concept: 'dict', learn: ['키와 값', '조회', '갱신'], finale: '지역 이름으로 보급량을 찾아 수집 후 남은 수량을 기록한다.' },
  { id: 8, title: '마지막 구조 탐험', concept: 'combine', learn: ['목록·조건·반복·함수 조합', '경계값 점검'], finale: '여러 구역의 에너지 비용을 순회하고 함수로 이동 가능 여부를 판단한다. AI 예시의 경계값 오류를 찾은 뒤 새로운 지도에서 자기 전략을 작성한다.' },
  { id: 9, title: '문자열 탐사', concept: 'string', learn: ['문자열 인덱스와 길이', '문자열 순회', '문자열 바꾸기와 포함 검사'], finale: '잡음이 섞인 신호를 걸러 내고 글자 수와 회문 여부를 판단한다.' },
  { id: 10, title: '격자 지도', concept: 'grid', learn: ['반복 안의 반복', '나머지로 번갈아 하기', '2차원 목록'], finale: '에너지 지도에서 가장 밝은 칸을 찾아 로봇을 그 칸으로 보낸다.' },
  { id: 11, title: '찾기와 정렬', concept: 'search', learn: ['최댓값 찾기', '선형 탐색', '정렬'], finale: '가벼운 상자부터 정렬해 용량 안에서 최대한 많이 싣는다.' },
  { id: 12, title: '나만의 자료형', concept: 'object', learn: ['클래스로 묶기', '메서드', '객체 목록'], finale: '대원 객체마다 메서드로 출동 여부를 판단해 구조대를 편성한다.' },
  {
    id: 13, title: '그 언어답게', concept: 'idiom', learn: ['언어만의 문법과 함정'], finale: '그 언어다운 도구를 조합해 보고서를 만든다.',
    perLang: {
      python: { title: '파이썬답게', learn: ['f-문자열', '리스트 내포', 'enumerate와 zip'], finale: '리스트 내포와 f-문자열로 충전이 필요한 대원 보고서를 한 줄로 만든다.' },
      javascript: { title: '자바스크립트답게', learn: ['템플릿 문자열', '화살표 함수', 'filter와 map'], finale: '구조 분해와 reduce, 템플릿 문자열로 구역 보고서를 만든다.' },
      java: { title: '자바답게', learn: ['StringBuilder', '삼항 연산자', 'switch 문'], finale: 'switch로 명령을 실행하고 StringBuilder로 실행 기록을 남긴다.' },
      cpp: { title: 'C++답게', learn: ['참조(&)', '범위 기반 for와 참조', '람다와 std::sort'], finale: '구조체 목록을 참조로 고치고 람다로 정렬해 순위표를 만든다.' },
    },
  },
];

/** 언어에 맞춘 단원 정보 (13단원은 언어마다 제목·배울 것이 다르다) */
export function unitInfo(id, lang) {
  const u = UNITS.find((x) => x.id === id);
  if (!u) return null;
  return u.perLang && lang && u.perLang[lang] ? { ...u, ...u.perLang[lang] } : u;
}

export const CONCEPT_NAMES = {
  output: '출력과 순서', variable: '변수와 계산', condition: '조건', loop: '반복',
  list: '목록', function: '함수', dict: '키와 값', combine: '개념 조합',
  string: '문자열', grid: '격자와 2차원', search: '찾기와 정렬', object: '자료형', idiom: '언어다운 코드',
};

export const TYPE_NAMES = { write: '직접 작성', fix: 'AI 코드 고치기', final: '종합 탐험', challenge: '도전 미션' };
export const VARIANT_NAMES = { main: '', review: '복습', apply: '응용', scaffold: '발판 연습', observe: '관찰' };

// 단원 순서대로, 도전 미션은 각 단원의 종합 탐험 뒤에 둔다. (9~12단원의 도전 미션은 단원 안에 들어 있다)
const ALL_CHALLENGES = [...CHALLENGES];
export const MISSIONS = [...UNITS_1_4, ...UNITS_5_8, ...UNITS_9_12, ...UNIT_13]
  .flatMap((m) => (m.type === 'final' ? [m, ...ALL_CHALLENGES.filter((c) => c.unit === m.unit)] : [m]));
export const CORE_MISSIONS = MISSIONS.filter((m) => m.type !== 'challenge');
export const MISSION_BY_ID = Object.fromEntries(MISSIONS.map((m) => [m.id, m]));

/** 이 언어로 풀 수 있는 미션인가 (13단원은 언어마다 다르다) */
export function isForLang(m, lang) {
  return !m.langs || !lang || m.langs.includes(lang);
}

/** 한 언어의 미션 목록 (순서대로) */
export function missionsFor(lang) {
  return MISSIONS.filter((m) => isForLang(m, lang));
}

export function missionsOfUnit(unit, lang) {
  return MISSIONS.filter((m) => m.unit === unit && isForLang(m, lang));
}

export function challengeOfUnit(unit, lang) {
  return MISSIONS.find((m) => m.unit === unit && m.type === 'challenge' && isForLang(m, lang)) || null;
}

export function finalOfUnit(unit, lang) {
  return MISSIONS.find((m) => m.unit === unit && m.type === 'final' && isForLang(m, lang));
}

export function nextMissionId(id) {
  const i = MISSIONS.findIndex((m) => m.id === id);
  return i >= 0 && i + 1 < MISSIONS.length ? MISSIONS[i + 1].id : null;
}

const pick = (v, lang) => (v && typeof v === 'object' && !Array.isArray(v) ? v[lang] : v);

/**
 * 미션을 언어·변형·도움 단계에 맞게 풀어 화면과 채점에 쓸 형태로 만든다.
 * @param {string} variant main | review | apply (scaffold/observe는 main 데이터를 쓴다)
 */
export function resolveMission(id, lang, variant = 'main', level = 1) {
  const m = MISSION_BY_ID[id];
  if (!m) return null;
  const dataVariant = m.vars[variant] ? variant : 'main';
  const vars = m.vars[dataVariant];
  const fill = (t) => (t == null ? t : fillTemplate(pick(t, lang), vars, lang));
  const raw = m.code[lang];
  return {
    id: m.id,
    version: m.version,
    unit: m.unit,
    type: m.type,
    title: m.title,
    concept: m.concept,
    newConcept: m.newConcept,
    prereq: m.prereq,
    review: m.review,
    scope: m.scope || 'main',
    variant,
    dataVariant,
    level,
    vars,
    goal: fill(m.goal),
    gameNote: fill(m.gameNote),
    hints: m.hints.map(fill),
    why: fill(m.why),
    learn: m.learn ? { title: m.learn.title || null, text: m.learn.text, code: m.learn.code[lang], note: m.learn.note ? m.learn.note[lang] : null } : null,
    cases: m.cases(vars),
    checks: m.checks(vars),
    starter: makeStarter(raw, { level, type: m.type, vars, lang }),
    solution: makeSolution(raw, { vars, lang }),
    keyLines: keyLines(raw, { vars, lang }),
  };
}
