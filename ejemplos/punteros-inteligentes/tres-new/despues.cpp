#include <iostream>
#include <memory>

struct Mapa { int celdas[64] = {}; };
struct Azar { unsigned semilla = 7; };

// region: despues
bool simular(int vueltas) {
    auto mapa = std::make_unique<Mapa>();
    if (vueltas < 0) return false;
    Azar azar;
    for (int i = 0; i < vueltas; ++i) {
        azar.semilla = azar.semilla * 48271u % 2147483647u;
        ++mapa->celdas[azar.semilla % 64];
        if (mapa->celdas[0] > 3) return false;
    }
    return true;
}
// endregion

int main() {
    std::cout << simular(-1) << std::endl;
    std::cout << simular(1000) << std::endl;
}
