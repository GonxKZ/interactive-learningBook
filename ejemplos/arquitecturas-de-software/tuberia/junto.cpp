#include <cstdio>
#include "filtros.hpp"

int main() {
    // region: junto
    Caja caja;
    for (int i = 0; i < 100'000; ++i) caja.mete(gira(genera(i)));
    // endregion
    std::printf("%g a %g, %g a %g\n", double(caja.x0), double(caja.x1), double(caja.y0), double(caja.y1));
}
