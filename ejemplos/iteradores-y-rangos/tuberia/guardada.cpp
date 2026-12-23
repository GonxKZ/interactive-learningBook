#include <array>
#include <print>
#include <ranges>
#include <vector>

int main() {
    auto par = [](int n) { return n % 2 == 0; };
    auto tres_pares = std::views::filter(par) | std::views::take(3);
    std::vector v{1, 2, 4, 5, 6, 8};
    std::array a{10, 11, 12};
    std::println("{} {}", v | tres_pares, a | tres_pares);
}
