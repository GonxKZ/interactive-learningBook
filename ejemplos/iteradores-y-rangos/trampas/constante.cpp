#include <print>
#include <ranges>
#include <vector>

void escribir(auto const& rango) {
    for (int n : rango) std::print("{} ", n);
    std::println("");
}

int main() {
    std::vector v{1, 2, 3, 4};
    escribir(v | std::views::transform([](int n) { return n * n; }));
    escribir(v | std::views::filter([](int n) { return n % 2 == 0; }));
}
