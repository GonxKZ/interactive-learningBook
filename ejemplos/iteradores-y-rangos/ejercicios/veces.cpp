#include <print>
#include <ranges>
#include <vector>

int main() {
    std::vector v{3, 1, 4, 1, 5, 9, 2, 6};
    int f = 0, g = 0;
    auto grande = [&](int n) { return ++f, n > 3; };
    auto doble = [&](int n) { return ++g, 2 * n; };
    for (int n : v | std::views::filter(grande) |
                     std::views::transform(doble) | std::views::take(2))
        std::print("{} ", n);
    std::println("f {} g {}", f, g);
}
