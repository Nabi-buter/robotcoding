// 로봇 탐험대 C++ 런타임: 게임이 제공하는 탐사 로봇 조종 기능과 미션 데이터
// 지도 규칙은 네 언어 모두 동일하다 (public/js/world.js 참고).
//
// 쓰는 방법 세 가지 (모두 이 파일 하나로):
//  - 서버(g++): 그냥 #include "robot.h" → 헤더만으로 동작 (inline 정의)
//  - 브라우저(WebAssembly Clang): 구현을 한 번만 컴파일해 두고(-DROBOT_IMPL_TU → robot.o)
//    학생 코드는 선언만 보고 컴파일한다(-DROBOT_DECL_ONLY). 구현 컴파일이 오래 걸려서 나눈다.
//  - 브라우저 빌드는 예외 없이(-fno-exceptions) 컴파일된다.
// 미션 데이터: ROBOT_INPUT 파일이 있으면 그 파일, 없으면 표준 입력에서 읽는다.
#pragma once
#include <iostream>
#include <map>
#include <string>
#include <vector>

namespace robot_runtime { struct MissionData; }

class Mission {
public:
    Mission();
    int number(const std::string& name) const;
    std::string text(const std::string& name) const;
    std::vector<int> numbers(const std::string& name) const;
    std::vector<std::string> texts(const std::string& name) const;
    std::map<std::string, int> table(const std::string& name) const;
    std::vector<std::vector<int>> grid(const std::string& name) const;
    robot_runtime::MissionData* data_;  // 게임 내부 데이터
};

class Robot {
public:
    /** 바라보는 방향으로 한 칸 전진한다. 벽이나 지도 끝이면 제자리에서 부딪힌다. */
    void move();
    void turn_left();
    void turn_right();
    bool on_charger() const;
    bool front_is_clear() const;
    int count_ = 0;  // 게임 내부: 명령 수
};

#if defined(ROBOT_DECL_ONLY)

extern Mission mission;
extern Robot robot;

#else  // 구현

#include <cstdlib>
#include <exception>
#include <fstream>
#include <sstream>
#include <stdexcept>

#if defined(ROBOT_IMPL_TU)
#define ROBOT_FN
#define ROBOT_GLOBAL
#else
#define ROBOT_FN inline
#define ROBOT_GLOBAL inline
#endif

namespace robot_runtime {

ROBOT_FN std::string env_or(const char* name, const char* fallback) {
    const char* v = std::getenv(name);
    return v ? std::string(v) : std::string(fallback);
}

ROBOT_FN const std::string& token() {
    static const std::string t = env_or("ROBOT_TOKEN", "");
    return t;
}

ROBOT_FN void report_error(const std::string& kind, int line, std::string message) {
    std::cout.flush();
    for (char& c : message) if (c == '\n' || c == '\t') c = ' ';
    std::cerr << "\x1e" "ERR:" << token() << ":" << kind << "\t" << line << "\t" << message << "\n";
    std::cerr.flush();
}

ROBOT_FN void emit(const char* cmd) {
    std::cout << "\x1e" "RBT:" << token() << ":" << cmd << "\n";
}

[[noreturn]] ROBOT_FN void fail(const std::string& message) {
#if defined(__cpp_exceptions)
    throw std::runtime_error(message);
#else
    report_error("exception", 0, message);
    std::_Exit(1);
#endif
}

struct Setup {
    Setup() {
        // 이 게임에서는 bool 값을 true/false 글자로 보여 준다.
        std::cout << std::boolalpha;
#if defined(__cpp_exceptions)
        std::set_terminate([] {
            std::string kind = "Exception", msg = "";
            if (auto ep = std::current_exception()) {
                try { std::rethrow_exception(ep); }
                catch (const std::out_of_range& e) { kind = "out_of_range"; msg = e.what(); }
                catch (const std::exception& e) { kind = "exception"; msg = e.what(); }
                catch (...) { }
            }
            report_error(kind, 0, msg);
            std::_Exit(1);
        });
#endif
    }
};
ROBOT_GLOBAL Setup setup_instance;

struct World {
    int w = 1, h = 1, x = 0, y = 0;
    char dir = 'E';
    std::vector<std::string> rows{"."};
};

struct MissionData {
    World world;
    std::map<std::string, std::string> kinds;
    std::map<std::string, int> numbers;
    std::map<std::string, std::string> texts;
    std::map<std::string, std::vector<int>> number_lists;
    std::map<std::string, std::vector<std::string>> text_lists;
    std::map<std::string, std::map<std::string, int>> tables;
    std::map<std::string, std::vector<std::vector<int>>> grids;

    void check(const std::string& name, const std::string& kind) const {
        auto it = kinds.find(name);
        if (it == kinds.end()) {
            std::string names;
            for (auto& kv : kinds) names += (names.empty() ? "" : ", ") + kv.first;
            fail("미션 데이터에 \"" + name + "\" 값이 없어요. 사용할 수 있는 이름: " + names);
        }
        if (it->second != kind) fail("\"" + name + "\"는 " + it->second + " 값이에요.");
    }
};

}  // namespace robot_runtime

