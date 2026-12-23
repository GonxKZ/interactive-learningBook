#include "medir.hpp"
#include <cstdio>
#include <cstring>
#include <vector>

struct Particulas {
    std::vector<float> x, y, vx, vy;
};

// region: mueve
[[gnu::noinline]] void mueve(Particulas& p, float dt) {
    for (std::size_t i = 0; i < p.x.size(); ++i) {
        p.x[i] += p.vx[i] * dt;
        p.y[i] += p.vy[i] * dt;
    }
}
// endregion

// region: tocan
[[gnu::noinline]] int tocan_el_suelo(const Particulas& p, float suelo) {
    int tocan = 0;
    for (std::size_t i = 0; i < p.y.size(); ++i)
        if (p.y[i] < suelo) ++tocan;
    return tocan;
}
// endregion

int main(int cuantos, char** argumentos) {
    fijar();
    const std::vector<float> unos(4096, 1.0f);
    Particulas p{unos, unos, unos, unos};
    for (int i = 1; i < cuantos; ++i) {
        if (std::strcmp(argumentos[i], "mueve") == 0)
            std::printf("mueve           %.1f ciclos por partícula\n", por_vuelta(4096, [&] {
                mueve(p, 0.01f);
                return p.x[0];
            }));
        else
            std::printf("tocan_el_suelo  %.1f ciclos por partícula\n",
                        por_vuelta(4096, [&] { return tocan_el_suelo(p, 0.5f); }));
    }
}
