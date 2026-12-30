#include <print>
#include <ranges>
#include <vector>

template <typename F, typename Lista>
auto aplicar(F f, Lista& lista) { return f(lista); }

int main() {
    std::vector notas{7, 9, 4};
    auto donde = std::ranges::begin;
    std::println("{} {}", *donde(notas), aplicar(std::ranges::size, notas));
    std::println("{}", sizeof(std::ranges::begin));
#ifdef FUNCION
    aplicar(std::begin, notas);
#endif
}
