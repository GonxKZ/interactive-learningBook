#include <iostream>

struct Mapa { int celdas[64] = {}; };
struct Reloj { double paso = 0.01; };
struct Azar { unsigned semilla = 7; };

// region: antes
bool simular(int vueltas) {
    Mapa* mapa = new Mapa;
    Reloj* reloj = new Reloj;
    if (vueltas < 0) {
        delete mapa;
        return false;
    }
    Azar* azar = new Azar;
    for (int i = 0; i < vueltas; ++i) {
        azar->semilla = azar->semilla * 48271u % 2147483647u;
        ++mapa->celdas[azar->semilla % 64];
        if (mapa->celdas[0] > 3) return false;
    }
    delete azar;
    delete reloj;
    delete mapa;
    return true;
}
// endregion

int main() {
    std::cout << simular(-1) << std::endl;
    std::cout << simular(1000) << std::endl;
}
