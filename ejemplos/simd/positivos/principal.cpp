#include "medir.hpp"
#include <cstdio>
#include <random>

int suma_positivos(const int* v, int n);

int main(int, char** argumentos) {
    fijar();
    constexpr int n = 65536;
    alignas(64) static int v[n];
    std::mt19937 azar(1);
    std::uniform_int_distribution<int> entre(-1000, 1000);
    for (int& x : v) x = entre(azar);
    std::printf("%5.2f ciclos por número, %s\n", por_vuelta(n, [] { return suma_positivos(v, n); }), argumentos[1]);
}
