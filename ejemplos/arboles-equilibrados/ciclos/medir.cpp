#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <map>
#include <memory>
#include <random>
#include <vector>

#include "medir.hpp"

struct Mapa {
    std::map<long, long> t;
    long buscar(long k) const { return t.find(k)->second; }
};

struct Vector {
    std::vector<std::pair<long, long>> t;
    long buscar(long k) const {
        return std::ranges::lower_bound(t, k, {}, &std::pair<long, long>::first)->second;
    }
};

// region: medir
// Las primeras búsquedas solo llenan las cachés. La `lfence` separa cada una de la siguiente.
template <class Tabla>
double ciclos_por_busqueda(const Tabla& t, const std::vector<long>& claves) {
    const std::size_t calentar = claves.size() / 2;
    for (std::size_t i = 0; i < calentar; ++i) usar(t.buscar(claves[i]));
    const std::uint64_t antes = ciclos();
    for (std::size_t i = calentar; i < claves.size(); ++i) {
        usar(t.buscar(claves[i]));
        asm volatile("lfence");
    }
    return double(ciclos() - antes) / double(claves.size() - calentar);
}
// endregion

struct Nada {
    static long buscar(long k) { return k; }
};

struct Caso {
    std::size_t n;
    Mapa revuelto, ordenado, con_huecos;
    Vector vector;
    std::vector<long> al_azar, ocho;

    explicit Caso(std::size_t cuantas) : n(cuantas), al_azar(60'000), ocho(60'000) {
        std::mt19937_64 azar(2026);
        std::vector<long> claves(n);
        for (long& k : claves) k = long(azar() >> 1);
        for (long k : claves) revuelto.t.emplace(k, k);
        for (long& k : al_azar) k = claves[azar() % n];
        for (std::size_t i = 0; i < ocho.size(); ++i) ocho[i] = i < 8 ? claves[azar() % n] : ocho[i - 8];
        std::ranges::sort(claves);
        for (long k : claves) vector.t.emplace_back(k, k);
        if (n > 1 << 20) return;
        for (long k : claves) ordenado.t.emplace_hint(ordenado.t.end(), k, k);
        // region: huecos
        // También en orden, y cada ocho nodos se pide algo de otro tamaño, que no se usa ni se devuelve.
        for (std::size_t i = 0; i < n; ++i) {
            con_huecos.t.emplace_hint(con_huecos.t.end(), claves[i], claves[i]);
            if (i % 8 == 0) usar(std::malloc(1 + azar() % 200));
        }
        // endregion
    }

    void medir() const {
        auto fila = [&](const char* nombre, const auto& t) {
            std::printf("%zu %s %.1f %.1f\n", n, nombre, ciclos_por_busqueda(t, al_azar), ciclos_por_busqueda(t, ocho));
        };
        fila("nada", Nada{});
        fila("map", revuelto);
        fila("vector", vector);
        if (ordenado.t.empty()) return;
        fila("map-en-orden", ordenado);
        fila("map-con-huecos", con_huecos);
    }
};

int main() {
    fijar();
    std::vector<std::unique_ptr<Caso>> casos;
    for (int bits : {10, 14, 17, 20, 23}) casos.push_back(std::make_unique<Caso>(std::size_t{1} << bits));
    for (int tanda = 0; tanda < 15; ++tanda)
        for (const auto& caso : casos) caso->medir();
}
