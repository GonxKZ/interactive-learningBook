#include "generador.hpp"
#include <print>
#include <stdexcept>

// region: roto
generador<int> cocientes(int dividendo) {
    for (int divisor = 2;; divisor--) {
        if (divisor == 0) throw std::domain_error("no se puede dividir entre cero");
        co_yield dividendo / divisor;
    }
}

int main() {
    auto lista = cocientes(12);
    for (int vuelta = 1; vuelta <= 4; vuelta++) {
        try {
            if (lista.siguiente())
                std::println("{}: {}", vuelta, lista.valor());
            else
                std::println("{}: no hay más", vuelta);
        } catch (const std::domain_error &fallo) {
            std::println("{}: {}", vuelta, fallo.what());
            break;
        }
    }
}
// endregion