ROBOT_FN Mission::Mission() : data_(new robot_runtime::MissionData()) {
    robot_runtime::MissionData& d = *data_;
    std::vector<std::string> lines;
    std::string line;
    const std::string path = robot_runtime::env_or("ROBOT_INPUT", "");
    if (!path.empty()) {
        std::ifstream in(path);
        while (std::getline(in, line)) lines.push_back(line);
    } else {
        while (std::getline(std::cin, line)) lines.push_back(line);
    }
    size_t i = 0;
    auto take = [&]() -> std::string { return i < lines.size() ? lines[i++] : std::string(); };
    while (i < lines.size()) {
        line = take();
        if (line.empty() || line == "END") continue;
        std::istringstream ss(line);
        std::string kind, name;
        ss >> kind >> name;
        std::string rest;
        std::getline(ss, rest);
        if (!rest.empty() && rest[0] == ' ') rest.erase(0, 1);
        if (kind == "WORLD") {
            std::istringstream ws(line);
            std::string tag, dir;
            ws >> tag >> d.world.w >> d.world.h >> d.world.x >> d.world.y >> dir;
            d.world.dir = dir.empty() ? 'E' : dir[0];
            d.world.rows.clear();
            for (int r = 0; r < d.world.h; r++) d.world.rows.push_back(take());
        } else if (kind == "N") {
            d.numbers[name] = std::stoi(rest); d.kinds[name] = "number";
        } else if (kind == "S") {
            d.texts[name] = rest; d.kinds[name] = "text";
        } else if (kind == "NL") {
            int n = std::stoi(rest);
            std::vector<int> v;
            for (int k = 0; k < n; k++) v.push_back(std::stoi(take()));
            d.number_lists[name] = v; d.kinds[name] = "numbers";
        } else if (kind == "SL") {
            int n = std::stoi(rest);
            std::vector<std::string> v;
            for (int k = 0; k < n; k++) v.push_back(take());
            d.text_lists[name] = v; d.kinds[name] = "texts";
        } else if (kind == "G") {
            int n = std::stoi(rest);
            std::vector<std::vector<int>> g;
            for (int k = 0; k < n; k++) {
                std::istringstream rs(take());
                int count = 0;
                rs >> count;
                std::vector<int> row;
                for (int c = 0; c < count; c++) { int v = 0; rs >> v; row.push_back(v); }
                g.push_back(row);
            }
            d.grids[name] = g; d.kinds[name] = "grid";
        } else if (kind == "T") {
            int n = std::stoi(rest);
            std::map<std::string, int> t;
            for (int k = 0; k < n; k++) { std::string key = take(); t[key] = std::stoi(take()); }
            d.tables[name] = t; d.kinds[name] = "table";
        }
    }
}

ROBOT_FN int Mission::number(const std::string& name) const { data_->check(name, "number"); return data_->numbers.at(name); }
ROBOT_FN std::string Mission::text(const std::string& name) const { data_->check(name, "text"); return data_->texts.at(name); }
ROBOT_FN std::vector<int> Mission::numbers(const std::string& name) const { data_->check(name, "numbers"); return data_->number_lists.at(name); }
ROBOT_FN std::vector<std::string> Mission::texts(const std::string& name) const { data_->check(name, "texts"); return data_->text_lists.at(name); }
ROBOT_FN std::map<std::string, int> Mission::table(const std::string& name) const { data_->check(name, "table"); return data_->tables.at(name); }
ROBOT_FN std::vector<std::vector<int>> Mission::grid(const std::string& name) const { data_->check(name, "grid"); return data_->grids.at(name); }

ROBOT_GLOBAL Mission mission;

namespace robot_runtime {

ROBOT_FN World& world() { return mission.data_->world; }
ROBOT_FN int dir_index() { return (int)std::string("ESWN").find(world().dir); }
ROBOT_FN void front(int& nx, int& ny) {
    static const int dx[] = {1, 0, -1, 0}, dy[] = {0, 1, 0, -1};
    nx = world().x + dx[dir_index()];
    ny = world().y + dy[dir_index()];
}
ROBOT_FN bool is_free(int x, int y) {
    const World& w = world();
    return x >= 0 && x < w.w && y >= 0 && y < w.h && w.rows[y][x] != '#';
}
ROBOT_FN void tick(int& count) {
    static const int max_commands = std::stoi(env_or("ROBOT_MAX_COMMANDS", "500"));
    if (++count > max_commands) {
        emit("limit");
        report_error("CommandLimit", 0, "로봇 명령이 " + std::to_string(max_commands) + "번을 넘었어요.");
        std::cout.flush();
        std::_Exit(3);
    }
}

}  // namespace robot_runtime

ROBOT_FN void Robot::move() {
    robot_runtime::tick(count_);
    int nx, ny;
    robot_runtime::front(nx, ny);
    if (robot_runtime::is_free(nx, ny)) { robot_runtime::world().x = nx; robot_runtime::world().y = ny; robot_runtime::emit("move"); }
    else robot_runtime::emit("bump");
}
ROBOT_FN void Robot::turn_left() { robot_runtime::tick(count_); robot_runtime::world().dir = "ESWN"[(robot_runtime::dir_index() + 3) % 4]; robot_runtime::emit("left"); }
ROBOT_FN void Robot::turn_right() { robot_runtime::tick(count_); robot_runtime::world().dir = "ESWN"[(robot_runtime::dir_index() + 1) % 4]; robot_runtime::emit("right"); }
ROBOT_FN bool Robot::on_charger() const { const robot_runtime::World& w = robot_runtime::world(); return w.rows[w.y][w.x] == 'C'; }
ROBOT_FN bool Robot::front_is_clear() const { int nx, ny; robot_runtime::front(nx, ny); return robot_runtime::is_free(nx, ny); }

ROBOT_GLOBAL Robot robot;

#undef ROBOT_FN
#undef ROBOT_GLOBAL
#endif
