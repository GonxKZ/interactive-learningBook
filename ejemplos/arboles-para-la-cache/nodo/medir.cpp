#include <algorithm>
#include <cstdio>
#include <memory>
#include <random>
#include <set>
#include <string>
#include <vector>

#include "arbol-csb.hpp"
#include "arbol-mas.hpp"
#include "medir.hpp"

struct Conjunto {
    std::set<int> t;
    void insertar(int x) { t.insert(x); }
    const int* buscar(int x) const { return &*t.lower_bound(x); }
};

template <class Arbol>
double ciclos_por_insercion(Arbol& t, const std::vector<int>& claves) {
    const std::uint64_t antes = ciclos();
    for (int x : claves) t.insertar(x);
    return double(ciclos() - antes) / double(claves.size());
}

// region: medir
// Las primeras búsquedas solo llenan las cachés. La `lfence` separa cada una de la siguiente.
template <class Arbol>
double ciclos_por_busqueda(const Arbol& t, const std::vector<int>& pide) {
    const std::size_t calentar = pide.size() / 2;
    for (std::size_t i = 0; i < calentar; ++i) usar(*t.buscar(pide[i]));
    const std::uint64_t antes = ciclos();
    for (std::size_t i = calentar; i < pide.size(); ++i) {
        usar(*t.buscar(pide[i]));
        asm volatile("lfence");
    }
    return double(ciclos() - antes) / double(pide.size() - calentar);
}
// endregion

struct Caso {
    std::size_t n;
    std::vector<int> pide;
    Conjunto binario;
    ArbolMas<64> de64;
    ArbolMas<128> de128;
    ArbolMas<256> de256;
    ArbolMas<512> de512;
    ArbolMas<1024> de1024;
    ArbolMas<4096> de4096;
    std::unique_ptr<ArbolCsb> csb;

    explicit Caso(std::size_t cuantas) : n(cuantas), pide(60'000) {
        std::mt19937 azar(2000);
        std::vector<int> claves(n);
        for (int& c : claves) c = int(azar() >> 1);
        for (int& x : pide) x = claves[azar() % n];
        auto meter = [&](const char* nombre, auto& t) {
            std::printf("insertar %zu %s %.1f\n", n, nombre, ciclos_por_insercion(t, claves));
        };
        meter("std::set", binario);
        meter("B+64", de64);
        meter("B+128", de128);
        meter("B+256", de256);
        meter("B+512", de512);
        meter("B+1024", de1024);
        meter("B+4096", de4096);
        std::ranges::sort(claves);
        claves.erase(std::ranges::unique(claves).begin(), claves.end());
        csb = std::make_unique<ArbolCsb>(claves, 9);
    }

    void medir() const {
        auto fila = [&](const char* nombre, const auto& t) {
            std::printf("buscar %zu %s %.1f\n", n, nombre, ciclos_por_busqueda(t, pide));
        };
        fila("std::set", binario);
        fila("B+64", de64);
        fila("B+128", de128);
        fila("B+256", de256);
        fila("B+512", de512);
        fila("B+1024", de1024);
        fila("B+4096", de4096);
        fila("CSB+64", *csb);
    }
};

int main() {
    fijar();
    for (int vez = 0; vez < 3; ++vez) Caso{1'000'000}.medir();
    std::vector<std::unique_ptr<Caso>> casos;
    for (std::size_t n : {100'000, 1'000'000, 4'000'000}) casos.push_back(std::make_unique<Caso>(n));
    for (int tanda = 0; tanda < 15; ++tanda)
        for (const auto& c : casos) c->medir();
}
