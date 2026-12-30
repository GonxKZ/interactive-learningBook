#include <print>
#include <utility>
#include "tipo.hpp"

struct Punto { double x, y; };

#define FILA(e) std::println("{:<20}{:<16}{}", #e, \
    tipo<decltype(e)>(), tipo<decltype((e))>())

int main() {
    int numero = 7;
    Punto const punto{1.5, 2.5};

    std::println("{:<20}{:<16}{}", "e", "decltype(e)", "decltype((e))");
    FILA(numero);
    FILA(punto.x);
    FILA(std::move(numero));
    FILA(numero + 1);
    FILA(++numero);
    FILA(numero++);
    std::println("numero sigue valiendo {}", numero);
}
