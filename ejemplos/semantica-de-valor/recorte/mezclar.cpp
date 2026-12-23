#include "figuras.hpp"

int main() {
    // region: mezclar
    Circulo grande{0, 0, 10};
    Circulo chico{5, 5, 1};
    Figura& f = chico;
    f = grande;
    std::println("chico está en ({}, {}) y su radio es {}", chico.x, chico.y, chico.radio);
    // endregion
}
