// 서버 실행기 설정: 시범 수업 뒤 조정할 값을 이곳에 모은다.
// 환경 변수로 덮어쓸 수 있다.
const num = (name, fallback) => {
  const v = Number(process.env[name]);
  return Number.isFinite(v) && v > 0 ? v : fallback;
};

export const SERVER = {
  port: num('PORT', 8080),
  host: process.env.HOST || '0.0.0.0',
  maxBodyBytes: 200_000,
};

export const LIMITS = {
  maxSourceChars: 20_000,
  maxCases: 6,
  maxConcurrentJobs: num('RUNNER_CONCURRENCY', 4),
  maxQueuedJobs: num('RUNNER_QUEUE', 40),
  // 사례 하나당 출력 상한 (stdout + stderr)
  maxOutputBytes: num('RUNNER_MAX_OUTPUT', 64_000),
  maxRobotCommands: 500,
  // 실행 시간 상한 (밀리초, 벽시계 기준) / CPU 초
  runWallMs: num('RUNNER_RUN_MS', 4_000),
  runCpuSec: 3,
  compileWallMs: num('RUNNER_COMPILE_MS', 20_000),
  compileCpuSec: 15,
  // 가상 메모리 상한 (KB)
  runMemKb: { python: 262_144, cpp: 262_144, java: 1_572_864 },
  compileMemKb: { cpp: 1_048_576, java: 2_097_152 },
  fileSizeKb: 4_096,
  maxProcs: 64,
  // 실행 전용 사용자 번호 범위 (서버가 root로 실행될 때만 사용)
  sandboxUidBase: 61_000,
  sandboxUidCount: 500,
};
