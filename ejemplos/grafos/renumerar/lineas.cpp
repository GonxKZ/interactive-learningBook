#include <cstdio>
#include <memory>
#include <string_view>
#include <utility>

#include "azar.hpp"

/** Una caché con ocho sitios por conjunto. Dice 1 si ha tenido que traer la línea. */
template <int KIB>
struct Cache {
    std::uint64_t lineas[KIB * 2][8] = {};
    std::uint64_t mirar(std::uint64_t linea) {
        std::uint64_t anterior = linea;
        for (std::uint64_t& sitio : lineas[linea % (KIB * 2)]) {
            const std::uint64_t estaba = std::exchange(sitio, anterior);
            if (estaba == linea) return 0;
            anterior = estaba;
        }
        return 1;
    }
};

/** Las dos primeras de este procesador, y las líneas que han traído. */
struct Memoria {
    Cache<32> l1;
    Cache<1024> l2;
    std::uint64_t a_l1 = 0, a_l2 = 0;
    void mirar(const std::uint32_t& x) {
        const std::uint64_t linea = reinterpret_cast<std::uintptr_t>(&x) / 64;
        if (l1.mirar(linea) == 1) ++a_l1, a_l2 += l2.mirar(linea);
    }
};

void contar(const char* que, const Grafo& g, std::uint32_t origen) {
    const auto memoria = std::make_unique<Memoria>();
    std::vector<std::uint32_t> lejos(g.inicio.size() - 1, SIN_VER), cola(lejos.size());
    std::size_t entran = 0;
    lejos[origen] = 0;
    cola[entran++] = origen;
    for (std::size_t sale = 0; sale < entran; ++sale) {
        const std::uint32_t v = cola[sale];
        memoria->mirar(cola[sale]);
        memoria->mirar(g.inicio[v]);
        memoria->mirar(g.inicio[v + 1]);
        memoria->mirar(lejos[v]);
        for (std::uint32_t k = g.inicio[v]; k < g.inicio[v + 1]; ++k) {
            const std::uint32_t w = g.vecinos[k];
            memoria->mirar(g.vecinos[k]);
            memoria->mirar(lejos[w]);
            if (lejos[w] != SIN_VER) continue;
            lejos[w] = lejos[v] + 1;
            memoria->mirar(cola[entran]);
            cola[entran++] = w;
        }
    }
    const double miles = static_cast<double>(g.vecinos.size()) / 1000;
    std::printf("%-20s  %13.0f  %12.0f\n", que, memoria->a_l1 / miles, memoria->a_l2 / miles);
}

int main(int, char** palabras) {
    const bool ciudad = palabras[1] == std::string_view("ciudad");
    const Grafo g = ciudad ? por_filas(2048) : parejas_al_azar(1 << 21, 1 << 23);
    const std::vector<std::uint32_t> azar = al_azar(g.inicio.size() - 1), niveles = por_niveles(g, 0);
    std::puts("cada mil aristas      líneas a la L1  a la L2 (de 1 MiB)");
    if (ciudad) contar("por filas", g, 0);
    contar("al azar", renumerar(g, azar), azar[0]);
    contar("por niveles", renumerar(g, niveles), niveles[0]);
}
