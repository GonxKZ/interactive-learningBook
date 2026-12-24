#include "generador.hpp"
#include <print>
#include <vector>

// region: captura
generador<int> dobles(std::vector<int> numeros) {
    auto recorre = [numeros]() -> generador<int> {
        for (int n : numeros) co_yield 2 * n;
    };
    return recorre();
}

int main() {
    auto lista = dobles({1, 2, 3});
    while (lista.siguiente()) std::print("{} ", lista.valor());
    std::println("");
}
// endregion
