#include <cstdio>
#include <fstream>
#include <random>
#include <string>
#include <vector>

#include "busquedas.hpp"
#include "medir.hpp"
#include "memoria.hpp"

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

std::size_t por_pisos(const int* a, int* t, std::size_t n, std::size_t i, std::size_t k) {
    if (k > n) return i;
    i = por_pisos(a, t, n, i, 2 * k);
    t[k] = a[i++];
    return por_pisos(a, t, n, i, 2 * k + 1);
}

std::size_t por_nodos(const int* a, int* t, std::size_t n, std::size_t i, std::size_t nodo) {
    if (nodo * 16 >= n) return i;
    for (std::size_t j = 0; j < 16; ++j) {
        i = por_nodos(a, t, n, i, nodo * 17 + j + 1);
        t[nodo * 16 + j] = i < n ? a[i++] : INT_MAX;
    }
    return por_nodos(a, t, n, i, nodo * 17 + 17);
}

struct Caso {
    std::size_t n;
    bool grandes;
    Casillas orden, pisos, nodos;
    std::vector<int> pide;

    Caso(std::size_t cuantas, bool paginas_grandes)
        : n(cuantas), grandes(paginas_grandes), orden(pedir(n)), pisos(pedir(n + 1)), nodos(pedir(n + 16)), pide(60'000) {
        std::mt19937 azar(1590);
        for (std::size_t i = 0; i < n; ++i) orden[i] = int(azar() >> 1);
        std::sort(orden.get(), orden.get() + n);
        pisos[0] = 0;
        por_pisos(orden.get(), pisos.get(), n, 0, 1);
        por_nodos(orden.get(), nodos.get(), n, 0, 0);
        for (int& x : pide) x = orden[azar() % n];
        if (grandes && !(agrandar(orden, n) && agrandar(pisos, n + 1) && agrandar(nodos, n + 16)))
            std::puts("# sin páginas de 2 MiB");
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
            std::printf("%zu %s %s %.1f\n", n, grandes ? "2M" : "4K", nombre, ciclos_por_busqueda(busca, t.get(), n, pide));
        };
        fila("nada", [](const int*, std::size_t, int x) { return x; }, orden);
        fila("con-saltos", con_saltos, orden);
        fila("sin-saltos", sin_saltos, orden);
        fila("sin-saltos-pidiendo", sin_saltos_pidiendo, orden);
        fila("eytzinger", eytzinger, pisos);
        fila("pidiendo-1", eytzinger_pidiendo<2>, pisos);
        fila("pidiendo-2", eytzinger_pidiendo<4>, pisos);
        fila("pidiendo-3", eytzinger_pidiendo<8>, pisos);
        fila("pidiendo-4", eytzinger_pidiendo<16>, pisos);
        fila("pidiendo-6", eytzinger_pidiendo<64>, pisos);
        fila("s-arbol", s_arbol, nodos);
    }
};

int main() {
    fijar();
    std::vector<Caso> casos;
    for (std::size_t n : {1'000, 10'000, 100'000, 1'000'000, 1 << 20, 10'000'000}) casos.emplace_back(n, false);
    for (std::size_t n : {1'000'000, 10'000'000}) casos.emplace_back(n, true);
    for (const Caso& c : casos)
        if (!c.comprobar()) {
            std::puts("MAL");
            return 1;
        }
    std::ifstream resumen("/proc/self/smaps_rollup");
    for (std::string linea; std::getline(resumen, linea);)
        if (linea.starts_with("AnonHugePages")) std::printf("# %s\n", linea.c_str());
    for (int tanda = 0; tanda < 15; ++tanda)
        for (const Caso& c : casos) c.medir();
}
