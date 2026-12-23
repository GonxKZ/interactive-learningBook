#include <print>
#include <set>

int main() {
    // C++17
    auto cuadrado = [](int n) { return n * n; };
    static_assert(cuadrado(4) == 16);

    // C++20
    std::set<int, decltype([](int a, int b) { return a > b; })> de_mayor;
    de_mayor = {3, 9, 5};
    auto siempre_antes = [](int n) consteval { return n * n; };
    constexpr int dieciseis = siempre_antes(4);

    // C++23
    auto triple = [](int n) static { return 3 * n; };
    auto factorial = [](this auto const& yo, int n) -> int {
        return n < 2 ? 1 : n * yo(n - 1);
    };

    std::println("{} {}", de_mayor, dieciseis);
    std::println("{} {}", triple(4), factorial(10));
}
