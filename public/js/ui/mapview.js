// 로봇 지도: 시작 위치, 목표(점선 로봇 + 깃발), 실제 로봇, 지나간 칸, 말풍선
import { h, s, clear } from './dom.js';
import { isLinear } from '../core/world.js';
import { PLAYBACK } from '../config.js';

const CELL = 60;
const PAD = 26;
const ROT = { E: 0, S: 90, W: 180, N: 270 };

function robotShape(cx, cy, dir, { ghost = false } = {}) {
  // 실제 로봇: 채워진 몸체 + 눈 + 방향 화살표 / 목표: 점선 테두리만 (모양으로 구별)
  const g = s('g', { transform: `translate(${cx} ${cy}) rotate(${ROT[dir] || 0})` });
  if (ghost) {
    g.append(s('rect', { x: -19, y: -19, width: 38, height: 38, rx: 9, class: 'goal-mark' }));
    return g;
  }
  g.append(
    s('rect', { x: -18, y: -17, width: 34, height: 34, rx: 9, class: 'robot-body' }),
    s('polygon', { points: '16,-9 27,0 16,9', class: 'robot-body' }),
    s('circle', { cx: 4, cy: -7, r: 4.5, fill: '#fff' }),
    s('circle', { cx: 4, cy: 7, r: 4.5, fill: '#fff' }),
    s('circle', { cx: 5.5, cy: -7, r: 2, fill: '#1c2333' }),
    s('circle', { cx: 5.5, cy: 7, r: 2, fill: '#1c2333' }),
  );
  return g;
}

