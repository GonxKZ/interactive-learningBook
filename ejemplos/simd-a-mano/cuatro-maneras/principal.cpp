#include "medir.hpp"
#include <cstdio>
#include <random>

float suma(const float* v, int n);

int main(int, char** orden) {
    fijar();
    static float v[4096];
    std::mt19937 azar(1);
    std::uniform_real_distribution<float> entre(0, 1);
    for (float& x : v) x = entre(azar);
    const double tarda = por_vuelta(4095, [&] { return suma(v, 4095); });
    std::printf("%-4s%-16s%.2f ciclos por número   suma %.4f\n", orden[1], orden[2], tarda, suma(v, 4095));
}
