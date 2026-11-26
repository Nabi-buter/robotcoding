// 시범 수업 후 조정할 기본값을 한곳에 모은다.
export const ADAPT = {
  // 같은 개념의 서로 다른 과제를 힌트 없이 몇 개 연속 통과하면 작성 범위를 한 단계 넓힐지
  PROMOTE_STREAK: 2,
  // 같은 과제에서 코드를 수정한 뒤 몇 번 연속 목표에 미도달하면 쉬운 발판을 제안할지
  STRUGGLE_FAILS: 2,
  // 작성 도움 단계 범위 (0 관찰, 1 부분 바꾸기, 2 한 줄 쓰기, 3 여러 줄 조합)
  MIN_LEVEL: 0,
  MAX_LEVEL: 3,
  // 개념별 조정값 범위 (미션 기본 단계 + 조정값 = 실제 단계)
  MIN_OFFSET: -3,
  MAX_OFFSET: 2,
  // 첫 방문 경험 선택에 따른 시작 조정값
  START_OFFSET: { beginner: 0, block: 1 },
  // 새 개념의 진입 과제는 이 단계보다 어렵게 시작하지 않는다 (설명은 항상 먼저 보여 준다)
  NEW_CONCEPT_MAX_LEVEL: 2,
};

export const PLAYBACK = {
  stepMs: 420, // 로봇 한 동작 재생 간격
  sayMs: 650,
};

export const STORAGE_KEY = 'robot-explorers:v1';
