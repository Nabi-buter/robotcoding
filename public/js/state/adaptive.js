// 결과에 따라 조절되는 작성 도움: 난이도는 학생의 등급이 아니라 "현재 언어·개념에서 제공할 작성 도움의 양"이다.
import { ADAPT } from '../config.js';
import { MISSION_BY_ID, finalOfUnit, missionsFor, isForLang } from '../content/index.js';
import { lang as langState, save, hashCode } from './storage.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function conceptOffset(lang, concept) {
  const L = langState(lang);
  return concept in L.help ? L.help[concept] : L.baseOffset;
}

/** 지금 이 미션을 새로 시작한다면 줄 작성 도움 단계 */
export function levelFor(lang, missionId) {
  const m = MISSION_BY_ID[missionId];
  const L = langState(lang);
  if (m.type === 'challenge') return ADAPT.CHALLENGE_LEVEL;
  let level = clamp(m.baseLevel + conceptOffset(lang, m.concept), ADAPT.MIN_LEVEL, ADAPT.MAX_LEVEL);
  const cap = ADAPT.NEW_CONCEPT_MAX_LEVEL[L.experience] ?? ADAPT.NEW_CONCEPT_MAX_LEVEL.beginner;
  if (m.newConcept && !L.completed[missionId]) level = Math.min(level, cap);
  if (m.type === 'final') level = Math.max(level, 1);
  return level;
}

export function draftKey(missionId, variant) { return `${missionId}:${variant}`; }

export function isUnitUnlocked(lang, unit, teacher) {
  if (teacher || unit === 1) return true;
  const prevFinal = finalOfUnit(unit - 1, lang);
  return Boolean(langState(lang).completed[prevFinal.id]);
}

export function isMissionOpen(lang, missionId, teacher) {
  if (teacher) return true;
  const L = langState(lang);
  if (L.completed[missionId]) return true;
  const m = MISSION_BY_ID[missionId];
  // 도전 미션: 그 단원의 종합 탐험을 마치면 열린다 (선택 과제라 진도를 막지 않는다)
  if (!m || !isForLang(m, lang)) return false;
  if (m.type === 'challenge') return Boolean(L.completed[finalOfUnit(m.unit, lang).id]);
  return nextMissionInOrder(lang) === missionId;
}

export function nextMissionInOrder(lang) {
  const L = langState(lang);
  const m = missionsFor(lang).find((x) => x.type !== 'challenge' && !L.completed[x.id]);
  return m ? m.id : null;
}

/** 다음에 할 과제: 대기 중인 복습/응용 → 순서상 다음 미션 */
export function nextTask(lang) {
  const L = langState(lang);
  if (L.scaffold) return { missionId: L.scaffold.missionId, variant: 'scaffold', reason: 'scaffold' };
  while (L.queue.length) {
    const q = L.queue[0];
    if (L.variantsDone[draftKey(q.missionId, q.variant)]) { L.queue.shift(); continue; }
    return q;
  }
  const id = nextMissionInOrder(lang);
  return id ? { missionId: id, variant: 'main', reason: 'next' } : null;
}

function pushHistory(L, entry) {
  L.history.push({ ...entry, at: Date.now() });
  if (L.history.length > 200) L.history.splice(0, L.history.length - 200);
}

/**
 * 실행 결과를 평가에 반영한다.
 * outcome: 'pass' | 'fail' | 'system' | 'stopped'
 * mode: 'main' | 'review' | 'apply' | 'scaffold'
 * @returns {{ evaluated, events: string[], suggestScaffold, returnToOriginal, levelUp, queued, trophyEligible }}
 */
