#include <algorithm>
#include <cmath>
#include <cstdio>
#include <numeric>
#include <random>
#include <vector>

std::mt19937 azar(11);

// region: quicksort
/** Cuántas comparaciones hace falta para ordenar v, que no tiene repetidos, si `elegir` dice dónde está el pivote. */
template <class Elegir>
long quicksort(std::vector<int> v, Elegir elegir) {
    if (v.size() < 2) return 0;
    const int pivote = v[elegir(v.size())];
    std::vector<int> menores, mayores;
    for (int x : v)
        if (x != pivote) (x < pivote ? menores : mayores).push_back(x);
    return static_cast<long>(v.size()) - 1 + quicksort(menores, elegir) + quicksort(mayores, elegir);
}
// endregion

std::size_t el_primero(std::size_t) { return 0; }
std::size_t uno_al_azar(std::size_t n) { return std::uniform_int_distribution<std::size_t>(0, n - 1)(azar); }

int main() {
    std::puts("    n   el primero   n(n-1)/2   al azar: la mejor   de media   la peor   2n·ln n");
    for (int n : {100, 1000, 10'000}) {
        std::vector<int> en_orden(n);
        std::iota(en_orden.begin(), en_orden.end(), 0);
        std::vector<long> veces(1000);
        for (long& una : veces) una = quicksort(en_orden, uno_al_azar);
        const auto [mejor, peor] = std::minmax_element(veces.begin(), veces.end());
        std::printf("%5d %12ld %10d %19ld %10.0f %9ld %9.0f\n", n, quicksort(en_orden, el_primero), n * (n - 1) / 2,
                    *mejor, std::accumulate(veces.begin(), veces.end(), 0L) / 1000.0, *peor, 2.0 * n * std::log(n));
    }
}
