#include <algorithm>
#include <cstdio>
#include <random>
#include <vector>

#include "busquedas.hpp"
#include "colocar.hpp"
#include "medir.hpp"

// region: medir
// Las primeras búsquedas solo llenan las cachés. La `lfence` separa cada una de la siguiente.
template <class Busca>
double ciclos_por_busqueda(Busca busca, const int* t, std::size_t n, const std::vector<int>& pide) {
    const std::size_t calentar = pide.size() / 2;
    for (std::size_t i = 0; i < calentar; ++i) usar(busca(t, n, pide[i]));
    const std::uint64_t antes = ciclos();
    for (std::size_t i = calentar; i < pide.size(); ++i) {
        usar(busca(t, n, pide[i]));
        asm volatile("lfence");
    }
    return double(ciclos() - antes) / double(pide.size() - calentar);
}
// endregion

struct Caso {
    std::size_t n;
    Casillas orden, pisos, nodos;
    std::vector<int> pide;

    explicit Caso(std::size_t cuantas)
        : n(cuantas), orden(pedir(n)), pisos(pedir(n + 1)), nodos(pedir(n + 16)), pide(60'000) {
        std::mt19937 azar(1590);
        for (std::size_t i = 0; i < n; ++i) orden[i] = int(azar() >> 1);
        std::sort(orden.get(), orden.get() + n);
        pisos[0] = 0;
        por_pisos(orden.get(), pisos.get(), n);
        por_nodos(orden.get(), nodos.get(), n);
        for (int& x : pide) x = orden[azar() % n];
    }

    bool comprobar() const {
        return std::ranges::all_of(pide, [&](int x) {
            return con_saltos(orden.get(), n, x) == x && sin_saltos(orden.get(), n, x) == x &&
                   sin_saltos_pidiendo(orden.get(), n, x) == x && eytzinger(pisos.get(), n, x) == x &&
                   eytzinger_pidiendo<16>(pisos.get(), n, x) == x && s_arbol(nodos.get(), n, x) == x;
        });
    }

    void medir() const {
        auto fila = [&](const char* nombre, auto busca, const Casillas& t) {
            std::printf("%zu %s %.1f\n", n, nombre, ciclos_por_busqueda(busca, t.get(), n, pide));
        };
        fila("nada", [](const int*, std::size_t, int x) { return x; }, orden);
        fila("con-saltos", con_saltos, orden);
        fila("sin-saltos", sin_saltos, orden);
#ifndef SOLO_DOS
        fila("sin-saltos-pidiendo", sin_saltos_pidiendo, orden);
        fila("eytzinger", eytzinger, pisos);
        fila("eytzinger-pide-1", eytzinger_pidiendo<2>, pisos);
        fila("eytzinger-pide-2", eytzinger_pidiendo<4>, pisos);
        fila("eytzinger-pide-3", eytzinger_pidiendo<8>, pisos);
        fila("eytzinger-pide-4", eytzinger_pidiendo<16>, pisos);
        fila("eytzinger-pide-6", eytzinger_pidiendo<64>, pisos);
        fila("s-arbol", s_arbol, nodos);
#endif
    }
};

int main() {
    fijar();
    std::vector<Caso> casos;
    for (std::size_t n : {1'000, 10'000, 100'000, 1'000'000, 1'048'576, 10'000'000}) casos.emplace_back(n);
    for (const Caso& c : casos)
        if (!c.comprobar()) {
            std::puts("MAL");
            return 1;
        }
    for (int tanda = 0; tanda < 15; ++tanda)
        for (const Caso& c : casos) c.medir();
}
