// 지도 규칙 (네 언어의 런타임과 동일해야 한다)
// 칸: '.' 바닥, '#' 벽, 'C' 충전소, 'F' 탐사 지점
// move: 바라보는 방향의 칸이 지도 안이고 벽이 아니면 한 칸 전진, 아니면 제자리에서 부딪힘(bump)
export const DIRS = ['E', 'S', 'W', 'N'];
export const DELTA = { E: [1, 0], S: [0, 1], W: [-1, 0], N: [0, -1] };
export const DIR_KO = { E: '오른쪽', S: '아래쪽', W: '왼쪽', N: '위쪽' };

export function cellAt(world, x, y) {
  if (y < 0 || y >= world.grid.length || x < 0 || x >= world.grid[0].length) return null;
  return world.grid[y][x];
}

export function isFree(world, x, y) {
  const c = cellAt(world, x, y);
  return c !== null && c !== '#';
}

/** 로봇 명령 기록(timeline)을 같은 지도 규칙으로 재생해 각 단계의 상태를 만든다. */
export function simulate(world, timeline) {
  let { x, y, dir } = world.robot;
  const frames = [{ x, y, dir, event: null }];
  const trail = [{ x, y }];
  let bumps = 0;
  for (const ev of timeline) {
    if (ev.t === 'move' || ev.t === 'bump') {
      const [dx, dy] = DELTA[dir];
      if (isFree(world, x + dx, y + dy)) { x += dx; y += dy; trail.push({ x, y }); } else { bumps++; }
      frames.push({ x, y, dir, event: ev });
    } else if (ev.t === 'left') {
      dir = DIRS[(DIRS.indexOf(dir) + 3) % 4];
      frames.push({ x, y, dir, event: ev });
    } else if (ev.t === 'right') {
      dir = DIRS[(DIRS.indexOf(dir) + 1) % 4];
      frames.push({ x, y, dir, event: ev });
    } else {
      frames.push({ x, y, dir, event: ev });
    }
  }
  return { frames, final: { x, y, dir }, trail, bumps };
}

export function isLinear(world) {
  return world.grid.length === 1 || world.grid[0].length === 1;
}

/** 학생에게 보여 줄 위치 이름 */
export function placeName(world, pos) {
  if (!pos) return '';
  const c = cellAt(world, pos.x, pos.y);
  const named = c === 'C' ? ' 충전소' : c === 'F' ? ' 탐사 지점' : '';
  if (world.grid.length === 1) return `${pos.x}번 칸${named}`;
  if (world.grid[0].length === 1) return `${pos.y}번 칸${named}`;
  return `(가로 ${pos.x}, 세로 ${pos.y})${named}`;
}

// ---- 콘텐츠 작성용 지도 도우미 ----
/** 길이 len 복도. 마지막 칸에 충전소, 로봇은 0번 칸에서 오른쪽을 본다. */
export function corridor(len, { charger = len - 1, dir = 'E' } = {}) {
  let row = '';
  for (let i = 0; i < len; i++) row += i === charger ? 'C' : '.';
  return { grid: [row], robot: { x: 0, y: 0, dir }, goal: { x: charger, y: 0 } };
}

/** 세로 복도. 로봇은 맨 위에서 아래를 본다. */
export function shaft(len) {
  const grid = [];
  for (let i = 0; i < len; i++) grid.push(i === len - 1 ? 'C' : '.');
  return { grid, robot: { x: 0, y: 0, dir: 'S' }, goal: { x: 0, y: len - 1 } };
}

/** 말하기만 하는 미션용 작은 발판 */
export function pad() {
  return { grid: ['...'], robot: { x: 1, y: 0, dir: 'E' }, goal: null };
}

/** 한 변이 n칸인 정사각형 순찰로 (가운데는 벽). 로봇은 왼쪽 위에서 오른쪽을 본다. */
export function ring(n) {
  const grid = [];
  for (let y = 0; y <= n; y++) grid.push(y === 0 || y === n ? '.'.repeat(n + 1) : `.${'#'.repeat(n - 1)}.`);
  return { grid, robot: { x: 0, y: 0, dir: 'E' }, goal: { x: 0, y: 0 } };
}

/** 벽 없는 rows×cols 격자. goal을 주지 않으면 목표 표시가 없다. */
export function openGrid(rows, cols, goal = null) {
  return { grid: Array.from({ length: rows }, () => '.'.repeat(cols)), robot: { x: 0, y: 0, dir: 'E' }, goal };
}

/** 문자열로 그린 미로. 'C'가 목표(충전소), 로봇은 왼쪽 위에서 오른쪽을 본다. */
export function maze(lines) {
  let goal = null;
  lines.forEach((row, y) => { const x = row.indexOf('C'); if (x >= 0) goal = { x, y }; });
  return { grid: [...lines], robot: { x: 0, y: 0, dir: 'E' }, goal };
}

/** 갈림길 지도: 오른쪽 끝은 탐사 지점, 아래 끝은 충전소 */
export function fork(goalKind) {
  const world = { grid: ['...F', '.###', 'C###'], robot: { x: 0, y: 0, dir: 'E' } };
  world.goal = goalKind === 'charger' ? { x: 0, y: 2 } : { x: 3, y: 0 };
  return world;
}
