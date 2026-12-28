#include <cstdio>
#include "en-serie.hpp"

int main() {
    Camara camara;
    for (int f = 0; f < FOTOS; ++f) {
        std::vector<Punto> e = buscar(camara.foto(f), camara.oscura);
        std::printf("foto %d  %3zu estrellas, la primera en (%d, %d)\n", f, e.size(), e[0].x, e[0].y);
    }
}
