// 트로피: 종합 미션 최초 통과 시 언어·단원 조합당 하나. 통과한 원본 소스, 미션 버전, 지도와 입력, 획득일을 보관한다.
import { load, save } from './storage.js';
import { UNITS } from '../content/index.js';

export function trophyKey(lang, unit) { return `${lang}:${unit}`; }

export function awardTrophy({ lang, rm, code }) {
  const s = load();
  const key = trophyKey(lang, rm.unit);
  if (s.trophies[key]) return null;
  const unit = UNITS[rm.unit - 1];
  const trophy = {
    key, lang, unit: rm.unit, unitTitle: unit.title, concepts: unit.learn,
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
