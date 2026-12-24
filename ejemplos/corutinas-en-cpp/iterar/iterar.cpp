#include "generador.hpp"
#include <print>

// region: iterar
generador<int> pares(int hasta) {
    for (int n = 0; n <= hasta; n += 2) co_yield n;
}

int main() {
    for (int n : pares(6)) std::print("{} ", n);
    std::println("");
}
// endregion
