#include <cstdio>
#include <ctime>

#include "ciudad.hpp"

/** Los ciclos que ha hecho este núcleo, lo mismo que cuenta `perf`. RDPRU los lee en los procesadores Zen. */
std::uint64_t ciclos() {
    std::uint32_t bajos, altos;
    __asm__ volatile("rdpru" : "=a"(bajos), "=d"(altos) : "c"(1));
    return static_cast<std::uint64_t>(altos) << 32 | bajos;
}

double milisegundos() {
    timespec t;
    clock_gettime(CLOCK_PROCESS_CPUTIME_ID, &t);
    return t.tv_sec * 1e3 + t.tv_nsec / 1e6;
}

int main() {
    constexpr std::uint32_t LADO = 2048;
    const Grafo filas = por_filas(LADO);
    const std::size_t n = filas.inicio.size() - 1;
    const std::vector<std::uint32_t> azar = al_azar(n), niveles = por_niveles(filas, 0);

    std::printf("%zu esquinas y %zu aristas, contando las dos direcciones\n", n, filas.vecinos.size());
    std::printf("numeradas        milisegundos  ciclos por arista  suma de distancias\n");
    const auto medir = [&](const char* nombre, const Grafo& g, std::uint32_t origen) {
        double tiempo = 1e9, vueltas = 1e18;
        std::uint64_t suma = 0;
        for (int tanda = 0; tanda < 7; ++tanda) {
            const double t = milisegundos();
            const std::uint64_t c = ciclos();
            const std::vector<std::uint32_t> lejos = distancias(g, origen);
            vueltas = std::min(vueltas, static_cast<double>(ciclos() - c));
            tiempo = std::min(tiempo, milisegundos() - t);
            suma = std::accumulate(lejos.begin(), lejos.end(), std::uint64_t{0});
        }
        std::printf("%-15s  %12.0f  %17.1f  %18llu\n", nombre, tiempo, vueltas / g.vecinos.size(),
                    static_cast<unsigned long long>(suma));
    };
    medir("por filas", filas, 0);
    medir("al azar", renumerar(filas, azar), azar[0]);
    medir("por niveles", renumerar(filas, niveles), niveles[0]);
}
