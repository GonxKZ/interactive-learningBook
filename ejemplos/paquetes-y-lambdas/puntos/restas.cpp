#include <print>

auto una(auto... n) { return (... - n); }
auto otra(auto... n) { return (n - ...); }

int main() {
    std::println("{}", una(10, 3, 2));
    std::println("{}", otra(10, 3, 2));
}
