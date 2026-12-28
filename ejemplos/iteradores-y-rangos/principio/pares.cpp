#include <print>
#include <ranges>
#include <vector>

int main() {
    std::vector v{1, 2, 3, 4, 5, 6};
    auto par = [](int n) {
        std::print("par({}) ", n);
        return n % 2 == 0;
    };
    auto cuadrado = [](int n) {
        std::print("cuadrado({}) ", n);
        return n * n;
    };

    auto vista =
        v | std::views::filter(par) | std::views::transform(cuadrado);
    std::println("lista");
    for (int n : vista) std::println("= {}", n);
}
