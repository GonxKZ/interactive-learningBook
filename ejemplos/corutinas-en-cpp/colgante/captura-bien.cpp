#include "generador.hpp"
#include <print>
#include <vector>

// region: captura
generador<int> dobles(std::vector<int> numeros) {
    auto recorre = [](std::vector<int> copia) -> generador<int> {
        for (int n : copia) co_yield 2 * n;
    };
    return recorre(numeros);
}
// endregion

int main() {
    auto lista = dobles({1, 2, 3});
    while (lista.siguiente()) std::print("{} ", lista.valor());
    std::println("");
}
