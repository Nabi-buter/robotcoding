// 이 브라우저(localStorage)에만 저장한다. 로그인·기기 간 동기화는 후속 범위.
import { STORAGE_KEY } from '../config.js';

const EMPTY = () => ({ v: 1, langs: {}, trophies: {}, settings: { teacher: false }, profile: {} });

export function emptyLang() {
  return {
    experience: null,      // 'beginner' | 'block'
    onboarding: null,      // { stage, result }
    baseOffset: 0,
    help: {},              // 개념별 작성 도움 조정값
    streak: {},            // 개념별 힌트 없이 연속 통과한 미션
    completed: {},         // missionId -> { at, hintsUsed, level }
    variantsDone: {},      // 'u4m1:review' -> at
    drafts: {},            // 'u4m1:main' -> { code, level, at }
    attempts: {},          // 'u4m1:main' -> { fails, lastHash, hints }
    queue: [],             // 다음에 줄 복습/응용 과제
    scaffold: null,        // 발판 연습 중이면 원래 과제 정보
    last: null,            // 마지막으로 연 미션 { missionId, variant, mode }
    history: [],           // 최근 결과 기록 (교사 확인용)
  };
}

let state = null;
let available = true;
let listeners = [];

export function storageAvailable() { return available; }

export function load() {
  if (state) return state;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    state = raw ? JSON.parse(raw) : EMPTY();
    if (!state || state.v !== 1) state = EMPTY();
  } catch {
    available = false;
    state = EMPTY();
  }
  state.langs ||= {};
  state.trophies ||= {};
  state.settings ||= { teacher: false };
  state.profile ||= {};
  return state;
}

export function lang(id) {
  const s = load();
  if (!s.langs[id]) s.langs[id] = emptyLang();
  const l = s.langs[id];
  for (const [k, v] of Object.entries(emptyLang())) if (l[k] === undefined) l[k] = v;
  return l;
}

let saveTimer = null;
let dirty = false;
/** 바뀐 내용이 있을 때만 저장한다 (다른 탭의 저장을 오래된 내용으로 덮지 않도록). */
export function save(immediate = false) {
  if (immediate === 'if-dirty') { if (!dirty) return; immediate = true; }
  dirty = true;
  const doSave = () => {
    saveTimer = null;
    dirty = false;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      available = true;
    } catch {
      available = false;
    }
    listeners.forEach((f) => f());
  };
  if (immediate) { clearTimeout(saveTimer); doSave(); return; }
  clearTimeout(saveTimer);
  saveTimer = setTimeout(doSave, 300);
}

export function onSave(f) { listeners.push(f); }

export function resetAll() {
  state = EMPTY();
  save(true);
}

/** 다른 탭에서 저장한 내용 반영 */
export function reloadFromStorage() {
  state = null;
  return load();
}

export function hashCode(code) {
  const s = code.replace(/[ \t]+$/gm, '').replace(/\s+$/, '');
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(36);
}
