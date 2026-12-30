#include <print>

#include "gruas.hpp"

int main() {
    Puerto p = monta();
    const int torre = 1, gancho = 5, caja = 6;
    for (int i = 0; i < int(p.size()); ++i) mundo(p, i);
    std::println("la caja está en x = {}", mundo(p, caja).m[3]);

    // region: olvida
    mueve(p, torre, lleva(10, 5, 0));  // la torre avanza diez metros
    std::println("tras mover la torre, {}", mundo(p, caja).m[3]);
    p[gancho].suya = lleva(3, 5, 4);  // el gancho, tres, y sin avisar
    std::println("tras mover el gancho, {}", mundo(p, caja).m[3]);
    mueve(p, torre, lleva(11, 5, 0));  // la torre, uno más
    std::println("y tras otro metro de torre, {}", mundo(p, caja).m[3]);
    // endregion
}
