#include <algorithm>
#include <cmath>
#include <cstdio>
#include <numeric>
#include <vector>

#include "contada.hpp"

using Fila = std::vector<Contada>;

void por_insercion(Fila& v) {
    for (std::size_t i = 1; i < v.size(); ++i)
        for (std::size_t j = i; j > 0 && v[j] < v[j - 1]; --j) std::swap(v[j], v[j - 1]);
}

void por_mezcla(Fila& v) {
    if (v.size() < 2) return;
    const auto mitad = v.begin() + v.size() / 2;
    Fila izquierda(v.begin(), mitad), derecha(mitad, v.end());
    por_mezcla(izquierda);
    por_mezcla(derecha);
    std::merge(izquierda.begin(), izquierda.end(), derecha.begin(), derecha.end(), v.begin());
}

// region: todas
/** Ordena todas las permutaciones de n números y devuelve cuántas comparaciones hace falta en la peor. */
template <class Ordenar>
long en_la_peor(int n, Ordenar ordenar) {
    std::vector<int> orden(n);
    std::iota(orden.begin(), orden.end(), 1);
    long peor = 0;
    do {
        Fila v;
        for (int x : orden) v.push_back({x});
        Contada::comparaciones = 0;
        ordenar(v);
        peor = std::max(peor, Contada::comparaciones);
    } while (std::next_permutation(orden.begin(), orden.end()));
    return peor;
}
// endregion

int main() {
    std::puts(" n  permutaciones  hacen falta  inserción  mezcla  std::sort");
    double permutaciones = 1;
    for (int n = 2; n <= 9; ++n) {
        permutaciones *= n;
        std::printf("%2d  %13.0f  %11.0f  %9ld  %6ld  %9ld\n", n, permutaciones, std::ceil(std::log2(permutaciones)),
                    en_la_peor(n, por_insercion), en_la_peor(n, por_mezcla),
                    en_la_peor(n, [](Fila& v) { std::sort(v.begin(), v.end()); }));
    }
}
