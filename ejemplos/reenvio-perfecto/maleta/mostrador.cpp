#include "maleta.hpp"
#include <utility>

template <typename T>
void mostrador(T const& maleta) { facturar(maleta); }

int main() {
    Maleta roja, azul;
    facturar(std::move(roja));
    mostrador(std::move(azul));
}
