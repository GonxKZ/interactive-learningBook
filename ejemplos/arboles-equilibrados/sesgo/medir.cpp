#include <algorithm>
#include <cmath>
#include <cstdio>
#include <map>
#include <random>
#include <vector>

#include "medir.hpp"
#include "splay.hpp"

// region: consultas
// La clave más pedida sale con probabilidad proporcional a 1, la segunda a 1/2^s, la tercera a 1/3^s…
// Con s = 0 salen todas por igual.
std::vector<Clave> consultas(const std::vector<Clave>& claves, double s, std::size_t cuantas) {
    std::vector<double> hasta(claves.size());
    double suma = 0;
    for (std::size_t i = 0; i < claves.size(); ++i) hasta[i] = suma += std::pow(double(i + 1), -s);
    std::mt19937_64 azar(1985);
    std::uniform_real_distribution<double> punto(0, suma);
    std::vector<Clave> piden(cuantas);
    for (Clave& k : piden) k = claves[std::size_t(std::ranges::lower_bound(hasta, punto(azar)) - hasta.begin())];
    return piden;
}
// endregion

template <class Buscar>
double ciclos_por_busqueda(const std::vector<Clave>& piden, Buscar buscar) {
    const std::uint64_t antes = ciclos();
    for (Clave k : piden) {
        usar(buscar(k));
        asm volatile("lfence");
    }
    return double(ciclos() - antes) / double(piden.size());
}

int main() {
    fijar();
    std::puts("  claves     s   giros   splay   std::map");
    for (std::size_t n : {std::size_t{1} << 14, std::size_t{1} << 20}) {
        std::mt19937_64 azar(2026);
        std::vector<Clave> claves(n);
        for (Clave& k : claves) k = azar();
        std::vector<Clave> por_fama = claves;  // que las más pedidas no sean las primeras en entrar
        std::ranges::shuffle(por_fama, azar);
        std::map<Clave, Clave> mapa;
        for (Clave k : claves) mapa.emplace(k, k);
        for (double s : {0.0, 1.0, 1.5, 2.0}) {
            const std::vector<Clave> piden = consultas(por_fama, s, 400'000);
            Splay splay;
            for (Clave k : claves) splay.insertar(k);
            ciclos_por_busqueda(piden, [&](Clave k) { return splay.buscar(k); });  // que coja la forma
            splay.giros = 0;
            double de_splay = 1e9, de_mapa = 1e9;
            for (int tanda = 0; tanda < 5; ++tanda) {
                de_splay = std::min(de_splay, ciclos_por_busqueda(piden, [&](Clave k) { return splay.buscar(k); }));
                de_mapa = std::min(de_mapa, ciclos_por_busqueda(piden, [&](Clave k) { return mapa.find(k)->second; }));
            }
            std::printf("%8zu %5.1f %7.1f %7.0f %10.0f\n", n, s, double(splay.giros) / 5 / double(piden.size()),
                        de_splay, de_mapa);
        }
    }
}
