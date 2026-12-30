#include <cstdio>

#include "monticulo.hpp"

// Las casillas del array, con una raya donde empieza cada piso.
static void ensenar(const Monticulo<int>& m) {
    std::size_t empieza = 1;
    for (std::size_t i = 0; i < m.cuantos(); ++i) {
        if (i == empieza) {
            std::printf(" |");
            empieza = 2 * empieza + 1;
        }
        std::printf(" %d", m.casillas()[i]);
    }
    std::printf("\n");
}

int main(int argc, char**) {
    Monticulo<int> m;
    const int llegan[] = {31, 18, 40, 7, 25, 12, 60, 3, 45, 22, 9, 50};
    for (const int x : llegan) {
        m.meter(x);
        if (argc == 1) {
            std::printf("llega el %2d  ", x);
            ensenar(m);
        }
    }
    if (argc > 1) {
        std::printf("al empezar   ");
        ensenar(m);
        for (int i = 0; i < 4; ++i) {
            const int x = m.sacar();
            std::printf("sale el %2d   ", x);
            ensenar(m);
        }
    }
}
