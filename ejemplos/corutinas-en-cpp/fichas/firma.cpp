#include "generador.hpp"
#include <print>

// region: firma
generador<int> pares(int hasta);
generador<int> primeros_pares();

int main() {
    for (auto lista = pares(6); lista.siguiente();) std::print("{} ", lista.valor());
    for (auto lista = primeros_pares(); lista.siguiente();) std::print("{} ", lista.valor());
    std::println("");
}

generador<int> pares(int hasta) {
    for (int n = 0; n <= hasta; n += 2) co_yield n;
}

generador<int> primeros_pares() { return pares(4); }  // esta no es una corutina
// endregion
