// 미션 입력(지도·데이터)을 언어 런타임이 읽는 줄 단위 형식으로 바꾼다.
// 서버 실행기와 브라우저 Python 실행기가 함께 쓴다.
export function encodeInput(c) {
  const out = [];
  const w = c.world;
  if (w) {
    out.push(`WORLD ${w.grid[0].length} ${w.grid.length} ${w.robot.x} ${w.robot.y} ${w.robot.dir}`);
    for (const row of w.grid) out.push(row);
  }
  const clean = (s) => String(s).replace(/[\r\n]/g, ' ');
  for (const [name, value] of Object.entries(c.inputs || {})) {
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) continue;
    if (typeof value === 'number') out.push(`N ${name} ${Math.trunc(value)}`);
    else if (typeof value === 'string') out.push(`S ${name} ${clean(value)}`);
    else if (Array.isArray(value) && value.length && value.every((v) => Array.isArray(v))) {
      // 2차원 숫자 격자: 줄마다 "개수 값 값 ..."
      out.push(`G ${name} ${value.length}`, ...value.map((row) => [row.length, ...row.map((v) => Math.trunc(v))].join(' ')));
    } else if (Array.isArray(value) && value.every((v) => typeof v === 'number')) {
      out.push(`NL ${name} ${value.length}`, ...value.map((v) => String(Math.trunc(v))));
    } else if (Array.isArray(value)) {
      out.push(`SL ${name} ${value.length}`, ...value.map(clean));
    } else if (value && typeof value === 'object') {
      const entries = Object.entries(value);
      out.push(`T ${name} ${entries.length}`);
      for (const [k, v] of entries) out.push(clean(k), String(Math.trunc(Number(v))));
    }
  }
  out.push('END');
  return out.join('\n') + '\n';
}
