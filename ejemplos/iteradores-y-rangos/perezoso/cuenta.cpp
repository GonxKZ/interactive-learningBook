#include <algorithm>
#include <print>
#include <ranges>
#include <vector>

int main() {
    std::vector<int> v(1000);
    std::ranges::copy(std::views::iota(1, 1001), v.begin());
    int preguntas = 0, cuentas = 0;
    auto par = [&](int n) { return ++preguntas, n % 2 == 0; };
    auto cuadrado = [&](int n) { return ++cuentas, n * n; };

    auto vista = v | std::views::filter(par) |
                 std::views::transform(cuadrado) | std::views::take(3);
    std::println("creada:     {} y {}", preguntas, cuentas);
    std::println("{}", vista);
    std::println("recorrida:  {} y {}", preguntas, cuentas);
    std::println("{}", vista);
    std::println("otra vez:   {} y {}", preguntas, cuentas);
}
