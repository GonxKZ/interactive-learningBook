#include <forward_list>
#include <print>
#include <string>
#include <vector>

template <typename Posicion, typename Condicion>
Posicion buscar(Posicion desde, Posicion hasta, Condicion cumple) {
    while (desde != hasta && !cumple(*desde)) ++desde;
    return desde;
}

int main() {
    std::vector notas{5, 3, 9, 1};
    std::forward_list<std::string> nombres{"Ana", "Zoe", "Bruno"};
    char const letra[] = {'e', 's', 't', 'r', 'a', 't', 'o', 's'};

    auto nota = buscar(notas.begin(), notas.end(), [](int n) { return n > 5; });
    auto nombre = buscar(nombres.begin(), nombres.end(), [](auto& s) { return s.size() > 3; });
    char const* vocal = buscar(letra + 1, letra + 8, [](char c) { return c == 'a' || c == 'o'; });

    std::println("{} {} {}", *nota, *nombre, *vocal);
    std::println("{}", buscar(notas.begin(), notas.end(), [](int n) { return n > 10; }) == notas.end());
}
