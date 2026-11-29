# 로봇 탐험대 Python 실행 런타임
# 학생 코드(main.py)에 게임이 제공하는 `robot`, `mission` 객체를 넣어 실행한다.
# 지도 규칙은 네 언어 모두 동일하다 (public/js/world.js 참고).
import os
import sys
import traceback

TOKEN = ""
MAX_COMMANDS = 500
DIRS = ["E", "S", "W", "N"]
DELTA = {"E": (1, 0), "S": (0, 1), "W": (-1, 0), "N": (0, -1)}


def _emit(cmd):
    sys.stdout.write("\x1eRBT:%s:%s\n" % (TOKEN, cmd))


def _report_error(kind, line, message):
    sys.stdout.flush()
    message = str(message).replace("\n", " ").replace("\t", " ")
    sys.stderr.write("\x1eERR:%s:%s\t%s\t%s\n" % (TOKEN, kind, line if line else 0, message))
    sys.stderr.flush()


def _load_input(path):
    world = None
    data = {}
    with open(path, encoding="utf-8") as f:
        lines = f.read().split("\n")
    i = 0

    def take():
        nonlocal i
        v = lines[i]
        i += 1
        return v

    while i < len(lines):
        line = take()
        if not line or line == "END":
            continue
        parts = line.split(" ", 2)
        kind = parts[0]
        if kind == "WORLD":
            w, h, x, y, d = line.split(" ")[1:6]
            w, h = int(w), int(h)
            rows = [take() for _ in range(h)]
            world = {"w": w, "h": h, "x": int(x), "y": int(y), "dir": d, "rows": rows}
        elif kind == "N":
            data[parts[1]] = ("number", int(parts[2]))
        elif kind == "S":
            data[parts[1]] = ("text", parts[2] if len(parts) > 2 else "")
        elif kind == "NL":
            n = int(parts[2])
            data[parts[1]] = ("numbers", [int(take()) for _ in range(n)])
        elif kind == "SL":
            n = int(parts[2])
            data[parts[1]] = ("texts", [take() for _ in range(n)])
        elif kind == "G":
            n = int(parts[2])
            grid = []
            for _ in range(n):
                cells = take().split()
                grid.append([int(x) for x in cells[1:1 + int(cells[0])]])
            data[parts[1]] = ("grid", grid)
        elif kind == "T":
            n = int(parts[2])
            table = {}
            for _ in range(n):
                k = take()
                table[k] = int(take())
            data[parts[1]] = ("table", table)
    return world, data


class _CommandLimit(BaseException):
    """로봇 명령 수 제한 (브라우저 Python에서도 동작하도록 os._exit 대신 예외로 멈춘다)"""


class Robot:
    """게임이 제공하는 탐사 로봇 조종 기능"""

    def __init__(self, world):
        self._w = world
        self._count = 0

    def _tick(self):
        self._count += 1
        if self._count > MAX_COMMANDS:
            if self._count == MAX_COMMANDS + 1:
                _emit("limit")
            raise _CommandLimit()

    def _front(self):
        w = self._w
        dx, dy = DELTA[w["dir"]]
        return w["x"] + dx, w["y"] + dy

    def _free(self, x, y):
        w = self._w
        return 0 <= x < w["w"] and 0 <= y < w["h"] and w["rows"][y][x] != "#"

    def move(self):
        self._tick()
        nx, ny = self._front()
        if self._free(nx, ny):
            self._w["x"], self._w["y"] = nx, ny
            _emit("move")
        else:
            _emit("bump")

    def turn_left(self):
        self._tick()
        self._w["dir"] = DIRS[(DIRS.index(self._w["dir"]) + 3) % 4]
        _emit("left")

    def turn_right(self):
        self._tick()
        self._w["dir"] = DIRS[(DIRS.index(self._w["dir"]) + 1) % 4]
        _emit("right")

    def on_charger(self):
        w = self._w
        return w["rows"][w["y"]][w["x"]] == "C"

    def front_is_clear(self):
        return self._free(*self._front())


class Mission:
    """게임이 알려 주는 미션 데이터"""

    def __init__(self, data):
        self._data = data

    def _get(self, name, kind):
        if name not in self._data:
            names = ", ".join(self._data.keys()) or "(없음)"
            raise LookupError('미션 데이터에 "%s" 값이 없어요. 사용할 수 있는 이름: %s' % (name, names))
        k, v = self._data[name]
        if k != kind:
            raise TypeError('"%s"는 %s 값이에요.' % (name, k))
        return v

    def number(self, name):
        return self._get(name, "number")

    def text(self, name):
        return self._get(name, "text")

    def numbers(self, name):
        return list(self._get(name, "numbers"))

    def texts(self, name):
        return list(self._get(name, "texts"))

    def table(self, name):
        return dict(self._get(name, "table"))

    def grid(self, name):
        return [list(row) for row in self._get(name, "grid")]


def main():
    global TOKEN, MAX_COMMANDS
    TOKEN = os.environ.get("ROBOT_TOKEN", "")
    MAX_COMMANDS = int(os.environ.get("ROBOT_MAX_COMMANDS", "500"))
    source_path = sys.argv[1]
    world, data = _load_input(os.environ["ROBOT_INPUT"])
    if world is None:
        world = {"w": 1, "h": 1, "x": 0, "y": 0, "dir": "E", "rows": ["."]}
    env = {"__name__": "__main__", "__builtins__": __builtins__,
           "robot": Robot(world), "mission": Mission(data)}
    with open(source_path, encoding="utf-8") as f:
        source = f.read()
    try:
        code = compile(source, "main.py", "exec")
    except SyntaxError as e:
        _report_error(type(e).__name__, e.lineno, e.msg)
        sys.exit(1)
    try:
        exec(code, env)
    except SystemExit:
        pass
    except _CommandLimit:
        _report_error("CommandLimit", 0, "로봇 명령이 %d번을 넘었어요." % MAX_COMMANDS)
        sys.stdout.flush()
        sys.exit(3)
    except BaseException as e:  # noqa: BLE001 - 학생 코드 오류를 모두 보고
        line = 0
        for frame in traceback.extract_tb(e.__traceback__):
            if frame.filename == "main.py":
                line = frame.lineno
        msg = str(e)
        if isinstance(e, KeyError):
            msg = "KeyError: " + msg
        _report_error(type(e).__name__, line, msg)
        sys.stdout.flush()
        sys.exit(1)
    sys.stdout.flush()


if __name__ == "__main__":
    main()
