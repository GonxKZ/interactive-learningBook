#include "generador.hpp"
#include <print>

// region: pares
generador<int> pares(int hasta) {
    for (int n = 0; n <= hasta; n += 2) co_yield n;
}
// endregion

int main() {
    for (auto lista = pares(6); lista.siguiente();) std::print("{} ", lista.valor());
    std::println("");
}
