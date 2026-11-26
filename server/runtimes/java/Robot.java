// 로봇 탐험대 Java 런타임: 게임이 제공하는 탐사 로봇 조종 기능
// 지도 규칙은 네 언어 모두 동일하다 (public/js/world.js 참고).
public final class Robot {
    static final String TOKEN = System.getenv().getOrDefault("ROBOT_TOKEN", "");
    static final int MAX_COMMANDS = Integer.parseInt(System.getenv().getOrDefault("ROBOT_MAX_COMMANDS", "500"));
    private static final String DIRS = "ESWN";
    private static Robot single;

    private int count = 0;

    static {
        Thread.setDefaultUncaughtExceptionHandler((t, e) -> {
            int line = 0;
            for (StackTraceElement el : e.getStackTrace()) {
                if ("Main.java".equals(el.getFileName())) { line = el.getLineNumber(); break; }
            }
            String msg = e.getMessage() == null ? "" : e.getMessage();
            reportError(e.getClass().getSimpleName(), line, msg);
            System.exit(1);
        });
    }

    static void reportError(String kind, int line, String message) {
        System.out.flush();
        String m = message.replace('\n', ' ').replace('\t', ' ');
        System.err.print("\u001eERR:" + TOKEN + ":" + kind + "\t" + line + "\t" + m + "\n");
        System.err.flush();
    }

    public static synchronized Robot instance() {
        if (single == null) single = new Robot();
        return single;
    }

    private Robot() {}

    private static void emit(String cmd) {
        System.out.print("\u001eRBT:" + TOKEN + ":" + cmd + "\n");
    }

    private void tick() {
        count++;
        if (count > MAX_COMMANDS) {
            emit("limit");
            reportError("CommandLimit", 0, "로봇 명령이 " + MAX_COMMANDS + "번을 넘었어요.");
            System.out.flush();
            Runtime.getRuntime().halt(3);
        }
    }

    private static Mission.World w() { return Mission.instance().world; }

    private int[] front() {
        Mission.World w = w();
        int d = DIRS.indexOf(w.dir);
        int[] dx = {1, 0, -1, 0};
        int[] dy = {0, 1, 0, -1};
        return new int[]{w.x + dx[d], w.y + dy[d]};
    }

    private boolean free(int x, int y) {
        Mission.World w = w();
        return x >= 0 && x < w.w && y >= 0 && y < w.h && w.rows[y].charAt(x) != '#';
    }

    /** 바라보는 방향으로 한 칸 전진한다. 벽이나 지도 끝이면 제자리에서 부딪힌다. */
    public void move() {
        tick();
        int[] f = front();
        if (free(f[0], f[1])) { w().x = f[0]; w().y = f[1]; emit("move"); }
        else emit("bump");
    }

    public void turnLeft() {
        tick();
        Mission.World w = w();
        w.dir = DIRS.charAt((DIRS.indexOf(w.dir) + 3) % 4);
        emit("left");
    }

    public void turnRight() {
        tick();
        Mission.World w = w();
        w.dir = DIRS.charAt((DIRS.indexOf(w.dir) + 1) % 4);
        emit("right");
    }

    public boolean onCharger() {
        Mission.World w = w();
        return w.rows[w.y].charAt(w.x) == 'C';
    }

    public boolean frontIsClear() {
        int[] f = front();
        return free(f[0], f[1]);
    }
}
