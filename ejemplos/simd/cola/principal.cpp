#include "medir.hpp"
#include <cstdio>

void suma_escalada(float* __restrict__ y, const float* __restrict__ x, float a, int n);

// Se escribe en 64 sitios distintos por turnos. Con uno solo, cada llamada tendría que esperar a la escritura anterior.
alignas(64) static float x[128], y[64][128];

int main(int, char** v) {
    fijar();
    std::printf("%s", v[1]);
    for (int n : {1, 4, 8, 15, 16, 17, 31, 32, 100}) {
        const double tarda = por_vuelta(640, [&] {
            for (int k = 0; k < 640; ++k) suma_escalada(y[k % 64], x, 2.0f, n);
            return y[0][0];
        });
        std::printf("%6.0f", tarda);
    }
    std::puts("");
}
