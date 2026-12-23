#include "medir.hpp"
#include <cstdio>

void suma_dos(int* a, const int* b, const int* c, int n);

int main() {
    fijar();
    constexpr int n = 4096;
    alignas(64) static int x[n + 64], y[n + 64], z[n + 64];
    const auto mide = [&](const char* titulo, int* a) {
        const double tarda = por_vuelta(n, [&] { suma_dos(a, x, y, n); return a[0]; });
        std::printf("%.2f ciclos por número, %s\n", tarda, titulo);
    };
    mide("con a aparte", z);
    mide("con a un número por delante de b", x + 1);
    mide("con a en el sitio de b", x);
}
