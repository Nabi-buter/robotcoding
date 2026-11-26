// 가벼운 코드 편집기: 줄 번호, 자동 들여쓰기, Tab 들여쓰기, 오류 줄 표시
import { h } from './dom.js';

const LINE = 24;
const PAD = 10;

export function createEditor({ value = '', indent = '    ', label = '코드 편집기', onChange }) {
  const gutter = h('div', { class: 'gutter', 'aria-hidden': 'true' });
  const band = h('div', { class: 'errband', hidden: true });
  const ta = h('textarea', {
    spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off',
    'aria-label': label, wrap: 'off',
  });
  ta.value = value;
  const root = h('div', { class: 'editor' }, gutter, h('div', { style: { position: 'relative' } }, ta), band);
  let errLine = 0;

  function renderGutter() {
    const n = ta.value.split('\n').length;
    if (gutter.childElementCount !== n || errLine) {
      gutter.textContent = '';
      for (let i = 1; i <= n; i++) gutter.append(h('div', { class: i === errLine ? 'err' : '' }, String(i)));
    }
    syncScroll();
  }
  function syncScroll() {
    if (errLine) {
      band.hidden = false;
      band.style.top = `${PAD + (errLine - 1) * LINE}px`;
    } else band.hidden = true;
  }
  function autoSize() {
    const n = ta.value.split('\n').length;
    ta.style.height = `${Math.max(260, n * LINE + PAD * 2 + 18)}px`;
  }

  ta.addEventListener('input', () => { renderGutter(); autoSize(); onChange && onChange(ta.value); });
  ta.addEventListener('scroll', syncScroll);
  ta.addEventListener('keydown', (e) => {
    if (e.key === 'Tab' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      // Esc 다음 Tab은 편집기 밖으로 이동 (키보드 사용자)
      if (ta.dataset.escape === '1') { ta.dataset.escape = ''; return; }
      e.preventDefault();
      const { selectionStart: a, selectionEnd: b, value: v } = ta;
      if (e.shiftKey) {
        const lineStart = v.lastIndexOf('\n', a - 1) + 1;
        if (v.startsWith(indent, lineStart)) {
          ta.setRangeText('', lineStart, lineStart + indent.length, 'end');
        }
      } else {
        ta.setRangeText(indent, a, b, 'end');
      }
      ta.dispatchEvent(new Event('input'));
    } else if (e.key === 'Escape') {
      ta.dataset.escape = '1';
    } else if (e.key === 'Enter' && !e.isComposing) {
      const { selectionStart: a, value: v } = ta;
      const lineStart = v.lastIndexOf('\n', a - 1) + 1;
      const line = v.slice(lineStart, a);
      let pad = line.match(/^\s*/)[0];
      if (/[:{]\s*$/.test(line)) pad += indent;
      e.preventDefault();
      ta.setRangeText('\n' + pad, a, ta.selectionEnd, 'end');
      ta.dispatchEvent(new Event('input'));
    } else {
      ta.dataset.escape = '';
    }
  });

  renderGutter();
  autoSize();

  return {
    el: root,
    textarea: ta,
    get value() { return ta.value; },
    set value(v) { ta.value = v; renderGutter(); autoSize(); },
    setError(line) { errLine = line || 0; gutter.childElementCount && (gutter.textContent = ''); renderGutter(); },
    focusLine(line) {
      const lines = ta.value.split('\n');
      let pos = 0;
      for (let i = 0; i < line - 1 && i < lines.length; i++) pos += lines[i].length + 1;
      ta.focus();
      ta.setSelectionRange(pos, pos + (lines[line - 1] || '').length);
      root.scrollTop = Math.max(0, (line - 3) * LINE);
      syncScroll();
    },
    setReadOnly(ro) { ta.readOnly = ro; },
  };
}
