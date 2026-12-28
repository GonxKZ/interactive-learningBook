#include <print>

auto a(auto... n) { return (... - n); }
auto b(auto... n) { return (n - ...); }
auto c(auto... n) { return (100 - ... - n); }
auto d(auto... n) { return (n - ... - 100); }

int main() {
    std::println("{} {}", a(10, 3, 2), b(10, 3, 2));
    std::println("{} {}", c(10, 3, 2), d(10, 3, 2));
}
