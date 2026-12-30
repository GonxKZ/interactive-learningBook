#include <cstdio>
#include "filtros.hpp"

int main() {
    Caja caja;
    Vec p;
    while (std::scanf("%f %f", &p.x, &p.y) == 2) caja.mete(p);
    std::printf("%g a %g, %g a %g\n", double(caja.x0), double(caja.x1), double(caja.y0), double(caja.y1));
}
