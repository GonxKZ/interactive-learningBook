#include "medir.hpp"
#include <cstdio>
#include <vector>

void empuja(float* vx, const float* viento, int n);
void empuja_restrict(float* __restrict vx, const float* __restrict viento, int n);
void empuja_con_copia(float* vx, const float* viento, int n);

int main(int cuantos, char**) {
    if (cuantos == 1) {
        // region: mismo-sitio
        float vx[6] = {1, 1, 1, 1, 1, 1};
        empuja(vx, &vx[0], 6);
        for (float v : vx) std::printf("%g ", v);
        // endregion
        std::puts("");
        return 0;
    }
    fijar();
    std::vector<float> vx(4096);
    const float viento = 0.5f;
    auto medir = [&](const char* nombre, auto funcion) {
        std::printf("%-17s %.1f ciclos por partícula\n", nombre, por_vuelta(4096, [&] {
            funcion(vx.data(), &viento, 4096);
            return vx[0];
        }));
    };
    medir("empuja", empuja);
    medir("empuja_restrict", empuja_restrict);
    medir("empuja_con_copia", empuja_con_copia);
}
