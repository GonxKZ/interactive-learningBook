#include <print>
#include <ranges>
#include <vector>

int main() {
    std::vector v{1, 2, 3, 4, 5, 6};
    int veces = 0;
    auto cuadrado = [&](int n) { return ++veces, n * n; };
    auto grande = [](int n) { return n > 10; };

    for (int n : v | std::views::transform(cuadrado) |
                     std::views::filter(grande))
        std::print("{} ", n);
    std::println("con {} cuadrados", veces);
}
