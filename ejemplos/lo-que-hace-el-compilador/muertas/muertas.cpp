#include "medir.hpp"
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <random>
#include <utility>
#include <vector>

struct Particula {
    float x, y, z;
    float vx, vy, vz;
    int viva;
    float masa;
};

// region: todas
[[gnu::noinline]] void mueve_todas(Particula* p, int n, float dt) {
    for (int i = 0; i < n; ++i) {
        p[i].x += p[i].vx * dt;
        p[i].y += p[i].vy * dt;
        p[i].z += p[i].vz * dt;
    }
}
// endregion

// region: vivas
[[gnu::noinline]] void mueve_las_vivas(Particula* p, int n, float dt) {
    for (int i = 0; i < n; ++i) {
        if (p[i].viva == 0) continue;
        p[i].x += p[i].vx * dt;
        p[i].y += p[i].vy * dt;
        p[i].z += p[i].vz * dt;
    }
}
// endregion

int main(int cuantos, char** argumentos) {
    const int n = std::atoi(argumentos[1]);
    std::mt19937 azar{7};
    std::vector<Particula> p(n);
    for (Particula& una : p) una = {0, 0, 0, 1, 1, 1, int(azar() % 2), 1};
    if (cuantos > 2 && std::strcmp(argumentos[2], "juntas") == 0) {
        // region: junta
        int vivas = 0;
        for (int i = 0; i < n; ++i)
            if (p[i].viva != 0) std::swap(p[i], p[vivas++]);
        // endregion
        fijar();
        std::printf("mueve_todas, solo con las vivas  %4.1f ciclos por partícula\n", por_vuelta(n, [&] {
            mueve_todas(p.data(), vivas, 0.01f);
            return p[0].x;
        }));
        return 0;
    }
    if (cuantos > 2) {  // una vez cada una, para contar instrucciones
        mueve_todas(p.data(), n, 0.01f);
        mueve_las_vivas(p.data(), n, 0.01f);
        return 0;
    }
    fijar();
    std::printf("mueve_todas      %4.1f ciclos por partícula\n", por_vuelta(n, [&] {
        mueve_todas(p.data(), n, 0.01f);
        return p[0].x;
    }));
    std::printf("mueve_las_vivas  %4.1f ciclos por partícula\n", por_vuelta(n, [&] {
        mueve_las_vivas(p.data(), n, 0.01f);
        return p[0].x;
    }));
}
