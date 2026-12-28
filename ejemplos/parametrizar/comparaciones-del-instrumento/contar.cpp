// Cuántas veces compara cada una con los cinco millones de números que se midieron en el capítulo.
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <random>
#include <vector>

long veces = 0;

int main() {
    std::mt19937 azar(1);
    std::vector<int> datos(5'000'000);
    for (int& dato : datos) dato = static_cast<int>(azar());

    auto copia = datos;
    std::qsort(copia.data(), copia.size(), sizeof copia[0], [](void const* a, void const* b) {
        ++veces;
        int x = *static_cast<int const*>(a), y = *static_cast<int const*>(b);
        return (x > y) - (x < y);
    });
    std::printf("qsort      %ld\n", veces);

    veces = 0;
    copia = datos;
    std::sort(copia.begin(), copia.end(), [](int a, int b) { return ++veces, a < b; });
    std::printf("std::sort  %ld\n", veces);
}
