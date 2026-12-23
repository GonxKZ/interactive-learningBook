#include <print>
#include <ranges>
#include <vector>

int main() {
    std::vector v{1, 2, 3, 4};
    auto pares = v | std::views::filter([](int n) { return n % 2 == 0; });
    for (int& n : pares) ++n;
    std::println("{}", v);
    std::println("{}", pares);
}
