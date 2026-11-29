// 트로피: 종합 미션 최초 통과 시 언어·단원 조합당 하나. 통과한 원본 소스, 미션 버전, 지도와 입력, 획득일을 보관한다.
import { load, save } from './storage.js';
import { unitInfo } from '../content/index.js';

export function trophyKey(lang, unit, kind = 'final') { return kind === 'challenge' ? `${lang}:${unit}:challenge` : `${lang}:${unit}`; }

/** 종합 탐험 트로피, 또는 도전 미션 배지(kind 'challenge')를 언어·단원마다 하나씩 준다. */
export function awardTrophy({ lang, rm, code }) {
  const s = load();
  const kind = rm.type === 'challenge' ? 'challenge' : 'final';
  const key = trophyKey(lang, rm.unit, kind);
  if (s.trophies[key]) return null;
  const unit = unitInfo(rm.unit, lang);
  const trophy = {
    key, kind, lang, unit: rm.unit, unitTitle: unit.title, concepts: kind === 'challenge' ? rm.review : unit.learn,
    missionId: rm.id, missionVersion: rm.version, missionTitle: rm.title,
    dataVariant: rm.dataVariant, level: rm.level, scope: rm.scope,
    code,
    cases: JSON.parse(JSON.stringify(rm.cases.map((c) => ({ label: c.label, world: c.world, inputs: c.inputs })))),
    earnedAt: Date.now(),
  };
  s.trophies[key] = trophy;
  save(true);
  return trophy;
}

export function listTrophies() {
  return Object.values(load().trophies).sort((a, b) => a.earnedAt - b.earnedAt);
}