export function recordResult({ lang, missionId, mode, code, outcome, hintsUsed, level, errorKind = null }) {
  const L = langState(lang);
  const m = MISSION_BY_ID[missionId];
  const key = draftKey(missionId, mode);
  const att = (L.attempts[key] ||= { fails: 0, lastHash: null, hints: 0 });
  const res = { evaluated: false, events: [], suggestScaffold: false, returnToOriginal: false, levelUp: false, queued: null, firstCompletion: false };

  // 서버 장애·실행기 준비 실패·학생이 멈춘 실행은 평가에서 제외
  if (outcome === 'system' || outcome === 'stopped') return res;

  const hash = hashCode(code);
  if (outcome === 'fail') {
    // 같은 코드를 다시 실행한 것은 평가에서 제외
    if (att.lastHash === hash) return res;
    att.lastHash = hash;
    att.fails++;
    res.evaluated = true;
    pushHistory(L, { missionId, mode, outcome, level, hintsUsed, errorKind });
    if (att.fails >= ADAPT.STRUGGLE_FAILS && m.type !== 'challenge') { // 도전 미션은 발판 대신 힌트로 돕는다
      res.suggestScaffold = true;
      att.fails = 0;
    }
    save();
    return res;
  }

  // 통과
  att.lastHash = hash;
  att.fails = 0;
  const alreadyDone = mode === 'main' ? Boolean(L.completed[missionId]) : mode !== 'scaffold' && Boolean(L.variantsDone[key]);
  if (mode === 'main' && !L.completed[missionId]) {
    L.completed[missionId] = { at: Date.now(), hintsUsed, level };
    res.firstCompletion = true;
  }
  if (mode === 'review' || mode === 'apply') L.variantsDone[key] = Date.now();
  if (mode === 'scaffold') {
    // 발판 연습을 마치면 원래 과제로 돌아간다
    res.returnToOriginal = true;
    pushHistory(L, { missionId, mode, outcome, level, hintsUsed });
    save();
    return res;
  }
  if (alreadyDone) { save(); return res; } // 이미 끝낸 과제를 다시 푼 것은 평가하지 않는다
  if (m.type === 'challenge') { // 선택 도전 과제는 작성 도움 단계를 바꾸지 않는다
    pushHistory(L, { missionId, mode, outcome, level, hintsUsed });
    save();
    return res;
  }

  res.evaluated = true;
  pushHistory(L, { missionId, mode, outcome, level, hintsUsed });
  const concept = m.concept;
  const streak = (L.streak[concept] ||= []);
  if (hintsUsed > 0) {
    // 힌트를 보고 통과: 진도는 인정, 같은 단계에서 입력·지도가 다른 짧은 복습
    L.streak[concept] = [];
    if (mode === 'main' && m.vars.review && !L.variantsDone[draftKey(missionId, 'review')]) {
      res.queued = { missionId, variant: 'review', reason: 'review' };
      L.queue.unshift(res.queued);
    }
  } else {
    const tag = missionId; // 서로 다른 과제만 센다
    if (!streak.includes(tag)) streak.push(tag);
    if (streak.length >= ADAPT.PROMOTE_STREAK) {
      L.streak[concept] = [];
      const current = conceptOffset(lang, concept);
      const nextLevel = clamp(m.baseLevel + current + 1, ADAPT.MIN_LEVEL, ADAPT.MAX_LEVEL);
      if (level < ADAPT.MAX_LEVEL && current < ADAPT.MAX_OFFSET) {
        L.help[concept] = current + 1;
        res.levelUp = true;
        res.events.push(`levelUp:${nextLevel}`);
      } else if (m.vars.apply && !L.variantsDone[draftKey(missionId, 'apply')]) {
        // 가장 높은 단계: 새 입력의 응용 과제
        res.queued = { missionId, variant: 'apply', reason: 'apply' };
        L.queue.unshift(res.queued);
      }
    }
  }
  save();
  return res;
}

/** 쉬운 발판 수락: 작성한 코드는 남겨 두고, 한 단계 쉬운 예제로 연습한 뒤 원래 과제로 돌아간다. */
export function acceptScaffold(lang, missionId, mode, level) {
  const L = langState(lang);
  const m = MISSION_BY_ID[missionId];
  const current = conceptOffset(lang, m.concept);
  L.help[m.concept] = Math.max(ADAPT.MIN_OFFSET, current - 1);
  L.streak[m.concept] = [];
  const scaffoldLevel = Math.max(ADAPT.MIN_LEVEL, level - 1);
  L.scaffold = { missionId, returnMode: mode, level: scaffoldLevel, originalLevel: level, at: Date.now() };
  delete L.drafts[draftKey(missionId, 'scaffold')];
  delete L.attempts[draftKey(missionId, 'scaffold')];
  save();
  return L.scaffold;
}

export function finishScaffold(lang) {
  const L = langState(lang);
  const s = L.scaffold;
  L.scaffold = null;
  delete L.drafts[draftKey(s.missionId, 'scaffold')];
  save();
  return s;
}

export function noteHint(lang, missionId, mode) {
  const L = langState(lang);
  const att = (L.attempts[draftKey(missionId, mode)] ||= { fails: 0, lastHash: null, hints: 0 });
  att.hints++;
  save();
  return att.hints;
}

export function hintsShown(lang, missionId, mode) {
  const L = langState(lang);
  const att = L.attempts[draftKey(missionId, mode)];
  return att ? att.hints : 0;
}

/** 첫 방문 결과를 이후 난이도에 반영 */
export function applyOnboardingResult(lang, { clean }) {
  const L = langState(lang);
  if (!L.onboarding || L.onboarding.result) return;
  L.onboarding.result = clean ? 'clean' : 'struggled';
  if (L.experience === 'block' || L.experience === 'text') {
    L.baseOffset = clean ? ADAPT.START_OFFSET[L.experience] : ADAPT.STRUGGLE_START_OFFSET[L.experience];
    L.help.output = L.baseOffset;
  }
  save();
}
