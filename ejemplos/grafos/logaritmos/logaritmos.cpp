#include <cmath>
#include <cstdio>

// region: veces
/** Cuántas veces hay que hacer el logaritmo hasta llegar a 2. Se le da ya hecho el primero. */
int estrella(double logaritmo) {
    int veces = 1;
    for (; logaritmo > 2; logaritmo = std::log2(logaritmo)) ++veces;
    return veces;
}

/** Y cuántas veces hay que hacer eso hasta llegar a 2. */
int dos_estrellas(double logaritmo) {
    int veces = 1;
    for (int cuantas = estrella(logaritmo); cuantas > 2; cuantas = estrella(std::log2(cuantas))) ++veces;
    return veces;
}
// endregion

int main() {
    const struct {
        const char* que;
        double logaritmo;
    } filas[]{{"mil                    ", std::log2(1e3)},
              {"un millón              ", std::log2(1e6)},
              {"un billón              ", std::log2(1e12)},
              {"un 1 con 80 ceros      ", std::log2(1e80)},
              {"un 1 con 19 728 ceros  ", 65536}};
    std::puts("elementos                 log₂ n   log*   log**");
    for (const auto& [que, logaritmo] : filas)
        std::printf("%s  %7.1f  %5d  %6d\n", que, logaritmo, estrella(logaritmo), dos_estrellas(logaritmo));
}
