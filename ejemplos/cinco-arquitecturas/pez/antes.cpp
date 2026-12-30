#include <print>

#include "antes.hpp"

int main() {
    Pez pez;
    using enum Tecla;
    for (const Tecla t : {derecha, derecha, ninguna, ninguna, ninguna, ninguna}) {
        pez.actualiza(t, 6);
        std::print("{}{} ", pez.x(), pez.postura());
    }
    std::println("\nsuena: {}", pez.altavoz());
}
