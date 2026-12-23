#include "unidades.h"

#include <print>

struct Particula {
    Metros x;
    MetrosPorSegundo v;
    Segundos vida;
};

void mover(Particula& p, Segundos dt) {
    p.x = p.x + p.v * dt;
    p.vida = p.vida - dt;
}

int main() {
    Particula p{{0}, {3}, {5}};
    for (int paso = 0; paso < 10; ++paso)
        mover(p, Segundos{0.1});
    std::println("al cabo de un segundo está en {}", p.x.valor);
}
