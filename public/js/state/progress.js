// 내 컴퓨터: 과제를 마칠 때마다 경험치(XP)가 쌓이고, 정해진 순서대로 부품이 한 단계씩 업그레이드된다.
// XP는 저장된 학습 기록(완료한 미션, 복습·응용 과제)에서 매번 다시 계산한다 → 중복 지급이 없고 예전 기록도 인정된다.
import { MISSION_BY_ID, UNITS, finalOfUnit, missionsFor } from '../content/index.js';
import { LANG_ORDER } from '../core/languages.js';
import { load, save } from './storage.js';

export const XP_RULES = { write: 10, fix: 12, final: 30, challenge: 40, variant: 6, noHintBonus: 5 };

export const PARTS = {
  ram: { name: '메모리', stages: ['4KB', '64KB', '1MB', '16MB', '512MB', '8GB', '32GB'] },
  radio: { name: '로봇 통신 모듈', stages: ['1단 안테나', '2단 안테나', '3단 안테나', '위성 안테나', '위성 안테나 플러스'] },
  screen: { name: '모니터', stages: ['흑백 CRT 9인치', '녹색 CRT 12인치', '컬러 CRT 14인치', 'LCD 17인치', '와이드 LCD 24인치', '듀얼 모니터'] },
  cpu: { name: '처리 장치', stages: ['8비트 1MHz', '16비트 8MHz', '32비트 66MHz', '32비트 450MHz', '64비트 3GHz', '8코어 4.5GHz'] },
  storage: { name: '저장 장치', stages: ['카세트테이프', '플로피디스크 1.44MB', '하드디스크 40MB', '하드디스크 1TB', 'SSD 2TB'] },
  keyboard: { name: '키보드', stages: ['멤브레인 키보드', '기계식 키보드', '기계식 키보드 (색 조명)'] },
};
export const PART_ORDER = ['cpu', 'ram', 'screen', 'storage', 'keyboard', 'radio'];

// 업그레이드 순서와 필요한 누적 XP (처음에는 자주, 갈수록 드물게)
const ORDER = ['ram', 'radio', 'screen', 'cpu', 'storage', 'ram', 'keyboard', 'radio', 'cpu', 'screen', 'ram', 'storage', 'radio', 'cpu', 'screen', 'ram', 'storage', 'keyboard', 'radio', 'cpu', 'screen', 'ram', 'storage', 'cpu', 'screen', 'ram'];
const COSTS = [10, 25, 45, 70, 100, 135, 175, 220, 270, 325, 385, 450, 520, 595, 675, 760, 850, 945, 1045, 1150, 1260, 1375, 1495, 1620, 1750, 1885];
export const UPGRADES = ORDER.map((part, i) => ({ part, xp: COSTS[i] }));

function missionXp(m, rec) {
  return (XP_RULES[m.type] || XP_RULES.write) + (rec && rec.hintsUsed === 0 ? XP_RULES.noHintBonus : 0);
}

export function totalXp(state = load()) {
  let xp = 0;
  for (const L of Object.values(state.langs || {})) {
    for (const [id, rec] of Object.entries(L.completed || {})) {
      const m = MISSION_BY_ID[id];
      if (m) xp += missionXp(m, rec);
    }
    xp += Object.keys(L.variantsDone || {}).length * XP_RULES.variant;
  }
  return xp;
}

/** XP로 각 부품의 단계와 다음 업그레이드를 계산한다. */
export function rigFor(xp) {
  const levels = Object.fromEntries(Object.keys(PARTS).map((k) => [k, 0]));
  let done = 0;
  for (const u of UPGRADES) {
    if (xp < u.xp) break;
    levels[u.part] = Math.min(levels[u.part] + 1, PARTS[u.part].stages.length - 1);
    done++;
  }
  const next = UPGRADES[done] || null;
  const prevXp = done ? UPGRADES[done - 1].xp : 0;
  return { xp, levels, done, total: UPGRADES.length, next, prevXp };
}

/** before → after 사이에 일어난 업그레이드 목록 */
export function upgradesBetween(xpBefore, xpAfter) {
  const a = rigFor(xpBefore);
  const b = rigFor(xpAfter);
  const list = [];
  for (const part of Object.keys(PARTS)) {
    if (b.levels[part] > a.levels[part]) list.push({ part, name: PARTS[part].name, from: PARTS[part].stages[a.levels[part]], to: PARTS[part].stages[b.levels[part]] });
  }
  return list;
}

// ---- 성취 ----
// 언어마다 미션 목록이 조금 다르므로(13단원) 언어별로 계산한다.
const byLang = Object.fromEntries(LANG_ORDER.map((l) => {
  const mine = missionsFor(l);
  return [l, {
    core: mine.filter((m) => m.type !== 'challenge'),
    fixes: mine.filter((m) => m.type === 'fix'),
    challenges: mine.filter((m) => m.type === 'challenge'),
    finals: mine.filter((m) => m.type === 'final'),
  }];
}));
const langsOf = (s) => LANG_ORDER.map((l) => [l, s.langs[l]]).filter(([, L]) => L && L.completed);
const anyLang = (s, f) => langsOf(s).some(([l, L]) => f(L, byLang[l], l));
const unitFinal = (n) => (s) => anyLang(s, (L, _, l) => L.completed[finalOfUnit(n, l).id]);