export function createMap() {
  const wrap = h('div', { class: 'map-wrap', role: 'img' });
  const legend = h('div', { class: 'map-legend' },
    h('span', {}, svgIcon('robot'), '로봇(채워진 모양)'),
    h('span', {}, svgIcon('goal'), '목표(점선과 깃발)'),
    h('span', {}, svgIcon('trail'), '지나간 칸'),
    h('span', {}, '⚡ 충전소'),
  );
  let world = null;
  let svg = null;
  let layers = null;
  let bubble = null;
  let playToken = 0;

  function center(x, y) { return [PAD + x * CELL + CELL / 2, PAD + y * CELL + CELL / 2]; }

  function draw(w) {
    world = w;
    playToken++;
    clear(wrap);
    const cols = w.grid[0].length;
    const rows = w.grid.length;
    const vw = cols * CELL + PAD * 2;
    const vh = rows * CELL + PAD * 2;
    wrap.style.aspectRatio = `${vw} / ${vh}`;
    wrap.style.maxWidth = `${Math.min(100, (340 * vw) / vh)}%`;
    wrap.style.width = '100%';
    svg = s('svg', { viewBox: `0 0 ${vw} ${vh}`, preserveAspectRatio: 'xMidYMid meet', 'aria-hidden': 'true' });
    const cells = s('g');
    const marks = s('g');
    const trail = s('g');
    const actors = s('g');
    svg.append(cells, trail, marks, actors);
    const linear = isLinear(w);
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const c = w.grid[y][x];
        const rect = s('rect', { x: PAD + x * CELL + 2, y: PAD + y * CELL + 2, width: CELL - 4, height: CELL - 4, rx: 8, class: `cell${c === '#' ? ' wall' : ''}`, 'data-x': x, 'data-y': y });
        cells.append(rect);
        const [cx, cy] = center(x, y);
        if (c === 'C') cells.append(s('text', { x: cx, y: cy + 8, 'text-anchor': 'middle', 'font-size': 24, text: '⚡' }));
        if (c === 'F') cells.append(s('text', { x: cx, y: cy + 8, 'text-anchor': 'middle', 'font-size': 22, text: '🔭' }));
        if (linear && c !== '#') {
          const idx = rows === 1 ? x : y;
          if (rows === 1) cells.append(s('text', { x: cx, y: PAD + y * CELL + CELL + 14, 'text-anchor': 'middle', class: 'cell-idx', text: `${idx}번` }));
          else cells.append(s('text', { x: PAD - 4, y: cy + 4, 'text-anchor': 'end', class: 'cell-idx', text: `${idx}` }));
        }
      }
    }
    // 시작 위치
    const [sx, sy] = center(w.robot.x, w.robot.y);
    if (w.goal) marks.append(s('text', { x: sx, y: PAD + w.robot.y * CELL - 6, 'text-anchor': 'middle', class: 'start-text', text: '출발' }));
    // 목표
    if (w.goal) {
      const [gx, gy] = center(w.goal.x, w.goal.y);
      marks.append(robotShape(gx, gy, 'E', { ghost: true }));
      marks.append(s('rect', { x: gx + 12, y: gy - 30, width: 2.5, height: 22, class: 'goal-flag' }));
      marks.append(s('polygon', { points: `${gx + 14.5},${gy - 30} ${gx + 28},${gy - 25} ${gx + 14.5},${gy - 20}`, class: 'goal-flag' }));
      marks.append(s('text', { x: gx, y: PAD + w.goal.y * CELL - 6, 'text-anchor': 'middle', class: 'goal-text', text: '목표' }));
    }
    const robot = robotShape(sx, sy, w.robot.dir);
    actors.append(robot);
    bubble = h('div', { class: 'bubble', hidden: true });
    wrap.append(svg, bubble);
    layers = { cells, trail, marks, actors, robot };
    wrap.setAttribute('aria-label', describe(w));
  }

  function describe(w) {
    const parts = [`지도 ${w.grid[0].length}×${w.grid.length}`];
    parts.push(`로봇 출발 위치 가로 ${w.robot.x}, 세로 ${w.robot.y}`);
    if (w.goal) parts.push(`목표 위치 가로 ${w.goal.x}, 세로 ${w.goal.y}`);
    return parts.join(', ');
  }

  function placeRobot(x, y, dir) {
    const [cx, cy] = center(x, y);
    const fresh = robotShape(cx, cy, dir);
    layers.robot.replaceWith(fresh);
    layers.robot = fresh;
  }

  function say(text, x, y) {
    if (!bubble) return;
    if (text == null) { bubble.hidden = true; return; }
    const [cx, cy] = center(x, y);
    const vb = svg.viewBox.baseVal;
    bubble.style.left = `${(cx / vb.width) * 100}%`;
    bubble.style.top = `${((cy - 24) / vb.height) * 100}%`;
    bubble.textContent = text === '' ? ' ' : text;
    bubble.hidden = false;
  }

  function markTrail(cellsVisited) {
    clear(layers.trail);
    cellsVisited.forEach((p, i) => {
      if (i === 0) return;
      const rect = s('rect', { x: PAD + p.x * CELL + 2, y: PAD + p.y * CELL + 2, width: CELL - 4, height: CELL - 4, rx: 8, class: 'cell trail' });
      layers.trail.append(rect, s('text', { x: PAD + p.x * CELL + 10, y: PAD + p.y * CELL + 16, class: 'step-num', text: String(i) }));
    });
  }

  /** 시뮬레이션 프레임을 순서대로 재생한다. */
  async function play(sim, { onSay, speed = 1 } = {}) {
    const token = ++playToken;
    const wait = (ms) => new Promise((r) => setTimeout(r, ms / speed));
    const visited = [{ x: world.robot.x, y: world.robot.y }];
    markTrail(visited);
    placeRobot(world.robot.x, world.robot.y, world.robot.dir);
    say(null);
    const MAX_MS = 8000; // 동작이 아주 많으면 앞부분(약 8초)만 재생하고 마지막 상태로 건너뛴다
    let planned = 0;
    for (let i = 1; i < sim.frames.length; i++) {
      if (token !== playToken) return false;
      planned += sim.frames[i].event.t === 'say' ? PLAYBACK.sayMs : PLAYBACK.stepMs;
      if (planned > MAX_MS * speed) {
        const lastSay = [...sim.frames].reverse().find((fr) => fr.event && fr.event.t === 'say');
        showFinal(sim, lastSay ? lastSay.event.text : null);
        return true;
      }
      const f = sim.frames[i];
      const ev = f.event;
      if (ev.t === 'say') {
        say(ev.text, f.x, f.y);
        onSay && onSay(ev.text);
        await wait(PLAYBACK.sayMs);
        continue;
      }
      if (ev.t === 'move' || ev.t === 'bump') {
        const last = visited[visited.length - 1];
        if (last.x !== f.x || last.y !== f.y) visited.push({ x: f.x, y: f.y });
        markTrail(visited);
      }
      placeRobot(f.x, f.y, f.dir);
      if (ev.t === 'bump') flashBump(f);
      await wait(PLAYBACK.stepMs);
    }
    return token === playToken;
  }

  function flashBump(f) {
    const [cx, cy] = center(f.x, f.y);
    const t = s('text', { x: cx, y: cy - 26, 'text-anchor': 'middle', 'font-size': 18, text: '💥' });
    layers.actors.append(t);
    setTimeout(() => t.remove(), 500);
  }

  /** 재생 없이 최종 상태를 바로 보여 준다. */
  function showFinal(sim, lastSay) {
    playToken++;
    markTrail(sim.trail);
    placeRobot(sim.final.x, sim.final.y, sim.final.dir);
    if (lastSay != null) say(lastSay, sim.final.x, sim.final.y); else say(null);
  }

  function reset() {
    if (world) draw(world);
  }

  function stop() { playToken++; }

  return { el: h('div', {}, wrap, legend), draw, play, showFinal, reset, stop, say };
}

function svgIcon(kind) {
  const svg = s('svg', { viewBox: '0 0 20 20', width: 18, height: 18, 'aria-hidden': 'true' });
  if (kind === 'robot') svg.append(s('rect', { x: 2, y: 3, width: 14, height: 14, rx: 4, class: 'robot-body' }), s('polygon', { points: '16,7 19,10 16,13', class: 'robot-body' }));
  if (kind === 'goal') svg.append(s('rect', { x: 2, y: 4, width: 13, height: 13, rx: 3, class: 'goal-mark', 'stroke-width': 2 }), s('polygon', { points: '15,1 20,3 15,5', class: 'goal-flag' }));
  if (kind === 'trail') svg.append(s('rect', { x: 2, y: 2, width: 16, height: 16, rx: 4, class: 'cell trail' }));
  return svg;
}
