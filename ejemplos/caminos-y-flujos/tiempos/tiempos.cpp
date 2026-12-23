#include <algorithm>
#include <cstdio>
#include <numeric>

#include "ciudad.hpp"

/** Los ciclos que ha hecho este núcleo, lo mismo que cuenta `perf`. RDPRU los lee en los procesadores Zen. */
std::uint64_t ciclos() {
    std::uint32_t bajos, altos;
    __asm__ volatile("rdpru" : "=a"(bajos), "=d"(altos) : "c"(1));
    return static_cast<std::uint64_t>(altos) << 32 | bajos;
}

// region: reloj
/** La misma ciudad, que apunta la hora cada 4096 esquinas cerradas. */
struct ConReloj : Ciudad {
    using Ciudad::Ciudad;
    mutable std::vector<std::uint64_t> horas;
    mutable std::size_t llamadas = 0;

    template <class Ver>
    void calles(Esquina v, Ver ver) const {
        if (llamadas++ % 4096 == 0) horas.push_back(ciclos());
        Ciudad::calles(v, ver);
    }
};

/** De cada tramo de 4096 se queda la tanda más rápida, y así no cuenta lo que hagan otros programas entre medias. */
template <class Falta>
double por_esquina(const ConReloj& ciudad, Esquina origen, Esquina destino, Falta falta, std::size_t& cerradas) {
    std::vector<std::uint64_t> mejor;
    for (int tanda = 0; tanda < 9; ++tanda) {
        ciudad.horas.clear(), ciudad.llamadas = 0;
        cerradas = buscar(ciudad, origen, destino, falta).cerradas;
        std::adjacent_difference(ciudad.horas.begin(), ciudad.horas.end(), ciudad.horas.begin());
        if (mejor.empty()) mejor = ciudad.horas;
        for (std::size_t i = 0; i < mejor.size(); ++i) mejor[i] = std::min(mejor[i], ciudad.horas[i]);
    }
    return static_cast<double>(std::accumulate(mejor.begin() + 1, mejor.end(), std::uint64_t{0})) / 4096 / (mejor.size() - 1);
}
// endregion

/** Las veces que se mete algo en la cola por cada esquina que se cierra. */
template <class Falta>
double metidas(const Ciudad& ciudad, Esquina origen, Esquina destino, Falta falta) {
    std::size_t veces = 0;
    const Viaje v = buscar(ciudad, origen, destino, [&](Esquina x) { return ++veces, falta(x); });
    return static_cast<double>(veces) / v.cerradas;
}

int main() {
    constexpr std::uint32_t LADO = 2048;
    const ConReloj ciudad(LADO, LADO, 10u, 20u, 19u);
    const Esquina a = LADO * 512 + 512, b = LADO * 1536 + 1536;
    std::puts("            cerradas  ciclos por cerrada  metidas por cerrada  ciclos en total");
    const auto medir = [&](const char* nombre, Esquina destino, auto falta) {
        std::size_t cerradas = 0;
        const double c = por_esquina(ciudad, a, destino, falta, cerradas);
        std::printf("%-10s  %8zu  %18.0f  %19.2f  %11.0f mill.\n", nombre, cerradas, c, metidas(ciudad, a, destino, falta),
                    c * cerradas / 1e6);
    };
    medir("Dijkstra", b, [](Esquina) { return 0u; });
    medir("con cota", b, [&](Esquina v) { return ciudad.manzanas(v, b) == NUNCA ? 1u : 0u; });
    medir("A*", b, [&](Esquina v) { return ciudad.minimo * ciudad.manzanas(v, b); });
}
