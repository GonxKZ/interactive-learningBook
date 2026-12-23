#include <algorithm>
#include <iterator>
#include <print>
#include <ranges>

struct FinDeTexto {
    bool operator==(char const* p) const { return *p == '\0'; }
};

int main() {
    char const* saludo = "hola, mundo";
    auto coma = std::ranges::find(saludo, FinDeTexto{}, ',');
    std::println("{}", coma - saludo);
    std::println("{}", std::ranges::distance(saludo, FinDeTexto{}));

    for (int n : std::views::iota(1)) {
        if (n * n > 50) break;
        std::print("{} ", n * n);
    }
    std::println("");
}
