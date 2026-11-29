// 언어별 정보: 표시 이름, 첫 통신 예제, 실행 방식, Java/C++ 바깥 코드
export const LANGS = {
  python: {
    id: 'python', name: 'Python', file: 'main.py', comment: '#', runner: 'server',
    sample: 'print("출발")', indent: '    ',
    api: 'robot.move() · robot.turn_left() · robot.turn_right() · robot.on_charger() · robot.front_is_clear()',
    dataApi: 'mission.number("이름") · mission.text · mission.numbers · mission.texts · mission.table · mission.grid',
  },
  javascript: {
    id: 'javascript', name: 'JavaScript', file: 'main.js', comment: '//', runner: 'browser',
    sample: 'console.log("출발");', indent: '  ',
    api: 'robot.move() · robot.turnLeft() · robot.turnRight() · robot.onCharger() · robot.frontIsClear()',
    dataApi: 'mission.number("이름") · mission.text · mission.numbers · mission.texts · mission.table (Map) · mission.grid',
  },
  java: {
    id: 'java', name: 'Java', file: 'Main.java', comment: '//', runner: 'server',
    sample: 'System.out.println("출발");', indent: '    ',
    api: 'robot.move() · robot.turnLeft() · robot.turnRight() · robot.onCharger() · robot.frontIsClear()',
    dataApi: 'mission.number("이름") · mission.text · mission.numbers · mission.texts · mission.textArray · mission.table · mission.grid',
  },
  cpp: {
    id: 'cpp', name: 'C++', file: 'main.cpp', comment: '//', runner: 'server',
    sample: "std::cout << \"출발\" << '\\n';", indent: '    ',
    api: 'robot.move() · robot.turn_left() · robot.turn_right() · robot.on_charger() · robot.front_is_clear()',
    dataApi: 'mission.number("이름") · mission.text · mission.numbers · mission.texts · mission.table · mission.grid',
  },
};

export const LANG_ORDER = ['python', 'javascript', 'java', 'cpp'];

const JAVA_HEAD = [
  'import java.util.*;',
  '',
  'public class Main {',
  '    // 게임이 제공하는 로봇과 미션 데이터',
  '    static Robot robot = Robot.instance();',
  '    static Mission mission = Mission.instance();',
  '',
];
const CPP_HEAD = [
  '#include <iostream>',
  '#include <string>',
  '#include <vector>',
  '#include <map>',
  '#include <algorithm>',
  '#include <cctype>',
  '#include "robot.h"  // 게임이 제공하는 robot, mission',
  '',
];

/**
 * 편집기 코드 앞뒤에 붙는 바깥 코드.
 * scope 'main': 편집기 코드가 main 안에 들어간다. 'program': 함수와 main을 학생이 쓴다.
 */
export function wrapperFor(lang, scope = 'main') {
  if (lang === 'java') {
    if (scope === 'program') return { head: JAVA_HEAD, tail: ['}'], indent: '    ' };
    return { head: [...JAVA_HEAD, '    public static void main(String[] args) {'], tail: ['    }', '}'], indent: '        ' };
  }
  if (lang === 'cpp') {
    if (scope === 'program') return { head: CPP_HEAD, tail: [], indent: '' };
    return { head: [...CPP_HEAD, 'int main() {'], tail: ['}'], indent: '    ' };
  }
  return { head: [], tail: [], indent: '' };
}

/** 실행할 전체 소스와, 편집기 1번 줄이 전체 소스의 몇 번째 줄인지(offset)를 돌려준다. */
export function buildSource(lang, scope, code) {
  const w = wrapperFor(lang, scope);
  const body = code.replace(/\r\n?/g, '\n').split('\n').map((l) => (l.length ? w.indent + l : l));
  return { source: [...w.head, ...body, ...w.tail].join('\n') + '\n', offset: w.head.length, bodyLines: body.length, indent: w.indent };
}

/** 템플릿 값 → 언어별 코드 표현 */
export function literal(lang, value) {
  if (Array.isArray(value)) {
    const items = value.map((v) => literal(lang, v)).join(', ');
    return lang === 'java' || lang === 'cpp' ? `{${items}}` : `[${items}]`;
  }
  if (typeof value === 'string') return JSON.stringify(value);
  return String(value);
}