export const ACHIEVEMENTS = [
  { id: 'first-signal', name: '첫 신호', desc: '어느 언어로든 첫 통신 미션 완료', test: (s) => anyLang(s, (L) => L.completed.u1m1) },
  { id: 'bug-hunter', name: '버그 헌터', desc: 'AI 코드 고치기 미션 하나 완료', test: (s) => anyLang(s, (L, g) => g.fixes.some((m) => L.completed[m.id])) },
  { id: 'loop-master', name: '반복 장인', desc: '4단원 종합 탐험 완료', test: unitFinal(4) },
  { id: 'no-hint-unit', name: '노 힌트 런', desc: '한 단원의 미션을 모두 힌트 없이 완료', test: (s) => anyLang(s, (L, g) => UNITS.some((u) => { const ms = g.core.filter((m) => m.unit === u.id); return ms.length > 0 && ms.every((m) => L.completed[m.id] && L.completed[m.id].hintsUsed === 0); })) },
  { id: 'escape', name: '탈출 성공', desc: '끝나지 않는 반복에 걸린 뒤 고쳐서 통과', test: (s) => anyLang(s, (L) => recovered(L.history || [], (e) => e.errorKind === 'timeout' || e.errorKind === 'CommandLimit' || e.errorKind === 'output')) },
  { id: 'persistent', name: '끈기', desc: '세 번 넘게 실패한 과제를 결국 통과', test: (s) => anyLang(s, (L) => persisted(L.history || [], 3)) },
  { id: 'architect', name: '설계자', desc: '"처음부터 설계하기" 단계로 미션 완료', test: (s) => anyLang(s, (L) => Object.values(L.completed).some((r) => r.level === 4)) },
  { id: 'challenger', name: '도전자', desc: '도전 미션 하나 완료', test: (s) => anyLang(s, (L, g) => g.challenges.some((m) => L.completed[m.id])) },
  { id: 'polyglot', name: '이중 언어', desc: '두 언어로 첫 통신 미션 완료', test: (s) => langsOf(s).filter(([, L]) => L.completed.u1m1).length >= 2 },
  { id: 'string-hacker', name: '신호 해커', desc: '9단원 문자열 탐사 종합 탐험 완료', test: unitFinal(9) },
  { id: 'cartographer', name: '지도 제작자', desc: '10단원 격자 지도 종합 탐험 완료', test: unitFinal(10) },
  { id: 'sorter', name: '정리의 달인', desc: '11단원 찾기와 정렬 종합 탐험 완료', test: unitFinal(11) },
  { id: 'designer', name: '자료형 설계자', desc: '12단원 나만의 자료형 종합 탐험 완료', test: unitFinal(12) },
  { id: 'native', name: '현지인', desc: '13단원 "그 언어답게" 종합 탐험 완료', test: unitFinal(13) },
  { id: 'debugger', name: '디버거', desc: '한 언어에서 AI 코드 고치기를 모두 완료', test: (s) => anyLang(s, (L, g) => g.fixes.every((m) => L.completed[m.id])) },
  { id: 'finisher', name: '완주', desc: '한 언어로 모든 단원의 종합 탐험 완료', test: (s) => anyLang(s, (L, g) => g.finals.every((m) => L.completed[m.id])) },
  { id: 'challenge-master', name: '도전 마스터', desc: '한 언어로 도전 미션 모두 완료', test: (s) => anyLang(s, (L, g) => g.challenges.every((m) => L.completed[m.id])) },
  { id: 'four-langs', name: '4개 국어', desc: '네 언어 모두로 첫 통신 미션 완료', test: (s) => langsOf(s).filter(([, L]) => L.completed.u1m1).length === 4 },
];

function recovered(history, isStuck) {
  const stuck = new Set();
  for (const e of history) {
    const k = `${e.missionId}:${e.mode}`;
    if (e.outcome === 'fail' && isStuck(e)) stuck.add(k);
    if (e.outcome === 'pass' && stuck.has(k)) return true;
  }
  return false;
}

function persisted(history, n) {
  const fails = {};
  for (const e of history) {
    const k = `${e.missionId}:${e.mode}`;
    if (e.outcome === 'fail') fails[k] = (fails[k] || 0) + 1;
    if (e.outcome === 'pass') { if ((fails[k] || 0) >= n) return true; fails[k] = 0; }
  }
  return false;
}

/** 새로 달성한 성취를 기록하고 목록을 돌려준다. */
export function checkAchievements() {
  const s = load();
  s.achievements ||= {};
  const fresh = [];
  for (const a of ACHIEVEMENTS) {
    if (s.achievements[a.id]) continue;
    let ok = false;
    try { ok = a.test(s); } catch { ok = false; }
    if (ok) { s.achievements[a.id] = Date.now(); fresh.push(a); }
  }
  if (fresh.length) save();
  return fresh;
}
