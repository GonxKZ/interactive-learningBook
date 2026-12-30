#include <chrono>
#include <print>

using namespace std::chrono_literals;

int main() {
    std::chrono::milliseconds dos = 2s;
    std::chrono::duration<double> s = 1500ms;
    std::println("{}", dos);
    std::println("{}", 1s + 500ms);
    std::println("{}", s);
    std::println("{}", 1h / 1min);
}
