#include "unidades.h"

struct Particula {
    Metros x;
    MetrosPorSegundo v;
};

MetrosPorSegundo operator/(Metros d, Segundos t) { return {d.valor / t.valor}; }

void mover(Particula& p, Metros distancia, Segundos duracion) {
    p.v = distancia / duracion;
}

int main() {
    Particula p{{0}, {0}};
    mover(p, Segundos{2}, Metros{10});
}
