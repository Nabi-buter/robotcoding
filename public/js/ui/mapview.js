// 로봇 지도: 시작 위치, 목표(점선 로봇 + 깃발), 실제 로봇, 지나간 칸, 말풍선
import { h, s, clear } from './dom.js';
import { isLinear } from '../core/world.js';
import { PLAYBACK } from '../config.js';

const CELL = 60;
const PAD = 26;
const ROT = { E: 0, S: 90, W: 180, N: 270 };

// 픽셀 로봇: 16x16 격자를 2.4배로 그린다. 오른쪽(E)을 볼 때 눈과 코가 오른쪽에 있다.
const ROBOT_BODY = 'M2 3h11v10H2zM6 0h2v3H6zM13 6h2v4h-2z';
const ROBOT_EYE = 'M9 5h3v3H9z';
const ROBOT_PUPIL = 'M11 6h1v1h-1z';
const ROBOT_WHEELS = 'M3 13h3v2H3zM9 13h3v2H9z';
function robotShape(cx, cy, dir, { ghost = false } = {}) {
  // 실제 로봇: 채워진 픽셀 몸체 + 눈 + 바퀴 / 목표: 점선 테두리만 (모양으로 구별)
  const g = s('g', { transform: `translate(${cx} ${cy}) rotate(${ROT[dir] || 0})` });
  if (ghost) {
    g.append(s('rect', { x: -18, y: -18, width: 36, height: 36, class: 'goal-mark' }));
    return g;
  }
  const art = s('g', { transform: 'scale(2.4) translate(-8 -8)', 'shape-rendering': 'crispEdges' });
  art.append(
    s('path', { d: ROBOT_BODY, class: 'robot-body' }),
    s('path', { d: ROBOT_EYE, class: 'robot-eye' }),
    s('path', { d: ROBOT_PUPIL, fill: '#17191e' }),
    s('path', { d: ROBOT_WHEELS, fill: '#17191e' }),
  );
  g.append(art);
  return g;
}

function charger(cx, cy) {
  return s('path', { d: `M${cx + 2} ${cy - 16}h8l-6 12h7l-14 20 4-14h-7z`, fill: '#ffd23f', stroke: '#17191e', 'stroke-width': 2, 'stroke-linejoin': 'miter' });
}

function surveyPoint(cx, cy) {
  const g = s('g', { stroke: 'var(--info)', 'stroke-width': 3, fill: 'none' });
  g.append(s('rect', { x: cx - 12, y: cy - 12, width: 24, height: 24 }), s('path', { d: `M${cx} ${cy - 18}v10M${cx} ${cy + 8}v10M${cx - 18} ${cy}h10M${cx + 8} ${cy}h10` }));
  return g;
}

export function createMap() {
  const wrap = h('div', { class: 'map-wrap', role: 'img' });
  const legend = h('div', { class: 'map-legend' },
    h('span', {}, svgIcon('robot'), '로봇'),
    h('span', {}, svgIcon('goal'), '목표(점선·깃발)'),
    h('span', {}, svgIcon('trail'), '지나간 칸'),
    h('span', {}, svgIcon('charger'), '충전소'),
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
        const rect = s('rect', { x: PAD + x * CELL + 2, y: PAD + y * CELL + 2, width: CELL - 4, height: CELL - 4, rx: 3, class: `cell${c === '#' ? ' wall' : ''}`, 'data-x': x, 'data-y': y });
        cells.append(rect);
        const [cx, cy] = center(x, y);
        if (c === 'C') cells.append(charger(cx, cy));
        if (c === 'F') cells.append(surveyPoint(cx, cy));
        if (linear && c !== '#') {
          const idx = rows === 1 ? x : y;
          if (rows === 1) cells.append(s('text', { x: cx, y: PAD + y * CELL + CELL + 15, 'text-anchor': 'middle', class: 'cell-idx', text: `${idx}번` }));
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
    bubble.textContent = text === '' ? ' ' : text;
    bubble.hidden = false;
    bubble.style.top = `${((cy - 24) / vb.height) * 100}%`;
    // 지도 밖으로 넘치지 않게 가로 위치를 지도 안으로 제한한다 (좁은 휴대폰 화면)
    const wrapW = wrap.clientWidth || 1;
    const bw = bubble.offsetWidth;
    const want = (cx / vb.width) * wrapW - bw / 2;
    bubble.style.left = `${Math.max(0, Math.min(wrapW - bw, want))}px`;
  }

  function markTrail(cellsVisited) {
    clear(layers.trail);
    cellsVisited.forEach((p, i) => {
      if (i === 0) return;
      const rect = s('rect', { x: PAD + p.x * CELL + 2, y: PAD + p.y * CELL + 2, width: CELL - 4, height: CELL - 4, rx: 3, class: 'cell trail' });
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
    const t = s('path', { d: `M${cx - 4} ${cy - 40}h8v6h6v8h-6v6h-8v-6h-6v-8h6z`, fill: 'var(--bad)', stroke: '#17191e', 'stroke-width': 2 });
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
  const svg = s('svg', { viewBox: '0 0 20 20', width: 16, height: 16, 'aria-hidden': 'true', 'shape-rendering': 'crispEdges' });
  if (kind === 'robot') svg.append(s('path', { d: 'M3 5h12v11H3zM15 8h3v5h-3z', class: 'robot-body' }), s('path', { d: 'M10 7h3v3h-3z', class: 'robot-eye' }));
  if (kind === 'goal') svg.append(s('rect', { x: 2, y: 5, width: 12, height: 12, class: 'goal-mark', 'stroke-width': 2 }), s('path', { d: 'M15 1h2v8h-2zM17 1h3l-1 2 1 2h-3z', class: 'goal-flag' }));
  if (kind === 'trail') svg.append(s('rect', { x: 2, y: 2, width: 16, height: 16, class: 'cell trail' }));
  if (kind === 'charger') svg.append(s('path', { d: 'M10 1h6l-4 7h5L7 19l3-9H5z', fill: '#ffd23f', stroke: '#17191e', 'stroke-width': 1.5 }));
  return svg;
}
