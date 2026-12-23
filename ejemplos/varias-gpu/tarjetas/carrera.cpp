#include <cstdio>
#include <random>

#include "colectivas.h"

using Manera = void (*)(Tarjeta<float> &, std::span<float>);

/** Cada una recibe lo de todas y suma por su cuenta, empezando por lo suyo. */
void cada_una_por_su_cuenta(Tarjeta<float> &t, std::span<float> x) {
    const std::vector<float> mio(x.begin(), x.end());
    for (int lejos = 1; lejos < t.cuantas; lejos++)
        sumar(x, t.cambiar((t.yo + lejos) % t.cuantas, mio, (t.yo + t.cuantas - lejos) % t.cuantas));
}

struct Resultado {
    double microsegundos;
    double megabytes;  // los que manda la que más manda
    int distintos;  // números que no son iguales, bit a bit, en todas
};

Resultado probar(int cuantas, size_t numeros, Enlace enlace, Manera manera) {
    std::vector<std::vector<float>> x(cuantas);
    for (int i = 0; i < cuantas; i++) {
        std::minstd_rand azar(i + 1);
        std::uniform_real_distribution<float> entre(-1, 1);
        for (size_t j = 0; j < numeros; j++) x[i].push_back(entre(azar));
    }
    const auto tarjetas = en_todas<float>(cuantas, enlace, [&](auto &t) { manera(t, x[t.yo]); });
    Resultado r{0, 0, 0};
    for (const auto &t : tarjetas) {
        r.microsegundos = std::max(r.microsegundos, t.hora);
        r.megabytes = std::max(r.megabytes, t.bytes / 1e6);
    }
    for (size_t j = 0; j < numeros; j++)
        r.distintos += std::any_of(x.begin(), x.end(), [&](const auto &suya) { return suya[j] != x[0][j]; });
    return r;
}

int main() {
    constexpr int CUANTAS = 8;
    constexpr Enlace PCIE{10, 13.4};
    const struct {
        const char *nombre;
        Manera manera;
    } maneras[] = {{"todas a la 0", allreduce_con_jefa<float>},
                   {"arbol", allreduce_en_arbol<float>},
                   {"anillo", allreduce_en_anillo<float>}};
    std::printf("%d tarjetas, 10 us por mensaje y 13.4 GB/s\n\n%14s", CUANTAS, "");
    for (auto [nombre, _] : maneras) std::printf(" %14s", nombre);
    std::printf("\n");
    for (size_t kib : {4, 64, 1024, 16384}) {
        std::printf("%10zu KiB", kib);
        for (auto [_, manera] : maneras) {
            const Resultado r = probar(CUANTAS, kib * 256, PCIE, manera);
            std::printf(" %11.0f us", r.microsegundos);
            if (r.distintos > 0) return 1;
        }
        std::printf("\n");
    }
    std::printf("\nMB que manda la que mas manda, con 16384 KiB en cada una\n%14s", "");
    for (auto [_, manera] : maneras) std::printf(" %11.1f MB", probar(CUANTAS, 16384 * 256, PCIE, manera).megabytes);
    std::printf("\n");
    const Resultado r = probar(CUANTAS, 1 << 20, PCIE, cada_una_por_su_cuenta);
    std::printf("\nsi cada una suma por su cuenta, %d de %d resultados no son iguales en todas\n", r.distintos, 1 << 20);
}
