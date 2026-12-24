// Cuántos números tienen en común dos conjuntos, de dos maneras.
#include <algorithm>
#include <bit>
#include <cstdint>
#include <cstdio>
#include <random>
#include <vector>

#include "reloj.hpp"

using Numeros = std::vector<std::uint32_t>;

// region: trozos
struct Trozo {
    std::uint32_t alto;
    std::vector<std::uint16_t> lista;   // hasta 4096 números
    std::vector<std::uint64_t> mapa;    // o 1024 palabras
};

static std::vector<Trozo> en_trozos(const Numeros& numeros) {
    std::vector<Trozo> sale;
    for (auto a = numeros.begin(); a != numeros.end();) {
        Trozo t{*a >> 16, {}, {}};
        const auto b = std::upper_bound(a, numeros.end(), *a | 0xffff);
        if (b - a <= 4096) {
            for (; a != b; ++a) t.lista.push_back(*a & 0xffff);
        } else {
            t.mapa.resize(1024);
            for (; a != b; ++a)
                t.mapa[*a % 65536 / 64] |= std::uint64_t{1} << *a % 64;
        }
        sale.push_back(std::move(t));
    }
    return sale;
}
// endregion

// region: dos-mapas
static std::size_t dos_mapas(const Trozo& a, const Trozo& b) {
    std::size_t van = 0;
    for (std::size_t i = 0; i < 1024; ++i)
        van += std::popcount(a.mapa[i] & b.mapa[i]);
    return van;
}
// endregion

// region: dos-listas
// Avanza en la que va por detrás. Como en `mezclar` dos listas en orden.
static std::size_t dos_listas(const auto& a, const auto& b) {
    std::size_t van = 0;
    for (std::size_t i = 0, j = 0; i < a.size() && j < b.size();) {
        const auto x = a[i], y = b[j];
        van += x == y;
        i += x <= y;
        j += y <= x;
    }
    return van;
}
// endregion

static std::size_t comunes(const std::vector<Trozo>& a,
                           const std::vector<Trozo>& b) {
    std::size_t van = 0;
    for (std::size_t i = 0, j = 0; i < a.size() && j < b.size();) {
        if (a[i].alto != b[j].alto) {
            a[i].alto < b[j].alto ? ++i : ++j;
            continue;
        }
        const Trozo &x = a[i++], &y = b[j++];
        if (x.lista.empty() && y.lista.empty()) {
            van += dos_mapas(x, y);
        } else if (x.mapa.empty() && y.mapa.empty()) {
            van += dos_listas(x.lista, y.lista);
        } else {
            const auto& mapa = x.mapa.empty() ? y.mapa : x.mapa;
            for (auto n : x.mapa.empty() ? x.lista : y.lista)
                van += mapa[n / 64] >> n % 64 & 1;
        }
    }
    return van;
}

int main() {
    std::mt19937 azar(4096);
    std::puts("uno de cada     números   comunes"
              "   ciclos: listas   trozos");
    for (unsigned cada : {2u, 8u, 15u, 17u, 100u, 1000u}) {
        Numeros a, b;
        for (std::uint32_t x = 0; x < 1u << 24; ++x) {
            if (azar() % cada == 0) a.push_back(x);
            if (azar() % cada == 0) b.push_back(x);
        }
        const auto ta = en_trozos(a), tb = en_trozos(b);
        std::size_t una = 0, otra = 0;
        const double listas = ciclos(9, [&] { una = dos_listas(a, b); });
        const double trozos = ciclos(9, [&] { otra = comunes(ta, tb); });
        if (una != otra) return 1;
        const auto n = static_cast<double>(a.size() + b.size());
        const auto centesimas = [&](double x) {
            const int c = static_cast<int>(100 * x / n + 0.5);
            std::printf("%6d,%02d", c / 100, c % 100);
        };
        std::printf("%11u %11zu %9zu        ", cada, a.size(), una);
        centesimas(listas);
        centesimas(trozos);
        std::puts("");
    }
}
