// Un fotograma, y lo que pasa por cada flecha del dibujo.
#include <cstdio>
#include "particulas.hpp"

struct Flecha {
    long llamadas = 0, bytes = 0;
    void cruza(long de_ida, long de_vuelta) {
        ++llamadas;
        bytes += de_ida + de_vuelta;
    }
};

constexpr int LADO = 32;

int main() {
    std::vector<Vec> p = mil_particulas(), f(p.size());
    Flecha a_rejilla, a_fuerzas, a_dibujo;

    std::vector<std::vector<int>> celdas(LADO * LADO);
    for (int i = 0; i < int(p.size()); ++i) celdas[int(p[i].y) * LADO + int(p[i].x)].push_back(i);
    auto cerca = [&](Vec v) {
        std::vector<int> salen;
        for (int y = int(v.y) - 1; y <= int(v.y) + 1; ++y)
            for (int x = int(v.x) - 1; x <= int(v.x) + 1; ++x)
                if (x >= 0 && y >= 0 && x < LADO && y < LADO)
                    for (int j : celdas[y * LADO + x]) salen.push_back(j);
        a_rejilla.cruza(sizeof v, long(salen.size() * sizeof(int)));
        return salen;
    };

    // region: fotograma
    for (int i = 0; i < int(p.size()); ++i)
        for (int j : cerca(p[i])) {
            if (i == j) continue;
            Vec empuje = fuerza(p[i], p[j]);
            a_fuerzas.cruza(2 * sizeof(Vec), sizeof(Vec));
            f[i].x += empuje.x, f[i].y += empuje.y;
        }
    a_dibujo.cruza(long(p.size() * sizeof(Vec)), 0);
    // endregion

    std::printf("mundo a        llamadas      bytes\n");
    std::printf("  rejilla     %9ld  %9ld\n", a_rejilla.llamadas, a_rejilla.bytes);
    std::printf("  fuerzas     %9ld  %9ld\n", a_fuerzas.llamadas, a_fuerzas.bytes);
    std::printf("  dibujo      %9ld  %9ld\n", a_dibujo.llamadas, a_dibujo.bytes);
}
