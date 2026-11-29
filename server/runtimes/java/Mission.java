// 로봇 탐험대 Java 런타임: 게임이 알려 주는 미션 데이터
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.Map;

public final class Mission {
    static final class World {
        int w = 1, h = 1, x = 0, y = 0;
        char dir = 'E';
        String[] rows = {"."};
    }

    private static Mission single;
    final World world = new World();
    private final Map<String, Object> data = new LinkedHashMap<>();
    private final Map<String, String> kinds = new LinkedHashMap<>();

    public static synchronized Mission instance() {
        if (single == null) single = new Mission();
        return single;
    }

    private Mission() {
        Robot.instance(); // 오류 보고 장치를 먼저 준비한다
        try {
            String[] lines = new String(Files.readAllBytes(Paths.get(System.getenv("ROBOT_INPUT"))), StandardCharsets.UTF_8).split("\n", -1);
            int i = 0;
            while (i < lines.length) {
                String line = lines[i++];
                if (line.isEmpty() || line.equals("END")) continue;
                String[] p = line.split(" ", 3);
                switch (p[0]) {
                    case "WORLD": {
                        String[] t = line.split(" ");
                        world.w = Integer.parseInt(t[1]); world.h = Integer.parseInt(t[2]);
                        world.x = Integer.parseInt(t[3]); world.y = Integer.parseInt(t[4]);
                        world.dir = t[5].charAt(0);
                        world.rows = new String[world.h];
                        for (int r = 0; r < world.h; r++) world.rows[r] = lines[i++];
                        break;
                    }
                    case "N": put(p[1], "number", Integer.parseInt(p[2])); break;
                    case "S": put(p[1], "text", p.length > 2 ? p[2] : ""); break;
                    case "NL": {
                        int n = Integer.parseInt(p[2]);
                        ArrayList<Integer> list = new ArrayList<>();
                        for (int k = 0; k < n; k++) list.add(Integer.parseInt(lines[i++]));
                        put(p[1], "numbers", list); break;
                    }
                    case "SL": {
                        int n = Integer.parseInt(p[2]);
                        ArrayList<String> list = new ArrayList<>();
                        for (int k = 0; k < n; k++) list.add(lines[i++]);
                        put(p[1], "texts", list); break;
                    }
                    case "G": {
                        int n = Integer.parseInt(p[2]);
                        int[][] g = new int[n][];
                        for (int r = 0; r < n; r++) {
                            String[] cells = lines[i++].trim().split(" ");
                            int count = Integer.parseInt(cells[0]);
                            g[r] = new int[count];
                            for (int c = 0; c < count; c++) g[r][c] = Integer.parseInt(cells[c + 1]);
                        }
                        put(p[1], "grid", g); break;
                    }
                    case "T": {
                        int n = Integer.parseInt(p[2]);
                        LinkedHashMap<String, Integer> t = new LinkedHashMap<>();
                        for (int k = 0; k < n; k++) { String key = lines[i++]; t.put(key, Integer.parseInt(lines[i++])); }
                        put(p[1], "table", t); break;
                    }
                    default: break;
                }
            }
        } catch (java.io.IOException e) {
            throw new RuntimeException("미션 데이터를 읽지 못했어요.");
        }
    }

    private void put(String name, String kind, Object v) { data.put(name, v); kinds.put(name, kind); }

    private Object get(String name, String kind) {
        if (!data.containsKey(name)) {
            throw new IllegalArgumentException("미션 데이터에 \"" + name + "\" 값이 없어요. 사용할 수 있는 이름: " + String.join(", ", data.keySet()));
        }
        if (!kinds.get(name).equals(kind)) throw new IllegalArgumentException("\"" + name + "\"는 " + kinds.get(name) + " 값이에요.");
        return data.get(name);
    }

    public int number(String name) { return (Integer) get(name, "number"); }
    public String text(String name) { return (String) get(name, "text"); }

    @SuppressWarnings("unchecked")
    public ArrayList<Integer> numbers(String name) { return new ArrayList<>((ArrayList<Integer>) get(name, "numbers")); }

    @SuppressWarnings("unchecked")
    public ArrayList<String> texts(String name) { return new ArrayList<>((ArrayList<String>) get(name, "texts")); }

    /** 고정 길이 배열로 받기 */
    public String[] textArray(String name) { return texts(name).toArray(new String[0]); }

    public int[] numberArray(String name) {
        ArrayList<Integer> l = numbers(name);
        int[] a = new int[l.size()];
        for (int k = 0; k < a.length; k++) a[k] = l.get(k);
        return a;
    }

    /** 2차원 격자 (행마다 길이가 다를 수 있다) */
    public int[][] grid(String name) {
        int[][] g = (int[][]) get(name, "grid");
        int[][] copy = new int[g.length][];
        for (int r = 0; r < g.length; r++) {
            copy[r] = new int[g[r].length];
            for (int c = 0; c < g[r].length; c++) copy[r][c] = g[r][c];
        }
        return copy;
    }

    @SuppressWarnings("unchecked")
    public HashMap<String, Integer> table(String name) { return new HashMap<>((Map<String, Integer>) get(name, "table")); }
}
