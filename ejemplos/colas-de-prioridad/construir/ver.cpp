#include <cstdio>

#include "construir.hpp"

static void ensenar(const std::vector<int>& t) {
    std::size_t empieza = 1;
    for (std::size_t i = 0; i < t.size(); ++i) {
        if (i == empieza) {
            std::printf(" |");
            empieza = 2 * empieza + 1;
        }
        std::printf(" %2d", t[i]);
    }
    std::printf("\n");
}

int main() {
    std::vector<int> t{15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1};
    std::printf("al empezar          ");
    ensenar(t);
    std::size_t total = 0;
    for (std::size_t i = t.size() / 2; i-- > 0;) {
        const std::size_t cambios = bajar(t, i, t.size());
        total += cambios;
        std::printf("casilla %zu, baja %zu   ", i, cambios);
        ensenar(t);
    }
    std::printf("%zu intercambios para %zu números\n", total, t.size());
}
