#include "medir.hpp"
#include <cstdio>
#include <random>

float suma(const float* v, int n);

int main(int, char** argumentos) {
    fijar();
    constexpr int n = 4096;
    alignas(64) static float v[n];
    std::mt19937 azar(1);
    std::uniform_real_distribution<float> entre(0, 1);
    for (float& x : v) x = entre(azar);

    // En un double caben todas las sumas parciales sin redondear nada.
    if (argumentos[1][0] == '=') {
        double exacto = 0;
        for (float x : v) exacto += x;
        std::printf("%-34s suma %.6f\n", "sin redondear", exacto);
        return 0;
    }
    const double tarda = por_vuelta(n, [] { return suma(v, n); });
    std::printf("%-10s %5.2f ciclos por número   suma %.4f\n", argumentos[1], tarda, suma(v, n));
}
