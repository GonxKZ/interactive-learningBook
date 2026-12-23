#include <print>

int main() {
    auto turno = [n = 0]() mutable { return ++n; };
    turno();
    turno();
    auto otro = turno;
    std::println("{}", turno());
    std::println("{}", otro());
    std::println("{}", turno());
}
