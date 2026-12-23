#include <algorithm>
#include <atomic>
#include <print>

#include "dibujo.h"
#include "equipo.h"

// region: altura
thread_local int abiertas = 0;  // llamadas sin acabar en esta pila
std::atomic<int> mas_abiertas{0};

void dibuja(Equipo<>& equipo, int desde, int hasta) {
    ++abiertas;
    int antes = mas_abiertas;
    while (antes < abiertas &&
           !mas_abiertas.compare_exchange_weak(antes, abiertas)) {
    }
    if (hasta - desde == 1) {
        volatile long guarda = pinta(desde, 0, lado);
        (void)guarda;
    } else {
        const int medio = desde + (hasta - desde) / 2;
        equipo.las_dos([&] { dibuja(equipo, desde, medio); },
                       [&] { dibuja(equipo, medio, hasta); });
    }
    --abiertas;
}
// endregion

int main() {
    std::println("hilos  llamadas en la pila más alta");
    for (int hilos : {1, 8}) {
        mas_abiertas = 0;
        Equipo<> equipo(hilos);
        for (int vez = 0; vez < 20; ++vez) dibuja(equipo, 0, lado);
        std::println("{:>5}  {:>8}", hilos, mas_abiertas.load());
    }
}
