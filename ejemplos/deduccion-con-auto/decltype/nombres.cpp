#include <print>
#include "tipo.hpp"

struct Punto { double x, y; };

int numero = 7;
int const& mirador = numero;
Punto const punto{1.5, 2.5};
double (*funcion)(int) = nullptr;

int main() {
    std::println("{}", tipo<decltype(numero)>());
    std::println("{}", tipo<decltype(mirador)>());
    std::println("{}", tipo<decltype(punto)>());
    std::println("{}", tipo<decltype(punto.x)>());
    std::println("{}", tipo<decltype(funcion)>());
}
