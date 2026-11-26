// 로봇 탐험대 C++ 런타임: 게임이 제공하는 탐사 로봇 조종 기능과 미션 데이터
// 지도 규칙은 네 언어 모두 동일하다 (public/js/world.js 참고).
#pragma once
#include <cstdlib>
#include <exception>
#include <fstream>
#include <iostream>
#include <map>
#include <sstream>
#include <stdexcept>
#include <string>
#include <vector>

namespace robot_runtime {

inline std::string env_or(const char* name, const char* fallback) {
    const char* v = std::getenv(name);
    return v ? std::string(v) : std::string(fallback);
}

inline const std::string& token() {
    static const std::string t = env_or("ROBOT_TOKEN", "");
    return t;
}

inline void report_error(const std::string& kind, int line, std::string message) {
    std::cout.flush();
    for (char& c : message) if (c == '\n' || c == '\t') c = ' ';
    std::cerr << "\x1e" "ERR:" << token() << ":" << kind << "\t" << line << "\t" << message << "\n";
    std::cerr.flush();
}

inline void emit(const char* cmd) {
    std::cout << "\x1e" "RBT:" << token() << ":" << cmd << "\n";
}

struct Setup {
    Setup() {
        // 이 게임에서는 bool 값을 true/false 글자로 보여 준다.
        std::cout << std::boolalpha;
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
    }
};
inline Setup setup_instance;

struct World {
    int w = 1, h = 1, x = 0, y = 0;
    char dir = 'E';
    std::vector<std::string> rows{"."};
};

}  // namespace robot_runtime

class Mission {
public:
    robot_runtime::World world;

    Mission() {
        std::ifstream in(robot_runtime::env_or("ROBOT_INPUT", ""));
        std::vector<std::string> lines;
        std::string line;
        while (std::getline(in, line)) lines.push_back(line);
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
                std::string tag; std::string d;
                ws >> tag >> world.w >> world.h >> world.x >> world.y >> d;
                world.dir = d.empty() ? 'E' : d[0];
                world.rows.clear();
                for (int r = 0; r < world.h; r++) world.rows.push_back(take());
            } else if (kind == "N") {
                numbers_[name] = std::stoi(rest); kinds_[name] = "number";
            } else if (kind == "S") {
                texts_[name] = rest; kinds_[name] = "text";
            } else if (kind == "NL") {
                int n = std::stoi(rest);
                std::vector<int> v;
                for (int k = 0; k < n; k++) v.push_back(std::stoi(take()));
                number_lists_[name] = v; kinds_[name] = "numbers";
            } else if (kind == "SL") {
                int n = std::stoi(rest);
                std::vector<std::string> v;
                for (int k = 0; k < n; k++) v.push_back(take());
                text_lists_[name] = v; kinds_[name] = "texts";
            } else if (kind == "T") {
                int n = std::stoi(rest);
                std::map<std::string, int> t;
                for (int k = 0; k < n; k++) { std::string key = take(); t[key] = std::stoi(take()); }
                tables_[name] = t; kinds_[name] = "table";
            }
        }
    }

    int number(const std::string& name) const { check(name, "number"); return numbers_.at(name); }
    std::string text(const std::string& name) const { check(name, "text"); return texts_.at(name); }
    std::vector<int> numbers(const std::string& name) const { check(name, "numbers"); return number_lists_.at(name); }
    std::vector<std::string> texts(const std::string& name) const { check(name, "texts"); return text_lists_.at(name); }
    std::map<std::string, int> table(const std::string& name) const { check(name, "table"); return tables_.at(name); }

private:
    std::map<std::string, std::string> kinds_;
    std::map<std::string, int> numbers_;
    std::map<std::string, std::string> texts_;
    std::map<std::string, std::vector<int>> number_lists_;
    std::map<std::string, std::vector<std::string>> text_lists_;
    std::map<std::string, std::map<std::string, int>> tables_;

    void check(const std::string& name, const std::string& kind) const {
        auto it = kinds_.find(name);
        if (it == kinds_.end()) {
            std::string names;
            for (auto& kv : kinds_) names += (names.empty() ? "" : ", ") + kv.first;
            throw std::runtime_error("미션 데이터에 \"" + name + "\" 값이 없어요. 사용할 수 있는 이름: " + names);
        }
        if (it->second != kind) throw std::runtime_error("\"" + name + "\"는 " + it->second + " 값이에요.");
    }
};

inline Mission mission;

class Robot {
public:
    /** 바라보는 방향으로 한 칸 전진한다. 벽이나 지도 끝이면 제자리에서 부딪힌다. */
    void move() {
        tick();
        int nx, ny;
        front(nx, ny);
        if (free(nx, ny)) { w().x = nx; w().y = ny; robot_runtime::emit("move"); }
        else robot_runtime::emit("bump");
    }
    void turn_left() { tick(); w().dir = dirs()[(idx() + 3) % 4]; robot_runtime::emit("left"); }
    void turn_right() { tick(); w().dir = dirs()[(idx() + 1) % 4]; robot_runtime::emit("right"); }
    bool on_charger() const { return w().rows[w().y][w().x] == 'C'; }
    bool front_is_clear() const { int nx, ny; front(nx, ny); return free(nx, ny); }

private:
    int count_ = 0;
    static const char* dirs() { return "ESWN"; }
    static robot_runtime::World& w() { return mission.world; }
    static int idx() { std::string d = dirs(); return (int)d.find(w().dir); }
    void tick() {
        static const int max_commands = std::stoi(robot_runtime::env_or("ROBOT_MAX_COMMANDS", "500"));
        if (++count_ > max_commands) {
            robot_runtime::emit("limit");
            robot_runtime::report_error("CommandLimit", 0, "로봇 명령이 " + std::to_string(max_commands) + "번을 넘었어요.");
            std::cout.flush();
            std::_Exit(3);
        }
    }
    static void front(int& nx, int& ny) {
        static const int dx[] = {1, 0, -1, 0}, dy[] = {0, 1, 0, -1};
        nx = w().x + dx[idx()];
        ny = w().y + dy[idx()];
    }
    static bool free(int x, int y) {
        return x >= 0 && x < w().w && y >= 0 && y < w().h && w().rows[y][x] != '#';
    }
};

inline Robot robot;
