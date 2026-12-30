#include "medir.hpp"
#include <cstdio>
#include <random>

float suma_por_indices(const float* t, const int* cual, int n);
float suma_en_cuatro(const float* t, const int* cual, int n);

int main(int, char** argumentos) {
    fijar();
    constexpr int n = 4096;
    alignas(64) static float t[n];
    alignas(64) static int cual[n];
    std::mt19937 azar(1);
    std::uniform_real_distribution<float> entre(0, 1);
    std::uniform_int_distribution<int> sitio(0, n - 1);
    for (float& x : t) x = entre(azar);
    for (int& i : cual) i = sitio(azar);
    std::printf("%s: %.2f ciclos por número con un total y %.2f con cuatro\n", argumentos[1],
                por_vuelta(n, [] { return suma_por_indices(t, cual, n); }),
                por_vuelta(n, [] { return suma_en_cuatro(t, cual, n); }));
}
